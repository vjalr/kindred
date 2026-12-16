import { useEffect, useState } from "react";
import { POSES } from "@/lib/poses";

const BONES = [[1, 2], [1, 3], [3, 4], [1, 5], [5, 6], [2, 7], [7, 8], [2, 9], [9, 10], [0, 1]];
const BACK = new Set([1, 2, 5, 6]); // left limbs drawn lighter for depth

const lerp = (a, b, t) => a.map((p, i) => [p[0] + (b[i][0] - p[0]) * t, p[1] + (b[i][1] - p[1]) * t]);

const useLoop = (active, speed) => {
  const [t, setT] = useState(0);
  useEffect(() => {
    if (!active) return;
    let raf;
    const start = performance.now();
    const tick = (now) => {
      setT((1 - Math.cos(((now - start) / speed) * Math.PI)) / 2);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [active, speed]);
  return t;
};

export const StickFigure = ({ poses = ["stand", "armsUp"], animate = true, size = 96, speed = 1100, color = "var(--ink)", className = "" }) => {
  const a = POSES[poses[0]] || POSES.stand;
  const b = POSES[poses[1]] || a;
  const t = useLoop(animate && a !== b, speed);
  const j = animate ? lerp(a, b, t) : a;
  const floor = Math.max(...j.map((p) => p[1])) > 91 ? 95.5 : 90.5;
  return (
    <svg viewBox="-4 -8 108 108" width={size} height={size} className={className} aria-hidden="true" data-testid="stick-figure">
      <line x1="0" x2="100" y1={floor + 2} y2={floor + 2} stroke="var(--line)" strokeWidth="2" strokeLinecap="round" />
      {BONES.map(([s, e], i) => (
        <line key={i} x1={j[s][0]} y1={j[s][1]} x2={j[e][0]} y2={j[e][1]} stroke={color} strokeOpacity={BACK.has(i) ? 0.45 : 1}
          strokeWidth="4.5" strokeLinecap="round" />
      ))}
      <circle cx={j[0][0]} cy={j[0][1]} r="6.5" fill={color} />
    </svg>
  );
};
