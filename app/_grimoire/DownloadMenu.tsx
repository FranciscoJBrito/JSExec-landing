"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { LinuxIcon } from "@/assets/icons";
import s from "./grimoire.module.css";
import { sparklePath } from "./engravings";

const REPO = "FranciscoJBrito/WizardJS";
const RELEASES_URL = `https://github.com/${REPO}/releases`;
const LATEST_URL = `${RELEASES_URL}/latest`;

export type OS = "windows" | "macos" | "linux";

type Edition = {
  id: string;
  os: OS;
  name: string;
  detail: string;
  /** Matches the asset name in the GitHub release */
  asset: RegExp;
  /** Used until the release is fetched, or if fetching fails */
  fallbackUrl: string;
};

const EDITIONS: Edition[] = [
  { id: "win", os: "windows", name: "Windows", detail: "Windows 10 / 11 · 64-bit", asset: /\.exe$/i, fallbackUrl: LATEST_URL },
  { id: "mac-arm", os: "macos", name: "macOS", detail: "Apple Silicon · M1 and later", asset: /AppleSilicon\.zip$/i, fallbackUrl: `${LATEST_URL}/download/WizardJS-macOS-AppleSilicon.zip` },
  { id: "mac-intel", os: "macos", name: "macOS", detail: "Intel · x64", asset: /Intel\.zip$/i, fallbackUrl: `${LATEST_URL}/download/WizardJS-macOS-Intel.zip` },
  { id: "deb", os: "linux", name: "Linux", detail: "Debian / Ubuntu · .deb", asset: /\.deb$/i, fallbackUrl: LATEST_URL },
  { id: "rpm", os: "linux", name: "Linux", detail: "Fedora / RHEL · .rpm", asset: /\.rpm$/i, fallbackUrl: LATEST_URL },
];

const REALM_NAMES: Record<OS, string> = { windows: "Windows", macos: "macOS", linux: "Linux" };

type Release = { version: string | null; urls: Record<string, string> };

let releaseRequest: Promise<Release> | null = null;

/** Fetches the latest release once per page, shared by every menu instance. */
function fetchLatestRelease(): Promise<Release> {
  releaseRequest ??= fetch(`https://api.github.com/repos/${REPO}/releases/latest`)
    .then((res) => (res.ok ? res.json() : Promise.reject(res.status)))
    .then((data: { tag_name: string; assets: { name: string; browser_download_url: string }[] }) => {
      const urls: Record<string, string> = {};
      for (const edition of EDITIONS) {
        const asset = data.assets.find((a) => edition.asset.test(a.name));
        if (asset) urls[edition.id] = asset.browser_download_url;
      }
      return { version: data.tag_name, urls };
    })
    .catch(() => ({ version: null, urls: {} }));
  return releaseRequest;
}

function detectOS(): OS | null {
  const ua = navigator.userAgent.toLowerCase();
  if (/iphone|ipad|android/.test(ua)) return null;
  if (ua.includes("win")) return "windows";
  if (ua.includes("mac")) return "macos";
  if (ua.includes("linux")) return "linux";
  return null;
}

/** Monochrome emblem for each realm (operating system). */
export function RealmIcon({ os }: { os: OS }) {
  if (os === "windows") {
    return (
      <svg className={s.realmIcon} viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
        <rect x="1" y="1" width="8.4" height="8.4" />
        <rect x="10.6" y="1" width="8.4" height="8.4" />
        <rect x="1" y="10.6" width="8.4" height="8.4" />
        <rect x="10.6" y="10.6" width="8.4" height="8.4" />
      </svg>
    );
  }
  if (os === "macos") {
    return (
      <svg className={s.realmIcon} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d="M12.152 6.896c-.948 0-2.415-1.078-3.96-1.04-2.04.027-3.91 1.183-4.961 3.014-2.117 3.675-.546 9.103 1.519 12.09 1.013 1.454 2.208 3.09 3.792 3.039 1.52-.065 2.09-.987 3.935-.987 1.831 0 2.35.987 3.96.948 1.637-.026 2.676-1.48 3.676-2.948 1.156-1.688 1.636-3.325 1.662-3.415-.039-.013-3.182-1.221-3.22-4.857-.026-3.04 2.48-4.494 2.597-4.559-1.429-2.09-3.623-2.324-4.39-2.376-2-.156-3.675 1.09-4.61 1.09zM15.53 3.83c.843-1.012 1.4-2.427 1.245-3.83-1.207.052-2.662.805-3.532 1.818-.78.896-1.454 2.338-1.273 3.714 1.338.104 2.715-.688 3.559-1.701" />
      </svg>
    );
  }
  return <LinuxIcon className={s.realmIconLinux} aria-hidden="true" />;
}

