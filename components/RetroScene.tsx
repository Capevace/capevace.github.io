import React, {
  useMemo,
  useState,
  useEffect,
  useRef,
  useCallback,
} from "react";
import { motion, AnimatePresence } from "framer-motion";
import ferrariUrl from "../assets/ferrari-transparent-2.webm";
import { RetroMac } from "./RetroMac";
import { CRT_FILTER_ID, CrtFilter, CrtGlass } from "./Crt";
import { ambient, setAmbientPaused, stopAmbient } from "./ambientClock";

export type SceneMode = "servers" | "projects";

export interface RetroSceneProps {
  /** Live analyser for the background music (unused since the server LEDs were removed) */
  analyserRef?: React.RefObject<AnalyserNode | null>;
  isMuted?: boolean;
  isExiting?: boolean;
  mode?: SceneMode;
  projects?: Array<{
    id: string;
    title: string;
    description: string;
    link: string;
  }>;
  svgRef?: React.RefObject<SVGSVGElement | null>;
  /** Clicking the little computer in the scene ("Start MateffyOS") */
  onStartOS?: () => void;
  /** Projects icon / sticky note on the little computer */
  onProjects?: () => void;
}

const CONFIG = {
  // Animation spring stiffness (higher = snappier)
  springStiffness: 400,
  // Animation spring damping (lower = more bounce)
  springDamping: 25,

};


// Grid geometry (shared by render and the rAF loop)
const GRID = {
  width: 1200,
  height: 900,
  horizonY: 630,
  linesH: 14,
  linesV: 55,
  baseSpeed: 0.08,
};

// Position of a horizontal grid line for a given phase (same curves as before)
const gridLineAt = (phase: number) => {
  const t = Math.pow(phase % 1, 1.5);
  const perspectiveT = Math.pow(t, 2.2);
  return {
    y: GRID.horizonY + (GRID.height - GRID.horizonY) * perspectiveT,
    width: 1 + perspectiveT * 2,
    opacity: 0.6 * (t < 0.1 ? t / 0.1 : 1),
  };
};

// Moving horizontal grid lines. They used to be SVG lines updated every frame,
// which re-rasterized the floor at display refresh rate (~45% CPU on a 120Hz
// screen). Now each line is a div with a transform + opacity Web Animation
// (no repaint), stepped by the ambient clock at a capped frame rate.
// Keyframes are rebuilt (in px) when the viewport resizes.
const GridLines: React.FC<{ paused: boolean }> = ({ paused }) => {
  const ref = useRef<HTMLDivElement>(null);
  const animations = useRef<Animation[]>([]);
  const pausedRef = useRef(paused);
  pausedRef.current = paused;

  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    const period = 1000 / GRID.baseSpeed;
    const steps = 40;

    const build = () => {
      animations.current.forEach(stopAmbient);
      const W = root.clientWidth;
      const H = root.clientHeight;
      // viewBox "slice" mapping: scene unit -> px
      const S = Math.max(W / GRID.width, H / GRID.height);
      const toPx = (y: number) => H / 2 + (y - GRID.height / 2) * S;
      const frames: Keyframe[] = [];
      for (let k = 0; k <= steps; k++) {
        const { y, width, opacity } = gridLineAt(Math.min(k / steps, 0.9999));
        frames.push({
          offset: k / steps,
          transform: `translateY(${toPx(y).toFixed(2)}px) scaleY(${width.toFixed(3)})`,
          opacity,
        });
      }
      const lines = Array.from(root.children) as HTMLElement[];
      animations.current = lines.map((line, i) => {
        line.style.height = `${S}px`;
        line.style.marginTop = `${-S / 2}px`;
        const anim = ambient(
          line.animate(frames, {
            duration: period,
            iterations: Infinity,
            delay: -(i / GRID.linesH) * period,
          }),
        );
        setAmbientPaused(anim, pausedRef.current);
        return anim;
      });
    };

    build();
    const ro = new ResizeObserver(build);
    ro.observe(root);
    return () => {
      ro.disconnect();
      animations.current.forEach(stopAmbient);
    };
  }, []);

  useEffect(() => {
    animations.current.forEach((a) => setAmbientPaused(a, paused));
  }, [paused]);

  return (
    <div ref={ref} className="absolute inset-0">
      {Array.from({ length: GRID.linesH }, (_, i) => (
        <div
          key={i}
          className="absolute left-0 right-0 top-0"
          style={{
            background: "#ff7ae0",
            boxShadow: "0 0 4px 1px rgba(255, 122, 224, 0.7)",
            opacity: 0,
            willChange: "transform, opacity",
          }}
        />
      ))}
    </div>
  );
};

const NOISE_URL = `url("data:image/svg+xml,${encodeURIComponent(
  `<svg xmlns='http://www.w3.org/2000/svg' width='256' height='256'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.8' numOctaves='3' stitchTiles='stitch' result='noise'/><feColorMatrix type='matrix' values='1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 0.4 0' in='noise' result='coloredNoise'/><feBlend in='SourceGraphic' in2='coloredNoise' mode='overlay'/></filter><rect width='256' height='256' filter='url(#n)'/></svg>`,
)}")`;

