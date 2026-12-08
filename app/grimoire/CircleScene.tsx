"use client";

import { useEffect, useRef } from "react";
import c from "./circle.module.css";
import { r2, seeded, sparklePath } from "./engravings";
import { inOut, lerp, prefersReducedMotion, ramp, trackSection } from "./motion";

const LOOP = ["let power = 0", "while (true) {", "  power++", "}"];
const LOOP_CHARS = LOOP.reduce((sum, line) => sum + line.length + 1, 0);

const WARD_WORDS = "✦ SANDBOX ✦ TIMEOUT ✦ LOOP GUARD ✦ ISOLATE ✦ ABORT ✦ CONTAIN ✦ SANDBOX ✦ TIMEOUT ✦ LOOP GUARD ✦ ISOLATE ✦ ABORT ✦ CONTAIN ";

const NODES = Array.from({ length: 7 }, (_, i) => {
  const a = -Math.PI / 2 + (i / 7) * Math.PI * 2;
  return { x: r2(Math.cos(a) * 228), y: r2(Math.sin(a) * 228) };
});

// Seven-pointed star: each vertex joins the one three steps ahead
const HEPTAGRAM = `M ${NODES.map((_, i) => NODES[(i * 3) % 7]).map((n) => `${n.x} ${n.y}`).join(" L ")} Z`;

const TENDRILS = (() => {
  const rand = seeded(42);
  return Array.from({ length: 14 }, (_, i) => {
    const a = (i / 14) * Math.PI * 2 + (rand() - 0.5) * 0.3;
    const points = Array.from({ length: 9 }, (_, k) => {
      const r = 62 + ((236 - 62) * k) / 8;
      const jitter = k === 0 || k === 8 ? 0 : (rand() - 0.5) * 28;
      return { x: r2(Math.cos(a) * r - Math.sin(a) * jitter), y: r2(Math.sin(a) * r + Math.cos(a) * jitter) };
    });
    return { d: `M ${points.map((p) => `${p.x} ${p.y}`).join(" L ")}`, tip: points[8], delay: ((i * 5) % 14) / 14 };
  });
})();

const GOLD: [number, number, number] = [217, 178, 95];
const EMBER: [number, number, number] = [255, 112, 58];
const mix = (a: number[], b: number[], t: number) => `rgb(${a.map((v, i) => Math.round(lerp(v, b[i], t))).join(", ")})`;

