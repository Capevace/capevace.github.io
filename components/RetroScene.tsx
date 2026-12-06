import React, {
  useMemo,
  useState,
  useEffect,
  useRef,
  useCallback,
} from "react";
import { motion, AnimatePresence } from "framer-motion";
import ferrariUrl from "../assets/ferrari-transparent-2.webm";

export type SceneMode = "servers" | "projects";

export interface RetroSceneProps {
  frequencyData?: Uint8Array;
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
}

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
      <motion.g
        animate={isExiting ? { rotate: 0 } : { rotate: [0, flip ? 2 : -2, 0] }}
        transition={{
          duration: 6,
          repeat: isExiting ? 0 : Infinity,
          ease: "easeInOut",
          delay: delay + 1.2,
        }}
        style={{ transformOrigin: `${x}px ${y}px` }}
      >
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
      </motion.g>
    </motion.g>
  );
};

export const RetroScene: React.FC<RetroSceneProps> = ({
  frequencyData,
  isMuted = true,
  isExiting = false,
  mode = "servers",
  projects = [],
  svgRef,
}) => {
  // Configuration - easily adjustable
  const CONFIG = {
    // Minimum frequency value to register (0-255)
    frequencyThreshold: 30,
    // Animation spring stiffness (higher = snappier)
    springStiffness: 400,
    // Animation spring damping (lower = more bounce)
    springDamping: 25,
    // LED configuration
    led: {
      // Base LED color (cyan)
      baseColor: "0, 255, 255",
      // Minimum opacity when music is quiet
      minOpacity: 0.1,
      // Maximum glow intensity
      maxOpacity: 1,
      // LED size in pixels (before scaling)
      size: 8,
      // Number of LEDs per server
      count: 5,
      // Vertical spacing between LEDs
      spacing: 40,
    },
  };

  // Animation State
  const [time, setTime] = useState(0);
  const [serversAnimated, setServersAnimated] = useState<Set<string>>(
    new Set(),
  );
  const [hoveredServer, setHoveredServer] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);

  // Track previous isExiting to detect Home->About vs About->Home transitions
  const prevIsExitingRef = useRef(isExiting);
  const [isReturning, setIsReturning] = useState(false);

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

  // Calculate LED intensity for a server based on frequency
  const getLedIntensity = useCallback(
    (serverIndex: number, totalServers: number) => {
      if (isMuted || !frequencyData || frequencyData.length === 0)
        return CONFIG.led.minOpacity;

      // Map server index to frequency bin
      // Back servers (index 0) = lower frequencies
      // Front servers (index 12) = higher frequencies
      const frequencyBinCount = frequencyData.length;
      const binIndex = Math.floor(
        (serverIndex / (totalServers - 1)) * (frequencyBinCount - 1),
      );
      const frequencyValue = frequencyData[binIndex];

      // Apply threshold
      if (frequencyValue < CONFIG.frequencyThreshold)
        return CONFIG.led.minOpacity;

      // Normalize frequency value (0-255) to opacity range
      const normalizedValue =
        (frequencyValue - CONFIG.frequencyThreshold) /
        (255 - CONFIG.frequencyThreshold);
      return (
        CONFIG.led.minOpacity +
        normalizedValue * (CONFIG.led.maxOpacity - CONFIG.led.minOpacity)
      );
    },
    [frequencyData, isMuted],
  );

  // LED Component that animates with frequency
  const ServerLED: React.FC<{
    serverIndex: number;
    totalServers: number;
    serverX: number;
    serverY: number;
    serverScale: number;
    serverKey: string;
    ledIndex: number;
    zIndex: number;
    hasAnimated: boolean;
    delay: number;
    side: "left" | "right";
  }> = ({
    serverIndex,
    totalServers,
    serverX,
    serverY,
    serverScale,
    serverKey,
    ledIndex,
    zIndex,
    hasAnimated,
    delay,
    side,
  }) => {
    const ledRow = Math.floor(ledIndex / 3);
    const ledCol = ledIndex % 3;

    // Position LEDs on the server face (relative to server image)
    // Server image is positioned at serverX, serverY
    // LEDs should be placed on the visible face of the server
    const baseOffsetX = side === "left" ? 60 : 180; // Left vs right side of server face
    const baseOffsetY = 80;
    const spacingX = 30;
    const spacingY = 40;

    const ledOffsetX = (baseOffsetX + ledCol * spacingX) * serverScale;
    const ledOffsetY = (baseOffsetY + ledRow * spacingY) * serverScale;

    // Calculate final position
    const finalX = serverX + ledOffsetX;
    const finalY = serverY + ledOffsetY;

    // Get current intensity - this updates when frequencyData changes
    const intensity = getLedIntensity(serverIndex, totalServers);

    return (
      <motion.div
        key={`${serverKey}-led-${ledIndex}`}
        className="absolute rounded-full pointer-events-none"
        style={{
          zIndex,
          left: 0,
          top: 0,
          width: CONFIG.led.size,
          height: CONFIG.led.size,
        }}
        initial={{
          x: finalX - (side === "left" ? 90 : -90) * serverScale,
          y: finalY,
          scale: 0,
          opacity: 0,
        }}
        animate={{
          x: finalX,
          y: finalY,
          scale: serverScale,
          opacity: 1,
          backgroundColor: `rgba(${CONFIG.led.baseColor}, ${intensity})`,
          boxShadow: `0 0 ${10 * intensity}px ${5 * intensity}px rgba(${CONFIG.led.baseColor}, ${intensity * 0.6})`,
        }}
        transition={{
          type: "spring",
          stiffness: CONFIG.springStiffness,
          damping: CONFIG.springDamping,
          delay: hasAnimated ? 0 : delay,
        }}
      />
    );
  };

  useEffect(() => {
    let animationFrameId: number;
    const animate = (timestamp: number) => {
      setTime(timestamp * 0.001);
      animationFrameId = requestAnimationFrame(animate);
    };
    animationFrameId = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(animationFrameId);
  }, []);

  // Scene Dimensions
  const width = 1200;
  const height = 900;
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

  // Sun Pulsation
  const pulseSpeed = 2.0;
  const pulseAmount = 0.05;
  const sunGlowScale = 1 + Math.sin(time * pulseSpeed) * pulseAmount;

  // Grid Movement - all lines share same speed curve but different starting offsets
  const baseSpeed = 0.08;

  // Speed function: determines how fast a line moves based on its position t (0=horizon, 1=bottom)
  // This is shared by all lines - they just start at different offsets
  const getVelocityAtPosition = (t: number) => {
    // Lines near horizon (t=0) move at 0.3x base speed
    // Lines near bottom (t=1) move at 2x base speed
    return 0.3 + Math.pow(t, 0.4) * 1.7;
  };

  // Pre-compute cumulative distance mapping for consistent speed curve
  // This maps "virtual time" to "position t" using the velocity function
  const virtualTimeToPosition = (virtualTime: number) => {
    // Normalize virtualTime to [0, 1]
    const normalizedTime = virtualTime % 1;
    // Use a warping function that matches our velocity curve
    // Higher exponent = lines spend more time near horizon
    const warpedT = Math.pow(normalizedTime, 1.5);
    return warpedT;
  };

  // Generate Horizontal Grid Lines with position-based speed
  const horizontalGridLines = useMemo(() => {
    const lines = [];

    for (let i = 0; i < gridLinesH; i++) {
      // Each line has a fixed phase offset (initial position in the cycle)
      const phaseOffset = i / gridLinesH;

      // Calculate virtual time that has passed
      const virtualTime = time * baseSpeed;

      // Map virtual time to position using the warping function
      // Each line is offset by its phase
      let t = virtualTimeToPosition(virtualTime + phaseOffset);

      // Perspective curve for y-position
      const perspectiveT = Math.pow(t, 2.2);
      const y = gridVanishY + (gridBottomY - gridVanishY) * perspectiveT;
      const opacity = t < 0.1 ? t / 0.1 : 1;

      lines.push(
        <line
          key={`h-${i}`}
          x1={0}
          y1={y}
          x2={width}
          y2={y}
          stroke={colors.gridLine}
          strokeWidth={1 + perspectiveT * 2}
          strokeOpacity={0.6 * opacity}
        />,
      );
    }
    return lines;
  }, [
    gridVanishY,
    gridBottomY,
    gridLinesH,
    colors.gridLine,
    width,
    time,
    baseSpeed,
  ]);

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
        <svg
          ref={svgRef}
          viewBox={`0 0 ${width} ${height}`}
          className="w-full h-full block bg-[#fcf5e5] pointer-events-none"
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

            <filter id="noiseFilter">
              <feTurbulence
                type="fractalNoise"
                baseFrequency="0.8"
                numOctaves="3"
                stitchTiles="stitch"
                result="noise"
              />
              <feColorMatrix
                type="matrix"
                values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 0.4 0"
                in="noise"
                result="coloredNoise"
              />
              <feBlend in="SourceGraphic" in2="coloredNoise" mode="overlay" />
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
          <rect
            x="0"
            y="0"
            width={width}
            height={height}
            fill="url(#skyGradient)"
            className="pointer-events-none"
          />

          {/* Sun with sunrise animation */}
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
            <g
              style={{
                transformOrigin: `${sunCenterX}px ${sunCenterY}px`,
                transform: `scale(${sunGlowScale})`,
              }}
            >
              <circle
                cx={sunCenterX}
                cy={sunCenterY}
                r={sunRadius + 20}
                fill="url(#sunGradient)"
                opacity="0.4"
                filter="url(#sunGlow)"
              />
            </g>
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

          {/* Grid Floor */}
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
            <g filter="url(#gridGlow)">
              {verticalGridLines}
              {horizontalGridLines}
            </g>
          </motion.g>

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
                  const isHovered = hoveredServer === serverKey;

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
                        onMouseEnter={() =>
                          !isExiting && setHoveredServer(serverKey)
                        }
                        onMouseLeave={() => setHoveredServer(null)}
                      />
                      {/* LEDs */}
                      {Array.from({ length: CONFIG.led.count }).map(
                        (_, ledIndex) => (
                          <ServerLED
                            key={`${serverKey}-led-${ledIndex}`}
                            serverIndex={index}
                            totalServers={angledServersLeft.length}
                            serverX={server.x}
                            serverY={server.y}
                            serverScale={server.scale}
                            serverKey={serverKey}
                            ledIndex={ledIndex}
                            zIndex={angledServersLeft.length - index + 1}
                            hasAnimated={hasAnimated}
                            delay={server.delay}
                            side="left"
                          />
                        ),
                      )}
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
                  const isHovered = hoveredServer === serverKey;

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
                        onMouseEnter={() =>
                          !isExiting && setHoveredServer(serverKey)
                        }
                        onMouseLeave={() => setHoveredServer(null)}
                      />
                      {/* LEDs */}
                      {Array.from({ length: CONFIG.led.count }).map(
                        (_, ledIndex) => (
                          <ServerLED
                            key={`${serverKey}-led-${ledIndex}`}
                            serverIndex={index}
                            totalServers={angledServersRight.length}
                            serverX={server.x}
                            serverY={server.y}
                            serverScale={server.scale}
                            serverKey={serverKey}
                            ledIndex={ledIndex}
                            zIndex={angledServersRight.length - index + 1}
                            hasAnimated={hasAnimated}
                            delay={server.delay}
                            side="right"
                          />
                        ),
                      )}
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
                    filter:
                      "brightness(0.85) contrast(1.5) drop-shadow(0px 8px 2px rgba(0, 0, 0, 0.5))",
                    translate: "-170px",
                  }}
                />
              </div>
            </foreignObject>
          </g>

          {/* Texture Overlays */}
          <rect
            x="0"
            y="0"
            width={width}
            height={height}
            filter="url(#noiseFilter)"
            opacity="0.12"
            pointerEvents="none"
          />
        </svg>
      </motion.div>
    </AnimatePresence>
  );
};