// Palm Tree SVG Component with wave animation
const PalmTree: React.FC<{
  x: number;
  y: number;
  scale: number;
  flip?: boolean;
  delay?: number;
  isExiting?: boolean;
  isReturning?: boolean;
}> = ({
  x,
  y,
  scale,
  flip = false,
  delay = 0,
  isExiting = false,
  isReturning = false,
}) => {
  const treeScale = flip ? -scale : scale;
  const swayRef = useRef<SVGGElement>(null);
  const swayAnim = useRef<Animation | null>(null);

  // Idle sway, stepped by the ambient clock; frozen while the scene is exited
  useEffect(() => {
    const el = swayRef.current;
    if (!el) return;
    const deg = flip ? 2 : -2;
    const anim = ambient(
      el.animate(
        [
          { transform: "rotate(0deg)" },
          { transform: `rotate(${deg}deg)` },
          { transform: "rotate(0deg)" },
        ],
        { duration: 6000, iterations: Infinity, easing: "ease-in-out", delay: (delay + 1.2) * 1000 },
      ),
    );
    swayAnim.current = anim;
    setAmbientPaused(anim, isExiting);
    return () => stopAmbient(anim);
  }, [flip, delay]);

  useEffect(() => {
    if (swayAnim.current) setAmbientPaused(swayAnim.current, isExiting);
  }, [isExiting]);

  // Calculate delays: compressed for return, normal for entrance
  const entranceDelay = isReturning ? delay * 0.5 : delay;
  const exitDelay = delay * 0.3;

  return (
    <motion.g
      initial={{ opacity: 0, y: 100, rotate: flip ? 15 : -15 }}
      animate={
        isExiting
          ? { opacity: 0, y: 150, rotate: flip ? 20 : -20 }
          : { opacity: 1, y: 0, rotate: 0 }
      }
      transition={
        isExiting
          ? {
              type: "tween",
              delay: exitDelay,
              duration: 0.4,
            }
          : isReturning
            ? {
                type: "spring",
                stiffness: 300,
                damping: 25,
                delay: entranceDelay,
              }
            : {
                duration: 1.2,
                delay: entranceDelay,
                ease: [0.25, 0.46, 0.45, 0.94],
              }
      }
      style={{ transformOrigin: `${x}px ${y}px` }}
    >
      <g ref={swayRef} style={{ transformOrigin: `${x}px ${y}px` }}>
        <g transform={`translate(${x}, ${y}) scale(${treeScale}, ${scale})`}>
          {/* Trunk */}
          <path
            d="M0,0 Q-5,-60 -15,-120 L-10,-120 Q0,-60 5,0 Z"
            fill="#4a3728"
          />
          {/* Leaves */}
          <g transform="translate(-12, -120)">
            <path d="M0,0 Q-40,-20 -50,-50 Q-30,-30 0,-5 Z" fill="#2d5a3d" />
            <path d="M0,0 Q-30,-40 -35,-70 Q-20,-45 0,-5 Z" fill="#3d7a4d" />
            <path d="M0,0 Q0,-50 5,-80 Q5,-50 0,-5 Z" fill="#2d5a3d" />
            <path d="M0,0 Q30,-40 45,-65 Q25,-45 0,-5 Z" fill="#3d7a4d" />
            <path d="M0,0 Q45,-20 55,-45 Q35,-30 0,-5 Z" fill="#2d5a3d" />
            <path d="M0,0 Q25,-10 40,-25 Q22,-15 0,-5 Z" fill="#4a8a5d" />
            <path d="M0,0 Q-20,-10 -35,-25 Q-18,-15 0,-5 Z" fill="#4a8a5d" />
          </g>
        </g>
      </g>
    </motion.g>
  );
};

