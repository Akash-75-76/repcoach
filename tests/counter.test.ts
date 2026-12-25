import { describe, expect, it } from "vitest";
import { RepCounter, type Rep } from "../src/lib/counter";
import { demoPose, pose, type DemoRep } from "../src/lib/demo";
import { EXERCISES } from "../src/lib/exercises";

function run(id: string, plan: DemoRep[], shake = 0): Rep[] {
  const c = new RepCounter(EXERCISES.find((e) => e.id === id)!);
  const reps: Rep[] = [];
  const total = plan.reduce((n, r) => n + (r === "fast" ? 620 : 2100) + 450, 0);
  for (let t = 0, i = 0; t < total; t += 33, i++) {
    const body = demoPose(id, t, plan);
    if (shake) for (const p of body) (p.x += Math.sin(i * 7.3 + p.y * 90) * shake), (p.y += Math.cos(i * 5.1 + p.x * 70) * shake);
    const r = c.update(body, 1000 + t);
    if (r.rep) reps.push(r.rep);
  }
  return reps;
}

for (const e of EXERCISES)
  describe(e.name, () => {
    it("counts clean reps", () => expect(run(e.id, ["good", "good", "good"]).map((r) => r.kind)).toEqual(["good", "good", "good"]));
    it("does not lose or add reps when the points shake", () => {
      const reps = run(e.id, ["good", "good", "good", "good"], 0.008);
      expect(reps.filter((r) => r.kind !== "short")).toHaveLength(4);
      expect(reps).toHaveLength(4);
    });
    it("notices bad form", () => {
      const [r] = run(e.id, ["sloppy"]);
      expect(r?.kind).toBe("fix");
      expect(e.checks.map((c) => c.id)).toContain(r?.faults[0]);
    });
    it("does not count a half rep", () => expect(run(e.id, ["short"]).map((r) => r.kind)).toEqual(["short"]));
    it("notices a rushed rep", () => expect(run(e.id, ["fast"])[0]?.faults ?? []).toContain("fast"));
  });

describe("camera problems", () => {
  const ex = EXERCISES[0]!;
  it("reports when the person leaves the picture and forgets the unfinished rep", () => {
    const c = new RepCounter(ex);
    c.update(pose("squat", 0), 0);
    c.update(pose("squat", 0.8), 100);
    c.update(pose("squat", 0.8), 400);
    expect(c.update(null, 600).inView).toBe(true);
    expect(c.update(null, 2000).inView).toBe(false);
    expect(c.update(pose("squat", 0), 2100).rep).toBeNull();
  });
  it("ignores a body whose legs are hidden", () => {
    const c = new RepCounter(ex);
    const b = pose("squat", 0);
    b[27]!.visibility = b[28]!.visibility = 0.1;
    expect(c.update(b, 5000).inView).toBe(false);
  });
});
