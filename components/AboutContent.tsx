import React, { useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";

interface AboutContentProps {
  isVisible: boolean;
  onClose: () => void;
}

export const AboutContent: React.FC<AboutContentProps> = ({
  isVisible,
  onClose,
}) => {
  // Detect direct visit: isVisible was true from the first render
  const wasVisibleOnMountRef = useRef(isVisible);
  const isDirectVisit = wasVisibleOnMountRef.current;

  const timeline = [
    {
      year: "2024",
      title: "Software Researcher",
      description:
        "Exploring the intersection of AI, creative coding, and human-computer interaction. Building tools that bridge the gap between complex systems and intuitive interfaces.",
    },
    {
      year: "2022",
      title: "Full Stack Developer",
      description:
        "Developed scalable web applications and real-time systems. Focused on performance optimization and modern frontend architectures.",
    },
    {
      year: "2020",
      title: "Started Journey",
      description:
        "Began programming with a curiosity about how digital experiences are crafted. Quickly fell in love with creative coding and interactive media.",
    },
  ];

  // Delays: normal (for transition from home) vs direct visit
  const containerDelay = isDirectVisit ? 0 : 0.5;
  const contentDelay = isDirectVisit ? 0.1 : 0.7;
  const timelineBaseDelay = isDirectVisit ? 0.2 : 0.8;

  return (
    <AnimatePresence>
      {isVisible && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{
            opacity: 1,
            transition: { duration: 0.8, delay: containerDelay },
          }}
          exit={{ opacity: 0, transition: { duration: 0.3, delay: 0 } }}
          className="fixed inset-0 z-20 overflow-y-auto pointer-events-none"
        >
          <div className="min-h-full flex flex-col items-center pt-52 sm:pt-52 md:pt-64 pb-16">
            <div className="max-w-2xl mx-auto px-8 pointer-events-auto">
              <motion.div
                initial={{ opacity: 0, y: 30 }}
                animate={{
                  opacity: 1,
                  y: 0,
                  transition: { duration: 0.8, delay: contentDelay },
                }}
                exit={{
                  opacity: 0,
                  y: 30,
                  transition: { duration: 0.3, delay: 0 },
                }}
                className="space-y-12"
              >
                <motion.button
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 0.5 }}
                  exit={{ opacity: 0 }}
                  whileHover={{ opacity: 1 }}
                  onClick={onClose}
                  className="font-mono text-black pointer-events-auto"
                >
                  ← back
                </motion.button>
                {timeline.map((item, index) => (
                  <motion.div
                    key={item.year}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{
                      opacity: 1,
                      x: 0,
                      transition: {
                        duration: 0.6,
                        delay: timelineBaseDelay + index * 0.15,
                      },
                    }}
                    exit={{
                      opacity: 0,
                      x: -20,
                      transition: { duration: 0.3, delay: 0 },
                    }}
                    className="flex gap-8"
                  >
                    <div
                      className="font-mono text-sm shrink-0"
                      style={{ opacity: 0.5, color: "black" }}
                    >
                      {item.year}
                    </div>
                    <div className="space-y-2">
                      <h3
                        className="font-mono font-semibold text-base"
                        style={{ opacity: 0.5, color: "black" }}
                      >
                        {item.title}
                      </h3>
                      <p
                        className="font-mono text-sm leading-relaxed"
                        style={{ opacity: 0.5, color: "black" }}
                      >
                        {item.description}
                      </p>
                    </div>
                  </motion.div>
                ))}
              </motion.div>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
