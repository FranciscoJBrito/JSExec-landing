import s from "./grimoire.module.css";

/** Four-point sparkle with concave sides, like the ones in the WizardJS logo. */
export function sparklePath(x: number, y: number, r: number): string {
  return `M ${x} ${y - r} Q ${x} ${y} ${x + r} ${y} Q ${x} ${y} ${x} ${y + r} Q ${x} ${y} ${x - r} ${y} Q ${x} ${y} ${x} ${y - r} Z`;
}

// Rounded so server and client render identical attributes (trig results can differ in the last digits)
export const r2 = (n: number) => Math.round(n * 100) / 100;

export function seeded(seed: number) {
  return () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
}

const CONSTELLATIONS = [
  "CLOSURE", "PROMISE", "PROTOTYPE", "GENERATOR", "PROXY", "SYMBOL",
  "REDUCE", "EVENT LOOP", "MODULE", "SCOPE", "CLASS", "ITERATOR",
];

/** Celestial chart behind the scene; each constellation is named after a JavaScript concept. */
export function StarChart() {
  const rand = seeded(7);
  const groups = CONSTELLATIONS.map((name, i) => {
    const angle = (i / CONSTELLATIONS.length) * Math.PI * 2 + 0.2;
    const radius = 250 + rand() * 120;
    const cx = Math.cos(angle) * radius;
    const cy = Math.sin(angle) * radius;
    const stars = Array.from({ length: 4 + Math.floor(rand() * 3) }, () => ({
      x: r2(cx + (rand() - 0.5) * 110),
      y: r2(cy + (rand() - 0.5) * 110),
      r: r2(1 + rand() * 2.2),
    }));
    return { name, angle, stars };
  });

  return (
    <svg className={s.starChart} viewBox="-500 -500 1000 1000" aria-hidden="true">
      <g fill="none" stroke="currentColor">
        {[110, 220, 330, 462].map((r) => (
          <circle key={r} r={r} strokeOpacity={0.16} strokeWidth={0.8} />
        ))}
        <circle r={395} strokeOpacity={0.12} strokeWidth={0.6} strokeDasharray="2 6" />
        {Array.from({ length: 24 }, (_, i) => {
          const a = (i / 24) * Math.PI * 2;
          return (
            <line key={i} x1={r2(Math.cos(a) * 110)} y1={r2(Math.sin(a) * 110)} x2={r2(Math.cos(a) * 462)} y2={r2(Math.sin(a) * 462)} strokeOpacity={0.06} strokeWidth={0.6} />
          );
        })}
        {Array.from({ length: 144 }, (_, i) => {
          const a = (i / 144) * Math.PI * 2;
          const len = i % 6 === 0 ? 12 : 5;
          return (
            <line key={i} x1={r2(Math.cos(a) * 330)} y1={r2(Math.sin(a) * 330)} x2={r2(Math.cos(a) * (330 + len))} y2={r2(Math.sin(a) * (330 + len))} strokeOpacity={0.22} strokeWidth={0.6} />
          );
        })}
        {groups.map((g) => (
          <polyline key={g.name} points={g.stars.map((p) => `${p.x},${p.y}`).join(" ")} strokeOpacity={0.22} strokeWidth={0.6} />
        ))}
      </g>
      <g fill="currentColor">
        {groups.flatMap((g) =>
          g.stars.map((p, i) => (i === 0 ? <path key={`${g.name}-${i}`} d={sparklePath(p.x, p.y, p.r * 3)} fillOpacity={0.7} /> : <circle key={`${g.name}-${i}`} cx={p.x} cy={p.y} r={p.r} fillOpacity={0.5} />)),
        )}
        {groups.map((g) => {
          const deg = r2((g.angle * 180) / Math.PI + 90);
          return (
            <text key={g.name} className={s.chartLabel} transform={`rotate(${deg}) translate(0 -${430})`} textAnchor="middle" fillOpacity={0.35}>
              {g.name}
            </text>
          );
        })}
      </g>
    </svg>
  );
}

