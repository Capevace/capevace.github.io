import { useEffect, useRef, useState } from "react";
import { TL } from "./transition/timeline";
import { motion, AnimatePresence } from "framer-motion";
import DecryptedText from "./DecryptedText";

interface LogoProps {
  isVisible?: boolean;
  /** Client-side navigation to the home page */
  onHome?: () => void;
  /** Light subtitle for dark backgrounds (the /projects sky) */
  onDark?: boolean;
  /** Home page: the logo is the big centered hero title */
  isHero?: boolean;
}

/** The logo's animated pieces in order: "Lukas", the five parts of "Mateffy", the subtitle */
const PIECES = 7;
const OUT_TOTAL = TL.LOGO_PIECE_OUT + (PIECES - 1) * TL.LOGO_PIECE_OUT_STAGGER;
const IN_TOTAL = TL.LOGO_PIECE_IN + (PIECES - 1) * TL.LOGO_PIECE_IN_STAGGER;

type Phase = "idle" | "out" | "in";

const prefersReducedMotion = () =>
  typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

/**
 * Moves the logo between the hero and the corner piece by piece: the pieces leave one by one
 * where the logo is, the logo jumps to its new place while it is invisible, and the pieces come
 * in from the left one by one. With reduced motion the logo glides as one (see .logo-stage).
 */
