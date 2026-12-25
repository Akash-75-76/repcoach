"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import type { Body } from "@/lib/body";
import { RepCounter, sayFor, type Rep } from "@/lib/counter";
import { demoPose } from "@/lib/demo";
import { getDetector } from "@/lib/detector";
import { drawBody, TONE } from "@/lib/draw";
import type { Exercise } from "@/lib/exercises";
import { counted } from "@/lib/report";
import { hush, speak } from "@/lib/voice";
import { Barbell } from "./Barbell";

export type Source = { kind: "camera" } | { kind: "demo" } | { kind: "file"; file: File };
interface Props {
  ex: Exercise;
  source: Source;
  sets: number;
  reps: number;
  voice: boolean;
  onVoice(on: boolean): void;
  onDone(sets: Rep[][]): void;
}
type Stage = "loading" | "ready" | "working" | "resting" | "error";
const REST = 45;

function cameraError(e: unknown): string {
  const name = e instanceof DOMException ? e.name : "";
  if (name === "NotAllowedError") return "The camera is blocked. Allow the camera for this site in your browser's address bar, then try again.";
  if (name === "NotFoundError") return "No camera was found on this device. You can watch the demo or use a video instead.";
  if (name === "NotReadableError") return "Another app is using the camera. Close it and try again.";
  return "The coach could not start. Check your internet, reload the page and try again.";
}

