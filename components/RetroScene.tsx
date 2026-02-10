import React, { useMemo, useState, useEffect } from "react";
import ferrariUrl from "../assets/ferrari-transparent-2.webm";

export const RetroScene: React.FC = () => {
  // Animation State
  const [time, setTime] = useState(0);

  useEffect(() => {
    let animationFrameId: number;
    const animate = (timestamp: number) => {
      // time in seconds
      setTime(timestamp * 0.001);
      animationFrameId = requestAnimationFrame(animate);
    };
    animationFrameId = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(animationFrameId);
  }, []);

  // Scene Dimensions
  const width = 1200;
  const height = 900;
  const horizonY = 630; // Where the sky meets the grid
  const sunCenterY = horizonY - 50;
  const sunCenterX = width / 2;
  const sunRadius = 180;

  // Grid Params
  const gridVanishY = horizonY;
  const gridBottomY = height;
  const gridLinesH = 28;
  const gridLinesV = 55; // Increased line count to maintain density with wider spread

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

  // --- Animation Logic ---

  // Sun Pulsation: Sine wave modulation - Only for the background glow
  const pulseSpeed = 2.0;
  const pulseAmount = 0.05;
  const sunGlowScale = 1 + Math.sin(time * pulseSpeed) * pulseAmount;

  // Grid Movement
  const gridSpeed = 0.2; // Slower speed
  const gridPhase = (time * gridSpeed) % 1;

  // --- Geometry Generators ---

  // Generate Horizontal Grid Lines
  const horizontalGridLines = useMemo(() => {
    const lines = [];
    for (let i = 0; i < gridLinesH; i++) {
      // We use a modified phase for continuous scrolling
      let t = (i / gridLinesH + gridPhase) % 1;
      if (t < 0) t += 1;

      // Improved Perspective function
      const perspectiveT = Math.pow(t, 2.2);

      const y = gridVanishY + (gridBottomY - gridVanishY) * perspectiveT;

      // Fade in near the horizon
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
  }, [gridVanishY, gridBottomY, gridLinesH, colors.gridLine, width, gridPhase]);

  // Generate Vertical Grid Lines
  const verticalGridLines = useMemo(() => {
    const lines = [];

    // Grid Perspective Adjustment:
    // User requested more lines at the ends to cover the entire area on the sides.
    // We increase topGridWidth to 'width' to strictly cover the full horizon width.

    for (let i = 0; i <= gridLinesV; i++) {
      const t = i / gridLinesV;

      // Interpolate x position for top and bottom based on t (0 to 1)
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
    // Pick lines near the edges - line 5 from left edge, line 5 from right edge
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

    // Calculate the angle of the grid lines (servers should align with this)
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

    // Place 5 servers along each line, starting from near the camera and going toward horizon
    // Using exponential depth for dramatic perspective
    const serverDepths = [0.15, 0.28, 0.42, 0.58, 0.75];

    const placeServers = (
      side: "left" | "right",
      line: { xTop: number; xBottom: number },
      baseAngle: number,
    ) => {
      return serverDepths.map((depth, index) => {
        // Interpolate position along the line
        const x = line.xTop + (line.xBottom - line.xTop) * depth;
        const y = gridVanishY + (gridBottomY - gridVanishY) * depth;

        // Scale grows as it gets closer to camera (depth 0 is horizon, depth 1 is bottom)
        // Servers near camera (depth ~0.15) should be large, near horizon (depth ~0.75) should be small
        const scale = 0.25 + Math.pow(1 - depth, 1.5) * 1.2;

        return {
          key: `${side}-${index}`,
          x,
          y,
          scale,
          // Rotate to align with the grid line angle
          angle: baseAngle,
          // Yaw tilts the server face toward the center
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
  const mountainRanges = useMemo(() => {
    const definitions = [
      // Left Mass (Back to Front ordering roughly)
      { x: 100, w: 200, h: 150 },
      { x: 50, w: 180, h: 100 },
      { x: 280, w: 240, h: 180 },
      { x: 180, w: 220, h: 250 }, // Main peak left
      { x: 380, w: 200, h: 120 },
      { x: 450, w: 150, h: 80 },

      // Right Mass
      { x: 1100, w: 220, h: 160 },
      { x: 1150, w: 180, h: 100 },
      { x: 920, w: 250, h: 190 },
      { x: 1020, w: 230, h: 280 }, // Main peak right
      { x: 820, w: 180, h: 140 },
      { x: 750, w: 140, h: 70 },
    ];

    return definitions.map((d, i) => {
      const peakX = d.x;
      const peakY = horizonY - d.h;
      const leftBase = d.x - d.w / 2;
      const rightBase = d.x + d.w / 2;

      return (
        <g key={i}>
          {/* Left Face (Shadow) */}
          <path
            d={`M ${leftBase} ${horizonY} L ${peakX} ${peakY} L ${peakX} ${horizonY} Z`}
            fill={colors.mountainDark}
          />
          {/* Right Face (Lit) */}
          <path
            d={`M ${peakX} ${horizonY} L ${peakX} ${peakY} L ${rightBase} ${horizonY} Z`}
            fill={colors.mountainLight}
          />
          {/* Optional Highlight Line on the ridge */}
          <path
            d={`M ${peakX} ${horizonY} L ${peakX} ${peakY}`}
            stroke={colors.mountainHighlight}
            strokeWidth="1"
            opacity="0.3"
          />
        </g>
      );
    });
  }, [horizonY, colors]);

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className="w-full h-full block bg-[#fcf5e5]"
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
          <feGaussianBlur in="SourceGraphic" stdDeviation="15" result="blur" />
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
          <rect x="0" y={horizonY} width={width} height={height - horizonY} />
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

      {/* --- Background / Sky --- */}
      <rect
        x="0"
        y="0"
        width={width}
        height={height}
        fill="url(#skyGradient)"
      />

      {/* --- Sun --- */}
      {/*
         Separated Sun parts:
         1. Background Glow Ring - Pulsating
         2. Main Sun Body - Static
      */}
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
      {/* Static Main Sun */}
      <circle
        cx={sunCenterX}
        cy={sunCenterY}
        r={sunRadius}
        fill="url(#sunGradient)"
        filter="url(#sunGlow)"
      />

      {/* --- Mountains (Low Poly) --- */}
      <g transform="translate(0, 0)">{mountainRanges}</g>

      {/* --- Grid Floor --- */}
      <g clipPath="url(#gridClip)">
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
      </g>

      {/* --- Server Walls --- */}
      <g clipPath="url(#serverClip)">
        {serverPlacements.map((server) => (
          <g
            key={server.key}
            transform={`translate(${server.x} ${server.y}) rotate(${server.angle}) scale(${server.scale})`}
          >
            <foreignObject
              x={-78}
              y={-260}
              width={156}
              height={260}
              style={{ overflow: "visible" }}
            >
              <div
                xmlns="http://www.w3.org/1999/xhtml"
                style={{
                  width: "100%",
                  height: "100%",
                  transform: `perspective(900px) rotateY(${server.yaw}deg) rotateX(${server.pitch}deg)`,
                  transformOrigin: "50% 100%",
                }}
              >
                <img
                  src="/assets/server.png"
                  alt="Server rack"
                  style={{ width: "100%", height: "100%", display: "block" }}
                />
              </div>
            </foreignObject>
          </g>
        ))}
      </g>

      <g>
        <foreignObject
          x={0}
          y={150}
          width={1280}
          height={720}
          style={{ overflow: "visible" }}
        >
          <video
            className="ferrari object-cover aspect-video h-96 mx-auto mt-[calc(100vh-570px)]"
            src={ferrariUrl}
            autoPlay
            muted
            style={{
              transform: "scale(0.5) translateX(-170px)",
              filter:
                "brightness(0.85) contrast(.85) drop-shadow(0px 8px 2px rgba(0, 0, 0, 0.5))",
            }}
          ></video>
        </foreignObject>
      </g>

      {/* --- Texture Overlays --- */}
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
  );
};
