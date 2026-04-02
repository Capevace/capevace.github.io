import { useEffect, useState, useRef, useMemo, useCallback } from 'react';
import { motion } from 'framer-motion';

const styles = {
  wrapper: {
    display: 'inline-block',
    whiteSpace: 'pre-wrap' as const
  },
  srOnly: {
    position: 'absolute' as const,
    width: '1px',
    height: '1px',
    padding: 0,
    margin: '-1px',
    overflow: 'hidden',
    clip: 'rect(0,0,0,0)',
    border: 0
  }
};

interface DecryptedTextProps {
  text: string;
  speed?: number;
  maxIterations?: number;
  sequential?: boolean;
  revealDirection?: 'start' | 'end' | 'center';
  useOriginalCharsOnly?: boolean;
  characters?: string;
  className?: string;
  parentClassName?: string;
  encryptedClassName?: string;
  animateOn?: 'hover' | 'view';
  /**
   * Three-phase animation: type-in → scramble → resolve.
   * When enabled, characters appear one by one (scrambled), hold scrambling,
   * then resolve left-to-right.
   */
  typeIn?: boolean;
  /** Ms between each character appearing during type-in phase */
  typeSpeed?: number;
  /** Ms to hold scrambling after all characters are visible */
  scrambleDuration?: number;
  /** Ms between each character resolving during resolve phase */
  resolveSpeed?: number;
  [key: string]: unknown;
}

