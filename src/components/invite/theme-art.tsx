"use client";

import type { ReactNode } from "react";
import { motion, useReducedMotion } from "motion/react";
import type { Art, Palette } from "@/lib/themes";

/**
 * Hand-drawn header decoration for each theme, as inline SVG. Every shape is
 * computed from fixed numbers (no randomness), so server and client render the
 * same markup. Gentle motion comes from Motion and stops for reduced-motion
 * users.
 */

const r1 = (n: number) => Math.round(n * 10) / 10;

type Pt = [number, number];
/** Point and tangent angle (degrees) at t on a quadratic curve. */
function quad(a: Pt, c: Pt, b: Pt, t: number): { p: Pt; deg: number } {
  const u = 1 - t;
  const p: Pt = [u * u * a[0] + 2 * u * t * c[0] + t * t * b[0], u * u * a[1] + 2 * u * t * c[1] + t * t * b[1]];
  const dx = 2 * u * (c[0] - a[0]) + 2 * t * (b[0] - c[0]);
  const dy = 2 * u * (c[1] - a[1]) + 2 * t * (b[1] - c[1]);
  return { p, deg: (Math.atan2(dy, dx) * 180) / Math.PI };
}

/** Smooth closed blob through points at `radii` (fractions of r) around a centre. */
function blob(cx: number, cy: number, r: number, radii: number[]): string {
  const n = radii.length;
  const pts = radii.map((k, i): Pt => {
    const a = (i / n) * Math.PI * 2;
    return [cx + Math.cos(a) * r * k, cy + Math.sin(a) * r * k];
  });
  const at = (i: number) => pts[(i + n) % n]!;
  let d = `M${r1(pts[0]![0])} ${r1(pts[0]![1])}`;
  for (let i = 0; i < n; i++) {
    const [p0, p1, p2, p3] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    const c1: Pt = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2: Pt = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += ` C${r1(c1[0])} ${r1(c1[1])} ${r1(c2[0])} ${r1(c2[1])} ${r1(p2[0])} ${r1(p2[1])}`;
  }
  return d + "Z";
}

// ── Motion helpers ────────────────────────────────────────────────────────

function Sway({ children, deg = 4, dur = 3, delay = 0 }: { children: ReactNode; deg?: number; dur?: number; delay?: number }) {
  const reduce = useReducedMotion();
  return (
    <motion.g
      style={{ originX: "50%", originY: "0%" }}
      animate={reduce ? undefined : { rotate: [-deg, deg] }}
      transition={{ duration: dur, delay, repeat: Infinity, repeatType: "mirror", ease: "easeInOut" }}
    >
      {children}
    </motion.g>
  );
}

function Twinkle({ children, dur = 1.6, delay = 0, from = 0.35 }: { children: ReactNode; dur?: number; delay?: number; from?: number }) {
  const reduce = useReducedMotion();
  return (
    <motion.g
      animate={reduce ? undefined : { opacity: [from, 1] }}
      transition={{ duration: dur, delay, repeat: Infinity, repeatType: "mirror", ease: "easeInOut" }}
    >
      {children}
    </motion.g>
  );
}

function Flame({ x, y, s = 1, delay = 0 }: { x: number; y: number; s?: number; delay?: number }) {
  const reduce = useReducedMotion();
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <circle cx="0" cy="-8" r="15" fill="#fbbf24" opacity=".14" />
      <circle cx="0" cy="-7" r="9" fill="#fcd34d" opacity=".22" />
      <motion.g
        style={{ originX: "50%", originY: "100%" }}
        animate={reduce ? undefined : { scaleY: [0.88, 1.1], scaleX: [1.05, 0.94] }}
        transition={{ duration: 0.22, delay, repeat: Infinity, repeatType: "mirror", ease: "easeInOut" }}
      >
        <path d="M0 -20C4.5 -13 5.5 -8 0 -1C-5.5 -8 -4.5 -13 0 -20Z" fill="#f59e0b" />
        <path d="M0 -13C2.2 -9.5 2.6 -6.5 0 -3C-2.6 -6.5 -2.2 -9.5 0 -13Z" fill="#fff7ed" />
      </motion.g>
    </g>
  );
}

