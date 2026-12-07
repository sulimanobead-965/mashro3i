import { useMemo, useState } from "react";

interface Pie3DDatum {
  name: string;
  value: number;
  color: string;
}

interface Pie3DProps {
  data: Pie3DDatum[];
  height?: number;
  depth?: number;
  innerRadiusRatio?: number; // 0 = full pie, >0 = donut
  formatValue?: (value: number) => string;
  unit?: string;
  showLabels?: boolean;
}

// Build an SVG arc path
const polar = (cx: number, cy: number, r: number, angleDeg: number) => {
  const a = (angleDeg - 90) * (Math.PI / 180);
  return { x: cx + r * Math.cos(a), y: cy + r * Math.sin(a) };
};

const arcPath = (
  cx: number,
  cy: number,
  rOuter: number,
  rInner: number,
  startAngle: number,
  endAngle: number,
) => {
  const largeArc = endAngle - startAngle > 180 ? 1 : 0;
  const o1 = polar(cx, cy, rOuter, startAngle);
  const o2 = polar(cx, cy, rOuter, endAngle);
  if (rInner <= 0) {
    return `M ${cx} ${cy} L ${o1.x} ${o1.y} A ${rOuter} ${rOuter} 0 ${largeArc} 1 ${o2.x} ${o2.y} Z`;
  }
  const i1 = polar(cx, cy, rInner, endAngle);
  const i2 = polar(cx, cy, rInner, startAngle);
  return `M ${o1.x} ${o1.y} A ${rOuter} ${rOuter} 0 ${largeArc} 1 ${o2.x} ${o2.y} L ${i1.x} ${i1.y} A ${rInner} ${rInner} 0 ${largeArc} 0 ${i2.x} ${i2.y} Z`;
};

// Side wall path for 3D depth
const sidePath = (
  cx: number,
  cy: number,
  r: number,
  startAngle: number,
  endAngle: number,
  depth: number,
) => {
  const largeArc = endAngle - startAngle > 180 ? 1 : 0;
  const top1 = polar(cx, cy, r, startAngle);
  const top2 = polar(cx, cy, r, endAngle);
  const bot1 = { x: top1.x, y: top1.y + depth };
  const bot2 = { x: top2.x, y: top2.y + depth };
  return `M ${top1.x} ${top1.y} A ${r} ${r} 0 ${largeArc} 1 ${top2.x} ${top2.y} L ${bot2.x} ${bot2.y} A ${r} ${r} 0 ${largeArc} 0 ${bot1.x} ${bot1.y} Z`;
};

// Darken hex color
const shade = (hex: string, percent: number) => {
  const h = hex.replace("#", "");
  const num = parseInt(h.length === 3 ? h.split("").map(c => c + c).join("") : h, 16);
  let r = (num >> 16) & 0xff;
  let g = (num >> 8) & 0xff;
  let b = num & 0xff;
  r = Math.max(0, Math.min(255, Math.round(r * (1 + percent))));
  g = Math.max(0, Math.min(255, Math.round(g * (1 + percent))));
  b = Math.max(0, Math.min(255, Math.round(b * (1 + percent))));
  return `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)}`;
};

