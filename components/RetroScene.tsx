import React, { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { RetroMac } from "./RetroMac";
import { CrtGlass } from "./Crt";
import { SceneCanvas } from "./scene/SceneCanvas";
import { COLORS } from "./scene/geometry";

// The home scene: a synthwave landscape on a CRT.
//
// The landscape (sky, sun, mountains, grid, palms, server walls, Ferrari) is
// drawn with WebGL, including the CRT bulge (see scene/SceneGL.ts). The
// little Macintosh stays HTML (its screen is a working mini MateffyOS) and
// the film grain stays a tiled image on top. Browsers without WebGL2 get the
// original SVG scene (RetroSceneDom.tsx).
//
// The Macintosh and the grain are no longer under an SVG filter: Chrome
// sized that filter from the Macintosh's nested SVGs (in their viewBox
// units), which put the bulge's centre near the Macintosh, so it was barely
// bent there anyway; and a full-screen SVG filter is exactly what made the
// page slow.

const RetroSceneDom = lazy(() => import("./RetroSceneDom").then((m) => ({ default: m.RetroScene })));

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

const NOISE_URL = `url("data:image/svg+xml,${encodeURIComponent(
  `<svg xmlns='http://www.w3.org/2000/svg' width='256' height='256'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.8' numOctaves='3' stitchTiles='stitch' result='noise'/><feColorMatrix type='matrix' values='1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 0.4 0' in='noise' result='coloredNoise'/><feBlend in='SourceGraphic' in2='coloredNoise' mode='overlay'/></filter><rect width='256' height='256' filter='url(#n)'/></svg>`,
)}")`;

const width = 1200;
const height = 900;

export const RetroScene: React.FC<RetroSceneProps> = (props) => {
  const [unsupported, setUnsupported] = useState(false);
  if (unsupported)
    return (
      <Suspense fallback={null}>
        <RetroSceneDom {...props} />
      </Suspense>
    );
  return <RetroSceneGL {...props} onUnsupported={() => setUnsupported(true)} />;
};

const RetroSceneGL: React.FC<RetroSceneProps & { onUnsupported: () => void }> = ({ isExiting = false, svgRef, onStartOS, onProjects, onUnsupported }) => {
  const [serversAnimated, setServersAnimated] = useState<Set<string>>(new Set());
  const onServerAnimated = useCallback((key: string) => setServersAnimated((prev) => (prev.has(key) ? prev : new Set([...prev, key]))), []);

  // Track previous isExiting to detect Home->About vs About->Home transitions
  const prevIsExitingRef = useRef(isExiting);
  const [isReturning, setIsReturning] = useState(false);
  const [sceneShown, setSceneShown] = useState(false);

  // Track if user loaded directly on a content page (not via home)
  const loadedOnContentPageRef = useRef(isExiting);
  // Track if we've done the first return animation from content page
  const hasReturnedFromContentPageRef = useRef(false);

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

  // The scene is cropped ("slice") to fill the screen, so on narrower /
  // taller windows its sides fall off. Keep the Macintosh (scene x 856–1218,
  // standing on the desk at y≈930) inside the visible area: pin its right
  // edge to the visible edge and shrink it a little as the crop grows.
  const boxRef = useRef<HTMLDivElement>(null);
  const [visibleW, setVisibleW] = useState(width);
  const [box, setBox] = useState({ w: width, h: height });
  useEffect(() => {
    const el = boxRef.current;
    if (!el) return;
    const measure = () => {
      const r = el.getBoundingClientRect();
      if (!r.width || !r.height) return;
      const a = r.width / r.height;
      setBox({ w: r.width, h: r.height });
      setVisibleW(Math.round(Math.min(width, height * a)));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const macTransform = useMemo(() => {
    const MAC_RIGHT = 1218,
      MAC_BASE = 930;
    const visibleRight = width / 2 + visibleW / 2;
    const s = Math.min(1, Math.max(0.62, Math.pow(visibleW / width, 0.8)));
    const right = Math.min(MAC_RIGHT, visibleRight - 14);
    // scene units → px like the old <svg viewBox preserveAspectRatio="xMidYMid slice">
    const S = Math.max(box.w / width, box.h / height);
    const ox = (box.w - width * S) / 2;
    const oy = (box.h - height * S) / 2;
    const k = S * Number(s.toFixed(3));
    return `matrix(${k}, 0, 0, ${k}, ${ox + S * (right - MAC_RIGHT * Number(s.toFixed(3)))}, ${oy + S * (MAC_BASE - MAC_BASE * Number(s.toFixed(3)))})`;
  }, [visibleW, box]);

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 1, y: 0 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: 50 }}
        transition={{ duration: 0.5, ease: "easeInOut" }}
        className="w-full h-full"
        style={{ display: "block" }}
      >
        <div ref={boxRef} className="scene-box relative w-full h-full pointer-events-none" style={{ background: COLORS.paper }}>
          {/* Until the first WebGL frame: the sky alone (the intro's first
              frame), also what the prerendered page shows */}
          <div className="scene-sky-fallback" aria-hidden />
          {/* Only appears when loading takes a while (CSS delay), gone with the first frame */}
          {!sceneShown && !isExiting && (
            <div className="scene-loader" role="status" aria-label="Loading">
              <span className="scene-loader-bar" aria-hidden>
                <i />
                <i />
                <i />
                <i />
                <i />
              </span>
            </div>
          )}
          <div className="absolute inset-0 pointer-events-auto" style={{ opacity: sceneShown ? 1 : 0 }}>
            <SceneCanvas
              isExiting={isExiting}
              isReturning={isReturning}
              serversAnimated={serversAnimated}
              onServerAnimated={onServerAnimated}
              onUnsupported={onUnsupported}
              onReady={() => setSceneShown(true)}
            />
          </div>
          {/* The Macintosh: HTML in scene units, mapped to the screen by one CSS
              transform (an SVG foreignObject broke it in Safari) */}
          <div className="absolute inset-0 pointer-events-none overflow-hidden">
            <div className="absolute left-0 top-0" style={{ width, height, transform: macTransform, transformOrigin: "0 0" }}>
              <RetroMac html isExiting={isExiting} isReturning={isReturning} onStartOS={onStartOS} onProjects={onProjects} />
            </div>
            {/* scene coordinates for the ?dev coordinate picker */}
            <svg ref={svgRef} viewBox={`0 0 ${width} ${height}`} className="absolute inset-0 w-full h-full block pointer-events-none" preserveAspectRatio="xMidYMid slice" aria-hidden />
          </div>
          {/* Film grain: a tiled noise image */}
          <div className="absolute inset-0 pointer-events-none" style={{ backgroundImage: NOISE_URL, opacity: 0.12 }} />
        </div>
        <CrtGlass />
      </motion.div>
    </AnimatePresence>
  );
};