function Diya({ x, y, s = 1, delay = 0 }: { x: number; y: number; s?: number; delay?: number }) {
  return (
    <g>
      <Flame x={x} y={y - 2 * s} s={s} delay={delay} />
      <g transform={`translate(${x} ${y}) scale(${s})`}>
        <path d="M-17 0H17C15 9 9 13 0 13C-9 13 -15 9 -17 0Z" fill="#b45309" />
        <path d="M-17 0H17" stroke="#7c2d12" strokeWidth="2.4" strokeLinecap="round" />
        <path d="M-11 5C-6 8 6 8 11 5" stroke="#fcd34d" strokeWidth="1.2" fill="none" opacity=".8" />
        <circle cx="0" cy="7.5" r="1.3" fill="#fcd34d" />
      </g>
    </g>
  );
}

function Marigold({ x, y, r, outer = "#f97316", inner = "#fbbf24" }: { x: number; y: number; r: number; outer?: string; inner?: string }) {
  return (
    <g>
      <circle cx={x} cy={y} r={r} fill={outer} />
      <circle cx={x} cy={y} r={r * 0.86} fill="none" stroke={inner} strokeWidth={r * 0.28} strokeDasharray={`${r1(r * 0.26)} ${r1(r * 0.2)}`} />
      <circle cx={x} cy={y} r={r * 0.5} fill={inner} />
      <circle cx={x} cy={y} r={r * 0.22} fill={outer} opacity=".7" />
    </g>
  );
}

function Sparkle({ x, y, s = 1, color }: { x: number; y: number; s?: number; color: string }) {
  return (
    <path
      transform={`translate(${x} ${y}) scale(${s})`}
      d="M0 -6C0.8 -1.6 1.6 -0.8 6 0C1.6 0.8 0.8 1.6 0 6C-0.8 1.6 -1.6 0.8 -6 0C-1.6 -0.8 -0.8 -1.6 0 -6Z"
      fill={color}
    />
  );
}

/** Classic scroll ornament, centred at (0,0), about 160 × 24. */
function FlourishPath({ color, width = 1.4 }: { color: string; width?: number }) {
  const side = "M8 0C22 0 30 -9 44 -9C56 -9 60 0 52 4C46 7 40 1 46 -2M44 -9C58 -9 66 0 80 0";
  return (
    <g fill="none" stroke={color} strokeWidth={width} strokeLinecap="round">
      <path d={side} />
      <path d={side} transform="scale(-1 1)" />
      <path d="M0 -5L4 0L0 5L-4 0Z" fill={color} stroke="none" />
      <circle cx="80" cy="0" r="1.6" fill={color} stroke="none" />
      <circle cx="-80" cy="0" r="1.6" fill={color} stroke="none" />
    </g>
  );
}

/** Small ornamental divider used between card sections. */
export function OrnamentDivider({ color, margin = "18px auto" }: { color: string; margin?: string }) {
  return (
    <svg viewBox="-90 -12 180 24" width="150" height="20" aria-hidden style={{ display: "block", margin, opacity: 0.85 }}>
      <FlourishPath color={color} width={1.2} />
    </svg>
  );
}

/** Corner curls for the inner frame of the plain colour themes. */
export function FrameCorners({ color }: { color: string }) {
  const corner = (rot: number, pos: React.CSSProperties) => (
    <svg viewBox="0 0 36 36" width="36" height="36" aria-hidden style={{ position: "absolute", ...pos, transform: `rotate(${rot}deg)` }}>
      <path d="M2 34V14C2 7 7 2 14 2H34" fill="none" stroke={color} strokeWidth="1.3" />
      <path d="M8 34V18C8 12 12 8 18 8H34" fill="none" stroke={color} strokeWidth="0.8" opacity=".7" />
      <circle cx="14" cy="14" r="2" fill={color} />
    </svg>
  );
  return (
    <>
      {corner(0, { top: 6, left: 6 })}
      {corner(90, { top: 6, right: 6 })}
      {corner(180, { bottom: 6, right: 6 })}
      {corner(270, { bottom: 6, left: 6 })}
    </>
  );
}

