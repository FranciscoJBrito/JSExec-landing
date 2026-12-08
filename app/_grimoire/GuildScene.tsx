"use client";

import { useEffect, useRef, useState } from "react";
import g from "./guild.module.css";
import s from "./grimoire.module.css";
import { HatMark, r2, seeded } from "./engravings";
import { inOut, prefersReducedMotion, ramp, trackSection } from "./motion";

const REPO = "FranciscoJBrito/WizardJS";
const REPO_URL = `https://github.com/${REPO}`;

/** Shown until the live list arrives, or if GitHub can't be reached. */
const FALLBACK_SIGNERS = ["FranciscoJBrito", "massman07", "fipppi", "moosetraveller", "techkayacodes", "iannini25", "kragent66-glitch"];
const MAX_SIGNERS = 12;

/** Wavy outline of a wax seal, centered on 0,0. */
const SEAL_EDGE = (() => {
  const rand = seeded(311);
  const points = Array.from({ length: 28 }, (_, i) => {
    const angle = (i / 28) * Math.PI * 2;
    const radius = 46 + (i % 2 ? 3 : -1) + rand() * 2.5;
    return `${r2(Math.cos(angle) * radius)} ${r2(Math.sin(angle) * radius)}`;
  });
  return `M ${points.join(" L ")} Z`;
})();

/** Small random tilt per signature, so they look hand-signed. */
const TILTS = (() => {
  const rand = seeded(97);
  return Array.from({ length: MAX_SIGNERS }, () => r2(rand() * 6 - 3));
})();

function useSigners(): string[] {
  const [signers, setSigners] = useState(FALLBACK_SIGNERS);
  useEffect(() => {
    fetch(`https://api.github.com/repos/${REPO}/contributors?per_page=${MAX_SIGNERS}`)
      .then((res) => (res.ok ? res.json() : Promise.reject(res.status)))
      .then((data: { login: string; type: string }[]) => {
        const humans = data.filter((c) => c.type === "User").map((c) => c.login);
        if (humans.length) setSigners(humans.slice(0, MAX_SIGNERS));
      })
      .catch(() => {});
  }, []);
  return signers;
}

