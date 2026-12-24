// Local adaptation of 21st.dev #55842 · Original in sources/55842.json
"use client";

import * as React from "react";

export interface AIFlywheelItem {
  /** Unique, stable value reported by `onValueChange`. */
  value: string;
  /** Name shown in the hub and announced to screen readers. */
  label: string;
  /** Secondary line under the name, for example the maker. */
  description?: string;
  /** One or two characters shown on the segment when no `icon` is given. */
  symbol?: string;
  /** Custom mark for the segment. Replaces `symbol`. */
  icon?: React.ReactNode;
  /** Any CSS colour. Defaults to the theme's chart colours, in order. */
  accent?: string;
}

export interface AIFlywheelProps
  extends Omit<
    React.ComponentPropsWithoutRef<"div">,
    "defaultValue" | "onChange" | "children"
  > {
  /** Segments of the wheel, clockwise. Works best with 3 to 8. */
  items: AIFlywheelItem[];
  /** Selected value (controlled). */
  value?: string;
  /** Initially selected value (uncontrolled). Defaults to the first item. */
  defaultValue?: string;
  /** Called once per spin, when the wheel reaches its final segment. */
  onValueChange?: (value: string) => void;
  /** How long a flick keeps the wheel turning. 0.25 is light, 3 is heavy. */
  inertia?: number;
  /** Advance by itself until the user takes over. Pauses on hover and focus. */
  autoPlay?: boolean;
  /** Seconds between automatic steps. */
  interval?: number;
  /** Show the outer gauge that lights up with the wheel's speed. */
  showGauge?: boolean;
  /** Accessible name of the control. */
  label?: string;
}

const C = 200;
const OUTER = 170;
const INNER = 103;
const TICKS = 90;
const MAX_SPEED = 1500;

const round = (n: number) => Math.round(n * 1000) / 1000;
const mod = (n: number, m: number) => ((n % m) + m) % m;
const clamp = (n: number, min: number, max: number) =>
  Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : min;
const cx = (...parts: Array<string | false | undefined>) =>
  parts.filter(Boolean).join(" ");

/** Ring segment centred on 12 o'clock with parallel gaps and round corners. */
function segmentPath(step: number, gap = 3, corner = 9) {
  const half = ((step / 2) * Math.PI) / 180;
  const at = (radius: number, angle: number) =>
    `${round(C + radius * Math.sin(angle))} ${round(C - radius * Math.cos(angle))}`;
  const inset = gap + corner;
  const outerArc = half - Math.asin(inset / (OUTER - corner));
  const innerArc = half - Math.asin(inset / (INNER + corner));
  const outerLen = Math.sqrt((OUTER - corner) ** 2 - inset ** 2);
  const innerLen = Math.sqrt((INNER + corner) ** 2 - inset ** 2);
  const side = (len: number, sign: 1 | -1) =>
    at(Math.hypot(len, gap), sign * (half - Math.atan2(gap, len)));
  const bend = `A ${corner} ${corner} 0 0 1`;
  return [
    `M ${at(OUTER, -outerArc)}`,
    `A ${OUTER} ${OUTER} 0 0 1 ${at(OUTER, outerArc)}`,
    `${bend} ${side(outerLen, 1)}`,
    `L ${side(innerLen, 1)}`,
    `${bend} ${at(INNER, innerArc)}`,
    `A ${INNER} ${INNER} 0 0 0 ${at(INNER, -innerArc)}`,
    `${bend} ${side(innerLen, -1)}`,
    `L ${side(outerLen, -1)}`,
    `${bend} ${at(OUTER, -outerArc)}`,
    "Z",
  ].join(" ");
}

const tickLines = Array.from({ length: TICKS }, (_, i) => {
  const deg = (i * 360) / TICKS;
  const a = (deg * Math.PI) / 180;
  return {
    distance: Math.min(deg, 360 - deg),
    x1: round(C + 184 * Math.sin(a)),
    y1: round(C - 184 * Math.cos(a)),
    x2: round(C + 192 * Math.sin(a)),
    y2: round(C - 192 * Math.cos(a)),
  };
});

