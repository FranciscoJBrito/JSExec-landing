"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import Lenis from "lenis";
import "lenis/dist/lenis.css";
import s from "./grimoire.module.css";
import { CoverSigil, Corner, HatMark, StarChart } from "./engravings";
import { SPELL, highlight, toRoman } from "./spell";
import { DownloadMenu } from "./DownloadMenu";
import { CircleScene } from "./CircleScene";
import { clamp01, inOut, lerp, prefersReducedMotion, ramp } from "./motion";

const REPO_URL = "https://github.com/FranciscoJBrito/WizardJS";
const RUNES = "ᚠᚢᚦᚨᚱᚲᚷᚹᚺᚾᛁᛃᛇᛈᛉᛊᛏᛒᛖᛗᛚᛜᛞᛟ";


// Where each line starts and ends within the whole snippet, as a 0..1 fraction of its characters
const TOTAL_CHARS = SPELL.reduce((sum, line) => sum + line.code.length + 1, 0);
const LINE_SPANS = SPELL.reduce<{ start: number; end: number }[]>((spans, line) => {
  const start = spans.length ? spans[spans.length - 1].end : 0;
  spans.push({ start, end: start + (line.code.length + 1) / TOTAL_CHARS });
  return spans;
}, []);

/** Reveals an output: unresolved characters show as shifting runes. */
function conjure(text: string, q: number): string {
  if (q <= 0) return "";
  if (q >= 1) return text;
  const resolved = Math.floor(q * text.length);
  const tick = Math.floor(q * 30);
  return [...text].map((ch, i) => (i < resolved || ch === " " ? ch : RUNES[(i * 7 + tick) % RUNES.length])).join("");
}

