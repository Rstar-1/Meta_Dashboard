import { useEffect, useId, useMemo, useRef, useState } from "react";

const CENTER = 440;
const TICK_COUNT = 90;
const BLADE_COUNT = 180;
const DIAGONAL_ANGLES = [45, 135, 225, 315];
const SIDE_OFFSETS = [-132, -66, 0, 66, 132];

const polarToCartesian = (radius, angleDeg) => {
  const rad = (angleDeg * Math.PI) / 180;
  return [CENTER + radius * Math.sin(rad), CENTER - radius * Math.cos(rad)];
};

const describeArc = (radius, startAngle, endAngle) => {
  const start = polarToCartesian(radius, startAngle);
  const end = polarToCartesian(radius, endAngle);
  return `M${start[0]} ${start[1]} A${radius} ${radius} 0 0 1 ${end[0]} ${end[1]}`;
};

const easeInOutQuad = (t) =>
  t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;

const HUD_STYLES = `
@import url("https://fonts.googleapis.com/css2?family=Rajdhani:wght@400;500;600&display=swap");

.hud-loader-root {
  --hud-bg: #020403;
  --hud-mint: #35f2b0;
  --hud-lime: #1fff8a;
  --hud-line: #1b4a3c;
  --hud-text: #d8fff0;
  --hud-dim: #6c8f82;
  position: fixed;
  inset: 0;
  z-index: 9999;
  color: var(--hud-text);
  background: transparent;
  overflow: hidden;
  pointer-events: auto;
}

.hud-loader-root.out {
  pointer-events: none;
}

.hud-loader-root,
.hud-loader-root * {
  box-sizing: border-box;
  font-family: "Rajdhani", "Segoe UI", system-ui, sans-serif !important;
}

.hud-loader-bg {
  position: fixed;
  inset: 0;
  z-index: 0;
  pointer-events: none;
  transition: opacity 0.8s ease;
  background:
    radial-gradient(ellipse 55% 45% at 12% 0%, #1d2321 0, transparent 70%),
    radial-gradient(ellipse 80% 70% at 50% 50%, transparent 45%, #000 100%),
    radial-gradient(circle, #2a4a40 1.3px, transparent 1.8px) 0 0 / 90px 90px,
    linear-gradient(#0f1c18 1px, transparent 1px) 0 0 / 90px 90px,
    linear-gradient(90deg, #0f1c18 1px, transparent 1px) 0 0 / 90px 90px,
    #020403;
}

.hud-loader-root.out .hud-loader-bg {
  opacity: 0;
}

.hud-loader-bg::after {
  content: "";
  position: absolute;
  inset: 0;
  opacity: 0.16;
  mix-blend-mode: screen;
  background: url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='300' height='300'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.8' numOctaves='2'/><feColorMatrix values='0 0 0 0 .3 0 0 0 0 .5 0 0 0 0 .45 0 0 0 .6 0'/></filter><rect width='300' height='300' filter='url(%23n)'/></svg>");
}

.hud-loader-stage {
  position: fixed;
  inset: 0;
  z-index: 2;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: opacity 0.8s ease, transform 0.8s ease, filter 0.8s ease;
}

.hud-loader-stage.out {
  opacity: 0;
  transform: scale(1.5);
  filter: blur(8px);
  pointer-events: none;
}

.hud-loader-svg {
  width: min(96vw, 94vh, 800px);
  height: auto;
  overflow: visible;
}

.hud-loader-spin {
  transform-origin: 440px 440px;
  animation: hudLoaderSpin 40s linear infinite;
}

.hud-loader-arc {
  transition: stroke-dasharray 0.9s ease;
}

@keyframes hudLoaderSpin {
  to {
    transform: rotate(360deg);
  }
}

@media (prefers-reduced-motion: reduce) {
  .hud-loader-spin {
    animation: none;
  }
  .hud-loader-stage {
    transition: none;
  }
}
`;

