import { App } from "@/components/App";

export default function Page() {
  return (
    <>
      <header>
        <p className="brand">RepCoach</p>
        <a href="https://github.com/Akash-75-76/repcoach">Code on GitHub</a>
      </header>
      <main><App /></main>
      <footer>Built by <a href="https://akash-deshmukh.vercel.app">Akash Deshmukh</a></footer>
    </>
  );
}
