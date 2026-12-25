import type { Metadata, Viewport } from "next";
import "@fontsource-variable/saira";
import "@fontsource/saira-condensed/latin-700.css";
import "@fontsource/saira-condensed/latin-800.css";
import "./globals.css";

export const metadata: Metadata = {
  title: "RepCoach: count your reps and fix your form",
  description: "Counts your squats, push-ups, curls, presses and lunges with your camera and tells you what to fix, out loud. The video never leaves your device.",
};
export const viewport: Viewport = { themeColor: "#e4e7eb" };
export default function Layout({ children }: { children: React.ReactNode }) {
  return <html lang="en"><body>{children}</body></html>;
}
