import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import type { FontPairing, TextSizeScale, ThemePalette } from '../../constants/themes';
import { calculateElapsedIST, formatISTDisplay } from '../../utils/timeCalc';
import { ParallaxCard } from './ParallaxCard';

interface ElapsedStoryCounterProps {
  startDate: string;
  startTime: string;
  heading: string;
  subtitle: string;
  theme: ThemePalette;
  font: FontPairing;
  textSize: TextSizeScale;
}

export function ElapsedStoryCounter({
  startDate,
  startTime,
  heading,
  subtitle,
  theme,
  font,
  textSize,
}: ElapsedStoryCounterProps) {
  const [elapsed, setElapsed] = useState(() => calculateElapsedIST(startDate, startTime));

  useEffect(() => {
    setElapsed(calculateElapsedIST(startDate, startTime));
    const timer = window.setInterval(() => {
      setElapsed(calculateElapsedIST(startDate, startTime));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [startDate, startTime]);

  const units = [
    { label: 'Days', value: elapsed.days },
    { label: 'Hours', value: elapsed.hours },
    { label: 'Minutes', value: elapsed.minutes },
    { label: 'Seconds', value: elapsed.seconds },
  ];

  return (
    <motion.section
      initial={{ opacity: 0, y: 28 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.85, ease: [0.16, 1, 0.3, 1] }}
      className="w-full max-w-4xl mx-auto px-4 sm:px-6 pt-12 pb-10 text-center"
      aria-label="Elapsed time counter"
    >
      <p
        className="text-xs sm:text-sm tracking-wide mb-3 opacity-85"
        style={{ color: theme.textAccent, fontFamily: font.bodyFont }}
      >
        {formatISTDisplay(startDate, startTime)}
      </p>

      <h2
        className="font-semibold tracking-tight text-balance mb-3"
        style={{
          fontFamily: font.displayFont,
          fontSize: textSize.sectionHeading,
          color: theme.textPrimary,
        }}
      >
        {heading}
      </h2>

      <p
        className="max-w-xl mx-auto mb-10 opacity-90"
        style={{
          fontFamily: font.bodyFont,
          fontSize: textSize.bodyText,
          color: theme.textSecondary,
        }}
      >
        {elapsed.isFuture ? 'Counting gently toward our moment.' : subtitle}
      </p>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5 sm:gap-5">
        {units.map((unit, idx) => {
          const formatted =
            unit.label === 'Days'
              ? String(unit.value)
              : String(unit.value).padStart(2, '0');

          return (
            <ParallaxCard
              key={unit.label}
              tiltMax={4.2}
              shiftMax={4}
              glareOpacity={0.09}
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{
                duration: 0.65,
                delay: 0.12 + idx * 0.08,
                ease: [0.16, 1, 0.3, 1],
              }}
              className="relative rounded-3xl px-4 py-6 sm:py-8 border overflow-hidden"
              style={{
                backgroundColor: theme.cardBg,
                borderColor: theme.cardBorder,
                boxShadow: theme.cardGlow,
              }}
            >
              <div
                className="relative h-12 sm:h-16 flex items-center justify-center overflow-hidden"
                style={{
                  fontFamily: font.displayFont,
                  fontSize: textSize.timerDigit,
                  color: theme.textPrimary,
                }}
              >
                <AnimatePresence mode="popLayout" initial={false}>
                  <motion.span
                    key={formatted}
                    initial={{ y: 14, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    exit={{ y: -14, opacity: 0 }}
                    transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
                    className="tabular-nums font-semibold leading-none"
                  >
                    {formatted}
                  </motion.span>
                </AnimatePresence>
              </div>
              <span
                className="block mt-2 text-xs sm:text-sm font-medium tracking-wide"
                style={{
                  fontFamily: font.bodyFont,
                  color: theme.textAccent,
                }}
              >
                {unit.label}
              </span>
            </ParallaxCard>
          );
        })}
      </div>
    </motion.section>
  );
}
