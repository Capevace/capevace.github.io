import React, { useEffect, useState } from "react";

// The home scene shown as if on a CRT, like the little computer's screen:
// barrel distortion of the picture (SVG displacement filter with a
// pre-computed bulge map) plus a static glass layer on top (scanlines,
// vignette/corner darkening, curved-glass reflections, rounded tube corners).

export const CRT_FILTER_ID = "crt-barrel";

/** Displacement map: each pixel says where to sample from (R = x, G = y) */
function bulgeMap(size = 256, strength = 0.42) {
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const ctx = c.getContext("2d")!;
  const img = ctx.createImageData(size, size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const nx = (x / (size - 1)) * 2 - 1;
      const ny = (y / (size - 1)) * 2 - 1;
      const r2 = nx * nx + ny * ny;
      // sample closer to the centre the further out we are → bulge
      const dx = -nx * r2 * strength;
      const dy = -ny * r2 * strength;
      const i = (y * size + x) * 4;
      img.data[i] = Math.round(Math.max(0, Math.min(1, 0.5 + dx / 2)) * 255);
      img.data[i + 1] = Math.round(Math.max(0, Math.min(1, 0.5 + dy / 2)) * 255);
      img.data[i + 2] = 128;
      img.data[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return c.toDataURL("image/png");
}

/** The SVG filter definition; returns null until the map exists (client only) */
export const CrtFilter: React.FC<{ onReady?: (ready: boolean) => void; scale?: number }> = ({ onReady, scale = 0.12 }) => {
  const [map, setMap] = useState<string | null>(null);
  useEffect(() => {
    setMap(bulgeMap());
  }, []);
  useEffect(() => {
    onReady?.(!!map);
  }, [map, onReady]);
  if (!map) return null;
  return (
    <svg width="0" height="0" style={{ position: "absolute" }} aria-hidden>
      <filter
        id={CRT_FILTER_ID}
        x="0"
        y="0"
        width="1"
        height="1"
        filterUnits="objectBoundingBox"
        primitiveUnits="objectBoundingBox"
        colorInterpolationFilters="sRGB"
      >
        <feImage href={map} x="0" y="0" width="1" height="1" preserveAspectRatio="none" result="map" />
        {/* chromatic aberration: bend red a bit more and blue a bit less than
            green with the same bulge map, so colour fringes grow toward the
            edges like on a real tube */}
        <feDisplacementMap in="SourceGraphic" in2="map" scale={scale * 1.09} xChannelSelector="R" yChannelSelector="G" result="dr" />
        <feDisplacementMap in="SourceGraphic" in2="map" scale={scale} xChannelSelector="R" yChannelSelector="G" result="dg" />
        <feDisplacementMap in="SourceGraphic" in2="map" scale={scale * 0.91} xChannelSelector="R" yChannelSelector="G" result="db" />
        <feColorMatrix in="dr" type="matrix" values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0" result="r" />
        <feColorMatrix in="dg" type="matrix" values="0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0" result="g" />
        <feColorMatrix in="db" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0" result="b" />
        <feComposite in="r" in2="g" operator="arithmetic" k1="0" k2="1" k3="1" k4="0" result="rg" />
        <feComposite in="rg" in2="b" operator="arithmetic" k1="0" k2="1" k3="1" k4="0" result="rgb" />
        {/* slightly hotter colours, like an overdriven tube */}
        <feColorMatrix in="rgb" type="saturate" values="1.18" />
      </filter>
    </svg>
  );
};

/** Static glass on top of the picture */
export const CrtGlass: React.FC = () => <div className="crt-glass" aria-hidden />;
