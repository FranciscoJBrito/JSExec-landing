"use client";

import { useEffect, useRef } from "react";
import t from "./tongues.module.css";
import { conjure, inOut, lerp, prefersReducedMotion, ramp, trackSection } from "./motion";

type Segment = { text: string; type?: boolean };

/** The TypeScript spell; segments marked `type` don't exist in the JavaScript it becomes. */
const TS_LINES: Segment[][] = [
  [{ text: "interface Spell { name: string; power: number }", type: true }],
  [{ text: "const cast = (s" }, { text: ": Spell", type: true }, { text: ")" }, { text: ": string", type: true }, { text: " =>" }],
  [{ text: "  `${s.name} × ${s.power}`" }],
  [{ text: 'cast({ name: "Ignis", power: 3 })' }],
];

const JS_LINES = TS_LINES.map((line) => line.filter((seg) => !seg.type).map((seg) => seg.text).join("")).filter(Boolean);
const OUTPUT = "'Ignis × 3'";

const LATIN = "abcdefghijklmnopqrstuvwxyz";
const FUTHARK = "ᚨᛒᚲᛞᛖᚠᚷᚺᛁᛃᚲᛚᛗᚾᛟᛈᚲᚱᛊᛏᚢᚹᚹᛉᛃᛉ";
const toRunes = (text: string) => [...text.toLowerCase()].map((ch) => FUTHARK[LATIN.indexOf(ch)] ?? (ch === " " ? " " : "·")).join("");
const RUNE_LINES = TS_LINES.slice(0, 2).map((line) => toRunes(line.map((seg) => seg.text).join("")));

const count = (lines: string[]) => lines.reduce((sum, line) => sum + line.length + 1, 0);
const TS_TEXT = TS_LINES.map((line) => line.map((seg) => seg.text).join(""));

/** Writes `shown` characters across a list of nodes holding `texts`, in order. */
function carve(nodes: HTMLElement[], texts: string[], shown: number) {
  let offset = 0;
  nodes.forEach((node, i) => {
    node.textContent = texts[i].slice(0, Math.max(0, shown - offset));
    offset += texts[i].length;
  });
}

const STONE: [number, number, number] = [169, 161, 150];
const GOLD: [number, number, number] = [246, 214, 120];
const mix = (a: number[], b: number[], k: number) => `rgb(${a.map((v, i) => Math.round(lerp(v, b[i], k))).join(", ")})`;