export default function Grimoire() {
  const sceneRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const embersRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const scene = sceneRef.current!;
    const stage = stageRef.current!;
    const q = <T extends HTMLElement>(sel: string) => stage.querySelector<T>(sel)!;
    const qa = <T extends HTMLElement>(sel: string) => [...stage.querySelectorAll<T>(sel)];

    const el = {
      chart: q(`.${s.starChart}`),
      hero: q('[data-part="hero"]'),
      hint: q('[data-part="hint"]'),
      book: q('[data-part="book"]'),
      cover: q('[data-part="cover"]'),
      glow: q('[data-part="glow"]'),
      shadow: q('[data-part="shadow"]'),
      burst: q('[data-part="burst"]'),
      pageStack: q('[data-part="page-stack"]'),
      inkLayers: qa('[data-part="ink"]'),
      editorLayers: qa('[data-part="editor"]'),
      caption1: q('[data-part="caption-1"]'),
      caption2: q('[data-part="caption-2"]'),
      codeLines: qa('[data-part="ink"] [data-code]'),
      outputs: qa('[data-part="ink"] [data-output]'),
    };

    const reduced = prefersReducedMotion();
    let vertical = false;
    let vh = window.innerHeight;
    let lastShown = -1;

    const layout = () => {
      const vw = window.innerWidth;
      vh = window.innerHeight;
      vertical = vw < 760 || vw / vh < 0.9;
      const width = vertical ? Math.min(vw * 0.92, (vh * 0.78) / 1.48, 520) : Math.min(vw * 0.9, (vh * 0.74) / 0.66, 1180);
      stage.dataset.mode = vertical ? "vertical" : "horizontal";
      stage.style.setProperty("--W", `${width}px`);
    };

    const render = (p: number) => {
      if (reduced) p = p < 0.2 ? 0 : p < 0.7 ? 0.86 : 1;

      const rise = inOut(ramp(p, 0, 0.2));
      const open = inOut(ramp(p, 0.17, 0.42));
      const zoom = inOut(ramp(p, 0.38, 0.52));
      const write = ramp(p, 0.5, 0.84);
      const transmute = inOut(ramp(p, 0.87, 0.98));

      el.chart.style.transform = `translate(-50%, -50%) rotate(${p * 40}deg) scale(${1 + p * 0.25})`;
      el.chart.style.opacity = String(0.9 - zoom * 0.45);

      el.hero.style.opacity = String(1 - ramp(p, 0, 0.12));
      el.hero.style.transform = `translateY(${-90 * rise}px)`;
      el.hero.style.pointerEvents = p > 0.06 ? "none" : "auto";
      el.hint.style.opacity = String(1 - ramp(p, 0, 0.04));

      const y = lerp(vh * (vertical ? 0.4 : 0.5), 0, rise);
      const scale = lerp(vertical ? 0.7 : 0.52, 0.82, rise) + (1 - 0.82) * zoom;
      const tilt = lerp(30, 0, rise);
      const shift = lerp(-25, 0, open);
      const slide = vertical ? `translateY(${shift}%)` : `translateX(${shift}%)`;
      el.book.style.transform = `translateY(${y}px) scale(${scale}) rotateX(${tilt}deg) ${slide}`;
      el.cover.style.transform = `translateZ(1px) ${vertical ? `rotateX(${180 * open}deg)` : `rotateY(${-180 * open}deg)`}`;

      const flash = Math.sin(Math.PI * open);
      el.glow.style.opacity = String(0.25 + 0.45 * rise + 0.5 * flash - 0.35 * transmute);
      el.glow.style.transform = `translate(-50%, -50%) scale(${0.8 + 0.5 * open})`;
      el.burst.style.opacity = String(flash);
      el.shadow.style.opacity = String(0.3 + 0.5 * rise);
      el.pageStack.style.opacity = String(1 - transmute);

      el.caption1.style.opacity = String(ramp(p, 0.48, 0.55) * (1 - ramp(p, 0.84, 0.88)));
      el.caption2.style.opacity = String(ramp(p, 0.9, 0.96));

      for (const layer of el.inkLayers) layer.style.opacity = String(1 - transmute);
      for (const layer of el.editorLayers) layer.style.opacity = String(transmute);

      const shown = Math.floor(write * TOTAL_CHARS);
      if (shown !== lastShown) {
        lastShown = shown;
        let offset = 0;
        el.codeLines.forEach((node, i) => {
          const code = SPELL[i].code;
          const visible = Math.max(0, Math.min(code.length, shown - offset));
          node.textContent = code.slice(0, visible);
          const active = shown >= offset && shown < offset + code.length + 1 && write < 1;
          node.parentElement!.toggleAttribute("data-active", active);
          offset += code.length + 1;
        });
      }
      for (const node of el.outputs) {
        const i = Number(node.dataset.output);
        const span = LINE_SPANS[i];
        node.textContent = conjure(SPELL[i].output!, ramp(write, span.end, span.end + 0.1));
      }
    };

    layout();
    const progress = () => {
      const rect = scene.getBoundingClientRect();
      return clamp01(-rect.top / (rect.height - vh));
    };
    render(progress());

    // Smooth scroll for the whole page; it runs first on each frame so every scene reads the same position
    const lenis = reduced ? null : new Lenis({ lerp: 0.085 });
    const scrollTick = (time: number) => lenis?.raf(time * 1000);
    const tick = () => render(progress());
    gsap.ticker.add(scrollTick, false, true);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);

    const onResize = () => {
      layout();
      lastShown = -1;
    };
    window.addEventListener("resize", onResize);

    const stopEmbers = reduced ? () => {} : startEmbers(embersRef.current!);

    return () => {
      gsap.ticker.remove(scrollTick);
      gsap.ticker.remove(tick);
      window.removeEventListener("resize", onResize);
      lenis?.destroy();
      stopEmbers();
    };
  }, []);

  return (
    <div className={s.root}>
      <header className={s.nav}>
        <a className={s.brand} href="#top">
          <HatMark className={s.brandMark} />
          <span>WizardJS</span>
        </a>
        <nav className={s.navLinks}>
          <a href={REPO_URL} target="_blank" rel="noopener noreferrer">GitHub</a>
          <DownloadMenu variant="nav" />
        </nav>
      </header>

      <section id="top" ref={sceneRef} className={s.scene}>
        <div ref={stageRef} className={s.stage} data-mode="horizontal">
          <StarChart />
          <canvas ref={embersRef} className={s.embers} aria-hidden="true" />
          <div className={s.glow} data-part="glow" aria-hidden="true" />

          <div className={s.hero} data-part="hero">
            <p className={s.eyebrow}>✦ The open-source JavaScript &amp; TypeScript playground ✦</p>
            <h1 className={s.title}>
              <span>Write the <em>Spell</em>,</span>
              <span>watch the <em>Magic</em></span>
            </h1>
            <p className={s.lede}>
              WizardJS runs your code the moment you write it: offline, free, and right on your desktop.
              A grimoire for macOS, Windows &amp; Linux.
            </p>
            <div className={s.ctas}>
              <DownloadMenu variant="hero" />
            </div>
          </div>

          <div className={s.bookSpace}>
            <div className={s.shadow} data-part="shadow" aria-hidden="true" />
            <div className={s.book} data-part="book">
              <div className={`${s.slot} ${s.slotB} ${s.pageStack}`} data-part="page-stack" aria-hidden="true" />
              <div className={`${s.slot} ${s.slotB} ${s.page}`}>
                <div className={s.burst} data-part="burst" aria-hidden="true" />
                <div className={`${s.pageLayer} ${s.parchment} ${s.ink} ${s.inkOutput}`} data-part="ink">
                  <p className={s.pageHeader}>Effectus</p>
                  <ol className={s.lines}>
                    {SPELL.map((line, i) => (
                      <li key={i} className={s.outputLine} data-kind={line.kind}>
                        {line.output && <span data-output={i} />}
                      </li>
                    ))}
                  </ol>
                  <CoverSigil className={s.inkSeal} />
                  <p className={s.folio}>ii</p>
                </div>
                <div className={`${s.pageLayer} ${s.editorPage}`} data-part="editor">
                  <p className={s.editorBar}>Output</p>
                  <ol className={s.lines}>
                    {SPELL.map((line, i) => (
                      <li key={i} className={s.outputLine} data-kind={line.kind}>
                        {line.output && <span>{line.kind === "log" ? line.output : `→ ${line.output}`}</span>}
                      </li>
                    ))}
                  </ol>
                </div>
              </div>

              <div className={`${s.slot} ${s.slotB} ${s.cover}`} data-part="cover">
                <div className={`${s.face} ${s.coverFront}`}>
                  <Corner className={s.cornerTL} />
                  <Corner className={s.cornerTR} />
                  <Corner className={s.cornerBL} />
                  <Corner className={s.cornerBR} />
                  <CoverSigil />
                  <p className={s.coverTitle}>WizardJS</p>
                  <p className={s.coverSubtitle}>Liber Incantationum</p>
                </div>
                <div className={`${s.face} ${s.coverBack} ${s.page}`}>
                  <div className={`${s.pageLayer} ${s.parchment} ${s.ink}`} data-part="ink">
                    <p className={s.pageHeader}>Liber I · spell.ts</p>
                    <ol className={s.lines}>
                      {SPELL.map((line, i) => (
                        <li key={i} className={s.codeLine}>
                          <span className={s.numeral}>{toRoman(i + 1)}</span>
                          <span className={s.codeText} data-code />
                        </li>
                      ))}
                    </ol>
                    <CoverSigil className={s.inkSeal} />
                    <p className={s.folio}>i</p>
                  </div>
                  <div className={`${s.pageLayer} ${s.editorPage}`} data-part="editor">
                    <p className={s.editorBar}>
                      <span className={s.dots} aria-hidden="true"><i /><i /><i /></span>
                      ✦ spell.ts
                    </p>
                    <ol className={s.lines}>
                      {SPELL.map((line, i) => (
                        <li key={i} className={s.codeLine}>
                          <span className={s.numeral}>{i + 1}</span>
                          <span>
                            {highlight(line.code).map((t, j) => (
                              <span key={j} data-token={t.type}>{t.text}</span>
                            ))}
                          </span>
                        </li>
                      ))}
                    </ol>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <p className={s.caption} data-part="caption-1">Every line answers the moment you write it.</p>
          <p className={s.caption} data-part="caption-2">From grimoire to playground. This is WizardJS.</p>
          <p className={s.hint} data-part="hint">Scroll to open the grimoire</p>
        </div>
      </section>

      <CircleScene />

      <section className={s.after}>
        <p className={s.eyebrow}>Chapter III</p>
        <h2>The ancient tongues</h2>
        <p>Prototype ends here. Next scenes: TypeScript, offline, three realms, open source.</p>
      </section>
    </div>
  );
}