const useLogoMove = (isHero: boolean) => {
  const [shownHero, setShownHero] = useState(isHero);
  const [phase, setPhase] = useState<Phase>("idle");
  /** Bumped on every arrival, so the subtitle decrypts again */
  const [arrival, setArrival] = useState(0);
  const timers = useRef<number[]>([]);

  useEffect(() => {
    if (isHero === shownHero && phase === "idle") return;
    timers.current.forEach((t) => window.clearTimeout(t));
    timers.current = [];

    if (prefersReducedMotion()) {
      setShownHero(isHero);
      setPhase("idle");
      return;
    }

    // Already gone (a move back while the pieces were leaving): jump straight to the arrival
    const leave = phase === "in" || phase === "idle" ? OUT_TOTAL : 0;
    setPhase("out");
    timers.current.push(
      window.setTimeout(() => {
        setShownHero(isHero);
        setArrival((n) => n + 1);
        setPhase("in");
      }, leave),
      window.setTimeout(() => setPhase("idle"), leave + IN_TOTAL),
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isHero]);

  useEffect(() => () => timers.current.forEach((t) => window.clearTimeout(t)), []);

  return { shownHero, phase, arrival };
};

/** Index of a piece for the stagger (--i) */
const piece = (i: number) => ({ "--i": i }) as React.CSSProperties;

export const Logo: React.FC<LogoProps> = ({ isVisible = true, onHome, onDark = false, isHero = false }) => {
  const { shownHero, phase, arrival } = useLogoMove(isHero);

  return (
    <AnimatePresence>
      {isVisible && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.5 }}
        >
          {/* On home the whole logo (name + subtitle) is scaled up and centered
              as the hero title; on other pages it glides into the corner.
              Pure CSS transform + transition (see .logo-stage in style.css). */}
          <div
            className={`logo-stage ${shownHero ? "is-hero" : ""} ${phase !== "idle" ? "is-moving" : ""} ${arrival > 0 ? "has-moved" : ""}`}
            data-phase={phase}
            style={
              {
                "--logo-glide": `${TL.LOGO_GLIDE}ms`,
                "--piece-out": `${TL.LOGO_PIECE_OUT}ms`,
                "--piece-out-stagger": `${TL.LOGO_PIECE_OUT_STAGGER}ms`,
                "--piece-in": `${TL.LOGO_PIECE_IN}ms`,
                "--piece-in-stagger": `${TL.LOGO_PIECE_IN_STAGGER}ms`,
              } as React.CSSProperties
            }
          >
          <svg style={{ position: "absolute", width: 0, height: 0 }}>
            <defs>
              <pattern
                id="halftonePattern"
                x="0"
                y="0"
                width="4"
                height="4"
                patternUnits="userSpaceOnUse"
              >
                <circle cx="2" cy="2" r="1.5" fill="#9d4edd" />
              </pattern>
              <filter
                id="fakeHalftone"
                x="-50%"
                y="-50%"
                width="200%"
                height="200%"
              >
                <feImage
                  xlinkHref="#halftonePattern"
                  x="0"
                  y="0"
                  width="100%"
                  height="100%"
                  result="pattern"
                />
                <feTurbulence
                  type="fractalNoise"
                  baseFrequency="0.8"
                  numOctaves="1"
                  seed="1"
                  result="noise"
                />
                <feColorMatrix
                  in="noise"
                  type="saturate"
                  values="0"
                  result="desaturatedNoise"
                />
                <feComponentTransfer in="desaturatedNoise" result="mask">
                  <feFuncA type="discrete" tableValues="0 0 1 1" />
                </feComponentTransfer>
                <feComposite
                  in="pattern"
                  in2="mask"
                  operator="in"
                  result="pattern1"
                />
                <feComposite
                  in="pattern1"
                  in2="SourceGraphic"
                  operator="in"
                  result="textured"
                />
                <feMerge result="halftone">
                  <feMergeNode in="SourceGraphic" />
                  <feMergeNode in="textured" />
                </feMerge>
                <feMorphology
                  operator="dilate"
                  radius="1"
                  in="SourceAlpha"
                  result="BEVEL_10"
                />
                <feOffset dx="1" dy="1" in="BEVEL_10" result="BEVEL_20" />
                <feOffset dx="2" dy="2" in="BEVEL_10" result="BEVEL_30" />
                <feOffset dx="3" dy="3" in="BEVEL_10" result="BEVEL_40" />
                <feFlood floodColor="#ff9e6d" result="color1" />
                <feFlood floodColor="#9d4edd" result="color2" />
                <feFlood floodColor="#7c3aed" result="color3" />
                <feComposite
                  in2="BEVEL_20"
                  in="color1"
                  operator="in"
                  result="bevel1"
                />
                <feComposite
                  in2="BEVEL_30"
                  in="color2"
                  operator="in"
                  result="bevel2"
                />
                <feComposite
                  in2="BEVEL_40"
                  in="color3"
                  operator="in"
                  result="bevel3"
                />
                <feMerge>
                  <feMergeNode in="bevel3" />
                  <feMergeNode in="bevel2" />
                  <feMergeNode in="bevel1" />
                  <feMergeNode in="halftone" />
                </feMerge>
              </filter>
              <filter id="sideBlur" width="200%">
                <feGaussianBlur
                  in="SourceGraphic"
                  stdDeviation="8 0"
                  result="blurryEdge"
                />
              </filter>
            </defs>
          </svg>
          <a
            href="/"
            aria-label="Lukas Mateffy, home"
            onClick={(e) => {
              if (!onHome || e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
              e.preventDefault();
              onHome();
            }}
            className="logo-container block select-none group absolute top-0 left-0 p-6 z-30 group transform scale-100 hover:scale-105 hover:translate-x-2 cursor-pointer transition-transform duration-[3s] ease-in-out"
          >
            <div className="logo-lines absolute w-48 sm:w-60 h-[2rem] left-0 top-[3rem] sm:top-[3.75rem] opacity-0 pointer-events-none"></div>
            <h1
              className="lazer84 ml-3 w-64 select-none font-['Lazer84',sans-serif] text-[1.75rem] sm:text-[2.75rem] tracking-[0.15em] text-[#ffd7a3] leading-[0.85em] -rotate-[5deg] relative whitespace-nowrap"
              itemScope
              itemType="https://schema.org/Person"
            >
              <span className="logo-text-content">
                <span
                  itemProp="givenName"
                  className="group-hover:translate-x-1 group-hover:translate-y-2 transition-transform duration-[3s]"
                >
                  <span className="logo-piece" style={piece(0)}>Lukas</span>
                </span>{" "}
                <span
                  className="lazer84-last text-[1.5rem] group-hover:translate-x-[-7rem] group-hover:translate-y-[2.1rem] group-hover:sm:translate-y-[2.75rem] sm:group-hover:translate-x-[-10.7rem] transition-transform duration-[3s] sm:text-[2.2rem] tracking-[0.08rem] inline-block transform translate-x-[-7rem] sm:translate-x-[-11rem] translate-y-[2rem] sm:translate-y-[2.5rem]"
                  itemProp="familyName"
                >
                  <span className="lazer84-part logo-piece inline-block" style={piece(1)}>Ma</span>
                  <span className="lazer84-part logo-piece inline-block" style={piece(2)}>te</span>
                  <span className="lazer84-part logo-piece inline-block" style={piece(3)}>f</span>
                  <span className="lazer84-part logo-piece inline-block" style={piece(4)}>f</span>
                  <span className="lazer84-part logo-piece inline-block" style={piece(5)}>y</span>
                </span>
              </span>
              <span className="sr-only">Lukas Mateffy</span>
            </h1>
          </a>

          <div
            className={`absolute z-30 top-10 sm:top-14 left-8 logo-subtitle font-mono text-xs sm:text-sm tracking-[0.2em] mt-18 ml-0 font-semibold whitespace-nowrap transition-[color,opacity] duration-1000 ${onDark ? "text-[#fcf5e5] opacity-80 [text-shadow:0_1px_0_rgba(14,29,92,0.9)]" : "opacity-50"}`}
            itemProp="jobTitle"
          >
            <span className="logo-piece logo-piece-subtitle" style={piece(6)}>
              {/* Remounted on every arrival, so it types in and decrypts again (quicker than on load) */}
              <DecryptedText
                key={arrival}
                text="SOFTWARE RESEARCHER"
                animateOn="view"
                typeIn={true}
                speed={arrival === 0 ? 50 : 35}
                typeSpeed={arrival === 0 ? 50 : 22}
                scrambleDuration={arrival === 0 ? 1000 : 450}
                resolveSpeed={arrival === 0 ? 120 : 60}
                characters="ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%^&*"
              />
            </span>
          </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
