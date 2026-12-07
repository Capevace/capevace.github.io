import React from "react";
import { motion, AnimatePresence } from "framer-motion";
import { TL } from "./transition/timeline";

// Home page hero: heading and two calls to action, set in the sky
// between the logo/nav and the sun. Fades in once the scene has arrived and
// leaves with it when a content page opens.

/** Tiny pixel sun used as the MateffyOS "start" icon */
export const StartIcon: React.FC<{ size?: number }> = ({ size = 16 }) => (
  <svg width={size} height={size} viewBox="0 0 16 16" shapeRendering="crispEdges" aria-hidden>
    <rect x="4" y="1" width="8" height="2" fill="#fffaaa" />
    <rect x="2" y="3" width="12" height="2" fill="#ffd36b" />
    <rect x="1" y="5" width="14" height="2" fill="#ff9e6d" />
    <rect x="1" y="8" width="14" height="1" fill="#f0486c" />
    <rect x="2" y="10" width="12" height="1" fill="#d4418e" />
    <rect x="4" y="12" width="8" height="1" fill="#9d4edd" />
    <rect x="0" y="14" width="16" height="2" fill="#1e1433" />
  </svg>
);

/** Pixel folder icon for the "See projects" button */
const FolderIcon: React.FC = () => (
  <svg width="18" height="16" viewBox="0 0 18 16" shapeRendering="crispEdges" aria-hidden>
    <rect x="1" y="2" width="7" height="2" fill="#ffd36b" />
    <rect x="1" y="4" width="16" height="10" fill="#ffb02e" />
    <rect x="1" y="6" width="16" height="1" fill="#ffe08a" />
    <rect x="1" y="13" width="16" height="1" fill="#c97a12" />
    <rect x="0" y="2" width="1" height="12" fill="#1e1433" />
    <rect x="17" y="4" width="1" height="10" fill="#1e1433" />
    <rect x="1" y="1" width="7" height="1" fill="#1e1433" />
    <rect x="1" y="14" width="16" height="1" fill="#1e1433" />
  </svg>
);

export const Hero: React.FC<{
  isVisible: boolean;
  isReturning?: boolean;
  onStartOS: () => void;
  onProjects: () => void;
}> = ({ isVisible, isReturning = false, onStartOS, onProjects }) => (
  <AnimatePresence>
    {isVisible && (
      <motion.section
        key="hero"
        aria-labelledby="hero-heading"
        className="hero absolute inset-x-0 z-10 flex justify-center px-6 pointer-events-none"
        initial={{ opacity: 0, y: 18 }}
        animate={{
          opacity: 1,
          y: 0,
          transition: {
            duration: TL.HERO_IN.duration / 1000,
            delay: (isReturning ? TL.HERO_IN.returning : TL.HERO_IN.first) / 1000,
            ease: [0.25, 0.46, 0.45, 0.94],
          },
        }}
        exit={{ opacity: 0, y: -12, transition: { duration: TL.HERO_EXIT / 1000 } }}
      >
        <div className="max-w-[860px] text-center pointer-events-auto">
          {/* The name itself is the site logo, scaled up above (Logo.tsx) */}
          <h2 id="hero-heading" className="sr-only">
            Lukas Mateffy
          </h2>
          {/* Side by side the buttons are as wide as their text; once they wrap
              (the box is then as wide as the screen allows) each grows to the
              full row. Labels never break. */}
          <div className="mt-2 flex flex-wrap items-center justify-center gap-3">
            <a
              href="/about"
              onClick={(e) => {
                if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
                e.preventDefault();
                onStartOS();
              }}
              className="hero-start group inline-flex grow justify-center whitespace-nowrap items-center gap-2 font-mono text-[14px] font-bold text-[#1e1433] px-4 h-11"
            >
              <StartIcon size={18} />
              Start MateffyOS
            </a>
            <a
              href="/projects"
              onClick={(e) => {
                if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
                e.preventDefault();
                onProjects();
              }}
              className="hero-projects inline-flex grow justify-center whitespace-nowrap items-center gap-2 font-mono text-[14px] font-bold text-[#fcf5e5] px-4 h-11"
            >
              <FolderIcon />
              See projects
            </a>
          </div>
        </div>
      </motion.section>
    )}
  </AnimatePresence>
);
