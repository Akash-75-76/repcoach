/** Speaks with the voice built into the device. */
let lastText = "";
let lastAt = 0;
export function speak(text: string, { urgent = false } = {}) {
  if (typeof speechSynthesis === "undefined" || !text) return;
  const now = Date.now();
  if (!urgent && (speechSynthesis.speaking || (text === lastText && now - lastAt < 5000))) return;
  if (urgent) speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  const voices = speechSynthesis.getVoices();
  u.voice = voices.find((v) => v.lang === "en-IN") ?? voices.find((v) => v.lang.startsWith("en")) ?? null;
  u.rate = 1.05;
  speechSynthesis.speak(u);
  lastText = text;
  lastAt = now;
}
export const hush = () => typeof speechSynthesis !== "undefined" && speechSynthesis.cancel();
