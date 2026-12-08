import gsap from "gsap";

export const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

/** 0 before `from`, 1 after `to`, linear in between. */
export const ramp = (p: number, from: number, to: number) => clamp01((p - from) / (to - from));

export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

export const inOut = gsap.parseEase("power2.inOut");

export const prefersReducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Scroll progress through a pinned section: 0 when it reaches the top, 1 when it's about to leave. */
export function sectionProgress(section: HTMLElement): number {
  const rect = section.getBoundingClientRect();
  return clamp01(-rect.top / (rect.height - window.innerHeight));
}

/** Runs `render` with the section's scroll progress on every frame. */
export function trackSection(section: HTMLElement, render: (p: number) => void): () => void {
  const tick = () => render(sectionProgress(section));
  tick();
  gsap.ticker.add(tick);
  return () => gsap.ticker.remove(tick);
}

export const RUNES = "ᚠᚢᚦᚨᚱᚲᚷᚹᚺᚾᛁᛃᛇᛈᛉᛊᛏᛒᛖᛗᛚᛜᛞᛟ";

/** Reveals text as `q` goes 0..1: unresolved characters show as shifting runes. */
export function conjure(text: string, q: number): string {
  if (q <= 0) return "";
  if (q >= 1) return text;
  const resolved = Math.floor(q * text.length);
  const tick = Math.floor(q * 30);
  return [...text].map((ch, i) => (i < resolved || ch === " " ? ch : RUNES[(i * 7 + tick) % RUNES.length])).join("");
}