/** Wizard hat from the logo, drawn as an engraving. */
function Hat() {
  return (
    <g className={s.draw}>
      <path pathLength={1} d="M -24 24 C -17 4 -13 -14 -6 -28 C 0 -40 10 -48 22 -50 C 30 -51 38 -46 46 -42 C 38 -43 30 -45 24 -41 C 15 -34 9 -20 12 -6 C 14 6 19 15 24 23" />
      <path pathLength={1} d="M -24 24 C -10 29 10 29 24 23" />
      <ellipse pathLength={1} cx={0} cy={28} rx={46} ry={9} />
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <path key={i} pathLength={1} strokeOpacity={0.5} strokeWidth={0.5} d={`M ${-14 + i * 5} ${18 - i * 6} C ${-8 + i * 5} ${4 - i * 6} ${-4 + i * 5} ${-8 - i * 5} ${2 + i * 4} ${-18 - i * 5}`} />
      ))}
    </g>
  );
}

const SIGIL_WORDS = "✦ CONST ✦ ASYNC ✦ AWAIT ✦ YIELD ✦ RETURN ✦ TYPEOF ✦ NEW ✦ THIS ";

/** Seal on the grimoire cover: the hat inside a ring of JavaScript keywords. */
export function CoverSigil({ className = s.sigil }: { className?: string }) {
  return (
    <svg className={className} viewBox="-100 -100 200 200" aria-hidden="true">
      <defs>
        <path id="sigil-ring" d="M 0 -79 A 79 79 0 1 1 -0.01 -79" />
      </defs>
      <g fill="none" stroke="currentColor" strokeWidth={0.9}>
        <circle className={s.draw} pathLength={1} r={94} />
        <circle className={s.draw} pathLength={1} r={89} strokeWidth={0.5} />
        <circle className={s.draw} pathLength={1} r={70} />
        {Array.from({ length: 72 }, (_, i) => {
          const a = (i / 72) * Math.PI * 2;
          return <line key={i} x1={r2(Math.cos(a) * 89)} y1={r2(Math.sin(a) * 89)} x2={r2(Math.cos(a) * 94)} y2={r2(Math.sin(a) * 94)} strokeWidth={0.5} />;
        })}
        <g className={s.draw} strokeWidth={0.6} strokeOpacity={0.7}>
          <rect pathLength={1} x={-49.5} y={-49.5} width={99} height={99} />
          <rect pathLength={1} x={-49.5} y={-49.5} width={99} height={99} transform="rotate(45)" />
        </g>
        <Hat />
      </g>
      <text className={s.sigilText} fill="currentColor">
        <textPath href="#sigil-ring" textLength={490}>{SIGIL_WORDS}</textPath>
      </text>
      <g fill="currentColor">
        <path d={sparklePath(-38, -30, 9)} />
        <path d={sparklePath(-24, -44, 5)} />
        <path d={sparklePath(40, -6, 7)} />
        <text className={s.sigilBrace} x={-62} y={14} textAnchor="middle">{"{"}</text>
        <text className={s.sigilBrace} x={62} y={14} textAnchor="middle">{"}"}</text>
      </g>
    </svg>
  );
}

/** Corner ornament for the cover; rotated for each corner. */
export function Corner({ className }: { className: string }) {
  return (
    <svg className={`${s.corner} ${className}`} viewBox="0 0 60 60" aria-hidden="true">
      <g fill="none" stroke="currentColor" strokeWidth={1}>
        <path className={s.draw} pathLength={1} d="M 2 58 L 2 2 L 58 2" />
        <path className={s.draw} pathLength={1} d="M 8 58 L 8 8 L 58 8" strokeWidth={0.5} />
        <path className={s.draw} pathLength={1} d="M 8 30 A 22 22 0 0 0 30 8" strokeWidth={0.6} />
      </g>
      <path d={sparklePath(17, 17, 6)} fill="currentColor" />
    </svg>
  );
}

export function HatMark({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="-50 -56 100 92" aria-hidden="true">
      <g fill="currentColor">
        <path d="M -24 24 C -17 4 -13 -14 -6 -28 C 0 -40 10 -48 22 -50 C 30 -51 38 -46 46 -42 C 38 -43 30 -45 24 -41 C 15 -34 9 -20 12 -6 C 14 6 19 15 24 23 C 10 29 -10 29 -24 24 Z" />
        <ellipse cx={0} cy={28} rx={46} ry={8} />
        <path d={sparklePath(-36, -32, 9)} />
      </g>
    </svg>
  );
}
