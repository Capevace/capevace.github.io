import React, { useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Passport } from "./about/Passport";

// /passport: the "Passport of Software" booklet as its own page. Not linked
// from the site navigation; meant to be shared directly (e.g. business card).
export const PassportPage: React.FC<{
  isVisible: boolean;
  onClose: () => void;
  navigate: (path: string) => void;
}> = ({ isVisible, onClose, navigate }) => {
  const isDirectVisit = useRef(isVisible).current;
  return (
    <AnimatePresence>
      {isVisible && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1, transition: { duration: 0.8, delay: isDirectVisit ? 0 : 0.5 } }}
          exit={{ opacity: 0, transition: { duration: 0.3 } }}
          className="fixed inset-0 z-20 pointer-events-none"
        >
          <div className="about-scroller about-passport absolute inset-0 overflow-y-auto overflow-x-hidden pointer-events-auto">
            <Passport onClose={onClose} navigate={navigate} />
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
