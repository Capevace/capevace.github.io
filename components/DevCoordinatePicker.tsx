import React, { useState, useEffect, useCallback, useRef } from "react";

interface DevCoordinatePickerProps {
  targetSvgRef: React.RefObject<SVGSVGElement | null>;
}

export const DevCoordinatePicker: React.FC<DevCoordinatePickerProps> = ({
  targetSvgRef,
}) => {
  const [isActive, setIsActive] = useState(false);
  const [lastCoordinate, setLastCoordinate] = useState<{ x: number; y: number } | null>(null);
  const copyTimeoutRef = useRef<number | null>(null);

  // Only show in development mode
  const isDev = import.meta.env.DEV;

  // Convert viewport coordinates to SVG coordinates using matrix transformation
  const getSvgCoordinates = useCallback(
    (clientX: number, clientY: number): { x: number; y: number } | null => {
      const svg = targetSvgRef.current;
      if (!svg) return null;

      // Get the transformation matrix from screen to SVG coordinates
      const ctm = svg.getScreenCTM();
      if (!ctm) return null;

      // Create an SVG point and transform it
      const point = svg.createSVGPoint();
      point.x = clientX;
      point.y = clientY;

      // Apply the inverse matrix to get SVG coordinates
      const svgPoint = point.matrixTransform(ctm.inverse());

      // Round to integers for cleaner output
      return {
        x: Math.round(svgPoint.x),
        y: Math.round(svgPoint.y),
      };
    },
    [targetSvgRef]
  );

  const handleClick = useCallback(
    (e: MouseEvent) => {
      if (!isActive) return;

      // Get coordinates
      const coords = getSvgCoordinates(e.clientX, e.clientY);
      if (!coords) return;

      // Check if click is within valid SVG bounds
      const svg = targetSvgRef.current;
      if (!svg) return;

      const viewBox = svg.viewBox.baseVal;
      if (
        coords.x < viewBox.x ||
        coords.x > viewBox.x + viewBox.width ||
        coords.y < viewBox.y ||
        coords.y > viewBox.y + viewBox.height
      ) {
        console.log("📍 Clicked outside SVG bounds");
        return;
      }

      // Log to console
      console.log(`📍 SVG Coordinates: { x: ${coords.x}, y: ${coords.y} }`);

      // Format as a nice string for clipboard
      const coordString = `{ x: ${coords.x}, y: ${coords.y} }`;

      // Copy to clipboard
      navigator.clipboard
        .writeText(coordString)
        .then(() => {
          console.log(`📋 Copied to clipboard: ${coordString}`);
          setLastCoordinate(coords);
          
          // Clear the "last coordinate" indicator after 2 seconds
          if (copyTimeoutRef.current) {
            window.clearTimeout(copyTimeoutRef.current);
          }
          copyTimeoutRef.current = window.setTimeout(() => {
            setLastCoordinate(null);
          }, 2000);
        })
        .catch((err) => {
          console.error("Failed to copy to clipboard:", err);
        });
    },
    [isActive, getSvgCoordinates, targetSvgRef]
  );

  useEffect(() => {
    if (!isActive) return;

    // Add click listener to window to catch clicks anywhere
    window.addEventListener("click", handleClick);

    return () => {
      window.removeEventListener("click", handleClick);
    };
  }, [isActive, handleClick]);

  // Cleanup timeout on unmount
  useEffect(() => {
    return () => {
      if (copyTimeoutRef.current) {
        window.clearTimeout(copyTimeoutRef.current);
      }
    };
  }, []);

  if (!isDev) return null;

  return (
    <>
      {/* Toggle Button */}
      <button
        onClick={() => setIsActive(!isActive)}
        className={`fixed bottom-4 left-4 z-[100] px-4 py-2 rounded-lg font-mono text-sm font-bold transition-all duration-200 shadow-lg ${
          isActive
            ? "bg-[#ff006e] text-white animate-pulse"
            : "bg-[#00d9ff] text-[#1a1a2e] hover:bg-[#00a8cc]"
        }`}
        title={isActive ? "Click anywhere on the scene to get SVG coordinates" : "Enable coordinate picker"}
      >
        {isActive ? "📍 Picking Mode ON" : "📍 Pick Coords"}
      </button>

      {/* Status Indicator */}
      {isActive && (
        <div className="fixed bottom-4 left-40 z-[100] px-4 py-2 rounded-lg font-mono text-sm bg-[#1a1a2e]/90 text-[#00d9ff] border border-[#00d9ff]/50 shadow-lg pointer-events-none">
          Click anywhere on the retro scene to get SVG coordinates
        </div>
      )}

      {/* Last Coordinates Toast */}
      {lastCoordinate && (
        <div className="fixed bottom-4 right-4 z-[100] px-4 py-3 rounded-lg font-mono text-sm bg-[#2d5a3d] text-white border border-[#4a8a5d] shadow-lg animate-in slide-in-from-bottom-2">
          <div className="flex items-center gap-2">
            <span>📋 Copied:</span>
            <code className="bg-[#1a1a2e]/50 px-2 py-1 rounded">
              {"{ x: " + lastCoordinate.x + ", y: " + lastCoordinate.y + " }"}
            </code>
          </div>
        </div>
      )}

      {/* Cursor indicator when active */}
      {isActive && (
        <style>{`
          * {
            cursor: crosshair !important;
          }
        `}</style>
      )}
    </>
  );
};
