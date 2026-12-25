"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import type { Rep } from "@/lib/counter";
import { EXERCISES } from "@/lib/exercises";
import { loadSessions, saveSession, summary, type Session } from "@/lib/report";
import { speak } from "@/lib/voice";
import { Figure } from "./Figure";
import { Report } from "./Report";
import { Workout, type Source } from "./Workout";

function Stepper({ label, value, min, max, onChange }: { label: string; value: number; min: number; max: number; onChange(n: number): void }) {
  return (
    <div className="stepper" role="group" aria-label={label}>
      <span>{label}</span>
      <button onClick={() => onChange(Math.max(min, value - 1))} aria-label={`Fewer ${label.toLowerCase()}`}>−</button>
      <output>{value}</output>
      <button onClick={() => onChange(Math.min(max, value + 1))} aria-label={`More ${label.toLowerCase()}`}>+</button>
    </div>
  );
}

export function App() {
  const [id, setId] = useState("squat");
  const [sets, setSets] = useState(2);
  const [reps, setReps] = useState(8);
  const [voice, setVoice] = useState(true);
  const [source, setSource] = useState<Source | null>(null);
  const [report, setReport] = useState<Session | null>(null);
  const [past, setPast] = useState<Session[]>([]);
  const file = useRef<HTMLInputElement>(null);
  const ex = EXERCISES.find((e) => e.id === id)!;
  useEffect(() => setPast(loadSessions()), []);

  const isDemo = source?.kind === "demo";
  const done = useCallback(
    (list: Rep[][]) => {
      setSource(null);
      const session = { at: Date.now(), exercise: id, sets: list };
      if (list.length && !isDemo) setPast(saveSession(session));
      if (list.length) setReport(session);
      window.scrollTo(0, 0);
    },
    [id, isDemo],
  );
  function start(s: Source) {
    if (voice) speak(" ", { urgent: true }); // phones only allow speech after a tap
    setReport(null);
    setSource(s);
    window.scrollTo(0, 0);
  }

  if (source) return <Workout ex={ex} source={source} sets={source.kind === "file" ? 1 : sets} reps={source.kind === "file" ? 100 : reps} voice={voice} onVoice={setVoice} onDone={done} />;
  if (report) return <Report ex={EXERCISES.find((e) => e.id === report.exercise)!} session={report} target={reps} onAgain={() => setReport(null)} />;

  return (
    <>
      <section className="setup">
        <h1>Count your reps and fix your form</h1>
        <p className="lead">Your camera watches your joints, counts each rep and tells you what to fix. The video stays on your device.</p>
        <div className="picks" role="radiogroup" aria-label="Exercise">
          {EXERCISES.map((e) => (
            <button key={e.id} role="radio" aria-checked={e.id === id} onClick={() => setId(e.id)}>
              <Figure id={e.id} />
              {e.name}
            </button>
          ))}
        </div>
        <div className="plan">
          <Stepper label="Sets" value={sets} min={1} max={6} onChange={setSets} />
          <Stepper label="Reps" value={reps} min={3} max={20} onChange={setReps} />
          <label className="tick"><input type="checkbox" checked={voice} onChange={(e) => setVoice(e.target.checked)} /> Voice coach</label>
        </div>
        <p className="tip">{ex.camera}.</p>
        <div className="starts">
          <button className="go" onClick={() => start({ kind: "camera" })}>Start with camera</button>
          <button onClick={() => start({ kind: "demo" })}>Watch a demo</button>
          <button onClick={() => file.current?.click()}>Check a video</button>
          <input ref={file} type="file" accept="video/*" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) start({ kind: "file", file: f }); e.target.value = ""; }} />
        </div>
      </section>
      {past.length > 0 && (
        <section className="past">
          <h2>Your workouts</h2>
          <table>
            <thead><tr><th>Date</th><th>Exercise</th><th>Reps</th><th>Clean</th></tr></thead>
            <tbody>
              {past.slice(0, 10).map((s) => {
                const r = summary(s);
                return <tr key={s.at}><td>{new Date(s.at).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}</td><td>{EXERCISES.find((e) => e.id === s.exercise)?.name}</td><td>{r.good + r.fix}</td><td>{r.clean}%</td></tr>;
              })}
            </tbody>
          </table>
        </section>
      )}
      <section className="about">
        <h2>How it counts a rep</h2>
        <p>
          Google&apos;s <a href="https://ai.google.dev/edge/mediapipe/solutions/vision/pose_landmarker">MediaPipe</a> model finds 33 points on your body in every frame.
          RepCoach works out the angle of the joint that matters, such as the knee in a squat. A rep counts only when you reach full depth and come back.
          While you move, it also checks your back, hips and elbows, and how fast you go.
        </p>
        <p>It is a practice helper, not medical advice. Stop if something hurts.</p>
      </section>
    </>
  );
}