export function AIFlywheel({
  items,
  value,
  defaultValue,
  onValueChange,
  inertia = 1,
  autoPlay = false,
  interval = 3,
  showGauge = true,
  label = "AI model",
  className,
  style,
  ...props
}: AIFlywheelProps) {
  const count = items.length;
  const step = 360 / Math.max(count, 1);
  const indexOf = (v: string | undefined) =>
    Math.max(0, items.findIndex((item) => item.value === v));

  const [initialIndex] = React.useState(() => indexOf(value ?? defaultValue));
  // `selected` is the committed choice; `passing` is whatever is under the pointer.
  const [selected, setSelected] = React.useState(initialIndex);
  const [passing, setPassing] = React.useState(initialIndex);
  const [dragging, setDragging] = React.useState(false);
  const [takenOver, setTakenOver] = React.useState(false);

  const rootRef = React.useRef<HTMLDivElement>(null);
  const tickRefs = React.useRef<Array<SVGLineElement | null>>([]);
  const buttonRefs = React.useRef<Array<HTMLButtonElement | null>>([]);
  const latest = React.useRef({ items, onValueChange, step, count, inertia });
  const motion = React.useRef({
    angle: -initialIndex * step,
    target: -initialIndex * step,
    velocity: 0,
    stiffness: 9,
    damping: 0.8,
    frame: 0,
    time: 0,
    committed: initialIndex,
    passing: initialIndex,
  });
  const drag = React.useRef({
    id: -1,
    moved: false,
    startX: 0,
    startY: 0,
    pointer: 0,
    time: 0,
  });
  const paused = React.useRef({ hover: false, focus: false, hidden: false });

  React.useEffect(() => {
    latest.current = { items, onValueChange, step, count, inertia };
  });

  /** Write the current angle and speed straight to the DOM. */
  const paint = React.useCallback(() => {
    const m = motion.current;
    const { step: s, count: n } = latest.current;
    rootRef.current?.style.setProperty("--fw-angle", `${round(m.angle)}deg`);
    const reach = 7 + 173 * Math.min(1, Math.abs(m.velocity) / 700);
    tickRefs.current.forEach((line, i) => {
      if (!line) return;
      const lit = clamp((reach - tickLines[i].distance) / 14, 0, 1);
      line.style.opacity = String(round(lit));
    });
    const index = mod(Math.round(-m.angle / s), n);
    if (index !== m.passing) {
      m.passing = index;
      setPassing(index);
    }
  }, []);

  const commit = React.useCallback((index: number) => {
    const m = motion.current;
    if (m.committed === index) return;
    m.committed = index;
    setSelected(index);
    const item = latest.current.items[index];
    if (item) latest.current.onValueChange?.(item.value);
  }, []);

  const run = React.useCallback(() => {
    const m = motion.current;
    cancelAnimationFrame(m.frame);
    const targetIndex = () =>
      mod(Math.round(-m.target / latest.current.step), latest.current.count);

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      m.angle = m.target;
      m.velocity = 0;
      paint();
      commit(targetIndex());
      return;
    }

    m.time = performance.now();
    const tick = (now: number) => {
      const elapsed = clamp((now - m.time) / 1000, 0, 0.05);
      m.time = now;
      const h = elapsed / 6;
      for (let i = 0; i < 6; i++) {
        const force =
          -(m.stiffness ** 2) * (m.angle - m.target) -
          2 * m.damping * m.stiffness * m.velocity;
        m.velocity += force * h;
        m.angle += m.velocity * h;
      }
      const left = Math.abs(m.angle - m.target);
      const done = left < 0.05 && Math.abs(m.velocity) < 1;
      if (done) {
        m.angle = m.target;
        m.velocity = 0;
      }
      paint();
      if (left < latest.current.step / 2) commit(targetIndex());
      if (!done) m.frame = requestAnimationFrame(tick);
    };
    m.frame = requestAnimationFrame(tick);
  }, [commit, paint]);

  /** Turn by whole segments. Positive moves to the next item. */
  const turn = React.useCallback(
    (by: number) => {
      const m = motion.current;
      const s = latest.current.step;
      m.target = (Math.round(m.target / s) - by) * s;
      m.stiffness = 9;
      m.damping = 0.8;
      run();
    },
    [run],
  );

  /** Turn to an item along the shortest way round. */
  const goTo = React.useCallback(
    (index: number) => {
      const { step: s, count: n } = latest.current;
      const from = mod(Math.round(-motion.current.target / s), n);
      let by = mod(index - from, n);
      if (by > n / 2) by -= n;
      turn(by);
    },
    [turn],
  );

  // Follow the controlled value.
  const controlledIndex = value === undefined ? -1 : indexOf(value);
  React.useEffect(() => {
    if (controlledIndex < 0 || controlledIndex === motion.current.committed) return;
    motion.current.committed = controlledIndex;
    setSelected(controlledIndex);
    goTo(controlledIndex);
  }, [controlledIndex, goTo]);

  // Re-seat the wheel when the number of segments changes.
  React.useEffect(() => {
    const m = motion.current;
    if (count === 0) return;
    cancelAnimationFrame(m.frame);
    const index = Math.min(m.committed, count - 1);
    m.angle = m.target = -index * step;
    m.velocity = 0;
    paint();
    commit(index);
    return () => cancelAnimationFrame(m.frame);
  }, [commit, count, paint, step]);

  React.useEffect(() => {
    const root = rootRef.current;
    if (!root || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(([entry]) => {
      paused.current.hidden = !entry.isIntersecting;
    });
    observer.observe(root);
    return () => observer.disconnect();
  }, []);

  const playing = autoPlay && !takenOver && count > 1;
  const delay = clamp(interval, 1, 60) * 1000;
  React.useEffect(() => {
    if (!playing) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = window.setInterval(() => {
      const p = paused.current;
      if (p.hover || p.focus || p.hidden || document.hidden) return;
      turn(1);
    }, delay);
    return () => window.clearInterval(timer);
  }, [delay, playing, turn]);

  const locate = (event: React.PointerEvent | React.MouseEvent) => {
    const box = rootRef.current!.getBoundingClientRect();
    const x = event.clientX - box.left - box.width / 2;
    const y = event.clientY - box.top - box.height / 2;
    return {
      angle: (Math.atan2(x, -y) * 180) / Math.PI,
      radius: (Math.hypot(x, y) / box.width) * 2 * C,
    };
  };

  const onPointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    d.moved = false;
    if (event.button !== 0 || d.id !== -1) return;
    const { angle, radius } = locate(event);
    if (radius < INNER - 8 || radius > C) return;
    d.id = event.pointerId;
    d.startX = event.clientX;
    d.startY = event.clientY;
    d.pointer = angle;
    d.time = event.timeStamp;
  };

  const onPointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    const m = motion.current;
    if (d.id !== event.pointerId) return;
    if (!d.moved) {
      if (Math.hypot(event.clientX - d.startX, event.clientY - d.startY) < 5) return;
      d.moved = true;
      cancelAnimationFrame(m.frame);
      m.velocity = 0;
      event.currentTarget.setPointerCapture(event.pointerId);
      setDragging(true);
      setTakenOver(true);
    }
    const { angle } = locate(event);
    const delta = mod(angle - d.pointer + 180, 360) - 180;
    const elapsed = Math.max(1, event.timeStamp - d.time) / 1000;
    const blend = 1 - Math.exp(-elapsed / 0.04);
    m.angle += delta;
    m.velocity += (clamp(delta / elapsed, -MAX_SPEED, MAX_SPEED) - m.velocity) * blend;
    d.pointer = angle;
    d.time = event.timeStamp;
    paint();
  };

  const onPointerEnd = (event: React.PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    const m = motion.current;
    if (d.id !== event.pointerId) return;
    d.id = -1;
    if (!d.moved) return;
    setDragging(false);
    // A pause before letting go means "place", not "throw".
    if (event.timeStamp - d.time > 80) m.velocity = 0;
    const drop = 1.9 / clamp(latest.current.inertia, 0.25, 3);
    const s = latest.current.step;
    m.target = Math.round((m.angle + m.velocity / drop) / s) * s;
    const flicked = Math.abs(m.velocity) > 150;
    m.stiffness = flicked ? drop : 9;
    m.damping = flicked ? 1 : 0.8;
    run();
  };

  const onRingClick = (event: React.MouseEvent<HTMLDivElement>) => {
    if (drag.current.moved) {
      drag.current.moved = false;
      return;
    }
    const { angle, radius } = locate(event);
    if (radius < INNER || radius > OUTER + 6) return;
    const index = mod(Math.round((angle - motion.current.angle) / step), count);
    setTakenOver(true);
    goTo(index);
    buttonRefs.current[index]?.focus({ preventScroll: true });
  };

  const onKeyDown = (event: React.KeyboardEvent, index: number) => {
    const next: Record<string, number> = {
      ArrowRight: index + 1,
      ArrowDown: index + 1,
      ArrowLeft: index - 1,
      ArrowUp: index - 1,
      Home: 0,
      End: count - 1,
    };
    if (!(event.key in next)) return;
    event.preventDefault();
    const to = mod(next[event.key], count);
    setTakenOver(true);
    goTo(to);
    buttonRefs.current[to]?.focus({ preventScroll: true });
  };

  const path = React.useMemo(
    () => (count > 1 ? segmentPath(step) : ""),
    [count, step],
  );
  const accentOf = (index: number) =>
    items[index]?.accent ?? `var(--chart-${(index % 5) + 1}, var(--primary))`;
  const accent = accentOf(passing);

  if (count < 2) return null;

  return (
    <div
      {...props}
      ref={rootRef}
      role="radiogroup"
      aria-label={label}
      className={cx(
        "relative mx-auto aspect-square w-full max-w-lg touch-pan-y select-none text-foreground",
        dragging ? "cursor-grabbing" : "cursor-grab",
        className,
      )}
      style={
        {
          containerType: "inline-size",
          "--fw-angle": `${round(-initialIndex * step)}deg`,
          ...style,
        } as React.CSSProperties
      }
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerEnd}
      onPointerCancel={onPointerEnd}
      onClick={onRingClick}
      onPointerEnter={(event) => {
        paused.current.hover = event.pointerType === "mouse";
      }}
      onPointerLeave={() => {
        paused.current.hover = false;
      }}
      onFocus={() => {
        paused.current.focus = true;
      }}
      onBlur={() => {
        paused.current.focus = false;
      }}
    >
      <svg viewBox="0 0 400 400" aria-hidden="true" className="absolute inset-0 size-full overflow-visible">
        {showGauge &&
          tickLines.map(({ x1, y1, x2, y2, distance }, i) => (
            <React.Fragment key={i}>
              <line x1={x1} y1={y1} x2={x2} y2={y2} strokeWidth="1.5" strokeLinecap="round" className="stroke-foreground/20" />
              <line
                ref={(node) => {
                  tickRefs.current[i] = node;
                }}
                x1={x1}
                y1={y1}
                x2={x2}
                y2={y2}
                strokeWidth="2.5"
                strokeLinecap="round"
                className="transition-[stroke] duration-300"
                style={{ stroke: accent, opacity: distance < 7 ? 1 : 0 }}
              />
            </React.Fragment>
          ))}

        <g style={{ transform: "rotate(var(--fw-angle))", transformOrigin: "200px 200px" }}>
          {items.map((item, i) => {
            const active = i === passing;
            return (
              <g key={item.value} transform={`rotate(${round(i * step)} ${C} ${C})`}>
                <path
                  d={path}
                  strokeWidth="1"
                  className="transition-[fill,stroke,transform] duration-300 ease-out motion-reduce:transition-none"
                  style={{
                    fill: active
                      ? `color-mix(in oklab, ${accentOf(i)} 16%, var(--card))`
                      : "color-mix(in oklab, var(--foreground) 5%, var(--card))",
                    stroke: active
                      ? accentOf(i)
                      : "color-mix(in oklab, var(--foreground) 14%, transparent)",
                    transform: active ? "translateY(-6px)" : "none",
                  }}
                />
              </g>
            );
          })}
        </g>
      </svg>

      {items.map((item, i) => (
        <div
          key={item.value}
          className="pointer-events-none absolute inset-y-0 left-1/2 w-0"
          style={{ transform: `rotate(calc(var(--fw-angle) + ${round(i * step)}deg))` }}
        >
          <button
            ref={(node) => {
              buttonRefs.current[i] = node;
            }}
            type="button"
            role="radio"
            aria-checked={i === selected}
            aria-label={item.description ? `${item.label}, ${item.description}` : item.label}
            tabIndex={i === selected ? 0 : -1}
            onKeyDown={(event) => onKeyDown(event, i)}
            onClick={(event) => {
              event.stopPropagation();
              if (drag.current.moved) {
                drag.current.moved = false;
                return;
              }
              setTakenOver(true);
              goTo(i);
            }}
            className={cx(
              "pointer-events-auto absolute left-0 grid aspect-square w-[15cqw] cursor-[inherit] place-items-center rounded-full font-semibold tracking-tight outline-none transition-[color,opacity] duration-300 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring",
              i === passing ? "text-foreground" : "text-muted-foreground",
            )}
            style={{
              top: "7.9%",
              fontSize: "clamp(1rem, 6.4cqw, 2.25rem)",
              transform: `translateX(-50%) rotate(calc(-1 * var(--fw-angle) - ${round(i * step)}deg))`,
            }}
          >
            {item.icon ?? item.symbol ?? item.label.slice(0, 2)}
          </button>
        </div>
      ))}

      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-1/2 w-[45%] -translate-x-1/2 -translate-y-1/2"
      >
        <div className="relative grid aspect-square place-items-center">
          {items.map((item, i) => (
            <div
              key={item.value}
              className={cx(
                "col-start-1 row-start-1 max-w-full text-center transition-[opacity,transform] duration-300 ease-out motion-reduce:transition-none",
                i === passing ? "scale-100 opacity-100" : "scale-90 opacity-0",
              )}
            >
              <div
                className="truncate font-semibold leading-tight tracking-tight"
                style={{ fontSize: "clamp(1.25rem, 8cqw, 2.75rem)" }}
              >
                {item.label}
              </div>
              {item.description && (
                <div
                  className="truncate text-muted-foreground"
                  style={{ fontSize: "clamp(0.75rem, 3.2cqw, 1rem)" }}
                >
                  {item.description}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default AIFlywheel;