export default function DecryptedText({
  text,
  speed = 50,
  maxIterations = 10,
  sequential = true,
  revealDirection = 'start',
  useOriginalCharsOnly = false,
  characters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz!@#$%^&*()_+',
  className = '',
  parentClassName = '',
  encryptedClassName = '',
  animateOn = 'hover',
  typeIn = false,
  typeSpeed = 80,
  scrambleDuration = 1500,
  resolveSpeed = 100,
  ...props
}: DecryptedTextProps) {
  const availableChars = useMemo(() => {
    return useOriginalCharsOnly
      ? Array.from(new Set(text.split(''))).filter(char => char !== ' ')
      : characters.split('');
  }, [useOriginalCharsOnly, text, characters]);

  const [displayText, setDisplayText] = useState('');
  const [visibleCount, setVisibleCount] = useState(0);
  const [revealedIndices, setRevealedIndices] = useState<Set<number>>(new Set<number>());
  const [isHovering, setIsHovering] = useState(false);
  const [isScrambling, setIsScrambling] = useState(false);
  const [hasAnimated, setHasAnimated] = useState(false);
  const containerRef = useRef<HTMLSpanElement>(null);

  const randomChar = useCallback(() => {
    return availableChars[Math.floor(Math.random() * availableChars.length)];
  }, [availableChars]);

  // Initialize display text based on mode
  useEffect(() => {
    if (typeIn) {
      setDisplayText('');
      setVisibleCount(0);
    } else {
      // Legacy: start fully scrambled
      setDisplayText(
        text.split('').map(c => c === ' ' ? ' ' : availableChars[Math.floor(Math.random() * availableChars.length)]).join('')
      );
    }
  }, [text, typeIn, availableChars]);

  // ── Three-phase animation (typeIn mode) ──
  useEffect(() => {
    if (!typeIn || !isHovering) return;

    let cancelled = false;
    const textLen = text.length;
    // Count non-space characters for type-in pacing
    const nonSpaceIndices = text.split('').map((c, i) => c !== ' ' ? i : -1).filter(i => i >= 0);
    const totalNonSpace = nonSpaceIndices.length;

    // Scramble tick: runs continuously, updating all visible non-resolved characters
    let currentVisible = 0;
    let resolvedSet = new Set<number>();
    let scrambleInterval: ReturnType<typeof setInterval>;

    const buildDisplay = () => {
      return text.split('').map((char, i) => {
        if (char === ' ') return ' ';
        if (resolvedSet.has(i)) return text[i];
        if (i < currentVisible) return availableChars[Math.floor(Math.random() * availableChars.length)];
        return '\u200B'; // zero-width space for not-yet-visible
      }).join('');
    };

    const tick = () => {
      if (cancelled) return;
      setDisplayText(buildDisplay());
      setVisibleCount(currentVisible);
      setRevealedIndices(new Set(resolvedSet));
    };

    // Start scramble tick
    scrambleInterval = setInterval(tick, speed);

    // Phase 1: Type-in — reveal characters one by one
    const typeInPhase = () => new Promise<void>((resolve) => {
      let charIdx = 0;
      const typeInterval = setInterval(() => {
        if (cancelled) { clearInterval(typeInterval); resolve(); return; }
        // Advance visible count, skipping spaces (they're always visible)
        currentVisible++;
        // Skip over any spaces
        while (currentVisible < textLen && text[currentVisible] === ' ') {
          currentVisible++;
        }
        charIdx++;
        if (currentVisible >= textLen) {
          currentVisible = textLen;
          clearInterval(typeInterval);
          resolve();
        }
      }, typeSpeed);
    });

    // Phase 2: Hold scramble
    const scramblePhase = () => new Promise<void>((resolve) => {
      setTimeout(() => {
        if (!cancelled) resolve();
      }, scrambleDuration);
    });

    // Phase 3: Resolve left-to-right
    const resolvePhase = () => new Promise<void>((resolve) => {
      let resolveIdx = 0;
      const resolveInterval = setInterval(() => {
        if (cancelled) { clearInterval(resolveInterval); resolve(); return; }
        // Find next non-space character to resolve
        while (resolveIdx < textLen && text[resolveIdx] === ' ') {
          resolvedSet.add(resolveIdx);
          resolveIdx++;
        }
        if (resolveIdx < textLen) {
          resolvedSet.add(resolveIdx);
          resolveIdx++;
        }
        if (resolveIdx >= textLen) {
          clearInterval(resolveInterval);
          resolve();
        }
      }, resolveSpeed);
    });

    // Run phases sequentially
    (async () => {
      await typeInPhase();
      if (cancelled) return;
      await scramblePhase();
      if (cancelled) return;
      await resolvePhase();
      if (cancelled) return;
      // Final state
      clearInterval(scrambleInterval);
      setDisplayText(text);
      setVisibleCount(textLen);
      setRevealedIndices(new Set(text.split('').map((_, i) => i)));
      setIsScrambling(false);
    })();

    return () => {
      cancelled = true;
      clearInterval(scrambleInterval);
    };
  }, [typeIn, isHovering, text, speed, typeSpeed, scrambleDuration, resolveSpeed, availableChars]);

  // ── Legacy animation (non-typeIn mode) ──
  useEffect(() => {
    if (typeIn) return;

    let interval: ReturnType<typeof setInterval>;
    let currentIteration = 0;

    const getNextIndex = (revealedSet: Set<number>) => {
      const textLength = text.length;
      switch (revealDirection) {
        case 'start':
          return revealedSet.size;
        case 'end':
          return textLength - 1 - revealedSet.size;
        case 'center': {
          const middle = Math.floor(textLength / 2);
          const offset = Math.floor(revealedSet.size / 2);
          const nextIndex = revealedSet.size % 2 === 0 ? middle + offset : middle - offset - 1;

          if (nextIndex >= 0 && nextIndex < textLength && !revealedSet.has(nextIndex)) {
            return nextIndex;
          }

          for (let i = 0; i < textLength; i++) {
            if (!revealedSet.has(i)) return i;
          }
          return 0;
        }
        default:
          return revealedSet.size;
      }
    };

    const shuffleText = (originalText: string, currentRevealed: Set<number>) => {
      if (useOriginalCharsOnly) {
        const positions = originalText.split('').map((char, i) => ({
          char,
          isSpace: char === ' ',
          index: i,
          isRevealed: currentRevealed.has(i)
        }));

        const nonSpaceChars = positions.filter(p => !p.isSpace && !p.isRevealed).map(p => p.char);

        for (let i = nonSpaceChars.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [nonSpaceChars[i], nonSpaceChars[j]] = [nonSpaceChars[j], nonSpaceChars[i]];
        }

        let charIndex = 0;
        return positions
          .map(p => {
            if (p.isSpace) return ' ';
            if (p.isRevealed) return originalText[p.index];
            return nonSpaceChars[charIndex++];
          })
          .join('');
      } else {
        return originalText
          .split('')
          .map((char, i) => {
            if (char === ' ') return ' ';
            if (currentRevealed.has(i)) return originalText[i];
            return availableChars[Math.floor(Math.random() * availableChars.length)];
          })
          .join('');
      }
    };

    if (isHovering) {
      setIsScrambling(true);
      interval = setInterval(() => {
        setRevealedIndices(prevRevealed => {
          if (sequential) {
            if (prevRevealed.size < text.length) {
              const nextIndex = getNextIndex(prevRevealed);
              const newRevealed = new Set<number>(prevRevealed);
              newRevealed.add(nextIndex);
              setDisplayText(shuffleText(text, newRevealed));
              return newRevealed;
            } else {
              clearInterval(interval);
              setIsScrambling(false);
              setDisplayText(text);
              return prevRevealed;
            }
          } else {
            setDisplayText(shuffleText(text, prevRevealed));
            currentIteration++;
            if (currentIteration >= maxIterations) {
              clearInterval(interval);
              setDisplayText(text);
              setIsScrambling(false);
            }
            return prevRevealed;
          }
        });
      }, speed);
    } else {
      clearInterval(interval);
      if (!sequential && !isScrambling) {
        setDisplayText(text);
      }
    }

    return () => clearInterval(interval);
  }, [typeIn, isHovering, text, speed, maxIterations, sequential, revealDirection, useOriginalCharsOnly, availableChars]);

  // ── IntersectionObserver trigger for animateOn="view" ──
  useEffect(() => {
    if (animateOn === 'view' && !hasAnimated && containerRef.current) {
      const observer = new IntersectionObserver(
        ([entry]) => {
          if (entry.isIntersecting) {
            setIsHovering(true);
            setHasAnimated(true);
            if (!typeIn) {
              // Legacy: auto-stop after calculated duration
              const iterations = sequential ? text.length + 2 : maxIterations + 2;
              setTimeout(() => setIsHovering(false), speed * iterations);
            }
          }
        },
        { threshold: 0.1 }
      );
      observer.observe(containerRef.current);
      return () => observer.disconnect();
    }
  }, [animateOn, hasAnimated, speed, maxIterations, sequential, text.length, typeIn]);

  return (
    <motion.span
      ref={containerRef}
      className={parentClassName}
      onHoverStart={() => animateOn === 'hover' && setIsHovering(true)}
      onHoverEnd={() => animateOn === 'hover' && setIsHovering(false)}
      {...props}
    >
      {/* Screen reader / SEO text - always shows correct text */}
      <span style={styles.srOnly}>{text}</span>
      {/* Visual text - scrambled/decrypted animation */}
      <span aria-hidden="true" style={styles.wrapper}>
        {typeIn ? (
          // typeIn mode: only render up to visibleCount characters
          displayText.slice(0, visibleCount).split('').map((char, i) => (
            <motion.span
              key={i}
              className={revealedIndices.has(i) ? className : encryptedClassName}
            >
              {char}
            </motion.span>
          ))
        ) : (
          displayText.split('').map((char, i) => (
            <motion.span
              key={i}
              className={`${revealedIndices.has(i) ? className : encryptedClassName}`}
            >
              {char}
            </motion.span>
          ))
        )}
      </span>
    </motion.span>
  );
}
