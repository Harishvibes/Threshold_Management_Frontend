/** Point on a circle, angle in degrees measured clockwise from 12 o'clock. */
function polar(cx: number, cy: number, r: number, deg: number) {
  const rad = ((deg - 90) * Math.PI) / 180;
  return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) };
}

function arc(cx: number, cy: number, r: number, from: number, to: number) {
  const a = polar(cx, cy, r, from);
  const b = polar(cx, cy, r, to);
  const large = to - from > 180 ? 1 : 0;
  return `M ${a.x.toFixed(2)} ${a.y.toFixed(2)} A ${r} ${r} 0 ${large} 1 ${b.x.toFixed(2)} ${b.y.toFixed(2)}`;
}

const TICKS = Array.from({ length: 21 }, (_, i) => -120 + i * 12);

/** A simple static dial: a safe range in the middle, limits on either side. */
export function AuthArt() {
  return (
    <div className="art" aria-hidden="true">
      <svg viewBox="0 0 240 240" className="art-dial">
        <circle cx="120" cy="120" r="112" className="dial-rim" />
        <path d={arc(120, 120, 90, -120, -45)} className="dial-zone dial-zone-limit" />
        <path d={arc(120, 120, 90, -45, 45)} className="dial-zone dial-zone-safe" />
        <path d={arc(120, 120, 90, 45, 120)} className="dial-zone dial-zone-limit" />
        {TICKS.map((deg, i) => {
          const major = i % 5 === 0;
          const a = polar(120, 120, major ? 68 : 74, deg);
          const b = polar(120, 120, 80, deg);
          return <line key={deg} x1={a.x} y1={a.y} x2={b.x} y2={b.y} className={major ? "dial-tick major" : "dial-tick"} />;
        })}
        <g transform="rotate(24 120 120)">
          <line x1="120" y1="132" x2="120" y2="50" className="needle-line" />
          <polygon points="120,42 115,58 125,58" className="needle-tip" />
        </g>
        <circle cx="120" cy="120" r="9" className="dial-hub" />
      </svg>
    </div>
  );
}
