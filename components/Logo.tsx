import { motion, AnimatePresence } from "framer-motion";
import DecryptedText from "./DecryptedText";

interface LogoProps {
  isVisible?: boolean;
}

export const Logo: React.FC<LogoProps> = ({ isVisible = true }) => {
  return (
    <AnimatePresence>
      {isVisible && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.5 }}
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
          <div className="logo-container select-none group absolute top-0 left-0 p-6 z-10 group transform scale-100 hover:scale-105 hover:translate-x-2 cursor-default transition-transform duration-[3s] ease-in-out">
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
                  Lukas
                </span>{" "}
                <span
                  className="lazer84-last text-[1.5rem] group-hover:translate-x-[-7rem] group-hover:translate-y-[2.1rem] group-hover:sm:translate-y-[2.75rem] sm:group-hover:translate-x-[-10.7rem] transition-transform duration-[3s] sm:text-[2.2rem] tracking-[0.08rem] inline-block transform translate-x-[-7rem] sm:translate-x-[-11rem] translate-y-[2rem] sm:translate-y-[2.5rem]"
                  itemProp="familyName"
                >
                  <span className="lazer84-part inline-block">Ma</span>
                  <span className="lazer84-part inline-block">te</span>
                  <span className="lazer84-part inline-block">f</span>
                  <span className="lazer84-part inline-block">f</span>
                  <span className="lazer84-part inline-block">y</span>
                </span>
              </span>
              <span className="sr-only">Lukas Mateffy</span>
            </h1>
          </div>

          <div
            className="absolute top-10 sm:top-14 left-8 logo-subtitle font-mono text-xs sm:text-sm tracking-[0.2em] mt-18 ml-0 opacity-50 font-semibold whitespace-nowrap"
            itemProp="jobTitle"
          >
            <DecryptedText
              text="SOFTWARE RESEARCHER"
              animateOn="view"
              typeIn={true}
              speed={50}
              typeSpeed={50}
              scrambleDuration={1000}
              resolveSpeed={120}
              characters="ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%^&*"
            />
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
