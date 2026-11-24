/** Your stack hand by hand in the sample game. Dots mark the hands you lost the most in. */
export function ChipChart({ chips, worst, place }: { chips: number[]; worst: number[]; place: number }) {
  const W = 300;
  const H = 90;
  const max = Math.max(...chips, 1);
  const x = (i: number) => (chips.length > 1 ? (i / (chips.length - 1)) * W : 0);
  const y = (v: number) => H - 4 - (v / max) * (H - 8);
  const points = chips.map((v, i) => `${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(" ");
  const summary = `Your chips in a sample game: started at ${chips[0]}, peaked at ${max}, finished ${ordinal(place)} after ${chips.length - 1} hands.`;
  return (
    <figure style={{ margin: 0, display: "grid", gap: 4 }}>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={summary} style={{ width: "100%", height: "auto", background: "var(--sky)", borderRadius: 10 }}>
        <polyline points={points} fill="none" stroke="var(--blue)" strokeWidth="2.5" strokeLinejoin="round" />
        {worst.map((i) => <circle key={i} cx={x(i)} cy={y(chips[i])} r="4" fill="var(--tomato)" stroke="var(--ink)" strokeWidth="1.5" />)}
      </svg>
      <figcaption className="muted" style={{ fontSize: 13 }}>{summary}</figcaption>
    </figure>
  );
}

export function ordinal(n: number): string {
  const s = n % 100 >= 11 && n % 100 <= 13 ? "th" : ["th", "st", "nd", "rd"][n % 10] ?? "th";
  return `${n}${s}`;
}
