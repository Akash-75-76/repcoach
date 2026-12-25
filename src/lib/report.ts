import { labelFor, sayFor, type Rep } from "./counter";
import type { Exercise } from "./exercises";

export interface Session {
  at: number;
  exercise: string;
  sets: Rep[][];
}

export const counted = (reps: Rep[]) => reps.filter((r) => r.kind !== "short").length;

export function summary(s: Session) {
  const reps = s.sets.flat();
  const of = (k: Rep["kind"]) => reps.filter((r) => r.kind === k).length;
  const faults = new Map<string, number>();
  for (const r of reps) for (const f of r.faults) faults.set(f, (faults.get(f) ?? 0) + 1);
  return {
    total: reps.length,
    good: of("good"),
    fix: of("fix"),
    short: of("short"),
    clean: reps.length ? Math.round((of("good") / reps.length) * 100) : 0,
    seconds: reps.length ? Math.round(reps.reduce((n, r) => n + r.ms, 0) / reps.length / 100) / 10 : 0,
    faults: [...faults].sort((a, b) => b[1] - a[1]),
  };
}

/** Advice without AI, always available. */
export function plainAdvice(ex: Exercise, s: Session): string {
  const r = summary(s);
  if (!r.total) return "No full reps were seen. Check that your whole body is in the picture and try again.";
  const worst = r.faults[0];
  if (!worst) return `Every rep was clean. Next time add two reps to each set, or a little weight.`;
  const [id, n] = worst;
  return `Your main thing to fix: ${labelFor(ex, id).toLowerCase()} (${n} of ${r.total} reps). ${sayFor(ex, id)}. ${r.clean >= 70 ? "The rest looked good, so keep the same plan." : "Do fewer reps next time and get each one right."}`;
}

const KEY = "repcoach-sessions";
export function loadSessions(): Session[] {
  try {
    const list: unknown = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(list) ? (list as Session[]) : [];
  } catch {
    return [];
  }
}
export function saveSession(s: Session): Session[] {
  const all = [s, ...loadSessions()].slice(0, 60);
  try {
    localStorage.setItem(KEY, JSON.stringify(all));
  } catch {
    // Private windows may refuse to store anything. The report still shows.
  }
  return all;
}