/** Chapter II: an infinite loop tries to break out and the sandbox binds it. */
export function CircleScene() {
  const sceneRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const scene = sceneRef.current!;
    const q = <T extends Element>(sel: string) => scene.querySelector<T>(sel)!;
    const qa = <T extends Element>(sel: string) => [...scene.querySelectorAll<T>(sel)];

    const el = {
      title: q<HTMLElement>('[data-part="title"]'),
      wrap: q<HTMLElement>('[data-part="wrap"]'),
      svg: q<SVGSVGElement>('[data-part="svg"]'),
      drawn: qa<SVGElement>("[data-draw]"),
      ticks: q<SVGElement>('[data-part="ticks"]'),
      wardText: q<SVGElement>('[data-part="ward-text"]'),
      barrier: q<SVGElement>('[data-part="barrier"]'),
      tendrils: qa<SVGElement>("[data-tendril]"),
      sparks: qa<SVGElement>("[data-spark]"),
      nodes: qa<SVGElement>("[data-node]"),
      bindRing: q<SVGElement>('[data-part="bind-ring"]'),
      bindRunes: q<SVGElement>('[data-part="bind-runes"]'),
      spell: q<HTMLElement>('[data-part="spell"]'),
      code: qa<HTMLElement>("[data-code]"),
      counter: q<HTMLElement>('[data-part="counter"]'),
      heat: q<HTMLElement>('[data-part="heat"]'),
      flash: q<HTMLElement>('[data-part="flash"]'),
      error: q<HTMLElement>('[data-part="error"]'),
      caption1: q<HTMLElement>('[data-part="caption-1"]'),
      caption2: q<HTMLElement>('[data-part="caption-2"]'),
    };

    const reduced = prefersReducedMotion();
    let lastShown = -1;

    const render = (p: number) => {
      if (reduced) p = p < 0.4 ? 0.43 : 1;

      const draw = ramp(p, 0, 0.26);
      const write = ramp(p, 0.3, 0.42);
      const run = ramp(p, 0.44, 0.68);
      const bind = inOut(ramp(p, 0.66, 0.78));
      const flash = Math.sin(Math.PI * ramp(p, 0.73, 0.83));
      const errorIn = inOut(ramp(p, 0.8, 0.88));
      const wild = run * (1 - bind);
      const now = performance.now();

      el.title.style.opacity = String(1 - ramp(p, 0.24, 0.31));
      el.title.style.transform = `translateY(${-30 * ramp(p, 0.24, 0.31)}px)`;

      el.drawn.forEach((node, i) => {
        const start = (i / el.drawn.length) * 0.4;
        node.style.strokeDashoffset = String(1 - inOut(ramp(draw, start, start + 0.6)));
      });
      el.ticks.style.opacity = String(draw);
      el.wardText.style.opacity = String(ramp(draw, 0.5, 1));

      // The loop runs wild: tendrils reach for the barrier
      let hits = 0;
      el.tendrils.forEach((node, i) => {
        const reach = ramp(run, TENDRILS[i].delay * 0.55, TENDRILS[i].delay * 0.55 + 0.35);
        const length = reach * (1 - bind);
        node.style.strokeDashoffset = String(1 - length);
        node.style.opacity = String(length > 0 ? 0.55 + 0.45 * Math.sin(now / 60 + i * 1.7) : 0);
        const hit = reach >= 1 ? 1 - bind : 0;
        hits += hit;
        el.sparks[i].style.opacity = String(hit * (0.5 + 0.5 * Math.sin(now / 45 + i * 2.3)));
      });
      const heat = Math.min(1, hits / 6);

      el.barrier.style.stroke = mix(GOLD, EMBER, heat);
      el.svg.style.filter = `drop-shadow(0 0 ${4 + 18 * heat + 26 * flash}px rgba(${heat > flash ? "255, 120, 50" : "246, 214, 120"}, ${0.25 + 0.5 * Math.max(heat, flash)}))`;

      const shake = 5 * wild * heat;
      const sx = Math.sin(now / 23) * shake;
      const sy = Math.cos(now / 31) * shake;
      el.wrap.style.transform = `translate(calc(-50% + ${sx}px), calc(-50% + ${sy}px))`;
      el.wrap.style.opacity = String(1 - 0.55 * errorIn);

      // The circle seals, node by node
      el.nodes.forEach((node, i) => {
        const lit = ramp(bind, (i / 7) * 0.7, (i / 7) * 0.7 + 0.3);
        node.style.opacity = String(draw * (0.35 + 0.65 * lit));
        node.style.setProperty("--lit", String(lit));
      });
      el.bindRing.style.strokeDashoffset = String(1 - bind);
      el.bindRunes.style.opacity = String(bind);
      el.bindRunes.style.transform = `rotate(${bind * 140}deg)`;

      el.heat.style.opacity = String(0.6 * heat);
      el.flash.style.opacity = String(flash);

      const shown = Math.floor(write * LOOP_CHARS);
      if (shown !== lastShown) {
        lastShown = shown;
        let offset = 0;
        el.code.forEach((node, i) => {
          node.textContent = LOOP[i].slice(0, Math.max(0, shown - offset));
          offset += LOOP[i].length + 1;
        });
      }
      el.spell.style.opacity = String(ramp(p, 0.28, 0.32));
      el.spell.style.color = bind > 0 ? mix([255, 190, 120], [138, 128, 112], bind) : mix([239, 228, 204], [255, 190, 120], wild);
      el.spell.style.textShadow = `0 0 ${18 * wild}px rgba(255, 120, 50, ${0.8 * wild})`;

      const power = run > 0 ? Math.floor(10 ** (run * 7.3)) : 0;
      el.counter.textContent = `power = ${power.toLocaleString("en-US")}${bind > 0.5 ? "  ✦ halted" : ""}`;
      el.counter.style.opacity = String(ramp(run, 0, 0.05));

      el.error.style.opacity = String(errorIn);
      el.error.style.transform = `translate(-50%, ${24 * (1 - errorIn)}px)`;
      el.caption1.style.opacity = String(ramp(p, 0.44, 0.5) * (1 - ramp(p, 0.68, 0.72)));
      el.caption2.style.opacity = String(ramp(p, 0.88, 0.93));
    };

    return trackSection(scene, render);
  }, []);

  return (
    <section ref={sceneRef} className={c.scene} aria-labelledby="circle-title">
      <div className={c.stage}>
        <div className={c.heat} data-part="heat" aria-hidden="true" />
        <div className={c.flash} data-part="flash" aria-hidden="true" />

        <div className={c.wrap} data-part="wrap">
          <svg className={c.circle} data-part="svg" viewBox="-300 -300 600 600" aria-hidden="true">
            <defs>
              <path id="ward-ring" d="M 0 -257 A 257 257 0 1 1 -0.01 -257" />
              <path id="bind-ring-path" d="M 0 -142 A 142 142 0 1 1 -0.01 -142" />
            </defs>
            <g fill="none" stroke="currentColor">
              <circle data-draw pathLength={1} r={284} strokeWidth={1} />
              <circle data-draw pathLength={1} r={276} strokeWidth={0.5} />
              <circle data-draw pathLength={1} data-part="barrier" r={240} strokeWidth={1.6} />
              <path data-draw pathLength={1} d={HEPTAGRAM} strokeWidth={0.8} strokeOpacity={0.75} />
              <circle data-draw pathLength={1} r={228} strokeWidth={0.5} strokeOpacity={0.5} />
              <g data-part="ticks" strokeWidth={0.6}>
                {Array.from({ length: 96 }, (_, i) => {
                  const a = (i / 96) * Math.PI * 2;
                  const inner = i % 8 === 0 ? 266 : 271;
                  return <line key={i} x1={r2(Math.cos(a) * inner)} y1={r2(Math.sin(a) * inner)} x2={r2(Math.cos(a) * 276)} y2={r2(Math.sin(a) * 276)} />;
                })}
              </g>
            </g>
            <text className={c.wardText} data-part="ward-text" fill="currentColor">
              <textPath href="#ward-ring" textLength={1600}>{WARD_WORDS}</textPath>
            </text>

            <g className={c.tendrils}>
              {TENDRILS.map((t, i) => (
                <g key={i}>
                  <path data-tendril d={t.d} pathLength={1} />
                  <path data-spark d={sparklePath(t.tip.x, t.tip.y, 9)} className={c.spark} />
                </g>
              ))}
            </g>

            {NODES.map((n, i) => (
              <g key={i} data-node className={c.node}>
                <circle cx={n.x} cy={n.y} r={13} />
                <path d={sparklePath(n.x, n.y, 8)} />
              </g>
            ))}

            <circle className={c.bindRing} data-part="bind-ring" r={122} pathLength={1} />
            <g className={c.bindRunes} data-part="bind-runes">
              <text fill="currentColor">
                <textPath href="#bind-ring-path" textLength={880}>ᛒ ᛁ ᚾ ᛞ ✦ ᚺ ᚨ ᛚ ᛏ ✦ ᛒ ᛁ ᚾ ᛞ ✦ ᚺ ᚨ ᛚ ᛏ ✦ ᛒ ᛁ ᚾ ᛞ ✦ ᚺ ᚨ ᛚ ᛏ ✦</textPath>
              </text>
            </g>
          </svg>

          <div className={c.spell} data-part="spell">
            <pre>
              {LOOP.map((_, i) => (
                <span key={i} data-code />
              ))}
            </pre>
            <p className={c.counter} data-part="counter">power = 0</p>
          </div>
        </div>

        <div className={c.title} data-part="title">
          <p className={c.eyebrow}>Chapter II</p>
          <h2 id="circle-title">The Circle of Protection</h2>
        </div>

        <div className={c.error} data-part="error" role="presentation">
          <p className={c.errorMessage}>
            <span aria-hidden="true">✕</span> Error: Infinite loop detected - execution stopped for security
          </p>
          <pre className={c.frame}>
            {"  1 | let power = 0\n"}
            <b>{"> 2 | while (true) {\n"}</b>
            {"    | ^\n"}
            {"  3 |   power++"}
          </pre>
          <ul className={c.wards}>
            <li>Sandboxed execution</li>
            <li>Loop guards</li>
            <li>Execution timeouts</li>
          </ul>
        </div>

        <p className={c.caption} data-part="caption-1">Every spell is cast inside a sandbox.</p>
        <p className={c.caption} data-part="caption-2">Runaway loops are bound before they burn your machine.</p>
      </div>
    </section>
  );
}