// ── Scenes ────────────────────────────────────────────────────────────────

function Holly() {
  const a: Pt = [-10, 4];
  const c: Pt = [200, 84];
  const b: Pt = [410, 4];
  const leaves = Array.from({ length: 64 }, (_, i) => quad(a, c, b, i / 63));
  const baubles = [
    { t: 0.12, len: 20, r: 12, color: "#d62839" },
    { t: 0.3, len: 34, r: 14, color: "#e9b949" },
    { t: 0.7, len: 34, r: 14, color: "#e9b949" },
    { t: 0.88, len: 20, r: 12, color: "#d62839" },
  ];
  const mid = quad(a, c, b, 0.5).p;
  return (
    <svg viewBox="0 0 400 128" width="100%" aria-hidden style={{ display: "block" }}>
      {baubles.map((bb, i) => {
        const [x, y] = quad(a, c, b, bb.t).p;
        return (
          <Sway key={i} deg={6} dur={2.6 + i * 0.3} delay={i * 0.4}>
            <line x1={x} y1={y} x2={x} y2={y + bb.len} stroke="#e9d8a6" strokeWidth="1" />
            <rect x={x - 3.5} y={y + bb.len - 1} width="7" height="5" rx="1.2" fill="#c9a227" />
            <circle cx={x} cy={y + bb.len + 4 + bb.r} r={bb.r} fill={bb.color} />
            <path
              d={`M${x - bb.r} ${y + bb.len + 4 + bb.r}Q${x} ${y + bb.len + 4 + bb.r + 6} ${x + bb.r} ${y + bb.len + 4 + bb.r}`}
              stroke="#fff" strokeOpacity=".35" strokeWidth="2" fill="none"
            />
            <ellipse cx={x - bb.r * 0.35} cy={y + bb.len + 4 + bb.r * 0.6} rx={bb.r * 0.28} ry={bb.r * 0.18} fill="#fff" opacity=".6" />
          </Sway>
        );
      })}
      {leaves.map(({ p: [x, y], deg }, i) => (
        <g key={i} transform={`translate(${r1(x)} ${r1(y)})`}>
          <ellipse cy="-2" rx="13" ry="5" transform={`rotate(${r1(deg + 40)})`} fill={i % 3 === 0 ? "#14532d" : "#1e6b43"} />
          <ellipse cy="2" rx="12" ry="4.6" transform={`rotate(${r1(deg - 40)})`} fill={i % 2 ? "#2f8a57" : "#1f7a4c"} />
          <ellipse rx="9" ry="3.4" transform={`rotate(${r1(deg + (i % 2 ? 12 : -12))})`} fill="#3a9a63" opacity=".8" />
          {i % 6 === 3 && <circle cx="2" cy="4" r="2.8" fill="#e11d48" />}
          {i % 9 === 6 && <circle cx="-3" cy="-3" r="2.2" fill="#f5d08a" />}
        </g>
      ))}
      <g transform={`translate(${r1(mid[0])} ${r1(mid[1] + 4)}) scale(1.35)`}>
        <path d="M0 0C-8 -10 -22 -10 -30 -2C-24 -2 -22 4 -16 4C-14 9 -6 8 0 0Z" fill="#166534" />
        <path d="M0 0C8 -10 22 -10 30 -2C24 -2 22 4 16 4C14 9 6 8 0 0Z" fill="#15803d" />
        <path d="M0 0L-26 -3M0 0L26 -3" stroke="#4ade80" strokeOpacity=".5" strokeWidth=".8" />
        <circle cx="-4" cy="3" r="4.2" fill="#dc2626" />
        <circle cx="4" cy="3" r="4.2" fill="#b91c1c" />
        <circle cx="0" cy="-2.5" r="4.2" fill="#ef4444" />
        <circle cx="-1.2" cy="-3.8" r="1.2" fill="#fff" opacity=".7" />
      </g>
      <Twinkle dur={1.8}>
        <Sparkle x={120} y={84} s={0.9} color="#f5d08a" />
      </Twinkle>
      <Twinkle dur={2.1} delay={0.6}>
        <Sparkle x={282} y={90} s={0.8} color="#f5d08a" />
      </Twinkle>
      <Twinkle dur={1.5} delay={1.1}>
        <Sparkle x={200} y={104} s={0.7} color="#f5d08a" />
      </Twinkle>
    </svg>
  );
}

