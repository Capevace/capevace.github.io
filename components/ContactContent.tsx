import React, { useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";

interface ContactContentProps {
  isVisible: boolean;
  onClose: () => void;
}

export const ContactContent: React.FC<ContactContentProps> = ({
  isVisible,
  onClose,
}) => {
  const wasVisibleOnMountRef = useRef(isVisible);
  const isDirectVisit = wasVisibleOnMountRef.current;

  const contactLinks = [
    {
      label: "Email",
      value: "hey@mateffy.me",
      href: "mailto:hey@mateffy.me",
    },
    {
      label: "Twitter / X",
      value: "@capevace",
      href: "https://twitter.com/capevace",
    },
    {
      label: "Personal GitHub",
      value: "capevace",
      href: "https://github.com/capevace",
    },
    {
      label: "Research GitHub",
      value: "mateffy",
      href: "https://github.com/mateffy",
    },
    {
      label: "LinkedIn",
      value: "linkedin.com/in/lukas-mateffy",
      href: "https://linkedin.com/in/lukas-mateffy",
    },
  ];

  const containerDelay = isDirectVisit ? 0 : 0.5;
  const contentDelay = isDirectVisit ? 0.1 : 0.7;
  const linksBaseDelay = isDirectVisit ? 0.2 : 0.8;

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

                <div className="space-y-8">
                  {contactLinks.map((link, index) => (
                    <motion.a
                      key={link.label}
                      href={link.href}
                      target={link.href.startsWith("http") ? "_blank" : undefined}
                      rel={link.href.startsWith("http") ? "noopener noreferrer" : undefined}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{
                        opacity: 1,
                        x: 0,
                        transition: {
                          duration: 0.6,
                          delay: linksBaseDelay + index * 0.1,
                        },
                      }}
                      exit={{
                        opacity: 0,
                        x: -20,
                        transition: { duration: 0.3, delay: 0 },
                      }}
                      className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-8 group cursor-pointer"
                    >
                      <div
                        className="font-mono text-sm shrink-0 w-32"
                        style={{ opacity: 0.5, color: "black" }}
                      >
                        {link.label}
                      </div>
                      <div
                        className="font-mono text-base transition-opacity group-hover:opacity-100"
                        style={{ opacity: 0.7, color: "black" }}
                      >
                        {link.value}
                      </div>
                    </motion.a>
                  ))}
                </div>
              </motion.div>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
