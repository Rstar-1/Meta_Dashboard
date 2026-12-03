import React from "react";

let hasCompletedOnce = false;

const C = 440;
const TICKS = 90;
const BLADES = 180;
const DIAGONALS = [45, 135, 225, 315];
const SIDES = [-132, -66, 0, 66, 132];

const polar = (r, deg) => {
  const a = (deg * Math.PI) / 180;
  return [C + r * Math.sin(a), C - r * Math.cos(a)];
};

const arc = (r, s, e) => `M${polar(r, s)} A${r} ${r} 0 0 1 ${polar(r, e)}`;
const ease = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);

const StaticHud = React.memo(({ gradientId, title, subLabel }) => {
  const geometry = React.useMemo(() => ({
    diagonals: DIAGONALS.map((deg) => ({
      deg,
      outer: [...polar(354, deg), ...polar(392, deg)],
      inner: [...polar(104, deg), ...polar(215, deg)],
      label: polar(420, deg),
      rot: deg > 90 && deg < 270 ? deg - 180 : deg,
    })),
    sideCircles: SIDES.flatMap((y) => {
      const x = Math.sqrt(425 ** 2 - y ** 2);
      return [-1, 1].map((s) => ({ key: `${y}-${s}`, cx: C + s * x, cy: C + y }));
    }),
    arcs: [arc(380, 62, 118), arc(380, 242, 298)],
    bottomArc: arc(270, 150, 210),
  }), []);

  return (
    <>
      <defs>
        <radialGradient id={gradientId}>
          <stop offset="0" stopColor="#03100c" />
          <stop offset=".8" stopColor="#041511" />
          <stop offset=".93" stopColor="#0d5646" />
          <stop offset="1" stopColor="#35f2b0" stopOpacity=".6" />
        </radialGradient>
      </defs>

      <polygon points="428,6 452,6 440,28" fill="#fff" />

      {geometry.diagonals.map(({ deg, outer, inner, label: [lx, ly], rot }) => (
        <g key={deg}>
          <line x1={outer[0]} y1={outer[1]} x2={outer[2]} y2={outer[3]} stroke="#35f2b0" strokeWidth="1.6" />
          <text
            x={lx}
            y={ly}
            textAnchor="middle"
            dominantBaseline="middle"
            fontSize="24"
            fill="#35f2b0"
            transform={`rotate(${rot} ${lx} ${ly})`}
          >
            {deg}
          </text>
          <line x1={inner[0]} y1={inner[1]} x2={inner[2]} y2={inner[3]} stroke="#cfeee2" strokeWidth="1.3" opacity=".8" />
        </g>
      ))}

      {geometry.arcs.map((d, i) => (
        <path key={i} d={d} fill="none" stroke="#cfeee2" strokeWidth="1.3" opacity=".7" />
      ))}

      {geometry.sideCircles.map(({ key, cx, cy }) => (
        <circle key={key} cx={cx} cy={cy} r="7" fill="none" stroke="#cfeee2" strokeWidth="1.5" />
      ))}

      {[350, 345].map((r) => (
        <circle
          key={r}
          cx={C}
          cy={C}
          r={r}
          fill="none"
          stroke="#e6fff6"
          strokeWidth={r === 350 ? 1.6 : 0.8}
          opacity={r === 350 ? 1 : 0.5}
        />
      ))}

      <circle cx={C} cy={C} r="300" fill="none" stroke="#e6fff6" strokeWidth="1.4" />
      <circle cx={C} cy={C} r="296" fill={`url(#${gradientId})`} stroke="#1f8a70" strokeWidth="2" />
      <circle cx={C} cy={C} r="262" fill="none" stroke="#0f4034" strokeWidth="14" opacity=".7" />
      <path d="M414 192L440 214L466 192" fill="none" stroke="#35f2b0" strokeWidth="3" />
      <circle className="hud-loader-spin" cx={C} cy={C} r="222" fill="none" stroke="#cfeee2" strokeWidth="1.4" strokeDasharray="2 5" opacity=".65" />
      <path d={geometry.bottomArc} fill="none" stroke="#35f2b0" strokeWidth="6" strokeDasharray="1 9" strokeLinecap="round" style={{ filter: "drop-shadow(0 0 6px #35f2b0)" }} />
      <path d="M342 518V532H400M538 518V532H480" fill="none" stroke="#e6fff6" strokeWidth="2" />

      {[365, 515].map((x) => (
        <circle key={x} cx={x} cy="345" r="6" fill="#1fff8a" style={{ filter: "drop-shadow(0 0 6px #1fff8a)" }} />
      ))}

      <text x={C} y="382" textAnchor="middle" fontSize="23" fill="#35f2b0" letterSpacing="1.5">{title}</text>
      <rect x="432" y="552" width="16" height="42" rx="7" fill="#1fff8a" style={{ filter: "drop-shadow(0 0 8px #1fff8a)" }} />
      <text x={C} y="660" textAnchor="middle" fontSize="22" fill="#cfeee2">{subLabel}</text>
    </>
  );
});
StaticHud.displayName = "StaticHud";