function Toran() {
  const flowers = Array.from({ length: 26 }, (_, i) => 8 + i * 15.4);
  return (
    <svg viewBox="0 0 400 134" width="100%" aria-hidden style={{ display: "block" }}>
      <line x1="0" y1="6" x2="400" y2="6" stroke="#b45309" strokeWidth="2" />
      {flowers.map((x, i) =>
        i % 2 === 1 ? (
          <Sway key={`l${i}`} deg={5} dur={2.4 + (i % 4) * 0.3} delay={i * 0.15}>
            <path
              d={`M${r1(x)} 10C${r1(x + 7)} 18 ${r1(x + 6)} 30 ${r1(x)} 38C${r1(x - 6)} 30 ${r1(x - 7)} 18 ${r1(x)} 10Z`}
              fill={i % 4 === 1 ? "#15803d" : "#16a34a"}
            />
            <path d={`M${r1(x)} 12V35`} stroke="#86efac" strokeOpacity=".6" strokeWidth=".8" />
          </Sway>
        ) : null,
      )}
      {flowers.map((x, i) => (
        <Marigold key={i} x={x} y={8} r={7} outer={i % 2 ? "#f97316" : "#ea580c"} inner={i % 2 ? "#fde047" : "#fbbf24"} />
      ))}
      <Diya x={150} y={100} s={1.1} delay={0.1} />
      <Diya x={200} y={106} s={1.4} />
      <Diya x={250} y={100} s={1.1} delay={0.15} />
      {(
        [
          [70, 70, 0.9, 0],
          [330, 66, 1, 0.5],
          [110, 104, 0.6, 1],
          [292, 108, 0.7, 0.3],
          [40, 104, 0.5, 0.8],
          [362, 100, 0.6, 1.2],
        ] as const
      ).map(([x, y, s, d], i) => (
        <Twinkle key={i} dur={1.4 + i * 0.2} delay={d}>
          <Sparkle x={x} y={y} s={s} color="#ffd27a" />
        </Twinkle>
      ))}
    </svg>
  );
}

function Lotus() {
  const strands = [
    { x: 14, n: 8 },
    { x: 32, n: 6 },
    { x: 50, n: 4 },
    { x: 350, n: 4 },
    { x: 368, n: 6 },
    { x: 386, n: 8 },
  ];
  const back = [-64, -32, 0, 32, 64];
  const front = [-44, -15, 15, 44];
  const petal = "M0 0C-11 -14 -7 -34 0 -46C7 -34 11 -14 0 0Z";
  return (
    <svg viewBox="0 0 400 132" width="100%" aria-hidden style={{ display: "block" }}>
      <path d="M0 5Q200 22 400 5" stroke="#b45309" strokeWidth="1.6" fill="none" />
      {Array.from({ length: 21 }, (_, i) => {
        const { p } = quad([0, 5], [200, 39], [400, 5], i / 20);
        return <Marigold key={i} x={r1(p[0])} y={r1(p[1])} r={5.5} outer={i % 2 ? "#f59e0b" : "#ea580c"} inner="#fde047" />;
      })}
      {strands.map((st, i) => (
        <Sway key={i} deg={3} dur={3 + i * 0.25} delay={i * 0.3}>
          <line x1={st.x} y1={0} x2={st.x} y2={st.n * 12} stroke="#b45309" strokeWidth="1" />
          {Array.from({ length: st.n }, (_, j) => (
            <Marigold
              key={j}
              x={st.x}
              y={8 + j * 12}
              r={6}
              outer={j % 2 ? "#f97316" : "#facc15"}
              inner={j % 2 ? "#fde047" : "#f97316"}
            />
          ))}
          <path d={`M${st.x} ${st.n * 12 + 2}c5 6 4 13 0 18c-4 -5 -5 -12 0 -18Z`} fill="#16a34a" />
        </Sway>
      ))}
      <g transform="translate(200 112)">
        <ellipse cx="0" cy="4" rx="54" ry="6" fill="#ffc94d" opacity=".18" />
        {back.map((d) => (
          <path key={d} d={petal} transform={`rotate(${d}) scale(.95)`} fill="#f9a8d4" />
        ))}
        {front.map((d) => (
          <path key={d} d={petal} transform={`rotate(${d}) scale(.8)`} fill="#f472b6" />
        ))}
        <path d={petal} transform="scale(.72)" fill="#ec4899" />
        <path d="M-30 2C-18 -4 18 -4 30 2C18 8 -18 8 -30 2Z" fill="#15803d" />
        <circle cx="0" cy="-12" r="4" fill="#ffc94d" />
      </g>
      <Twinkle dur={1.7}>
        <Sparkle x={150} y={64} s={0.8} color="#ffc94d" />
      </Twinkle>
      <Twinkle dur={2} delay={0.7}>
        <Sparkle x={252} y={60} s={0.9} color="#ffc94d" />
      </Twinkle>
    </svg>
  );
}