export function Workout({ ex, source, sets, reps, voice, onVoice, onDone }: Props) {
  const video = useRef<HTMLVideoElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const talk = useRef(voice);
  talk.current = voice;
  const all = useRef<Rep[][]>([[]]);
  const stageRef = useRef<Stage>("loading");
  const finished = useRef(false);
  const [stage, setStageState] = useState<Stage>("loading");
  const [error, setError] = useState("");
  const [set, setSet] = useState<Rep[]>([]);
  const [setNo, setSetNo] = useState(1);
  const [live, setLive] = useState({ depth: 0, angle: ex.rest, inView: true, fault: null as string | null });
  const [cue, setCue] = useState("");
  const [rest, setRest] = useState(REST);
  const [ratio, setRatio] = useState(4 / 3);

  const setStage = useCallback((s: Stage) => ((stageRef.current = s), setStageState(s)), []);
  const say = useCallback((text: string, urgent = false) => {
    setCue(text);
    if (talk.current) speak(text, { urgent });
  }, []);
  const finish = useCallback(() => {
    if (finished.current) return;
    finished.current = true;
    hush();
    onDone(all.current.filter((s) => s.length));
  }, [onDone]);

  const nextSet = useCallback(() => {
    all.current.push([]);
    setSet([]);
    setSetNo(all.current.length);
    setStage("working");
    say(`Set ${all.current.length}, go`, true);
  }, [say, setStage]);

  useEffect(() => {
    let stop = false;
    let frame = 0;
    let stream: MediaStream | null = null;
    let url = "";
    let lock: { release(): Promise<void> } | null = null;
    const counter = new RepCounter(ex);
    const vid = video.current!;
    const cnv = canvas.current!;
    const ctx = cnv.getContext("2d")!;
    let seenSince = 0;
    let lostAt = 0;
    let shown = 0;

    function handle(body: Body | null, now: number): string {
      const r = counter.update(body, now);
      if (now - shown > 60 || r.rep) {
        shown = now;
        setLive({ depth: r.depth, angle: r.angle, inView: r.inView, fault: r.fault });
      }
      if (stageRef.current === "ready") {
        seenSince = r.inView ? seenSince || now : 0;
        if (seenSince && now - seenSince > 1200) {
          setStage("working");
          say(`${ex.name}, ${reps} reps. Go`, true);
        }
        return TONE.plain;
      }
      if (stageRef.current !== "working") return TONE.plain;
      if (!r.inView) {
        lostAt ||= now;
        if (now - lostAt > 2500) (say("Step back so I can see your whole body"), (lostAt = now + 4000));
      } else lostAt = 0;
      if (r.fault) say(sayFor(ex, r.fault));
      if (r.rep) {
        const current = all.current[all.current.length - 1]!;
        current.push(r.rep);
        setSet([...current]);
        const n = counted(current);
        if (r.rep.kind === "short") say(ex.tooShort, true);
        else if (r.rep.faults[0] === "fast") say(`${n}. ${sayFor(ex, "fast")}`, true);
        else if (r.rep.kind === "good") say(n === reps - 1 ? `${n}. One more` : String(n), true);
        else say(`${n}. ${sayFor(ex, r.rep.faults[0]!)}`, true);
        if (n >= reps) {
          if (all.current.length >= sets) {
            say("Workout done. Well done", true);
            setTimeout(finish, 1400);
            setStage("ready");
            stageRef.current = "resting";
          } else {
            setRest(REST);
            setStage("resting");
            say(`Set ${all.current.length} done. Rest`, true);
          }
        }
      }
      return r.fault ? TONE.fix : r.depth >= 0.97 ? TONE.good : TONE.plain;
    }

    function runDemo() {
      cnv.width = 960;
      cnv.height = 720;
      setRatio(4 / 3);
      setStage("ready");
      const start = performance.now();
      const scale = ex.id === "pushup" ? 520 : 380;
      const cx = ex.id === "pushup" ? 480 - 0.68 * scale : ex.id === "lunge" ? 600 : 470;
      let begun = 0;
      const tick = () => {
        if (stop) return;
        const now = performance.now();
        if (stageRef.current === "working") begun ||= now;
        else begun = 0;
        const body = demoPose(ex.id, begun ? now - begun : 0);
        const tone = handle(body, now - start + 1);
        ctx.fillStyle = "#cfd4da";
        ctx.fillRect(0, 0, 960, 720);
        ctx.fillStyle = "#b98a52";
        ctx.fillRect(0, 610, 960, 110);
        ctx.fillStyle = "#a47640";
        for (let x = 0; x < 960; x += 160) ctx.fillRect(x, 610, 3, 110);
        const spot = (i: number): [number, number] => [cx + body[i]!.x * scale, 590 + body[i]!.y * scale];
        ctx.fillStyle = "#1b1e24";
        ctx.beginPath();
        ctx.arc(spot(0)[0] - 12, spot(0)[1], 0.11 * scale, 0, 7);
        ctx.fill();
        drawBody(ctx, body, spot, tone, 2.2);
        frame = requestAnimationFrame(tick);
      };
      tick();
    }

    async function runVideo() {
      const detector = await getDetector();
      if (stop) return;
      if (source.kind === "file") {
        url = URL.createObjectURL(source.file);
        vid.src = url;
      } else {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user", width: { ideal: 960 }, height: { ideal: 720 } }, audio: false });
        if (stop) return stream.getTracks().forEach((t) => t.stop());
        vid.srcObject = stream;
      }
      await vid.play();
      cnv.width = vid.videoWidth;
      cnv.height = vid.videoHeight;
      setRatio(vid.videoWidth / vid.videoHeight);
      setStage("ready");
      if (source.kind === "file") stageRef.current = "working", setStageState("working");
      let last = -1;
      const tick = () => {
        if (stop) return;
        if (vid.currentTime !== last && vid.readyState >= 2) {
          last = vid.currentTime;
          const now = performance.now();
          const found = detector.detectForVideo(vid, now);
          const flat = found.landmarks[0];
          const world = found.worldLandmarks[0];
          const body: Body | null = flat && world ? world.map((p, i) => ({ x: p.x, y: p.y, z: p.z, visibility: flat[i]!.visibility ?? 1 })) : null;
          const tone = handle(body, source.kind === "file" ? vid.currentTime * 1000 + 1 : now);
          if (cnv.width !== vid.videoWidth) (cnv.width = vid.videoWidth), (cnv.height = vid.videoHeight), setRatio(vid.videoWidth / vid.videoHeight);
          ctx.clearRect(0, 0, cnv.width, cnv.height);
          if (body && flat) drawBody(ctx, body, (i) => [flat[i]!.x * cnv.width, flat[i]!.y * cnv.height], tone, cnv.height / 480);
        }
        frame = requestAnimationFrame(tick);
      };
      vid.onended = finish;
      tick();
    }

    if (source.kind === "demo") runDemo();
    else
      runVideo().catch((e: unknown) => {
        if (stop) return;
        setError(source.kind === "file" && !(e instanceof DOMException && e.name === "NotAllowedError") ? "This video could not be played. Try an MP4 file." : cameraError(e));
        setStage("error");
      });
    // Keeps the phone screen on during the workout.
    (navigator as unknown as { wakeLock?: { request(t: "screen"): Promise<typeof lock> } }).wakeLock?.request("screen").then((l) => (stop ? void l?.release() : void (lock = l)), () => {});

    return () => {
      stop = true;
      cancelAnimationFrame(frame);
      stream?.getTracks().forEach((t) => t.stop());
      vid.onended = null;
      if (url) URL.revokeObjectURL(url);
      void lock?.release();
      hush();
    };
  }, [ex, finish, reps, say, setStage, sets, source]);

  useEffect(() => {
    if (stage !== "resting") return;
    const t = setInterval(() => setRest((r) => Math.max(0, r - 1)), 1000);
    return () => clearInterval(t);
  }, [stage]);
  useEffect(() => {
    if (stage === "resting" && rest === 0) nextSet();
  }, [nextSet, rest, stage]);

  const n = counted(set);
  const message =
    stage === "loading" ? "Getting the coach ready…"
    : stage === "error" ? error
    : stage === "ready" ? (live.inView ? "I can see you. Get ready" : ex.camera)
    : stage === "resting" ? `Rest: ${rest} seconds`
    : !live.inView ? "Step back so I can see your whole body"
    : live.fault ? sayFor(ex, live.fault)
    : cue || "Start when you are ready";

  return (
    <div className="workout">
      <div className={`stage ${source.kind}`} style={{ aspectRatio: ratio, "--ratio": ratio } as React.CSSProperties}>
        <video ref={video} playsInline muted hidden={source.kind === "demo"} />
        <canvas ref={canvas} aria-label="Live body tracking" role="img" />
        <div className="depth" aria-hidden="true">
          <span style={{ height: `${live.depth * 100}%` }} className={live.depth >= 0.97 ? "full" : ""} />
        </div>
      </div>
      <div className="board">
        <p className="what">{ex.name}, set {setNo} of {sets}</p>
        <p className="count" aria-live="off"><strong>{n}</strong><span>of {reps}</span></p>
        <p className={stage === "error" || live.fault ? "cue warn" : "cue"} role="status">{message}</p>
        <p className="angle">Joint angle {live.angle}°</p>
        <div className="row">
          {stage === "resting" && set.length > 0 && setNo < sets && <button className="go" onClick={nextSet}>Start next set</button>}
          <button onClick={finish}>{stage === "error" ? "Go back" : "End workout"}</button>
          <label className="tick"><input type="checkbox" checked={voice} onChange={(e) => (onVoice(e.target.checked), e.target.checked || hush())} /> Voice</label>
        </div>
      </div>
      <Barbell reps={set} target={reps} />
    </div>
  );
}