/**
 * Download buttons with an OS selector.
 * "hero": direct download for the detected OS plus a button for the other editions.
 * "nav": a single button that opens the selector.
 */
export function DownloadMenu({ variant }: { variant: "hero" | "nav" }) {
  const [open, setOpen] = useState(false);
  const [os, setOS] = useState<OS | null>(null);
  const [release, setRelease] = useState<Release>({ version: null, urls: {} });
  const [placement, setPlacement] = useState<"below" | "above">("below");
  const rootRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const panelId = useId();

  // Open upwards when the panel wouldn't fit below the buttons
  useLayoutEffect(() => {
    if (!open) return;
    const root = rootRef.current!.getBoundingClientRect();
    const needed = panelRef.current!.offsetHeight + 24;
    setPlacement(root.bottom + needed > window.innerHeight && root.top > needed ? "above" : "below");
  }, [open]);

  useEffect(() => {
    setOS(detectOS());
    fetchLatestRelease().then(setRelease);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onPointer = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    // The hero fades away on scroll, so its menu closes with it
    const onScroll = () => variant === "hero" && window.scrollY > 120 && setOpen(false);
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("scroll", onScroll);
    };
  }, [open, variant]);

  const urlFor = (edition: Edition) => release.urls[edition.id] ?? edition.fallbackUrl;
  const primary = os ? EDITIONS.find((e) => e.os === os)! : null;

  const toggle = (
    <button
      type="button"
      className={variant === "hero" ? s.ctaGhost : s.navCta}
      aria-expanded={open}
      aria-controls={panelId}
      onClick={() => setOpen((v) => !v)}
    >
      {variant === "hero" ? (primary ? "Other realms" : "Choose your realm") : "Download"}
      <svg className={s.chevron} data-open={open} viewBox="0 0 12 12" aria-hidden="true">
        <path d="M 2 4.5 L 6 8 L 10 4.5" fill="none" stroke="currentColor" strokeWidth={1.4} />
      </svg>
    </button>
  );

  return (
    <div ref={rootRef} className={s.downloadMenu} data-variant={variant}>
      {variant === "hero" && primary && (
        <a className={s.ctaPrimary} href={urlFor(primary)}>
          Download for {REALM_NAMES[primary.os]}
        </a>
      )}
      {toggle}

      <div ref={panelRef} id={panelId} className={s.realmPanel} data-open={open} data-placement={placement} aria-hidden={!open}>
        <div className={s.realmHeader}>
          <span>Choose your realm</span>
          {release.version && <span className={s.realmVersion}>{release.version}</span>}
        </div>
        <ul className={s.realmList}>
          {EDITIONS.map((edition) => (
            <li key={edition.id}>
              <a className={s.realm} href={urlFor(edition)} tabIndex={open ? 0 : -1} onClick={() => setOpen(false)}>
                <span className={s.realmSeal}>
                  <RealmIcon os={edition.os} />
                </span>
                <span className={s.realmText}>
                  <span className={s.realmName}>
                    {edition.name}
                    {edition.id === primary?.id && <span className={s.realmYours}>✦ your realm</span>}
                  </span>
                  <span className={s.realmDetail}>{edition.detail}</span>
                </span>
                <svg className={s.realmArrow} viewBox="0 0 20 20" aria-hidden="true">
                  <path d="M 10 3 L 10 13 M 5.5 8.5 L 10 13 L 14.5 8.5 M 4 17 L 16 17" fill="none" stroke="currentColor" strokeWidth={1.3} />
                </svg>
              </a>
            </li>
          ))}
        </ul>
        <a className={s.realmFooter} href={RELEASES_URL} target="_blank" rel="noopener noreferrer" tabIndex={open ? 0 : -1}>
          <svg viewBox="-10 -10 20 20" aria-hidden="true">
            <path d={sparklePath(0, 0, 8)} fill="currentColor" />
          </svg>
          Every edition, past and present, on GitHub
        </a>
      </div>
    </div>
  );
}