function Bells() {
  const bell = (x: number, delay: number) => (
    <Sway deg={9} dur={2.2} delay={delay}>
      {Array.from({ length: 7 }, (_, i) => (
        <ellipse key={i} cx={x} cy={4 + i * 7} rx="2.4" ry="3.6" fill="none" stroke="#d4a017" strokeWidth="1.4" />
      ))}
      <path d={`M${x - 15} 80C${x - 15} 62 ${x - 10} 54 ${x} 54C${x + 10} 54 ${x + 15} 62 ${x + 15} 80L${x + 19} 86H${x - 19}Z`} fill="#d4a017" />
      <path d={`M${x - 8} 62C${x - 6} 58 ${x - 2} 57 ${x + 1} 57`} stroke="#fde68a" strokeWidth="2" fill="none" strokeLinecap="round" />
      <rect x={x - 19} y="85" width="38" height="3" rx="1.5" fill="#a16207" />
      <circle cx={x} cy="92" r="4" fill="#a16207" />
      <circle cx={x} cy="51" r="3.4" fill="#a16207" />
    </Sway>
  );
  return (
    <svg viewBox="0 0 400 132" width="100%" aria-hidden style={{ display: "block" }}>
      {bell(70, 0)}
      {bell(330, 0.9)}
      <g opacity=".55">
        {Array.from({ length: 9 }, (_, i) => {
          const a = (-160 + i * 17.5) * (Math.PI / 180);
          return (
            <Twinkle key={i} dur={1.6} delay={i * 0.18} from={0.2}>
              <line
                x1={r1(200 + Math.cos(a) * 34)}
                y1={r1(98 + Math.sin(a) * 34)}
                x2={r1(200 + Math.cos(a) * 48)}
                y2={r1(98 + Math.sin(a) * 48)}
                stroke="#ffc857"
                strokeWidth="1.6"
                strokeLinecap="round"
              />
            </Twinkle>
          );
        })}
      </g>
      <Diya x={200} y={108} s={1.5} />
      <Diya x={152} y={118} s={0.7} delay={0.12} />
      <Diya x={248} y={118} s={0.7} delay={0.07} />
    </svg>
  );
}