/** Chapter VI: open source, as a charter signed by every contributor. */
export function GuildScene() {
  const sceneRef = useRef<HTMLElement>(null);
  const signers = useSigners();

  useEffect(() => {
    const scene = sceneRef.current!;
    const q = <T extends Element>(sel: string) => scene.querySelector<T>(sel)!;
    const qa = <T extends Element>(sel: string) => [...scene.querySelectorAll<T>(sel)];

    const el = {
      title: q<HTMLElement>('[data-part="title"]'),
      hall: q<HTMLElement>('[data-part="hall"]'),
      charter: q<HTMLElement>('[data-part="charter"]'),
      signatures: qa<HTMLElement>("[data-signature]"),
      seal: q<SVGSVGElement>('[data-part="seal"]'),
      join: q<HTMLElement>('[data-part="join"]'),
      caption1: q<HTMLElement>('[data-part="caption-1"]'),
      caption2: q<HTMLElement>('[data-part="caption-2"]'),
    };
    const reduced = prefersReducedMotion();

    const render = (p: number) => {
      // Still frames: the charter fully signed, then sealed
      if (reduced) p = p < 0.4 ? 0.66 : 1;

      const titleOut = ramp(p, 0.14, 0.22);
      el.title.style.opacity = String(1 - titleOut);
      el.title.style.transform = `translateY(${-30 * titleOut}px)`;

      // The charter unrolls from the top
      const unroll = inOut(ramp(p, 0.16, 0.32));
      el.charter.style.opacity = String(ramp(unroll, 0, 0.15));
      // Unclipped once open, so the seal can overhang the edge
      el.charter.style.clipPath = unroll < 0.999 ? `inset(0 0 ${100 * (1 - unroll)}% 0)` : "none";

      // Each contributor signs in turn, left to right like a pen
      const signing = ramp(p, 0.34, 0.64);
      const count = el.signatures.length;
      el.signatures.forEach((signature, i) => {
        const ink = ramp(signing * count, i, i + 1);
        signature.style.clipPath = `inset(-20% ${100 * (1 - ink)}% -20% 0)`;
      });

      // The seal is pressed onto the parchment
      const press = ramp(p, 0.66, 0.72);
      el.seal.style.opacity = String(ramp(press, 0, 0.3));
      el.seal.style.transform = `scale(${1 + 0.8 * (1 - inOut(press))}) rotate(${-14 + 14 * press}deg)`;

      const join = inOut(ramp(p, 0.78, 0.88));
      el.hall.style.transform = `translateY(${-8 * join}svh) scale(${1 - 0.14 * join})`;
      el.join.style.opacity = String(join);
      el.join.style.transform = `translateY(${24 * (1 - join)}px)`;
      el.join.style.visibility = join > 0.01 ? "visible" : "hidden";

      el.caption1.style.opacity = String(ramp(p, 0.3, 0.35) * (1 - ramp(p, 0.5, 0.54)));
      el.caption2.style.opacity = String(ramp(p, 0.55, 0.6) * (1 - ramp(p, 0.74, 0.78)));
    };

    return trackSection(scene, render);
  }, [signers]);

  return (
    <>
      <section ref={sceneRef} className={g.scene} aria-labelledby="guild-title">
        <div className={g.stage}>
          <div className={g.title} data-part="title">
            <p className={g.eyebrow}>Chapter VI</p>
            <h2 id="guild-title">The Guild</h2>
          </div>

          <div className={g.hall} data-part="hall">
            <article className={g.charter} data-part="charter">
              <h3>The Guild Charter</h3>
              <p className={g.oath}>
                We, the undersigned, keep this grimoire open to all: free to read, free to copy, free to improve. Any wizard may add a
                spell.
              </p>
              <ul className={g.signatures}>
                {signers.map((name, i) => (
                  <li key={name} data-signature style={{ rotate: `${TILTS[i]}deg` }}>
                    <a href={`https://github.com/${name}`} target="_blank" rel="noreferrer">
                      {name}
                    </a>
                  </li>
                ))}
              </ul>
              <svg className={g.seal} data-part="seal" viewBox="-50 -50 100 100" aria-hidden="true">
                <defs>
                  <radialGradient id="guild-wax" cx="38%" cy="34%" r="70%">
                    <stop offset="0" stopColor="#c0412a" />
                    <stop offset="0.6" stopColor="#8e2a17" />
                    <stop offset="1" stopColor="#5a160b" />
                  </radialGradient>
                </defs>
                <path d={SEAL_EDGE} fill="url(#guild-wax)" />
                <circle r="34" fill="none" stroke="#5a160b" strokeWidth="2" />
                <circle r="34" fill="none" stroke="#d0583e" strokeOpacity="0.35" strokeWidth="1" transform="translate(0.8 0.8)" />
                <svg x="-24" y="-24" width="48" height="48" className={g.sealMark}>
                  <HatMark />
                </svg>
              </svg>
            </article>
          </div>

          <div className={g.join} data-part="join">
            <p className={g.joinTitle}>Join the guild</p>
            <div className={s.ctas}>
              <a className={s.ctaPrimary} href={REPO_URL} target="_blank" rel="noreferrer">
                ★ Star on GitHub
              </a>
              <a className={s.ctaGhost} href={`${REPO_URL}/blob/develop/CONTRIBUTING.md`} target="_blank" rel="noreferrer">
                Add a spell
              </a>
            </div>
          </div>

          <p className={g.caption} data-part="caption-1">WizardJS is written in the open.</p>
          <p className={g.caption} data-part="caption-2">Every spell in it was added by someone like you.</p>
        </div>
      </section>

      <footer className={g.colophon}>
        <HatMark className={g.colophonMark} />
        <p className={g.fin}>Here ends the grimoire.</p>
        <nav className={g.colophonLinks} aria-label="Project links">
          <a href={REPO_URL}>GitHub</a>
          <a href={`${REPO_URL}/releases`}>Releases</a>
          <a href={`${REPO_URL}/blob/develop/CONTRIBUTING.md`}>Contributing</a>
          <a href={`${REPO_URL}/blob/develop/LICENSE`}>MIT License</a>
        </nav>
      </footer>
    </>
  );
}
