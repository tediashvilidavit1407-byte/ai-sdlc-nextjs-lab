/**
 * Decorative topographic contour lines (like a military map), generated deterministically
 * so server and client render identical markup.
 */
function contour(cx: number, cy: number, radius: number, seed: number, points = 72): string {
  const coords: string[] = [];
  for (let i = 0; i <= points; i++) {
    const t = (i / points) * Math.PI * 2;
    const wobble =
      Math.sin(t * 3 + seed) * 0.09 +
      Math.sin(t * 5 + seed * 1.7) * 0.05 +
      Math.cos(t * 2 + seed * 0.6) * 0.07;
    const r = radius * (1 + wobble);
    coords.push(`${(cx + Math.cos(t) * r * 1.25).toFixed(1)},${(cy + Math.sin(t) * r).toFixed(1)}`);
  }
  return `M${coords.join("L")}Z`;
}

const hills = [
  { cx: 1080, cy: 220, rings: 11, step: 34, seed: 1.3 },
  { cx: 260, cy: 760, rings: 9, step: 38, seed: 4.1 },
  { cx: 760, cy: 980, rings: 7, step: 42, seed: 2.6 },
];

export function TopoBackground({ className }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      className={className}
      viewBox="0 0 1440 1100"
      preserveAspectRatio="xMidYMid slice"
      fill="none"
    >
      {hills.map((hill) =>
        Array.from({ length: hill.rings }, (_, i) => (
          <path
            key={`${hill.cx}-${i}`}
            d={contour(hill.cx, hill.cy, 24 + i * hill.step, hill.seed + i * 0.35)}
            stroke="currentColor"
            strokeWidth={i % 5 === 4 ? 1.4 : 0.7}
            opacity={i % 5 === 4 ? 0.8 : 0.45}
          />
        )),
      )}
    </svg>
  );
}