export const RetroScene: React.FC<RetroSceneProps> = ({
  isExiting = false,
  mode = "servers",
  projects = [],
  svgRef,
  onStartOS,
  onProjects,
}) => {
  const [serversAnimated, setServersAnimated] = useState<Set<string>>(
    new Set(),
  );
  const videoRef = useRef<HTMLVideoElement>(null);

  // Track previous isExiting to detect Home->About vs About->Home transitions
  const prevIsExitingRef = useRef(isExiting);
  const [isReturning, setIsReturning] = useState(false);
  const [crtReady, setCrtReady] = useState(false);

  // Track if user loaded directly on a content page (not via home)
  const loadedOnContentPageRef = useRef(isExiting);
  // Track if we've done the first return animation from content page
  const hasReturnedFromContentPageRef = useRef(false);

  // Helper to calculate server animation delays
  const getServerDelay = useCallback(
    (serverDelay: number, index: number, hasAnimated: boolean) => {
      if (isExiting) return index * 0.03;
      if (hasAnimated) return 0;
      if (isReturning) {
        // Return animation: wait for mountains to start, then animate servers
        // Use serverDelay to preserve depth order (far servers first) but compressed
        // Original delays are ~5s to ~6.8s, compress to 0.5s to ~2.5s range
        return 0.5 + (serverDelay - 5) * 0.6;
      }
      // Initial load: base 3.25s + stagger with 0.75x multiplier (offset by ~5s from original delay calculation)
      return Math.max(0, 3.25 + (serverDelay - 5) * 0.75);
    },
    [isExiting, isReturning],
  );

  // Detect transition direction
  useEffect(() => {
    const prevIsExiting = prevIsExitingRef.current;
    prevIsExitingRef.current = isExiting;

    if (prevIsExiting && !isExiting) {
      // Coming back from About/Projects -> Home
      const isFirstReturnFromContentPage = loadedOnContentPageRef.current && !hasReturnedFromContentPageRef.current;
      
      if (isFirstReturnFromContentPage) {
        // First return after loading on content page: use FULL animation (not returning mode)
        setIsReturning(false);
        hasReturnedFromContentPageRef.current = true;
      } else {
        // Subsequent returns: use compressed timing
        setIsReturning(true);
      }
      
      // Clear serversAnimated so entrance animations replay
      setServersAnimated(new Set());
    } else if (isExiting) {
      // Going to About/Projects
      setIsReturning(false);
    }
  }, [isExiting]);

  // Grid lines and sun pulse are driven outside React (refs + CSS), so the
  // scene only re-renders on real state changes, never per frame.
  // Sun halo breathing: scale ±5% with a period of ~π s (as before), applied to
  // the pre-rasterized halo layer so the blur filter never re-runs.
  const haloRef = useRef<SVGSVGElement>(null);
  const haloAnim = useRef<Animation | null>(null);
  useEffect(() => {
    const el = haloRef.current;
    if (!el) return;
    const anim = ambient(
      el.animate(
        Array.from({ length: 25 }, (_, k) => ({
          transform: `scale(${(1 + Math.sin((k / 24) * 2 * Math.PI) * 0.05).toFixed(4)})`,
        })),
        { duration: 1000 * Math.PI, iterations: Infinity, easing: "linear" },
      ),
    );
    haloAnim.current = anim;
    return () => stopAmbient(anim);
  }, []);
  useEffect(() => {
    if (haloAnim.current) setAmbientPaused(haloAnim.current, isExiting);
  }, [isExiting]);

  // Scene Dimensions
  const width = 1200;
  const height = 900;

  // The scene is cropped ("slice") to fill the screen, so on narrower /
  // taller windows its sides fall off. Keep the Macintosh (scene x 856–1218,
  // standing on the desk at y≈930) inside the visible area: pin its right
  // edge to the visible edge and shrink it a little as the crop grows.
  const sceneSvgRef = useRef<SVGSVGElement>(null);
  const [visibleW, setVisibleW] = useState(width);
  useEffect(() => {
    const el = sceneSvgRef.current;
    if (!el) return;
    const measure = () => {
      const r = el.getBoundingClientRect();
      if (!r.width || !r.height) return;
      const a = r.width / r.height;
      setVisibleW(Math.round(Math.min(width, height * a)));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const macTransform = useMemo(() => {
    const MAC_RIGHT = 1218, MAC_BASE = 930;
    const visibleRight = width / 2 + visibleW / 2;
    const s = Math.min(1, Math.max(0.62, Math.pow(visibleW / width, 0.8)));
    const right = Math.min(MAC_RIGHT, visibleRight - 14);
    return `translate(${right} ${MAC_BASE}) scale(${s.toFixed(3)}) translate(${-MAC_RIGHT} ${-MAC_BASE})`;
  }, [visibleW]);
  const horizonY = 630;
  const sunCenterY = horizonY - 50;
  const sunCenterX = width / 2;
  const sunRadius = 180;

  // Grid Params
  const gridVanishY = horizonY;
  const gridBottomY = height;
  const gridLinesH = 14;
  const gridLinesV = 55;

  const topGridWidth = width;
  const bottomGridWidth = width * 15;
  const startXTop = (width - topGridWidth) / 2;
  const startXBottom = (width - bottomGridWidth) / 2;

  // Colors
  const colors = {
    skyTop: "#d98e58",
    skyBottom: "#f2c98a",
    sunGradientTop: "#fffaaa",
    sunGradientBottom: "#f0486c",
    mountainLight: "#6e4555",
    mountainDark: "#3a212d",
    mountainHighlight: "#9e5c70",
    gridBg: "#1e1433",
    gridLine: "#ff7ae0",
    border: "#e6d3a3",
  };

  // Generate Vertical Grid Lines
  const verticalGridLines = useMemo(() => {
    const lines = [];
    for (let i = 0; i <= gridLinesV; i++) {
      const t = i / gridLinesV;
      const x1 = startXTop + topGridWidth * t;
      const x2 = startXBottom + bottomGridWidth * t;

      lines.push(
        <line
          key={`v-${i}`}
          x1={x1}
          y1={gridVanishY}
          x2={x2}
          y2={gridBottomY}
          stroke={colors.gridLine}
          strokeWidth={2}
          strokeOpacity={0.5}
        />,
      );
    }
    return lines;
  }, [
    gridVanishY,
    gridBottomY,
    gridLinesV,
    colors.gridLine,
    startXBottom,
    startXTop,
    topGridWidth,
    bottomGridWidth,
  ]);

  const serverPlacements = useMemo(() => {
    const leftLineIndex = 5;
    const rightLineIndex = gridLinesV - 5;

    const makeLine = (lineIndex: number) => {
      const t = lineIndex / gridLinesV;
      const xTop = startXTop + topGridWidth * t;
      const xBottom = startXBottom + bottomGridWidth * t;
      return { xTop, xBottom };
    };

    const leftLine = makeLine(leftLineIndex);
    const rightLine = makeLine(rightLineIndex);

    const leftAngle =
      (Math.atan2(gridBottomY - gridVanishY, leftLine.xBottom - leftLine.xTop) *
        180) /
      Math.PI;
    const rightAngle =
      (Math.atan2(
        gridBottomY - gridVanishY,
        rightLine.xBottom - rightLine.xTop,
      ) *
        180) /
      Math.PI;

    const serverDepths = [0.15, 0.28, 0.42, 0.58, 0.75];

    const placeServers = (
      side: "left" | "right",
      line: { xTop: number; xBottom: number },
      baseAngle: number,
    ) => {
      return serverDepths.map((depth, index) => {
        const x = line.xTop + (line.xBottom - line.xTop) * depth;
        const y = gridVanishY + (gridBottomY - gridVanishY) * depth;
        const scale = 0.25 + Math.pow(1 - depth, 1.5) * 1.2;

        return {
          key: `${side}-${index}`,
          x,
          y,
          scale,
          angle: baseAngle,
          yaw: side === "left" ? 35 : -35,
          pitch: -5,
        };
      });
    };

    return [
      ...placeServers("left", leftLine, leftAngle),
      ...placeServers("right", rightLine, rightAngle),
    ].sort((a, b) => a.scale - b.scale);
  }, [
    gridBottomY,
    gridLinesV,
    gridVanishY,
    startXBottom,
    startXTop,
    topGridWidth,
    bottomGridWidth,
  ]);

  // Generate Low Poly Mountains
  const generateMountains = (
    definitions: Array<{ x: number; w: number; h: number }>,
  ) => {
    return definitions.map((d, i) => {
      const peakX = d.x;
      const peakY = horizonY - d.h;
      const leftBase = d.x - d.w / 2;
      const rightBase = d.x + d.w / 2;

      return (
        <g key={i}>
          <path
            d={`M ${leftBase} ${horizonY} L ${peakX} ${peakY} L ${peakX} ${horizonY} Z`}
            fill={colors.mountainDark}
          />
          <path
            d={`M ${peakX} ${horizonY} L ${peakX} ${peakY} L ${rightBase} ${horizonY} Z`}
            fill={colors.mountainLight}
          />
          <path
            d={`M ${peakX} ${horizonY} L ${peakX} ${peakY}`}
            stroke={colors.mountainHighlight}
            strokeWidth="1"
            opacity="0.3"
          />
        </g>
      );
    });
  };

  const leftMountainDefinitions = [
    { x: 100, w: 200, h: 150 },
    { x: 50, w: 180, h: 100 },
    { x: 280, w: 240, h: 180 },
    { x: 180, w: 220, h: 250 },
    { x: 380, w: 200, h: 120 },
    { x: 450, w: 150, h: 80 },
  ];

  const rightMountainDefinitions = [
    { x: 1100, w: 220, h: 160 },
    { x: 1150, w: 180, h: 100 },
    { x: 920, w: 250, h: 190 },
    { x: 1020, w: 230, h: 280 },
    { x: 820, w: 180, h: 140 },
    { x: 750, w: 140, h: 70 },
  ];

  const leftMountainRanges = useMemo(
    () => generateMountains(leftMountainDefinitions),
    [horizonY, colors],
  );
  const rightMountainRanges = useMemo(
    () => generateMountains(rightMountainDefinitions),
    [horizonY, colors],
  );

  // Palm tree positions - placed at the edges of the grid
  const palmTrees = useMemo(
    () => [
      { x: 80, y: horizonY, scale: 0.8, flip: false, delay: 0.3 },
      { x: 150, y: horizonY - 10, scale: 0.6, flip: true, delay: 0.4 },
      { x: 1120, y: horizonY, scale: 0.8, flip: true, delay: 0.3 },
      { x: 1050, y: horizonY - 10, scale: 0.6, flip: false, delay: 0.4 },
    ],
    [horizonY],
  );

  const makeServers = (
    rightOffset: number,
    topOffset: number,
    calcDelay: (delay: number) => number,
    mod = 1,
  ) => [
    {
      x: rightOffset,
      y: topOffset,
      scale: 0.5,
      delay: calcDelay(0.6),
      hoverOffset: 24,
    },
    {
      x: rightOffset + -133 * mod,
      y: topOffset - 2,
      scale: 0.38,
      delay: calcDelay(0.75),
      hoverOffset: 20,
    },
    {
      x: rightOffset + -230 * mod,
      y: topOffset - 4,
      scale: 0.295,
      delay: calcDelay(0.9),
      hoverOffset: 16,
    },
    {
      x: rightOffset + -306 * mod,
      y: topOffset - 6,
      scale: 0.225,
      delay: calcDelay(1.05),
      hoverOffset: 12,
    },
    {
      x: rightOffset + -360 * mod,
      y: topOffset - 7,
      scale: 0.174,
      delay: calcDelay(1.2),
      hoverOffset: 9,
    },
    {
      x: rightOffset + -405 * mod,
      y: topOffset - 8,
      scale: 0.133,
      delay: calcDelay(1.35),
      hoverOffset: 6,
    },
    {
      x: rightOffset + -440 * mod,
      y: topOffset - 9,
      scale: 0.1,
      delay: calcDelay(1.5),
      hoverOffset: 4,
    },
    {
      x: rightOffset + -466 * mod,
      y: topOffset - 10,
      scale: 0.075,
      delay: calcDelay(1.65),
      hoverOffset: 2,
    },
    {
      x: rightOffset + -485 * mod,
      y: topOffset - 10,
      scale: 0.056,
      delay: calcDelay(1.8),
      hoverOffset: 1,
    },
    {
      x: rightOffset + -499 * mod,
      y: topOffset - 10,
      scale: 0.0425,
      delay: calcDelay(1.95),
      hoverOffset: 0.5,
    },
    {
      x: rightOffset + -510 * mod,
      y: topOffset - 10,
      scale: 0.032,
      delay: calcDelay(2.1),
      hoverOffset: 0.25,
    },
    {
      x: rightOffset + -518 * mod,
      y: topOffset - 10,
      scale: 0.024,
      delay: calcDelay(2.25),
      hoverOffset: 0.1,
    },
    {
      x: rightOffset + -524 * mod,
      y: topOffset - 10,
      scale: 0.018,
      delay: calcDelay(2.4),
      hoverOffset: 0.05,
    },
  ];

  const angledServersRight = useMemo(
    () => makeServers(430, 110, (delay: number) => 5 + (2.4 - delay)),
    [],
  );

  const angledServersLeft = useMemo(
    () => makeServers(-10, 110, (delay: number) => 5 + (2.4 - delay), -1),
    [],
  );

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 1, y: 0 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: 50 }}
        transition={{ duration: 0.5, ease: "easeInOut" }}
        className="w-full h-full"
        style={{ display: isExiting ? "block" : "block" }}
      >
        {/*
          The scene is split into stacked SVG layers that share one viewBox.
          Static layers (sky, sun core, mountains, grid verticals) rasterize
          once; only the small animated layers (sun halo pulse, moving grid
          lines, palm sway) repaint, and their filters never re-run.
        */}
        <div
          className="relative w-full h-full bg-[#fcf5e5] pointer-events-none"
          // CRT barrel distortion over the whole picture (see Crt.tsx)
          style={crtReady ? { filter: `url(#${CRT_FILTER_ID})` } : undefined}
        >
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="absolute inset-0 w-full h-full block pointer-events-none"
          preserveAspectRatio="xMidYMid slice"
        >
          <defs>
            <linearGradient id="skyGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={colors.skyTop} />
              <stop offset="60%" stopColor={colors.skyBottom} />
              <stop offset="100%" stopColor="#ffaf7b" />
            </linearGradient>

            <linearGradient id="sunGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={colors.sunGradientTop} />
              <stop offset="100%" stopColor={colors.sunGradientBottom} />
            </linearGradient>

            <filter id="sunGlow" x="-50%" y="-50%" width="200%" height="200%">
              <feGaussianBlur
                in="SourceGraphic"
                stdDeviation="15"
                result="blur"
              />
              <feColorMatrix
                in="blur"
                type="matrix"
                values="1 0 0 0 0  0 0.9 0 0 0  0 0 0.2 0 0  0 0 0 1 0"
                result="coloredBlur"
              />
              <feMerge>
                <feMergeNode in="coloredBlur" />
                <feMergeNode in="coloredBlur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>

            <filter id="gridGlow">
              <feGaussianBlur stdDeviation="2" result="coloredBlur" />
              <feMerge>
                <feMergeNode in="coloredBlur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>


            <clipPath id="gridClip">
              <rect
                x="0"
                y={horizonY}
                width={width}
                height={height - horizonY}
              />
            </clipPath>
            <clipPath id="serverClip">
              <rect
                x="0"
                y={horizonY - 260}
                width={width}
                height={height - horizonY + 260}
              />
            </clipPath>
          </defs>

          {/* Background / Sky */}
          <rect x="0" y="0" width={width} height={height} fill="url(#skyGradient)" />
        </svg>
        <svg
          viewBox={`0 0 ${width} ${height}`}
          ref={haloRef}
          className="absolute inset-0 w-full h-full block pointer-events-none"
          preserveAspectRatio="xMidYMid slice"
          style={{
            willChange: "transform",
            transformOrigin: "50% calc(50% + max(100vw / 1200, 100vh / 900) * 130)",
          }}
        >
          {/* Sun halo: pulses as a compositor-only CSS scale on this layer */}
          <motion.g
            initial={{ y: 150, opacity: 0, filter: "blur(20px)" }}
            animate={
              isExiting
                ? { y: 200, opacity: 0, filter: "blur(10px)" }
                : { y: 0, opacity: 1, filter: "blur(5px)" }
            }
            transition={
              isExiting
                ? {
                    type: "tween",
                    delay: 0.1,
                    duration: 0.5,
                  }
                : isReturning
                  ? {
                      type: "spring",
                      stiffness: 100,
                      damping: 20,
                      delay: 0.2,
                    }
                  : {
                      duration: 5,
                      delay: 0.75,
                      ease: [0.25, 0.46, 0.45, 0.94],
                    }
            }
          >
            <circle
              cx={sunCenterX}
              cy={sunCenterY}
              r={sunRadius + 20}
              fill="url(#sunGradient)"
              opacity="0.4"
              filter="url(#sunGlow)"
            />
          </motion.g>
        </svg>
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="absolute inset-0 w-full h-full block pointer-events-none"
          preserveAspectRatio="xMidYMid slice"
        >
          {/* Sun core */}
          <motion.g
            initial={{ y: 150, opacity: 0, filter: "blur(20px)" }}
            animate={
              isExiting
                ? { y: 200, opacity: 0, filter: "blur(10px)" }
                : { y: 0, opacity: 1, filter: "blur(5px)" }
            }
            transition={
              isExiting
                ? {
                    type: "tween",
                    delay: 0.1,
                    duration: 0.5,
                  }
                : isReturning
                  ? {
                      type: "spring",
                      stiffness: 100,
                      damping: 20,
                      delay: 0.2,
                    }
                  : {
                      duration: 5,
                      delay: 0.75,
                      ease: [0.25, 0.46, 0.45, 0.94],
                    }
            }
          >
            <circle
              cx={sunCenterX}
              cy={sunCenterY}
              r={sunRadius}
              fill="url(#sunGradient)"
              filter="url(#sunGlow)"
            />
          </motion.g>
          {/* Mountains - animate in from left and right */}
          <motion.g
            initial={{ opacity: 0, x: -150, y: 50 }}
            animate={
              isExiting
                ? { opacity: 0, x: -100, y: 100 }
                : { opacity: 1, x: 0, y: 0 }
            }
            transition={
              isExiting
                ? {
                    type: "tween",
                    delay: 0.15,
                    duration: 0.4,
                  }
                : isReturning
                  ? {
                      type: "spring",
                      stiffness: 150,
                      damping: 20,
                      delay: 0.1,
                    }
                  : {
                      duration: 2,
                      delay: 0.4,
                      ease: "easeOut",
                    }
            }
          >
            {leftMountainRanges}
          </motion.g>
          <motion.g
            initial={{ opacity: 0, x: 150, y: 50 }}
            animate={
              isExiting
                ? { opacity: 0, x: 100, y: 100 }
                : { opacity: 1, x: 0, y: 0 }
            }
            transition={
              isExiting
                ? {
                    type: "tween",
                    delay: 0.2,
                    duration: 0.4,
                  }
                : isReturning
                  ? {
                      type: "spring",
                      stiffness: 150,
                      damping: 20,
                      delay: 0.15,
                    }
                  : {
                      duration: 2,
                      delay: 0.4,
                      ease: "easeOut",
                    }
            }
          >
            {rightMountainRanges}
          </motion.g>

        </svg>
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="absolute inset-0 w-full h-full block pointer-events-none"
          preserveAspectRatio="xMidYMid slice"
        >
          <motion.g
            clipPath="url(#gridClip)"
            initial={{ opacity: 0 }}
            animate={isExiting ? { opacity: 0 } : { opacity: 1 }}
            transition={
              isExiting
                ? {
                    type: "tween",
                    delay: 0.1,
                    duration: 0.4,
                  }
                : isReturning
                  ? {
                      type: "spring",
                      stiffness: 200,
                      damping: 25,
                      delay: 0.35,
                    }
                  : {
                      duration: 1,
                      delay: 0.2,
                    }
            }
          >
            <rect
              x="0"
              y={horizonY}
              width={width}
              height={height - horizonY}
              fill={colors.gridBg}
            />
            <g filter="url(#gridGlow)">{verticalGridLines}</g>
          </motion.g>
        </svg>
        {/* Moving horizontal grid lines: compositor-only (see GridLines) */}
        <motion.div
          className="absolute inset-0 pointer-events-none overflow-hidden"
          initial={{ opacity: 0 }}
            animate={isExiting ? { opacity: 0 } : { opacity: 1 }}
            transition={
              isExiting
                ? {
                    type: "tween",
                    delay: 0.1,
                    duration: 0.4,
                  }
                : isReturning
                  ? {
                      type: "spring",
                      stiffness: 200,
                      damping: 25,
                      delay: 0.35,
                    }
                  : {
                      duration: 1,
                      delay: 0.2,
                    }
            }
        >
          <GridLines paused={isExiting} />
        </motion.div>
        <svg
          ref={sceneSvgRef}
          viewBox={`0 0 ${width} ${height}`}
          className="absolute inset-0 w-full h-full block pointer-events-none"
          preserveAspectRatio="xMidYMid slice" style={{ willChange: "transform" }}
        >
          {/* Palm Trees */}
          {palmTrees.map((palm, i) => (
            <PalmTree
              key={i}
              x={palm.x}
              y={palm.y}
              scale={palm.scale}
              flip={palm.flip}
              delay={isReturning ? palm.delay * 0.5 : palm.delay}
              isExiting={isExiting}
              isReturning={isReturning}
            />
          ))}

        </svg>
        <svg
          ref={svgRef}
          viewBox={`0 0 ${width} ${height}`}
          className="absolute inset-0 w-full h-full block pointer-events-none"
          preserveAspectRatio="xMidYMid slice" style={{ willChange: "transform" }}
        >
          {/*<g>
        <foreignObject
          x={400}
          y={200}
          width={119.2 * 20}
          height={89.5 * 20}
          style={{ transform: "translate(466px, 270px) scale(0.5)" }}
        >
          <img src="/assets/servers.png" alt="Server rack" />
        </foreignObject>
      </g>*/}

          <g>
            <foreignObject x={-120} y={200} width={720} height={"100%"}>
              <div className="pointer-events-none">
                {angledServersLeft.map((server, index) => {
                  const serverKey = `left-${index}`;
                  const hasAnimated = serversAnimated.has(serverKey);

                  return (
                    <React.Fragment key={serverKey}>
                      <motion.div
                        className="absolute pointer-events-auto bg-[#191510] border-y-4 border-l-4 border-black"
                        style={{
                          zIndex: angledServersLeft.length - index,
                          width: 315,
                          height: 647,
                        }}
                        initial={{
                          x: server.x - 90 * server.scale,
                          y: server.y,
                          scale: server.scale,
                          scaleY: 0.75,
                          opacity: 0,
                        }}
                        animate={
                          isExiting
                            ? {
                                x: server.x - 9 * server.scale,
                                y: server.y + 100,
                                scale: server.scale,
                                scaleY: 0.75,
                                opacity: 0,
                              }
                            : {
                                x: server.x - 9 * server.scale,
                                y: server.y - 9 * server.scale,
                                scale: server.scale,
                                scaleY: 0.75,
                                opacity: 1,
                              }
                        }
                        transition={{
                          type: isExiting ? "tween" : "spring",
                          stiffness: isExiting
                            ? undefined
                            : CONFIG.springStiffness,
                          damping: isExiting ? undefined : CONFIG.springDamping,
                          delay: getServerDelay(
                            server.delay,
                            index,
                            hasAnimated,
                          ),
                          duration: isExiting ? 0.3 : undefined,
                        }}
                      ></motion.div>
                      <motion.img
                        src="/assets/server-trimmed.png"
                        className="absolute pointer-events-auto"
                        style={{
                          zIndex: angledServersLeft.length - index,
                          filter: `brightness(${1 - index / angledServersLeft.length + 0.25})`,
                        }}
                        initial={{
                          x: server.x - 90,
                          y: server.y,
                          scale: server.scale,
                          opacity: 0,
                        }}
                        animate={
                          isExiting
                            ? {
                                x: server.x,
                                y: server.y + 100,
                                scale: server.scale,
                                scaleX: -1,
                                opacity: 0,
                              }
                            : {
                                x: server.x,
                                y: server.y,
                                scale: server.scale,
                                scaleX: -1,
                                opacity: 1,
                              }
                        }
                        whileHover={
                          !isExiting && hasAnimated
                            ? { x: server.x - server.hoverOffset }
                            : undefined
                        }
                        transition={{
                          type: isExiting ? "tween" : "spring",
                          stiffness: isExiting
                            ? undefined
                            : CONFIG.springStiffness,
                          damping: isExiting ? undefined : CONFIG.springDamping,
                          delay: getServerDelay(
                            server.delay,
                            index,
                            hasAnimated,
                          ),
                          duration: isExiting ? 0.3 : undefined,
                        }}
                        onAnimationComplete={() => {
                          setServersAnimated(
                            (prev) => new Set([...prev, serverKey]),
                          );
                        }}
                      />
                    </React.Fragment>
                  );
                })}
              </div>
            </foreignObject>
          </g>

          <g>
            <foreignObject x={600} y={200} width={"100%"} height={"100%"}>
              <div className="pointer-events-none">
                {angledServersRight.map((server, index) => {
                  const serverKey = `right-${index}`;
                  const hasAnimated = serversAnimated.has(serverKey);

                  return (
                    <React.Fragment key={serverKey}>
                      <motion.div
                        className="absolute pointer-events-auto bg-[#191510] border-y-4 border-l-4 border-black"
                        style={{
                          zIndex: angledServersRight.length - index,
                          width: 315,
                          height: 647,
                        }}
                        initial={{
                          x: server.x + 90 * server.scale,
                          y: server.y,
                          scale: server.scale,
                          scaleY: 0.75,
                          opacity: 0,
                        }}
                        animate={
                          isExiting
                            ? {
                                x: server.x + 9 * server.scale,
                                y: server.y + 100,
                                scale: server.scale,
                                scaleY: 0.75,
                                opacity: 0,
                              }
                            : {
                                x: server.x + 9 * server.scale,
                                y: server.y - 9 * server.scale,
                                scale: server.scale,
                                scaleY: 0.75,
                                opacity: 1,
                              }
                        }
                        transition={{
                          type: isExiting ? "tween" : "spring",
                          stiffness: isExiting
                            ? undefined
                            : CONFIG.springStiffness,
                          damping: isExiting ? undefined : CONFIG.springDamping,
                          delay: getServerDelay(
                            server.delay,
                            index,
                            hasAnimated,
                          ),
                          duration: isExiting ? 0.3 : undefined,
                        }}
                      ></motion.div>
                      <motion.img
                        src="/assets/server-trimmed.png"
                        className="absolute pointer-events-auto"
                        style={{
                          zIndex: angledServersRight.length - index,
                          filter: `brightness(${1 - index / angledServersRight.length + 0.25})`,
                        }}
                        initial={{
                          x: server.x + 90 * server.scale,
                          y: server.y,
                          scale: server.scale,
                          opacity: 0,
                        }}
                        animate={
                          isExiting
                            ? {
                                x: server.x,
                                y: server.y + 100,
                                scale: server.scale,
                                opacity: 0,
                              }
                            : {
                                x: server.x,
                                y: server.y,
                                scale: server.scale,
                                opacity: 1,
                              }
                        }
                        whileHover={
                          !isExiting && hasAnimated
                            ? { x: server.x + server.hoverOffset }
                            : undefined
                        }
                        transition={{
                          type: isExiting ? "tween" : "spring",
                          stiffness: isExiting
                            ? undefined
                            : CONFIG.springStiffness,
                          damping: isExiting ? undefined : CONFIG.springDamping,
                          delay: getServerDelay(
                            server.delay,
                            index,
                            hasAnimated,
                          ),
                          duration: isExiting ? 0.3 : undefined,
                        }}
                        onAnimationComplete={() => {
                          setServersAnimated(
                            (prev) => new Set([...prev, serverKey]),
                          );
                        }}
                      />
                    </React.Fragment>
                  );
                })}
              </div>
            </foreignObject>
          </g>

          {/* Ferrari Video with scale-in animation */}
          <g>
            <foreignObject
              x={90}
              y={300}
              width={1280}
              height={720}
              style={{ overflow: "visible" }}
              className="pointer-events-none"
            >
              <div className="flex justify-center items-center h-full">
                <motion.video
                  key={isReturning ? "return" : "initial"}
                  ref={videoRef}
                  className="ferrari object-cover aspect-video h-96"
                  src={ferrariUrl}
                  muted
                  playsInline
                  initial={
                    isReturning
                      ? { scale: 0.5, y: 0, x: 0, opacity: 0 }
                      : { scale: 0.05, opacity: 0, y: -30, x: -15 }
                  }
                  animate={
                    isExiting
                      ? { scale: 0.5, y: 0, x: 0, opacity: 0 }
                      : isReturning
                        ? { scale: 0.5, y: 0, x: 0, opacity: 1 }
                        : { scale: 0.5, opacity: 1, y: 0, x: 0 }
                  }
                  transition={
                    isExiting
                      ? {
                          type: "tween",
                          delay: 0.1,
                          duration: 0.4,
                        }
                      : isReturning
                        ? {
                            type: "tween",
                            delay: 0.3,
                            duration: 0.3,
                          }
                        : {
                            duration: 2,
                            delay: 0.8,
                            ease: "easeIn",
                          }
                  }
                  onUpdate={(latest) => {
                    // Start video 200ms before animation ends
                    // Animation: 1.25s delay + 1.5s duration = 2.75s total
                    // Start at 2.55s which is scale ~0.47 (93% of 0.5)
                    const scale =
                      typeof latest.scale === "number" ? latest.scale : 0;
                    if (
                      !isExiting &&
                      !isReturning &&
                      scale > 0.47 &&
                      videoRef.current?.paused
                    ) {
                      videoRef.current?.play();
                    }
                  }}
                  onLoadedData={(e) => {
                    const video = e.currentTarget;
                    if (isReturning) {
                      // Start 2 seconds from end for return animation
                      const endTime = video.duration || 10;
                      video.currentTime = Math.max(0, endTime - 2);
                      // Play immediately for return
                      video.play();
                    } else {
                      // Start at beginning for initial load
                      video.currentTime = 0;
                    }
                  }}
                  style={{
                    transformOrigin: "center center",
                    // Tone the flat cartoon red into the sunset palette: less
                    // saturation, a warm cast, softer contrast and a faint
                    // pink rim light from the grid, plus the ground shadow.
                    filter:
                      "saturate(0.92) sepia(0.18) hue-rotate(-8deg) contrast(1.18) brightness(0.92) drop-shadow(0 0 5px rgba(255, 122, 224, 0.35)) drop-shadow(0px 8px 2px rgba(0, 0, 0, 0.5))",
                    translate: "-170px",
                  }}
                />
              </div>
            </foreignObject>
          </g>

          {/* Retro computer on a desk in the near foreground: pops up after the
              Ferrari has arrived; its screen runs a tiny MateffyOS. */}
          <g transform={macTransform}>
            <RetroMac
              isExiting={isExiting}
              isReturning={isReturning}
              onStartOS={onStartOS}
              onProjects={onProjects}
            />
          </g>

        </svg>
        {/* Film grain: same turbulence filter, but rendered once as a tiled image
            instead of a live full-screen SVG filter that re-ran on every repaint. */}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{ backgroundImage: NOISE_URL, opacity: 0.12, willChange: "transform" }}
        />
        </div>
        <CrtFilter onReady={setCrtReady} />
        <CrtGlass />
      </motion.div>
    </AnimatePresence>
  );
};
