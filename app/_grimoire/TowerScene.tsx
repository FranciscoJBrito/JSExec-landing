"use client";

import { useEffect, useRef } from "react";
import w from "./tower.module.css";
import { r2, seeded, sparklePath } from "./engravings";
import { conjure, inOut, lerp, prefersReducedMotion, ramp, trackSection } from "./motion";

const ORIGIN = { x: 400, y: 150 };

/** The outside world the tower doesn't need. */
const REALMS = [
  { label: "CLOUD", x: 96, y: 96 },
  { label: "LOGIN", x: 228, y: 40 },
  { label: "SYNC", x: 590, y: 44 },
  { label: "SERVER", x: 716, y: 150 },
  { label: "ACCOUNT", x: 70, y: 268 },
];

/** Each thread is split at a sagging midpoint so it can snap in two. */
const THREADS = REALMS.map((realm, i) => {
  const mx = r2(lerp(ORIGIN.x, realm.x, 0.5));
  const my = r2(lerp(ORIGIN.y, realm.y, 0.5) + 26 + (i % 2) * 10);
  return {
    ...realm,
    mid: { x: mx, y: my },
    near: `M ${ORIGIN.x} ${ORIGIN.y} Q ${r2(lerp(ORIGIN.x, mx, 0.5))} ${r2(lerp(ORIGIN.y, my, 0.5) + 14)} ${mx} ${my}`,
    far: `M ${mx} ${my} Q ${r2(lerp(mx, realm.x, 0.5))} ${r2(lerp(my, realm.y, 0.5) + 14)} ${realm.x} ${realm.y}`,
  };
});

const STARS = (() => {
  const rand = seeded(1789);
  return Array.from({ length: 46 }, () => ({ x: r2(rand() * 800), y: r2(rand() * 330), r: r2(0.5 + rand() * 1.1) }));
})();

const SPELL = ['const potion = ["moon", "dew"]', '  .join(" + ")'];
const OUTPUT = "'moon + dew'";

