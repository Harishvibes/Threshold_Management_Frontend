import { fmtNumber } from "../format";

interface GaugeProps {
  min: number;
  max: number;
  /** Omit to draw the allowed range on its own. */
  value?: number | null;
  unit?: string;
  compact?: boolean;
}

type Zone = "below" | "within" | "above";

export function zoneOf(value: number, min: number, max: number): Zone {
  if (value < min) return "below";
  if (value > max) return "above";
  return "within";
}

/**
 * The allowed range drawn as a band on a track, with the reading as a marker.
 * Readings outside the band sit outside it, so a breach is visible without reading numbers.
 */
export function Gauge({ min, max, value, unit, compact }: GaugeProps) {
  const span = max - min || 1;
  let lo = min - span * 0.6;
  let hi = max + span * 0.6;
  const hasValue = typeof value === "number" && Number.isFinite(value);
  if (hasValue) {
    const margin = span * 0.15;
    lo = Math.min(lo, (value as number) - margin);
    hi = Math.max(hi, (value as number) + margin);
  }
  const pct = (x: number) => ((x - lo) / (hi - lo)) * 100;
  const zone = hasValue ? zoneOf(value as number, min, max) : null;

  const unitText = unit ? ` ${unit}` : "";
  const label = hasValue
    ? `Reading ${fmtNumber(value as number)}${unitText}, allowed range ${fmtNumber(min)} to ${fmtNumber(max)}${unitText}: ${
        zone === "within" ? "within limits" : zone === "below" ? "below the minimum" : "above the maximum"
      }`
    : `Allowed range ${fmtNumber(min)} to ${fmtNumber(max)}${unitText}`;

  return (
    <div className={`gauge${compact ? " gauge-compact" : ""}`} role="img" aria-label={label}>
      <div className="gauge-track">
        <div className="gauge-band" style={{ left: `${pct(min)}%`, width: `${pct(max) - pct(min)}%` }} />
        {hasValue && (
          <div className="gauge-marker" data-zone={zone} style={{ left: `${pct(value as number)}%` }} />
        )}
      </div>
      <div className="gauge-scale" aria-hidden="true">
        <span style={{ left: `${pct(min)}%` }}>{fmtNumber(min)}</span>
        <span style={{ left: `${pct(max)}%` }}>
          {fmtNumber(max)}
          {unitText}
        </span>
      </div>
    </div>
  );
}
