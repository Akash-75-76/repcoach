"use client";
import { useEffect, useState } from "react";
import { labelFor } from "@/lib/counter";
import type { Exercise } from "@/lib/exercises";
import { plainAdvice, summary, type Session } from "@/lib/report";
import { Barbell } from "./Barbell";

export function Report({ ex, session, target, onAgain }: { ex: Exercise; session: Session; target: number; onAgain(): void }) {
  const r = summary(session);
  const [note, setNote] = useState<string | null>(null);
  useEffect(() => {
    if (!r.total) return;
    const stop = new AbortController();
    fetch("/api/coach", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      signal: stop.signal,
      body: JSON.stringify({ exercise: ex.id, sets: session.sets.length, good: r.good, fix: r.fix, short: r.short, seconds: r.seconds, faults: r.faults }),
    })
      .then((x) => (x.ok ? (x.json() as Promise<{ note: string | null }>) : null))
      .then((x) => x?.note && setNote(x.note))
      .catch(() => {});
    return () => stop.abort();
    // The session never changes while the report is open.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session]);

  return (
    <section className="report">
      <h1>{r.total ? `${r.clean}% clean reps` : "No reps this time"}</h1>
      <p className="advice">{note ?? plainAdvice(ex, session)}{note && <small>Written by AI from your rep counts.</small>}</p>
      {r.total > 0 && (
        <>
          <dl>
            <div className="good"><dt>Clean</dt><dd>{r.good}</dd></div>
            <div className="fix"><dt>Need a fix</dt><dd>{r.fix}</dd></div>
            <div className="short"><dt>Half reps</dt><dd>{r.short}</dd></div>
            <div><dt>Seconds per rep</dt><dd>{r.seconds}</dd></div>
          </dl>
          {session.sets.map((s, i) => (
            <div key={i} className="setrow">
              <h2>Set {i + 1}</h2>
              <Barbell reps={s} target={Math.max(target, s.length)} />
              <ul>
                {s.map((rep, k) => rep.faults.length > 0 && <li key={k}>Rep {k + 1}: {rep.faults.map((f) => labelFor(ex, f).toLowerCase()).join(", ")}</li>)}
              </ul>
            </div>
          ))}
        </>
      )}
      <button className="go" onClick={onAgain}>New workout</button>
    </section>
  );
}