function Lights() {
  const swags: [Pt, Pt, Pt][] = [
    [[-6, 6], [100, 52], [204, 6]],
    [[196, 6], [300, 52], [406, 6]],
  ];
  const colors = ["#e11d48", "#f59e0b", "#16a34a", "#2563eb", "#db2777"];
  let k = 0;
  return (
    <svg viewBox="0 0 400 78" width="100%" aria-hidden style={{ display: "block" }}>
      {swags.map(([a, c, b], s) => (
        <path key={s} d={`M${a[0]} ${a[1]}Q${c[0]} ${c[1]} ${b[0]} ${b[1]}`} stroke="#3f3f46" strokeWidth="1.4" fill="none" />
      ))}
      {swags.flatMap(([a, c, b]) =>
        Array.from({ length: 7 }, (_, i) => {
          const { p, deg } = quad(a, c, b, (i + 0.5) / 7);
          const color = colors[k % colors.length]!;
          const idx = k++;
          return (
            <g key={idx} transform={`translate(${r1(p[0])} ${r1(p[1])}) rotate(${r1(deg)})`}>
              <rect x="-3.4" y="0" width="6.8" height="5" rx="1.2" fill="#3f3f46" />
              <Twinkle dur={1.1 + (idx % 3) * 0.35} delay={(idx % 5) * 0.22}>
                <circle cx="0" cy="14" r="13" fill={color} opacity=".2" />
                <ellipse cx="0" cy="13" rx="6" ry="9" fill={color} />
                <ellipse cx="-1.8" cy="10" rx="1.6" ry="3" fill="#fff" opacity=".7" />
              </Twinkle>
            </g>
          );
        }),
      )}
    </svg>
  );
}

function Bunting() {
  const swags: [Pt, Pt, Pt][] = [
    [[-6, 4], [100, 34], [206, 4]],
    [[194, 4], [300, 34], [406, 4]],
  ];
  const colors = ["#ec4899", "#8b5cf6", "#facc15", "#14b8a6", "#f97316"];
  let k = 0;
  const confetti = [
    [40, 66, "#ec4899"], [92, 78, "#14b8a6"], [150, 62, "#facc15"], [250, 70, "#8b5cf6"], [310, 80, "#f97316"], [362, 64, "#ec4899"],
    [70, 88, "#8b5cf6"], [334, 92, "#14b8a6"],
  ] as const;
  return (
    <svg viewBox="0 0 400 100" width="100%" aria-hidden style={{ display: "block" }}>
      {swags.map(([a, c, b], s) => (
        <path key={s} d={`M${a[0]} ${a[1]}Q${c[0]} ${c[1]} ${b[0]} ${b[1]}`} stroke="#a78bba" strokeWidth="1.4" fill="none" />
      ))}
      {swags.flatMap(([a, c, b]) =>
        Array.from({ length: 7 }, (_, i) => {
          const { p, deg } = quad(a, c, b, (i + 0.5) / 7);
          const color = colors[k % colors.length]!;
          const idx = k++;
          return (
            <g key={idx} transform={`translate(${r1(p[0])} ${r1(p[1])}) rotate(${r1(deg)})`}>
              <Sway deg={4} dur={2 + (idx % 3) * 0.4} delay={idx * 0.12}>
                <path d="M-11 0H11L0 25Z" fill={color} />
                <circle cx="-3" cy="6" r="1.6" fill="#fff" opacity=".55" />
                <circle cx="3" cy="11" r="1.6" fill="#fff" opacity=".55" />
                <circle cx="0" cy="17" r="1.3" fill="#fff" opacity=".55" />
              </Sway>
            </g>
          );
        }),
      )}
      {confetti.map(([x, y, c], i) =>
        i % 2 ? (
          <rect key={i} x={x} y={y} width="6" height="3" rx="1" fill={c} transform={`rotate(${i * 37} ${x} ${y})`} />
        ) : (
          <circle key={i} cx={x} cy={y} r="2.4" fill={c} />
        ),
      )}
    </svg>
  );
}

