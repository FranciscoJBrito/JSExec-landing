"use client";

import { useEffect, useRef } from "react";
import r from "./realms.module.css";
import { DownloadMenu, RealmIcon, type OS } from "./DownloadMenu";
import { inOut, prefersReducedMotion, ramp, trackSection } from "./motion";

const REALMS: { os: OS; name: string; editions: string[] }[] = [
  { os: "windows", name: "Windows", editions: ["Windows 10 & 11", "Installer · .exe"] },
  { os: "macos", name: "macOS", editions: ["Apple Silicon", "& Intel"] },
  { os: "linux", name: "Linux", editions: ["Debian · .deb", "Fedora · .rpm"] },
];

/** Swallowtail banner, drawn in a 200 × 340 box. */
const BANNER = "M4 4 H196 V330 L100 282 L4 330 Z";

/** Chapter V: the same spellbook in every realm, ending with the download. */
export function RealmsScene() {
  const sceneRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const scene = sceneRef.current!;
    const q = <T extends Element>(sel: string) => scene.querySelector<T>(sel)!;
    const qa = <T extends Element>(sel: string) => [...scene.querySelectorAll<T>(sel)];

    const el = {
      title: q<HTMLElement>('[data-part="title"]'),
      hall: q<HTMLElement>('[data-part="hall"]'),
      rod: q<HTMLElement>('[data-part="rod"]'),
      banners: qa<HTMLElement>("[data-banner]"),
      contents: qa<HTMLElement>("[data-banner-content]"),
      emblems: qa<HTMLElement>("[data-emblem]"),
      claim: q<HTMLElement>('[data-part="claim"]'),
      caption1: q<HTMLElement>('[data-part="caption-1"]'),
      caption2: q<HTMLElement>('[data-part="caption-2"]'),
    };
    const reduced = prefersReducedMotion();

    const render = (p: number) => {
      if (reduced) p = p < 0.5 ? 0.6 : 1;

      const titleOut = ramp(p, 0.14, 0.22);
      el.title.style.opacity = String(1 - titleOut);
      el.title.style.transform = `translateY(${-30 * titleOut}px)`;

      const rod = inOut(ramp(p, 0.14, 0.26));
      el.rod.style.transform = `scaleX(${rod})`;
      el.rod.style.opacity = String(rod);

      el.banners.forEach((banner, i) => {
        const unfurl = inOut(ramp(p, 0.22 + i * 0.05, 0.36 + i * 0.05));
        // A little sway that settles as the banner finishes unrolling
        const sway = Math.sin(unfurl * Math.PI * 2) * (1 - unfurl) * 6 * (i - 1 || 1);
        banner.style.transform = `scaleY(${Math.max(0.001, unfurl)}) rotate(${sway}deg)`;
        banner.style.opacity = String(ramp(unfurl, 0, 0.2));
        el.contents[i].style.opacity = String(ramp(unfurl, 0.7, 1));

        const lit = ramp(p, 0.5 + i * 0.04, 0.58 + i * 0.04);
        el.emblems[i].style.setProperty("--lit", String(lit));
      });

      // The hall rises to make room for the download
      const claim = inOut(ramp(p, 0.76, 0.86));
      el.hall.style.transform = `translateY(${-6 * claim}svh) scale(${1 - 0.12 * claim})`;
      el.claim.style.opacity = String(claim);
      el.claim.style.transform = `translateY(${24 * (1 - claim)}px)`;
      el.claim.style.visibility = claim > 0.01 ? "visible" : "hidden";

      el.caption1.style.opacity = String(ramp(p, 0.3, 0.35) * (1 - ramp(p, 0.48, 0.52)));
      el.caption2.style.opacity = String(ramp(p, 0.54, 0.59) * (1 - ramp(p, 0.72, 0.76)));
    };

    return trackSection(scene, render);
  }, []);

  return (
    <section ref={sceneRef} className={r.scene} aria-labelledby="realms-title">
      <div className={r.stage}>
        <div className={r.title} data-part="title">
          <p className={r.eyebrow}>Chapter V</p>
          <h2 id="realms-title">The Three Realms</h2>
        </div>

        <div className={r.hall} data-part="hall">
          <div className={r.rod} data-part="rod" aria-hidden="true" />
          <ul className={r.banners}>
            {REALMS.map((realm) => (
              <li key={realm.os} className={r.banner} data-banner>
                <svg className={r.cloth} viewBox="0 0 200 340" preserveAspectRatio="none" aria-hidden="true">
                  <path d={BANNER} />
                  <path className={r.trim} d="M14 14 H186 V314 L100 271 L14 314 Z" />
                </svg>
                <div className={r.content} data-banner-content>
                  <span className={r.emblem} data-emblem>
                    <RealmIcon os={realm.os} />
                  </span>
                  <h3>{realm.name}</h3>
                  {realm.editions.map((edition) => (
                    <p key={edition}>{edition}</p>
                  ))}
                </div>
              </li>
            ))}
          </ul>
        </div>

        <div className={r.claim} data-part="claim">
          <p className={r.claimTitle}>Claim your grimoire</p>
          <DownloadMenu variant="hero" />
          <p className={r.claimNote}>Free and open source · MIT</p>
        </div>

        <p className={r.caption} data-part="caption-1">One spellbook, three realms.</p>
        <p className={r.caption} data-part="caption-2">Every release is forged for Windows, macOS and Linux at once.</p>
      </div>
    </section>
  );
}