/** Golden embers drifting up behind the book. */
function startEmbers(canvas: HTMLCanvasElement): () => void {
  const ctx = canvas.getContext("2d")!;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  let width = 0;
  let height = 0;
  const resize = () => {
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  resize();

  const embers = Array.from({ length: 70 }, () => ({
    x: Math.random(),
    y: Math.random(),
    r: 0.4 + Math.random() * 1.6,
    speed: 0.00015 + Math.random() * 0.0005,
    sway: Math.random() * Math.PI * 2,
    glow: Math.random(),
  }));

  let frame = 0;
  const draw = (t: number) => {
    ctx.clearRect(0, 0, width, height);
    for (const e of embers) {
      e.y -= e.speed;
      if (e.y < -0.02) {
        e.y = 1.02;
        e.x = Math.random();
      }
      const x = (e.x + Math.sin(t / 2400 + e.sway) * 0.01) * width;
      const alpha = 0.25 + 0.55 * Math.abs(Math.sin(t / 900 + e.glow * 6));
      ctx.beginPath();
      ctx.fillStyle = `rgba(246, 214, 120, ${alpha * (1 - e.y * 0.4)})`;
      ctx.shadowColor = "rgba(246, 200, 90, 0.9)";
      ctx.shadowBlur = 8;
      ctx.arc(x, e.y * height, e.r, 0, Math.PI * 2);
      ctx.fill();
    }
    frame = requestAnimationFrame(draw);
  };
  frame = requestAnimationFrame(draw);
  window.addEventListener("resize", resize);
  return () => {
    cancelAnimationFrame(frame);
    window.removeEventListener("resize", resize);
  };
}
