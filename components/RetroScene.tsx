import React, { useMemo, useState, useEffect } from 'react';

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
    border: "#e6d3a3"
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

  // Generate Server Rack Rows
  const serverRows = useMemo(() => {
    const rows = [];
    const numRows = 11;
    const serverBaseWidth = 110;
    const serverBaseHeight = 220;
    const leftNearX = -20;
    const leftFarX = 220;
    const rightNearX = width + 20;
    const rightFarX = width - 220;

    for (let i = 0; i < numRows; i++) {
      const t = i / (numRows - 1);
      const depthT = Math.pow(t, 2.2);
      const y = gridVanishY + (gridBottomY - gridVanishY) * depthT;
      const scale = 0.18 + (1 - depthT) * 0.85;
      const fade = t < 0.12 ? t / 0.12 : 1;

      const leftX = leftFarX + (leftNearX - leftFarX) * depthT;
      const rightX = rightFarX + (rightNearX - rightFarX) * depthT;
      const topY = y - serverBaseHeight * scale;

      rows.push(
        <g key={`left-${i}`} opacity={fade}>
          <g transform={`translate(${leftX} ${topY})`}>
            <image
              href="/server.png"
              x={0}
              y={0}
              width={serverBaseWidth}
              height={serverBaseHeight}
              transform={`scale(${scale}) skewY(${-8 - 6 * (1 - depthT)})`}
            />
          </g>
          <g transform={`translate(${leftX + serverBaseWidth * scale * 0.9} ${topY})`}>
            <image
              href="/server.png"
              x={0}
              y={0}
              width={serverBaseWidth}
              height={serverBaseHeight}
              transform={`scale(${scale * 0.92}) skewY(${-12 - 8 * (1 - depthT)})`}
            />
          </g>
        </g>
      );

      rows.push(
        <g key={`right-${i}`} opacity={fade}>
          <g transform={`translate(${rightX} ${topY})`}>
            <image
              href="/server.png"
              x={-serverBaseWidth}
              y={0}
              width={serverBaseWidth}
              height={serverBaseHeight}
              transform={`scale(${scale}) skewY(${8 + 6 * (1 - depthT)})`}
            />
          </g>
          <g transform={`translate(${rightX - serverBaseWidth * scale * 0.9} ${topY})`}>
            <image
              href="/server.png"
              x={-serverBaseWidth}
              y={0}
              width={serverBaseWidth}
              height={serverBaseHeight}
              transform={`scale(${scale * 0.92}) skewY(${12 + 8 * (1 - depthT)})`}
            />
          </g>
        </g>
      );
    }
    return rows;
  }, [gridVanishY, gridBottomY, width]);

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
            />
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
    const topGridWidth = width; 
    
    // We drastically increase bottomGridWidth to ensure the outer lines maintain 
    // a steep diagonal angle, preserving the "receding" perspective illusion
    // rather than looking like a flat wall.
    const bottomGridWidth = width * 15; 

    // Calculate start positions to center the grid
    const startXTop = (width - topGridWidth) / 2;
    const startXBottom = (width - bottomGridWidth) / 2;
    
    for (let i = 0; i <= gridLinesV; i++) {
        const t = i / gridLinesV;
        
        // Interpolate x position for top and bottom based on t (0 to 1)
        const x1 = startXTop + (topGridWidth * t);
        const x2 = startXBottom + (bottomGridWidth * t);
        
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
            />
        );
    }
    return lines;
  }, [gridVanishY, gridBottomY, gridLinesV, colors.gridLine, width]);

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
            <feColorMatrix in="blur" type="matrix" values="1 0 0 0 0  0 0.9 0 0 0  0 0 0.2 0 0  0 0 0 1 0" result="coloredBlur"/>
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
            <feTurbulence type="fractalNoise" baseFrequency="0.8" numOctaves="3" stitchTiles="stitch" result="noise"/>
            <feColorMatrix type="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 0.4 0" in="noise" result="coloredNoise" />
            <feBlend in="SourceGraphic" in2="coloredNoise" mode="overlay" />
        </filter>
        
        <clipPath id="gridClip">
            <rect x="0" y={horizonY} width={width} height={height - horizonY} />
        </clipPath>
      </defs>

      {/* --- Background / Sky --- */}
      <rect x="0" y="0" width={width} height={height} fill="url(#skyGradient)" />

      {/* --- Sun --- */}
      {/* 
         Separated Sun parts:
         1. Background Glow Ring - Pulsating
         2. Main Sun Body - Static
      */}
      <g style={{ transformOrigin: `${sunCenterX}px ${sunCenterY}px`, transform: `scale(${sunGlowScale})` }}>
        <circle cx={sunCenterX} cy={sunCenterY} r={sunRadius + 20} fill="url(#sunGradient)" opacity="0.4" filter="url(#sunGlow)" />
      </g>
      {/* Static Main Sun */}
      <circle cx={sunCenterX} cy={sunCenterY} r={sunRadius} fill="url(#sunGradient)" filter="url(#sunGlow)" />

      {/* --- Mountains (Low Poly) --- */}
      <g transform="translate(0, 0)">
        {mountainRanges}
      </g>

      {/* --- Grid Floor --- */}
      <g clipPath="url(#gridClip)">
        <rect x="0" y={horizonY} width={width} height={height - horizonY} fill={colors.gridBg} />
        
        <g filter="url(#gridGlow)">
            {verticalGridLines}
            {horizontalGridLines}
        </g>

        {/* --- Server Racks --- */}
        {serverRows}
      </g>

      {/* --- Texture Overlays --- */}
      <rect x="0" y="0" width={width} height={height} filter="url(#noiseFilter)" opacity="0.12" pointerEvents="none" />

    </svg>
  );
};