function Rose({ x, y, r, rot = 0 }: { x: number; y: number; r: number; rot?: number }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot})`}>
      <circle r={r} fill="#eaa3b0" />
      <circle r={r * 0.78} fill="none" stroke="#d17a8d" strokeWidth={r * 0.1} strokeDasharray={`${r1(r * 2.6)} ${r1(r * 0.9)}`} />
      <circle r={r * 0.52} fill="#f2bcc6" />
      <circle r={r * 0.46} fill="none" stroke="#c76b7e" strokeWidth={r * 0.09} strokeDasharray={`${r1(r * 1.6)} ${r1(r * 0.6)}`} />
      <circle r={r * 0.2} fill="#c76b7e" />
    </g>
  );
}

function Floral() {
  const leaf = (x: number, y: number, rot: number, c = "#8fa685") => (
    <path d="M0 0C6 -8 18 -8 26 0C18 8 6 8 0 0Z" transform={`translate(${x} ${y}) rotate(${rot})`} fill={c} />
  );
  const corner = (
    <g>
      {leaf(22, 48, 70)}
      {leaf(48, 20, -10, "#7d9476")}
      {leaf(60, 44, 30)}
      {leaf(10, 26, 100, "#7d9476")}
      <Rose x={30} y={26} r={19} rot={20} />
      <Rose x={70} y={12} r={12} rot={-30} />
      <Rose x={14} y={62} r={10} rot={60} />
      {(
        [
          [92, 26],
          [86, 38],
          [44, 58],
          [32, 76],
          [98, 12],
        ] as const
      ).map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r="2.2" fill="#fff8f2" stroke="#e6cfc9" strokeWidth=".6" />
      ))}
    </g>
  );
  const reduce = useReducedMotion();
  return (
    <svg viewBox="0 0 400 104" width="100%" aria-hidden style={{ display: "block" }}>
      {corner}
      <g transform="translate(400 0) scale(-1 1)">{corner}</g>
      <g transform="translate(200 52)">
        <g transform="scale(.75)">
          <FlourishPath color="#c9a44c" width={1.3} />
        </g>
        <motion.g
          animate={reduce ? undefined : { y: [-1.5, 1.5] }}
          transition={{ duration: 2.4, repeat: Infinity, repeatType: "mirror", ease: "easeInOut" }}
        >
          <circle cx="-6" cy="-16" r="9" fill="none" stroke="#c9a44c" strokeWidth="2.4" />
          <circle cx="6" cy="-16" r="9" fill="none" stroke="#d9b65c" strokeWidth="2.4" />
          <path d="M6 -29L9 -26L6 -23L3 -26Z" fill="#fff" stroke="#c9a44c" strokeWidth=".8" />
        </motion.g>
      </g>
    </svg>
  );
}

function Moon({ card }: { card: string }) {
  const web = [0, 22.5, 45, 67.5, 90].map((d) => (d * Math.PI) / 180);
  const ring = (rr: number) =>
    web
      .slice(0, -1)
      .map((a, i) => {
        const b = web[i + 1]!;
        const m = (a + b) / 2;
        return `M${r1(Math.cos(a) * rr)} ${r1(Math.sin(a) * rr)}Q${r1(Math.cos(m) * rr * 0.86)} ${r1(Math.sin(m) * rr * 0.86)} ${r1(Math.cos(b) * rr)} ${r1(Math.sin(b) * rr)}`;
      })
      .join("");
  return (
    <svg viewBox="0 0 400 116" width="100%" aria-hidden style={{ display: "block" }}>
      <g stroke="#cdbcab" strokeOpacity=".5" strokeWidth=".9" fill="none">
        {web.map((a, i) => (
          <line key={i} x1="0" y1="0" x2={r1(Math.cos(a) * 112)} y2={r1(Math.sin(a) * 112)} />
        ))}
        {[24, 48, 72, 96].map((rr) => (
          <path key={rr} d={ring(rr)} />
        ))}
      </g>
      <Sway deg={7} dur={3.4}>
        <line x1="84" y1="0" x2="84" y2="62" stroke="#cdbcab" strokeOpacity=".6" strokeWidth=".8" />
        <g transform="translate(84 68)" stroke="#2a1f30" strokeWidth="1.6" strokeLinecap="round" fill="none">
          <path d="M-4 -2C-10 -8 -14 -6 -16 -2M-4 1C-11 -1 -15 2 -17 6M4 -2C10 -8 14 -6 16 -2M4 1C11 -1 15 2 17 6M-3 4C-8 6 -10 10 -11 14M3 4C8 6 10 10 11 14" />
        </g>
        <ellipse cx="84" cy="69" rx="6" ry="7" fill="#1a1220" stroke="#cdbcab" strokeOpacity=".5" strokeWidth=".6" />
        <circle cx="84" cy="61" r="4" fill="#1a1220" />
        <circle cx="82.6" cy="60.5" r="1" fill="#ff8a1f" />
        <circle cx="85.4" cy="60.5" r="1" fill="#ff8a1f" />
      </Sway>
      <circle cx="330" cy="44" r="40" fill="#ffd27a" opacity=".08" />
      <circle cx="330" cy="44" r="30" fill="#ffd27a" opacity=".12" />
      <circle cx="330" cy="44" r="24" fill="#f7c66b" />
      <circle cx="341" cy="37" r="21" fill={card} />
      <circle cx="320" cy="52" r="2.4" fill="#e5ae4e" opacity=".7" />
      <circle cx="314" cy="40" r="1.6" fill="#e5ae4e" opacity=".7" />
      {(
        [
          [260, 24, 0.7, 0],
          [380, 90, 0.6, 0.6],
          [214, 60, 0.5, 1.1],
          [150, 30, 0.6, 0.4],
        ] as const
      ).map(([x, y, s, d], i) => (
        <Twinkle key={i} dur={1.6} delay={d} from={0.2}>
          <Sparkle x={x} y={y} s={s} color="#f8eee4" />
        </Twinkle>
      ))}
    </svg>
  );
}

function Splash() {
  const blobs = [
    { x: 24, y: 10, r: 44, c: "#ec4899", k: [1, 0.8, 1.1, 0.75, 1, 0.85, 1.15, 0.7, 1, 0.9] },
    { x: 112, y: -6, r: 28, c: "#facc15", k: [1, 0.85, 1.1, 0.9, 0.75, 1.05, 0.95, 0.8] },
    { x: 206, y: -12, r: 24, c: "#a855f7", k: [1, 0.8, 1.05, 0.9, 1.1, 0.85, 0.95, 0.8] },
    { x: 296, y: -4, r: 30, c: "#3b82f6", k: [0.9, 1.1, 0.8, 1, 0.85, 1.1, 0.95, 0.75, 1] },
    { x: 382, y: 16, r: 46, c: "#22c55e", k: [1, 0.75, 1.1, 0.9, 0.8, 1.15, 0.85, 1, 0.7, 1.05] },
  ];
  const drops = [
    [64, 46, 4, "#ec4899"], [76, 30, 2.5, "#ec4899"], [134, 26, 3, "#facc15"], [150, 14, 2, "#facc15"], [226, 18, 2.6, "#a855f7"],
    [268, 22, 3, "#3b82f6"], [282, 34, 2, "#3b82f6"], [338, 52, 3.6, "#22c55e"], [352, 66, 2.2, "#22c55e"], [180, 30, 2, "#f97316"],
    [100, 40, 2.2, "#f97316"],
  ] as const;
  return (
    <svg viewBox="0 0 400 84" width="100%" aria-hidden style={{ display: "block" }}>
      {blobs.map((b, i) => (
        <path key={i} d={blob(b.x, b.y, b.r, b.k)} fill={b.c} opacity=".9" />
      ))}
      {drops.map(([x, y, r, c], i) => (
        <Twinkle key={i} dur={2 + (i % 3) * 0.5} delay={i * 0.2} from={0.55}>
          <circle cx={x} cy={y} r={r} fill={c} />
        </Twinkle>
      ))}
    </svg>
  );
}

function Flourish({ color }: { color: string }) {
  return (
    <svg viewBox="-100 -22 200 44" width="190" aria-hidden style={{ display: "block", margin: "6px auto 0" }}>
      <FlourishPath color={color} width={1.5} />
      <Twinkle dur={2.2} from={0.4}>
        <Sparkle x={0} y={-14} s={0.75} color={color} />
      </Twinkle>
    </svg>
  );
}

/** The decoration for a palette. Bleeds to the card edges; the caller sets negative margins. */
export function ThemeArt({ art, palette }: { art: Art; palette: Palette }) {
  switch (art) {
    case "holly":
      return <Holly />;
    case "toran":
      return <Toran />;
    case "lotus":
      return <Lotus />;
    case "bells":
      return <Bells />;
    case "lights":
      return <Lights />;
    case "bunting":
      return <Bunting />;
    case "floral":
      return <Floral />;
    case "moon":
      return <Moon card={palette.card} />;
    case "splash":
      return <Splash />;
    case "flourish":
      return <Flourish color={palette.accent} />;
  }
}