const Loader = React.memo(({
  duration = 5200,
  title = "CODE COMPILATOR",
  loadingLabel = "LOADING..",
  completeLabel = "COMPLETE",
  subLabel = "POSITION",
  syntaxPrefix = "SYNTAX",
  once = true,
  onComplete,
}) => {
  const shouldSkip = once && hasCompletedOnce;
  const id = React.useId().replace(/:/g, "");
  const [progress, setProgress] = React.useState(0);
  const [exiting, setExiting] = React.useState(false);
  const callbackRef = React.useRef(onComplete);

  React.useEffect(() => {
    callbackRef.current = onComplete;
  }, [onComplete]);

  const { ticks, blades } = React.useMemo(() => ({
    ticks: Array.from({ length: TICKS }, (_, i) => {
      const [x1, y1] = polar(394, i * 4);
      const [x2, y2] = polar(394 - (i % 5 ? 9 : 18), i * 4);
      return { key: i, x1, y1, x2, y2, strokeWidth: i % 5 ? 1.2 : 2 };
    }),
    blades: Array.from({ length: BLADES }, (_, i) => {
      const [x1, y1] = polar(303, i * 2);
      const [x2, y2] = polar(341, i * 2 + 5);
      return { key: i, x1, y1, x2, y2 };
    }),
  }), []);

  const triggerExit = React.useCallback(() => {
    setExiting(true);
    return setTimeout(() => {
      if (once) hasCompletedOnce = true;
      callbackRef.current?.();
    }, 800);
  }, [once]);

  React.useEffect(() => {
    if (shouldSkip) {
      callbackRef.current?.();
      return undefined;
    }

    let raf, exitTimer, doneTimer;
    const start = performance.now();

    const step = (now) => {
      const p = Math.min((now - start) / Math.max(duration, 1), 1);
      setProgress(ease(p) * 100);
      if (p < 1) {
        raf = requestAnimationFrame(step);
      } else {
        exitTimer = setTimeout(() => { doneTimer = triggerExit(); }, 700);
      }
    };

    raf = requestAnimationFrame(step);
    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(exitTimer);
      clearTimeout(doneTimer);
    };
  }, [duration, shouldSkip, triggerExit]);

  if (shouldSkip) return null;

  const pct = Math.floor(progress);
  const done = progress >= 100;
  const ticksActive = Math.floor((progress * TICKS) / 100);
  const bladesActive = Math.floor((progress * BLADES) / 100);

  return (
    <div className={`hud-loader-root${exiting ? " out" : ""}`} aria-live="polite">
      <div className="hud-loader-bg" />
      <main className={`hud-loader-stage${exiting ? " out" : ""}`}>
        <svg className="hud-loader-svg" viewBox="0 0 880 880" role="img" aria-label={`Loading ${pct}%`}>
          <StaticHud gradientId={id} title={title} subLabel={subLabel} />

          {ticks.map(({ key, x1, y1, x2, y2, strokeWidth }, i) => (
            <line key={key} x1={x1} y1={y1} x2={x2} y2={y2} stroke={i < ticksActive ? "#35f2b0" : "#33503f"} strokeWidth={strokeWidth} />
          ))}

          {blades.map(({ key, x1, y1, x2, y2 }, i) => {
            const active = i < bladesActive;
            return <line key={key} x1={x1} y1={y1} x2={x2} y2={y2} stroke={active ? "#35f2b0" : "#8aa39a"} strokeWidth="1.4" opacity={active ? 0.95 : 0.55} />;
          })}

          <circle
            className="hud-loader-arc"
            cx={C}
            cy={C}
            r="262"
            fill="none"
            stroke="#2de0a8"
            strokeWidth="14"
            strokeLinecap="round"
            strokeDasharray={`${progress * 16.46} 2000`}
            transform="rotate(-90 440 440)"
            style={{ filter: "drop-shadow(0 0 8px #2de0a8)" }}
          />

          <text x={C} y="478" textAnchor="middle" fontSize="84" fontWeight="500" fill="#43f0bf">{pct}%</text>
          <text x={C} y="522" textAnchor="middle" fontSize="30" fill={done ? "#35f2b0" : "#5f736b"} letterSpacing="2">
            {done ? completeLabel : loadingLabel}
          </text>
          <text x={C} y="632" textAnchor="middle" fontSize="36" fill="#e8fff6">
            {syntaxPrefix} - {100 + Math.floor(progress * 2.74)}
          </text>
        </svg>
      </main>
    </div>
  );
});
Loader.displayName = "Loader";

export default Loader;