/** Chapter IV: WizardJS runs with no connection to the outside world. */
export function TowerScene() {
  const sceneRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const scene = sceneRef.current!;
    const q = <T extends Element>(sel: string) => scene.querySelector<T>(sel)!;
    const qa = <T extends Element>(sel: string) => [...scene.querySelectorAll<T>(sel)];

    const el = {
      title: q<HTMLElement>('[data-part="title"]'),
      scape: q<HTMLElement>('[data-part="scape"]'),
      land: qa<SVGPathElement>("[data-land]"),
      stars: q<SVGGElement>('[data-part="stars"]'),
      near: qa<SVGPathElement>("[data-near]"),
      far: qa<SVGPathElement>("[data-far]"),
      realms: qa<SVGGElement>("[data-realm]"),
      sparks: qa<SVGPathElement>("[data-spark]"),
      ward: qa<SVGPathElement>("[data-ward]"),
      window: q<SVGPathElement>('[data-part="window"]'),
      halo: q<SVGCircleElement>('[data-part="halo"]'),
      card: q<HTMLElement>('[data-part="card"]'),
      code: qa<HTMLElement>("[data-code]"),
      output: q<HTMLElement>('[data-part="output"]'),
      finale: q<HTMLElement>('[data-part="finale"]'),
      caption1: q<HTMLElement>('[data-part="caption-1"]'),
      caption2: q<HTMLElement>('[data-part="caption-2"]'),
    };
    const spellChars = SPELL.join("").length;
    const reduced = prefersReducedMotion();

    const render = (p: number) => {
      // Still frames: every thread reaching out, then the finished tower
      if (reduced) p = p < 0.4 ? 0.44 : 1;

      const titleOut = ramp(p, 0.14, 0.22);
      el.title.style.opacity = String(1 - titleOut);
      el.title.style.transform = `translateY(${-30 * titleOut}px)`;

      const land = inOut(ramp(p, 0.1, 0.3));
      el.scape.style.opacity = String(ramp(p, 0.08, 0.14));
      el.land.forEach((path, i) => {
        path.style.strokeDashoffset = String(1 - ramp(land, i * 0.06, 0.5 + i * 0.06));
      });
      el.stars.style.opacity = String(0.8 * land);

      // Threads reach out to the world, then snap one after another
      THREADS.forEach((_, i) => {
        const reach = inOut(ramp(p, 0.26 + i * 0.02, 0.36 + i * 0.02));
        const snap = inOut(ramp(p, 0.44 + i * 0.022, 0.52 + i * 0.022));
        const near = el.near[i];
        const far = el.far[i];
        near.style.strokeDashoffset = String(snap > 0 ? snap : 1 - ramp(reach, 0, 0.5));
        far.style.strokeDashoffset = String(snap > 0 ? -snap : 1 - ramp(reach, 0.5, 1));
        el.realms[i].style.opacity = String(ramp(reach, 0.8, 1) * (1 - 0.75 * snap));
        el.sparks[i].style.opacity = String(Math.sin(Math.PI * ramp(snap, 0, 0.6)));
      });

      const ward = inOut(ramp(p, 0.56, 0.68));
      el.ward.forEach((path, i) => {
        path.style.strokeDashoffset = String(1 - ramp(ward, i * 0.2, 0.8 + i * 0.2));
      });

      const light = ramp(p, 0.62, 0.72);
      el.window.style.fillOpacity = String(light);
      el.halo.style.opacity = String(0.85 * light);

      const card = inOut(ramp(p, 0.66, 0.74));
      el.card.style.opacity = String(card);
      el.card.style.transform = `translateY(${16 * (1 - card)}px)`;
      let shown = Math.floor(ramp(p, 0.7, 0.78) * spellChars);
      el.code.forEach((line, i) => {
        line.textContent = SPELL[i].slice(0, Math.max(0, shown));
        shown -= SPELL[i].length;
      });
      el.output.textContent = conjure(OUTPUT, ramp(p, 0.78, 0.83));

      const finale = inOut(ramp(p, 0.86, 0.93));
      el.finale.style.opacity = String(finale);
      el.finale.style.transform = `translateY(${20 * (1 - finale)}px)`;
      el.caption1.style.opacity = String(ramp(p, 0.3, 0.35) * (1 - ramp(p, 0.5, 0.54)));
      el.caption2.style.opacity = String(ramp(p, 0.58, 0.63) * (1 - ramp(p, 0.83, 0.87)));
    };

    return trackSection(scene, render);
  }, []);

  return (
    <section ref={sceneRef} className={w.scene} aria-labelledby="tower-title">
      <div className={w.stage}>
        <div className={w.title} data-part="title">
          <p className={w.eyebrow}>Chapter IV</p>
          <h2 id="tower-title">The Isolated Tower</h2>
        </div>

        <div className={w.column}>
          <div className={w.scape} data-part="scape">
            <svg className={w.svg} viewBox="0 0 800 520" aria-hidden="true">
              <g data-part="stars" className={w.stars}>
                {STARS.map((star, i) => (
                  <circle key={i} cx={star.x} cy={star.y} r={star.r} />
                ))}
              </g>

              <circle data-part="halo" className={w.halo} cx="400" cy="306" r="90" />

              {/* Land, moon and tower, engraved in order */}
              <g className={w.line}>
                <path data-land pathLength={1} d="M0 500 C 170 462, 300 452, 400 452 S 640 462, 800 500" />
                <path data-land pathLength={1} d="M640 92 A 34 34 0 1 0 676 150 A 27 27 0 1 1 640 92 Z" />
                <path data-land pathLength={1} d="M371 452 L377 246 M429 452 L423 246" />
                <path data-land pathLength={1} d="M366 246 H434 V226 H424 V216 H414 V226 H405 V216 H395 V226 H386 V216 H376 V226 H366 Z" />
                <path data-land pathLength={1} d="M362 226 Q 392 196 398 146 Q 404 104 432 98 Q 412 120 416 160 Q 420 200 438 226" />
                <path data-land pathLength={1} d="M376 300 H424 M374 360 H426 M373 412 H427 M392 452 V432 Q 400 420 408 432 V452" />
              </g>

              <path data-part="window" className={w.window} d="M391 324 V302 Q 400 288 409 302 V324 Z" />

              {/* Threads to the outside world */}
              <g className={w.threads}>
                {THREADS.map((thread) => (
                  <g key={thread.label}>
                    <path data-near pathLength={1} d={thread.near} />
                    <path data-far pathLength={1} d={thread.far} />
                    <path data-spark className={w.spark} d={sparklePath(thread.mid.x, thread.mid.y, 9)} />
                  </g>
                ))}
              </g>
              {THREADS.map((thread) => (
                <g key={thread.label} data-realm className={w.realm}>
                  <circle cx={thread.x} cy={thread.y} r="4" />
                  <text x={thread.x} y={thread.y - 12} textAnchor="middle">
                    {thread.label}
                  </text>
                </g>
              ))}

              {/* The ward that closes around the tower */}
              <g className={w.ward}>
                <path data-ward pathLength={1} d="M236 470 A 164 412 0 0 1 564 470" />
                <path data-ward pathLength={1} d="M252 470 A 148 392 0 0 1 548 470" />
              </g>
            </svg>

            <div className={w.card} data-part="card">
              <p className={w.status}>
                <span className={w.dot} /> No connection
              </p>
              <pre>
                {SPELL.map((_, i) => (
                  <span key={i} data-code />
                ))}
                <span className={w.output} data-part="output" />
              </pre>
            </div>
          </div>

          <div className={w.finale} data-part="finale">
            <p>Offline. Private. Yours.</p>
            <ul>
              <li>Works offline</li>
              <li>No account</li>
              <li>Code stays on your machine</li>
            </ul>
          </div>
        </div>

        <p className={w.caption} data-part="caption-1">Most tools need a road to the outside world.</p>
        <p className={w.caption} data-part="caption-2">WizardJS needs none. Your spells run on your machine.</p>
      </div>
    </section>
  );
}
