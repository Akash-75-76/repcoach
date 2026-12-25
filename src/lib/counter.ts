import type { Body, Side } from "./body";
import { sideFor, visibleEnough, type Exercise } from "./exercises";

export interface Rep {
  /** good: full range and clean. fix: counted, but something to correct. short: did not go far enough, not counted. */
  kind: "good" | "fix" | "short";
  faults: string[];
  /** Deepest joint angle in this rep. */
  angle: number;
  ms: number;
}

export interface Reading {
  inView: boolean;
  /** 0 at rest, 1 at the hardest point. */
  depth: number;
  angle: number;
  /** Fault happening right now, if it has lasted long enough to be real. */
  fault: string | null;
  /** Set only on the frame where a rep ends. */
  rep: Rep | null;
}

const SMOOTH_MS = 70; // evens out shaky points
const HOLD_MS = 200; // a fault must last this long
const FAST_MS = 800; // a whole rep quicker than this is rushed
const HALF = 0.45; // below this it was just a wobble, not a rep
const LOST_MS = 700;

/** Turns a stream of body poses into reps. No camera or page code here, so it can be tested alone. */
export class RepCounter {
  private smooth: number | null = null;
  private last = 0;
  private lastSeen = 0;
  private side: Side = "l";
  private started: number | null = null;
  private deepest = 0;
  private faults = new Set<string>();
  private since = new Map<string, number>();

  constructor(private readonly ex: Exercise) {}

  update(body: Body | null, now: number): Reading {
    const ex = this.ex;
    if (body && this.started === null) this.side = sideFor(ex, body);
    if (!body || !visibleEnough(ex, body, this.side)) {
      if (now - this.lastSeen > LOST_MS) this.reset();
      return { inView: now - this.lastSeen < LOST_MS && this.lastSeen > 0, depth: this.depth(), angle: Math.round(this.smooth ?? ex.rest), fault: null, rep: null };
    }
    this.lastSeen = now;
    const raw = ex.measure(body, this.side);
    const k = this.smooth === null ? 1 : 1 - Math.exp(-(now - this.last) / SMOOTH_MS);
    this.smooth = (this.smooth ?? raw) + k * (raw - (this.smooth ?? raw));
    this.last = now;

    const depth = this.depth();
    if (this.started === null && depth > 0.12) {
      this.started = now;
      this.deepest = depth;
      this.faults.clear();
    }
    this.deepest = Math.max(this.deepest, depth);

    let fault: string | null = null;
    for (const c of ex.checks) {
      if (this.started !== null && depth >= (c.from ?? 0) && c.bad(body, this.side)) {
        if (!this.since.has(c.id)) this.since.set(c.id, now);
        if (now - this.since.get(c.id)! >= HOLD_MS) {
          this.faults.add(c.id);
          fault ??= c.id;
        }
      } else this.since.delete(c.id);
    }

    let rep: Rep | null = null;
    if (this.started !== null && depth < 0.05) {
      const ms = now - this.started;
      const angle = Math.round(ex.rest + (ex.work - ex.rest) * this.deepest);
      if (this.deepest >= 1) {
        const faults = [...this.faults, ...(ms < FAST_MS ? ["fast"] : [])];
        rep = { kind: faults.length ? "fix" : "good", faults, angle, ms };
      } else if (this.deepest >= HALF) rep = { kind: "short", faults: ["short"], angle, ms };
      this.started = null;
      this.deepest = 0;
      this.since.clear();
    }
    return { inView: true, depth: Math.min(1, depth), angle: Math.round(this.smooth), fault, rep };
  }

  private depth() {
    return this.smooth === null ? 0 : Math.max(0, (this.smooth - this.ex.rest) / (this.ex.work - this.ex.rest));
  }

  private reset() {
    this.smooth = null;
    this.started = null;
    this.deepest = 0;
    this.since.clear();
  }
}

export function sayFor(ex: Exercise, id: string): string {
  if (id === "short") return ex.tooShort;
  if (id === "fast") return "Slow down, control the weight";
  return ex.checks.find((c) => c.id === id)?.say ?? "";
}
export function labelFor(ex: Exercise, id: string): string {
  if (id === "short") return "Not deep enough";
  if (id === "fast") return "Too fast";
  return ex.checks.find((c) => c.id === id)?.label ?? id;
}
