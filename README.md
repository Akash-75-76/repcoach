# RepCoach

**Live:** https://repcoach-rho.vercel.app

A workout coach that runs in the browser. It watches you through the camera, counts your reps and tells you,
out loud, what to fix. The video never leaves your device.

Exercises: squat, push-up, biceps curl, shoulder press and lunge.

## What it does

- Counts a rep only when you reach full depth and come back
- Notices form problems: leaning, sagging hips, swinging, moving elbows, half reps and rushing
- Speaks the count and the correction with the device's own voice
- Works with the camera, a saved video, or a built-in demo figure
- Shows a report after the workout, with a short coach's note from Gemini when a key is set
- Keeps your past workouts in your own browser

## How it works

1. Google's MediaPipe pose model finds 33 body points in each frame (`src/lib/detector.ts`).
2. `src/lib/exercises.ts` describes each exercise: which joint to measure, its start and end angle, and what bad form looks like.
3. `src/lib/counter.ts` turns the angles into reps. It smooths shaky points, ignores small wobbles, and only believes a
   form problem that lasts at least 0.2 seconds.
4. `src/lib/demo.ts` moves a stick figure through real joint angles. The demo and the tests both use it, so the counter
   can be tested without a camera.

Angles use MediaPipe's 3D points, so the camera does not have to be perfectly side-on.

The AI note route (`src/app/api/coach`) accepts only numbers and known exercise names, never free text, so nobody can
use it to talk to the AI for free. Without a key, the report uses its own advice.

## Run it

```bash
npm install
npm run dev     # http://localhost:3000
npm test
```

Optional: put a free `GEMINI_API_KEY` in `.env.local`.

The form rules are simple and meant for practice. They are not medical advice, and they were tested with a simulated
figure, not with a study of real people.

Built with Next.js, TypeScript, MediaPipe Tasks Vision and the Web Speech API.
Built by Akash Deshmukh with the help of AI coding tools. The pose model is by Google (Apache 2.0).