/** Chapter III: TypeScript is carved on a stone and translated into JavaScript. */
export function TonguesScene() {
  const sceneRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const scene = sceneRef.current!;
    const q = <T extends Element>(sel: string) => scene.querySelector<T>(sel)!;
    const qa = <T extends Element>(sel: string) => [...scene.querySelectorAll<T>(sel)];

    const el = {
      title: q<HTMLElement>('[data-part="title"]'),
      tablet: q<HTMLElement>('[data-part="tablet"]'),
      beam: q<HTMLElement>('[data-part="beam"]'),
      runes: qa<HTMLElement>("[data-rune-line]"),
      tsSegments: qa<HTMLElement>("[data-ts]"),
      typeSegments: qa<HTMLElement>("[data-ts][data-type]"),
      jsLines: qa<HTMLElement>("[data-js]"),
      output: q<HTMLElement>('[data-part="output"]'),
      finale: q<HTMLElement>('[data-part="finale"]'),
      caption1: q<HTMLElement>('[data-part="caption-1"]'),
      caption2: q<HTMLElement>('[data-part="caption-2"]'),
    };
    const tsTexts = el.tsSegments.map((_, i) => TS_LINES.flat()[i].text);
    const runeChars = count(RUNE_LINES);
    const tsChars = count(TS_TEXT);
    const jsChars = count(JS_LINES);

    const reduced = prefersReducedMotion();

    const render = (p: number) => {
      // Still frames: TypeScript with its types lit, then the translation
      if (reduced) p = p < 0.5 ? 0.58 : 1;

      const rise = inOut(ramp(p, 0.08, 0.26));
      const translate = ramp(p, 0.58, 0.8);
      const glow = ramp(p, 0.52, 0.6);
      const fade = ramp(translate, 0.2, 0.8);
      const finale = inOut(ramp(p, 0.86, 0.94));

      el.title.style.opacity = String(1 - ramp(p, 0.16, 0.24));
      el.title.style.transform = `translateY(${-30 * ramp(p, 0.16, 0.24)}px)`;

      el.tablet.style.opacity = String(rise);
      el.tablet.style.transform = `translateY(${40 * (1 - rise) - 30 * finale}px) scale(${0.96 + 0.04 * rise})`;

      carve(el.runes, RUNE_LINES, Math.floor(ramp(p, 0.22, 0.34) * runeChars));
      carve(el.tsSegments, tsTexts, Math.floor(ramp(p, 0.32, 0.52) * tsChars));
      carve(el.jsLines, JS_LINES, Math.floor(ramp(translate, 0.15, 1) * jsChars));

      // Types glow, then fade away as the light passes: they don't survive the translation
      const typeGlow = glow * (1 - fade);
      for (const node of el.typeSegments) {
        node.style.color = mix(STONE, GOLD, typeGlow);
        node.style.textShadow = `0 0 ${14 * typeGlow}px rgba(246, 214, 120, ${0.9 * typeGlow})`;
        node.style.opacity = String(1 - 0.72 * fade);
      }

      el.beam.style.top = `${lerp(30, 100, translate)}%`;
      el.beam.style.opacity = String(Math.sin(Math.PI * translate));

      el.output.textContent = conjure(OUTPUT, ramp(p, 0.8, 0.87));

      el.finale.style.opacity = String(finale);
      el.finale.style.transform = `translateY(${20 * (1 - finale)}px)`;
      el.caption1.style.opacity = String(ramp(p, 0.34, 0.4) * (1 - ramp(p, 0.54, 0.58)));
      el.caption2.style.opacity = String(ramp(p, 0.6, 0.65) * (1 - ramp(p, 0.84, 0.88)));
    };

    return trackSection(scene, render);
  }, []);

  return (
    <section ref={sceneRef} className={t.scene} aria-labelledby="tongues-title">
      <div className={t.stage}>
        <div className={t.title} data-part="title">
          <p className={t.eyebrow}>Chapter III</p>
          <h2 id="tongues-title">The Ancient Tongues</h2>
        </div>

        <div className={t.column}>
          <div className={t.tabletShadow}>
            <div className={t.tablet} data-part="tablet">
              <div className={t.register}>
                <p className={t.label}>Lingua Runica</p>
                <pre className={t.runes} aria-hidden="true">
                  {RUNE_LINES.map((_, i) => (
                    <span key={i} data-rune-line />
                  ))}
                </pre>
              </div>

              <div className={t.register}>
                <p className={t.label}>Lingua Typica · TypeScript</p>
                <pre className={t.code}>
                  {TS_LINES.map((line, i) => (
                    <span key={i} className={t.line}>
                      {line.map((seg, j) => (
                        <span key={j} data-ts data-type={seg.type || undefined} className={seg.type ? t.type : undefined} />
                      ))}
                    </span>
                  ))}
                </pre>
              </div>

              <div className={t.register}>
                <p className={t.label}>Lingua Vulgaris · JavaScript</p>
                <pre className={t.code}>
                  {JS_LINES.map((_, i) => (
                    <span key={i} className={t.line}>
                      <span data-js />
                      {i === JS_LINES.length - 1 && <span className={t.output} data-part="output" />}
                    </span>
                  ))}
                </pre>
              </div>

              <div className={t.beam} data-part="beam" aria-hidden="true" />
            </div>
          </div>

          <div className={t.finale} data-part="finale">
            <p>No build step. No config. Just the spell.</p>
            <ul>
              <li>TypeScript &amp; JavaScript</li>
              <li>IntelliSense</li>
              <li>Runs as you type</li>
            </ul>
          </div>
        </div>

        <p className={t.caption} data-part="caption-1">Write in TypeScript, the tongue of types.</p>
        <p className={t.caption} data-part="caption-2">WizardJS translates it the moment you cast it.</p>
      </div>
    </section>
  );
}