export const Pie3D = ({
  data,
  height = 340,
  depth = 0,
  innerRadiusRatio = 0,
  formatValue = (v) => v.toLocaleString(),
  unit = "",
  showLabels = true,
}: Pie3DProps) => {
  const [hovered, setHovered] = useState<number | null>(null);
  const [tilt, setTilt] = useState({ x: 18, y: 0 }); // initial isometric tilt
  const total = data.reduce((s, d) => s + d.value, 0);

  const width = 420;
  const cx = width / 2;
  const cy = height / 2 - depth / 2;
  const rOuter = Math.min(width, height - depth) / 2 - 30;
  const rInner = rOuter * innerRadiusRatio;

  const slices = useMemo(() => {
    let acc = 0;
    return data.map((d) => {
      const startAngle = (acc / total) * 360;
      acc += d.value;
      const endAngle = (acc / total) * 360;
      return { ...d, startAngle, endAngle, percent: (d.value / total) * 100 };
    });
  }, [data, total]);

  // Order side walls back-to-front so front overlaps back
  const sideOrder = useMemo(() => {
    return slices
      .map((s, i) => ({ i, mid: (s.startAngle + s.endAngle) / 2 }))
      .sort((a, b) => Math.cos((a.mid - 90) * Math.PI / 180) - Math.cos((b.mid - 90) * Math.PI / 180));
  }, [slices]);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;  // 0..1
    const py = (e.clientY - rect.top) / rect.height;  // 0..1
    // rotateX: tilt forward/back based on Y, keep base 18deg tilt for 3D feel
    // rotateY: tilt left/right based on X
    const rotX = 18 + (0.5 - py) * 30; // 3deg .. 33deg
    const rotY = (px - 0.5) * 50;      // -25 .. 25
    setTilt({ x: rotX, y: rotY });
  };

  const handleMouseLeave = () => {
    setTilt({ x: 18, y: 0 });
    setHovered(null);
  };

  if (total === 0) return null;

  return (
    <div className="w-full flex flex-col items-center" dir="ltr">
      <div
        className="w-full"
        style={{ perspective: "1200px", perspectiveOrigin: "50% 50%" }}
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
      >
        <svg
          viewBox={`0 0 ${width} ${height}`}
          width="100%"
          height={height}
          style={{
            overflow: "visible",
            transform: `rotateX(${tilt.x}deg) rotateY(${tilt.y}deg)`,
            transformStyle: "preserve-3d",
            transition: "transform 0.25s ease-out",
            willChange: "transform",
          }}
        >
        <defs>
          {slices.map((s, i) => (
            <radialGradient key={`g-${i}`} id={`pie3d-grad-${i}`} cx="50%" cy="50%" r="65%">
              <stop offset="0%" stopColor={shade(s.color, 0.25)} />
              <stop offset="70%" stopColor={s.color} />
              <stop offset="100%" stopColor={shade(s.color, -0.15)} />
            </radialGradient>
          ))}
        </defs>

        {/* 3D side walls (back-to-front) */}
        <g>
          {sideOrder.map(({ i }) => {
            const s = slices[i];
            return (
              <path
                key={`side-${i}`}
                d={sidePath(cx, cy, rOuter, s.startAngle, s.endAngle, depth)}
                fill={shade(s.color, -0.35)}
                stroke={shade(s.color, -0.5)}
                strokeWidth={0.5}
                opacity={hovered === null || hovered === i ? 1 : 0.55}
              />
            );
          })}
        </g>

        {/* Top faces */}
        <g>
          {slices.map((s, i) => (
            <path
              key={`top-${i}`}
              d={arcPath(cx, cy, rOuter, rInner, s.startAngle, s.endAngle)}
              fill={`url(#pie3d-grad-${i})`}
              stroke="hsl(var(--background))"
              strokeWidth={1.5}
              opacity={hovered === null || hovered === i ? 1 : 0.55}
              style={{
                cursor: "pointer",
                transition: "opacity 0.2s, transform 0.2s",
                transformOrigin: `${cx}px ${cy}px`,
                transform: hovered === i ? "translateY(-3px)" : "none",
              }}
              onMouseEnter={() => setHovered(i)}
              onMouseLeave={() => setHovered(null)}
            />
          ))}
        </g>

        {/* Percentage labels */}
        {showLabels && slices.map((s, i) => {
          if (s.percent < 4) return null;
          const mid = (s.startAngle + s.endAngle) / 2;
          const labelR = rInner > 0 ? (rOuter + rInner) / 2 : rOuter * 0.65;
          const p = polar(cx, cy, labelR, mid);
          return (
            <text
              key={`lbl-${i}`}
              x={p.x}
              y={p.y}
              textAnchor="middle"
              dominantBaseline="central"
              fontSize="12"
              fontWeight="700"
              fill="#fff"
              style={{ pointerEvents: "none", textShadow: "0 1px 2px rgba(0,0,0,0.5)" }}
            >
              {s.percent.toFixed(0)}%
            </text>
          );
        })}
        </svg>
      </div>

      {/* Tooltip-like info */}
      {hovered !== null && (
        <div className="mt-2 text-sm font-medium px-3 py-1.5 rounded-md bg-card border shadow">
          <span style={{ color: slices[hovered].color }}>●</span>{" "}
          <span>{slices[hovered].name}</span>:{" "}
          <span className="font-bold">{formatValue(slices[hovered].value)} {unit}</span>{" "}
          <span className="text-muted-foreground">({slices[hovered].percent.toFixed(1)}%)</span>
        </div>
      )}

      {/* Legend */}
      <div className="mt-3 flex flex-wrap justify-center gap-x-4 gap-y-1.5 max-w-full px-2">
        {slices.map((s, i) => (
          <div
            key={`leg-${i}`}
            className="flex items-center gap-1.5 text-xs cursor-pointer"
            onMouseEnter={() => setHovered(i)}
            onMouseLeave={() => setHovered(null)}
          >
            <span className="inline-block w-3 h-3 rounded-sm" style={{ background: s.color }} />
            <span className="font-medium">{s.name}</span>
            <span className="text-muted-foreground">({s.percent.toFixed(1)}%)</span>
          </div>
        ))}
      </div>
    </div>
  );
};