const Loader = ({
  duration = 5200,
  title = "CODE COMPILATOR",
  loadingLabel = "LOADING..",
  completeLabel = "COMPLETE",
  subLabel = "POSITION",
  syntaxPrefix = "SYNTAX",
  onComplete,
}) => {
  const gradientId = useId().replace(/:/g, "");
  const [progress, setProgress] = useState(0);
  const [isExiting, setIsExiting] = useState(false);
  const onCompleteRef = useRef(onComplete);

  useEffect(() => {
    onCompleteRef.current = onComplete;
  }, [onComplete]);

  const ticks = useMemo(
    () =>
      Array.from({ length: TICK_COUNT }, (_, i) => {
        const angle = i * 4;
        const innerRadius = 394 - (i % 5 ? 9 : 18);
        const [x1, y1] = polarToCartesian(394, angle);
        const [x2, y2] = polarToCartesian(innerRadius, angle);
        return {
          key: i,
          x1,
          y1,
          x2,
          y2,
          strokeWidth: i % 5 ? 1.2 : 2,
        };
      }),
    []
  );

  const blades = useMemo(
    () =>
      Array.from({ length: BLADE_COUNT }, (_, i) => {
        const [x1, y1] = polarToCartesian(303, i * 2);
        const [x2, y2] = polarToCartesian(341, i * 2 + 5);
        return { key: i, x1, y1, x2, y2 };
      }),
    []
  );

  const diagonalMarks = useMemo(
    () =>
      DIAGONAL_ANGLES.map((deg) => {
        const [x1, y1] = polarToCartesian(354, deg);
        const [x2, y2] = polarToCartesian(392, deg);
        const [lx, ly] = polarToCartesian(420, deg);
        const [ix1, iy1] = polarToCartesian(104, deg);
        const [ix2, iy2] = polarToCartesian(215, deg);
        const rot = deg > 90 && deg < 270 ? deg - 180 : deg;
        return { deg, x1, y1, x2, y2, lx, ly, ix1, iy1, ix2, iy2, rot };
      }),
    []
  );

  const sideCircles = useMemo(
    () =>
      SIDE_OFFSETS.map((y) => {
        const x = Math.sqrt(425 * 425 - y * y);
        return { y, leftX: CENTER - x, rightX: CENTER + x, cy: CENTER + y };
      }),
    []
  );

  useEffect(() => {
    let rafId;
    let exitTimerId;
    let completeTimerId;
    const startTime = performance.now();

    const step = (now) => {
      const p = Math.min((now - startTime) / duration, 1);
      const val = easeInOutQuad(p) * 100;
      setProgress(val);

      if (p < 1) {
        rafId = requestAnimationFrame(step);
      } else if (typeof onCompleteRef.current === "function") {
        exitTimerId = setTimeout(() => {
          setIsExiting(true);
          completeTimerId = setTimeout(() => {
            onCompleteRef.current?.();
          }, 800);
        }, 700);
      }
    };

    rafId = requestAnimationFrame(step);

    return () => {
      cancelAnimationFrame(rafId);
      clearTimeout(exitTimerId);
      clearTimeout(completeTimerId);
    };
  }, [duration]);

  const isDone = progress >= 100;
  const activeTicks = Math.floor((progress / 100) * TICK_COUNT);
  const activeBlades = Math.floor((progress / 100) * BLADE_COUNT);
  const syntaxCount = 100 + Math.floor(progress * 2.74);

  return (
    <div className={`hud-loader-root${isExiting ? " out" : ""}`} aria-live="polite">
      <style>{HUD_STYLES}</style>
      <div className="hud-loader-bg" />
      <main className={`hud-loader-stage${isExiting ? " out" : ""}`}>
        <svg
          className="hud-loader-svg"
          viewBox="0 0 880 880"
          role="img"
          aria-label="Loading"
        >
          <defs>
            <radialGradient id={gradientId}>
              <stop offset="0" stopColor="#03100c" stopOpacity="1" />
              <stop offset="0.8" stopColor="#041511" stopOpacity="1" />
              <stop offset="0.93" stopColor="#0d5646" stopOpacity="1" />
              <stop offset="1" stopColor="#35f2b0" stopOpacity="0.6" />
            </radialGradient>
          </defs>

          {/* Top pointer */}
          <polygon points="428,6 452,6 440,28" fill="#fff" />

          {/* Outer 90 degree ticks */}
          {ticks.map((t, idx) => (
            <line
              key={t.key}
              x1={t.x1}
              y1={t.y1}
              x2={t.x2}
              y2={t.y2}
              stroke={idx < activeTicks ? "#35f2b0" : "#33503f"}
              strokeWidth={t.strokeWidth}
            />
          ))}

          {/* Diagonal degree lines and labels */}
          {diagonalMarks.map((d) => (
            <g key={d.deg}>
              <line
                x1={d.x1}
                y1={d.y1}
                x2={d.x2}
                y2={d.y2}
                stroke="#35f2b0"
                strokeWidth="1.6"
              />
              <text
                x={d.lx}
                y={d.ly}
                textAnchor="middle"
                dominantBaseline="middle"
                fontSize="24"
                fill="#35f2b0"
                transform={`rotate(${d.rot} ${d.lx} ${d.ly})`}
              >
                {d.deg}
              </text>
            </g>
          ))}

          {/* Side outer arcs */}
          <path
            d={describeArc(380, 62, 118)}
            fill="none"
            stroke="#cfeee2"
            strokeWidth="1.3"
            opacity="0.7"
          />
          <path
            d={describeArc(380, 242, 298)}
            fill="none"
            stroke="#cfeee2"
            strokeWidth="1.3"
            opacity="0.7"
          />

          {/* Side alignment circles */}
          {sideCircles.map((c) => (
            <g key={c.y}>
              <circle
                cx={c.leftX}
                cy={c.cy}
                r="7"
                fill="none"
                stroke="#cfeee2"
                strokeWidth="1.5"
              />
              <circle
                cx={c.rightX}
                cy={c.cy}
                r="7"
                fill="none"
                stroke="#cfeee2"
                strokeWidth="1.5"
              />
            </g>
          ))}

          {/* Outer double rings */}
          <circle
            cx={CENTER}
            cy={CENTER}
            r="350"
            fill="none"
            stroke="#e6fff6"
            strokeWidth="1.6"
          />
          <circle
            cx={CENTER}
            cy={CENTER}
            r="345"
            fill="none"
            stroke="#e6fff6"
            strokeWidth="0.8"
            opacity="0.5"
          />

          {/* 180 slanted blade segments */}
          {blades.map((b, idx) => (
            <line
              key={b.key}
              x1={b.x1}
              y1={b.y1}
              x2={b.x2}
              y2={b.y2}
              stroke={idx < activeBlades ? "#35f2b0" : "#8aa39a"}
              strokeWidth="1.4"
              opacity={idx < activeBlades ? 0.95 : 0.55}
            />
          ))}

          {/* Core rings and gradient backdrop */}
          <circle
            cx={CENTER}
            cy={CENTER}
            r="300"
            fill="none"
            stroke="#e6fff6"
            strokeWidth="1.4"
          />
          <circle
            cx={CENTER}
            cy={CENTER}
            r="296"
            fill={`url(#${gradientId})`}
            stroke="#1f8a70"
            strokeWidth="2"
          />

          {/* Progress track and active arc */}
          <circle
            cx={CENTER}
            cy={CENTER}
            r="262"
            fill="none"
            stroke="#0f4034"
            strokeWidth="14"
            opacity="0.7"
          />
          <circle
            className="hud-loader-arc"
            cx={CENTER}
            cy={CENTER}
            r="262"
            fill="none"
            stroke="#2de0a8"
            strokeWidth="14"
            strokeLinecap="round"
            strokeDasharray={`${(progress / 100) * 1646} 2000`}
            transform="rotate(-90 440 440)"
            style={{ filter: "drop-shadow(0 0 8px #2de0a8)" }}
          />

          {/* Top chevron */}
          <path
            d="M414 192L440 214L466 192"
            fill="none"
            stroke="#35f2b0"
            strokeWidth="3"
          />

          {/* Spinning dashed ring */}
          <circle
            className="hud-loader-spin"
            cx={CENTER}
            cy={CENTER}
            r="222"
            fill="none"
            stroke="#cfeee2"
            strokeWidth="1.4"
            strokeDasharray="2 5"
            opacity="0.65"
          />

          {/* Bottom dotted arc */}
          <path
            d={describeArc(270, 150, 210)}
            fill="none"
            stroke="#35f2b0"
            strokeWidth="6"
            strokeDasharray="1 9"
            strokeLinecap="round"
            style={{ filter: "drop-shadow(0 0 6px #35f2b0)" }}
          />

          {/* Inner diagonal crosshairs */}
          {diagonalMarks.map((d) => (
            <line
              key={`inner-${d.deg}`}
              x1={d.ix1}
              y1={d.iy1}
              x2={d.ix2}
              y2={d.iy2}
              stroke="#cfeee2"
              strokeWidth="1.3"
              opacity="0.8"
            />
          ))}

          {/* Center brackets & status LEDs */}
          <path
            d="M342 518V532H400M538 518V532H480"
            fill="none"
            stroke="#e6fff6"
            strokeWidth="2"
          />
          <circle
            cx="365"
            cy="345"
            r="6"
            fill="#1fff8a"
            style={{ filter: "drop-shadow(0 0 6px #1fff8a)" }}
          />
          <circle
            cx="515"
            cy="345"
            r="6"
            fill="#1fff8a"
            style={{ filter: "drop-shadow(0 0 6px #1fff8a)" }}
          />

          {/* Center HUD telemetry readouts */}
          <text
            x={CENTER}
            y="382"
            textAnchor="middle"
            fontSize="23"
            fill="#35f2b0"
            letterSpacing="1.5"
          >
            {title}
          </text>
          <text
            x={CENTER}
            y="478"
            textAnchor="middle"
            fontSize="84"
            fontWeight="500"
            fill="#43f0bf"
          >
            {Math.floor(progress)}%
          </text>
          <text
            x={CENTER}
            y="522"
            textAnchor="middle"
            fontSize="30"
            fill={isDone ? "#35f2b0" : "#5f736b"}
            letterSpacing="2"
          >
            {isDone ? completeLabel : loadingLabel}
          </text>
          <rect
            x="432"
            y="552"
            width="16"
            height="42"
            rx="7"
            fill="#1fff8a"
            style={{ filter: "drop-shadow(0 0 8px #1fff8a)" }}
          />
          <text
            x={CENTER}
            y="632"
            textAnchor="middle"
            fontSize="36"
            fill="#e8fff6"
          >
            {syntaxPrefix} - {syntaxCount}
          </text>
          <text
            x={CENTER}
            y="660"
            textAnchor="middle"
            fontSize="22"
            fill="#cfeee2"
          >
            {subLabel}
          </text>
        </svg>
      </main>
    </div>
  );
};

export default Loader;
