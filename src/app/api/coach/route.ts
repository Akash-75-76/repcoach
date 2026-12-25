import { labelFor } from "@/lib/counter";
import { EXERCISES } from "@/lib/exercises";

const MODELS = (process.env.GEMINI_MODELS || "gemini-3.8-flash,gemini-3.5-flash-lite").split(",");
const hits = new Map<string, number[]>();

/** Small guard against one visitor using up the free quota. Good enough for a demo: each server keeps its own count. */
function tooMany(ip: string) {
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < 3_600_000);
  recent.push(now);
  hits.set(ip, recent);
  if (hits.size > 5000) hits.clear();
  return recent.length > 10;
}

const whole = (v: unknown, max: number) => (Number.isInteger(v) && (v as number) >= 0 && (v as number) <= max ? (v as number) : null);

/** Only numbers and known names are accepted, so nobody can send their own text to the AI through this address. */
export async function POST(req: Request) {
  const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  const ex = EXERCISES.find((e) => e.id === body?.exercise);
  const good = whole(body?.good, 500), fix = whole(body?.fix, 500), short = whole(body?.short, 500), sets = whole(body?.sets, 20);
  const seconds = typeof body?.seconds === "number" && body.seconds >= 0 && body.seconds < 60 ? body.seconds : null;
  if (!ex || good === null || fix === null || short === null || sets === null || seconds === null || !good && !fix && !short) return Response.json({ error: "Bad request" }, { status: 400 });
  if (!process.env.GEMINI_API_KEY) return Response.json({ note: null });
  if (tooMany(req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local")) return Response.json({ note: null }, { status: 429 });

  const known = ["short", "fast", ...ex.checks.map((c) => c.id)];
  const faults = (Array.isArray(body?.faults) ? body.faults : [])
    .filter((f): f is [string, number] => Array.isArray(f) && known.includes(f[0]) && whole(f[1], 500) !== null)
    .slice(0, 5)
    .map(([id, n]) => `${labelFor(ex, id)}: ${n} reps`);
  const facts = `Exercise: ${ex.name}. Sets: ${sets}. Clean reps: ${good}. Reps with a form problem: ${fix}. Half reps: ${short}. Average time per rep: ${seconds} s. Problems: ${faults.join(", ") || "none"}.`;

  for (const model of MODELS) {
    try {
      const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model.trim()}:generateContent`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": process.env.GEMINI_API_KEY },
        signal: AbortSignal.timeout(12_000),
        body: JSON.stringify({
          systemInstruction: {
            parts: [{ text: "You are a calm, friendly gym coach. From the numbers given, write 2 or 3 short sentences to the person: what went well, the one thing to fix, and what to do next time. Plain English, no lists, no emoji, no medical advice. Use only the facts given." }],
          },
          contents: [{ role: "user", parts: [{ text: facts }] }],
        }),
      });
      if (!res.ok) continue;
      const data = (await res.json()) as { candidates?: { content?: { parts?: { text?: string; thought?: boolean }[] } }[] };
      const note = data.candidates?.[0]?.content?.parts?.filter((p) => !p.thought).map((p) => p.text ?? "").join("").trim();
      if (note) return Response.json({ note: note.slice(0, 700) });
    } catch {
      // Try the next model. The page has its own advice if all of them fail.
    }
  }
  return Response.json({ note: null });
}
