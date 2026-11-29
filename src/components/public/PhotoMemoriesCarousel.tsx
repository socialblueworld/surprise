import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ChevronLeft, ChevronRight, Heart, Maximize2, X } from 'lucide-react';
import type { FontPairing, TextSizeScale, ThemePalette } from '../../constants/themes';
import type { SurprisePhoto, SurpriseSounds } from '../../types/surprise';
import { soundEngine } from '../../utils/soundEngine';
import { ParallaxCard } from './ParallaxCard';

interface PhotoMemoriesCarouselProps {
  photos: SurprisePhoto[];
  sounds?: SurpriseSounds;
  theme: ThemePalette;
  font: FontPairing;
  textSize: TextSizeScale;
}

export function PhotoMemoriesCarousel({
  photos,
  sounds,
  theme,
  font,
  textSize,
}: PhotoMemoriesCarouselProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  const touchStartX = useRef<number | null>(null);
  const trackRef = useRef<HTMLDivElement | null>(null);

  const safePhotos = photos.length > 0 ? photos : [];

  const selectIndex = useCallback(
    (nextIdx: number) => {
      if (safePhotos.length === 0) return;
      const clamped = (nextIdx + safePhotos.length) % safePhotos.length;
      setActiveIndex(clamped);
      soundEngine.playSlot('photoMemory', sounds);
    },
    [safePhotos.length, sounds]
  );

  const openLightbox = (idx: number) => {
    setLightboxIndex(idx);
    soundEngine.playSlot('photoMemory', sounds);
  };

  useEffect(() => {
    if (lightboxIndex === null) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxIndex(null);
      if (e.key === 'ArrowRight') {
        setLightboxIndex((prev) =>
          prev === null ? null : (prev + 1) % safePhotos.length
        );
      }
      if (e.key === 'ArrowLeft') {
        setLightboxIndex((prev) =>
          prev === null ? null : (prev - 1 + safePhotos.length) % safePhotos.length
        );
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lightboxIndex, safePhotos.length]);

  if (safePhotos.length === 0) return null;

  const activePhoto = safePhotos[activeIndex] ?? safePhotos[0];

  return (
    <motion.section
      initial={{ opacity: 0, y: 26 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
      className="w-full max-w-5xl mx-auto px-4 sm:px-6 py-12"
      aria-label="Photo memories gallery"
    >
      <div className="text-center mb-8">
        <h2
          className="font-semibold tracking-tight text-balance mb-2"
          style={{
            fontFamily: font.displayFont,
            fontSize: textSize.sectionHeading,
            color: theme.textPrimary,
          }}
        >
          Captured Moments
        </h2>
        <p
          className="opacity-85"
          style={{
            fontFamily: font.bodyFont,
            fontSize: textSize.bodyText,
            color: theme.textSecondary,
          }}
        >
          Swipe through the memories we keep close.
        </p>
      </div>

      {/* Main Carousel Stage with Touch Swipe & Desktop 3D Hover Tilt */}
      <div
        ref={trackRef}
        onTouchStart={(e) => {
          touchStartX.current = e.touches[0].clientX;
        }}
        onTouchEnd={(e) => {
          if (touchStartX.current === null) return;
          const dx = e.changedTouches[0].clientX - touchStartX.current;
          touchStartX.current = null;
          if (Math.abs(dx) > 40) {
            selectIndex(dx < 0 ? activeIndex + 1 : activeIndex - 1);
          }
        }}
        className="relative max-w-3xl mx-auto"
      >
        <ParallaxCard
          tiltMax={3}
          shiftMax={6}
          glareOpacity={0.06}
          className="group relative aspect-[4/3] w-full rounded-3xl overflow-hidden border"
          style={{
            backgroundColor: theme.cardBg,
            borderColor: theme.cardBorder,
            boxShadow: theme.cardGlow,
          }}
        >
          <AnimatePresence mode="wait">
            <motion.div
              key={activePhoto.id}
              initial={{ opacity: 0, scale: 1.03 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.98 }}
              transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
              className="w-full h-full relative"
            >
              {failedImages[activePhoto.id] ? (
                <div
                  className="w-full h-full flex flex-col items-center justify-center p-8 text-center"
                  style={{ background: theme.bgGradient }}
                >
                  <Heart
                    className="w-10 h-10 mb-3 opacity-80"
                    style={{ color: theme.textAccent }}
                    aria-hidden="true"
                  />
                  <p
                    className="text-sm opacity-80"
                    style={{ color: theme.textSecondary, fontFamily: font.bodyFont }}
                  >
                    {activePhoto.caption || 'Memory Keepsake'}
                  </p>
                </div>
              ) : (
                <img
                  src={activePhoto.url}
                  alt={activePhoto.caption || `Memory ${activeIndex + 1}`}
                  loading="lazy"
                  referrerPolicy="no-referrer"
                  onError={() =>
                    setFailedImages((prev) => ({ ...prev, [activePhoto.id]: true }))
                  }
                  onClick={() => openLightbox(activeIndex)}
                  className="w-full h-full object-cover cursor-zoom-in"
                />
              )}

              {/* Measured readability scrim for caption */}
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/45 to-transparent pt-16 pb-5 px-5 sm:px-7 flex items-end justify-between gap-4">
                <p
                  className="text-sm sm:text-base text-white/95 leading-relaxed"
                  style={{ fontFamily: font.bodyFont }}
                >
                  {activePhoto.caption || `Memory ${activeIndex + 1}`}
                </p>
                <button
                  type="button"
                  onClick={() => openLightbox(activeIndex)}
                  className="p-2.5 rounded-xl bg-white/15 hover:bg-white/25 text-white transition-colors shrink-0 focus-visible:outline-2 focus-visible:outline-white"
                  aria-label="View full screen photo"
                >
                  <Maximize2 className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            </motion.div>
          </AnimatePresence>

          {safePhotos.length > 1 && (
            <>
              <button
                type="button"
                onClick={() => selectIndex(activeIndex - 1)}
                className="absolute left-3 top-1/2 -translate-y-1/2 p-2.5 sm:p-3 rounded-full bg-black/45 hover:bg-black/65 text-white border border-white/15 transition-transform active:scale-95 focus-visible:outline-2 focus-visible:outline-white"
                aria-label="Previous memory"
              >
                <ChevronLeft className="w-5 h-5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => selectIndex(activeIndex + 1)}
                className="absolute right-3 top-1/2 -translate-y-1/2 p-2.5 sm:p-3 rounded-full bg-black/45 hover:bg-black/65 text-white border border-white/15 transition-transform active:scale-95 focus-visible:outline-2 focus-visible:outline-white"
                aria-label="Next memory"
              >
                <ChevronRight className="w-5 h-5" aria-hidden="true" />
              </button>
            </>
          )}
        </ParallaxCard>

        {/* Horizontal Thumbnail Strip */}
        {safePhotos.length > 1 && (
          <div className="mt-5 flex items-center justify-center gap-2.5 overflow-x-auto py-2 px-1">
            {safePhotos.map((p, idx) => {
              const isCurrent = idx === activeIndex;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => selectIndex(idx)}
                  className={`relative w-16 h-12 sm:w-20 sm:h-14 rounded-xl overflow-hidden border transition-all shrink-0 focus-visible:outline-2 focus-visible:outline-white ${
                    isCurrent ? 'scale-105 opacity-100' : 'opacity-55 hover:opacity-85'
                  }`}
                  style={{
                    borderColor: isCurrent ? theme.textAccent : theme.cardBorder,
                  }}
                  aria-label={`Select photo ${idx + 1}`}
                >
                  {failedImages[p.id] ? (
                    <div
                      className="w-full h-full flex items-center justify-center"
                      style={{ background: theme.cardBg }}
                    >
                      <Heart className="w-4 h-4" style={{ color: theme.textAccent }} />
                    </div>
                  ) : (
                    <img
                      src={p.url}
                      alt={p.caption || `Thumbnail ${idx + 1}`}
                      loading="lazy"
                      referrerPolicy="no-referrer"
                      onError={() =>
                        setFailedImages((prev) => ({ ...prev, [p.id]: true }))
                      }
                      className="w-full h-full object-cover"
                    />
                  )}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Fullscreen Lightbox Modal */}
      <AnimatePresence>
        {lightboxIndex !== null && safePhotos[lightboxIndex] && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/92 flex flex-col items-center justify-center p-4 sm:p-8"
            onClick={() => setLightboxIndex(null)}
            role="dialog"
            aria-modal="true"
            aria-label="Full screen memory viewer"
          >
            <button
              type="button"
              onClick={() => setLightboxIndex(null)}
              className="absolute top-4 right-4 p-3 rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors focus-visible:outline-2 focus-visible:outline-white"
              aria-label="Close full screen viewer"
            >
              <X className="w-5 h-5" aria-hidden="true" />
            </button>

            <div
              className="relative max-w-5xl w-full max-h-[80vh] flex items-center justify-center"
              onClick={(e) => e.stopPropagation()}
            >
              <img
                src={safePhotos[lightboxIndex].url}
                alt={safePhotos[lightboxIndex].caption || 'Memory photo'}
                referrerPolicy="no-referrer"
                className="max-h-[75vh] max-w-full rounded-2xl object-contain shadow-2xl"
              />

              {safePhotos.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() =>
                      setLightboxIndex(
                        (lightboxIndex - 1 + safePhotos.length) % safePhotos.length
                      )
                    }
                    className="absolute left-2 sm:left-4 p-3 rounded-full bg-black/60 hover:bg-black/80 text-white border border-white/15"
                    aria-label="Previous photo"
                  >
                    <ChevronLeft className="w-5 h-5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setLightboxIndex((lightboxIndex + 1) % safePhotos.length)
                    }
                    className="absolute right-2 sm:right-4 p-3 rounded-full bg-black/60 hover:bg-black/80 text-white border border-white/15"
                    aria-label="Next photo"
                  >
                    <ChevronRight className="w-5 h-5" aria-hidden="true" />
                  </button>
                </>
              )}
            </div>

            {safePhotos[lightboxIndex].caption && (
              <p
                className="mt-4 text-center text-sm sm:text-base text-white/90 max-w-2xl"
                style={{ fontFamily: font.bodyFont }}
              >
                {safePhotos[lightboxIndex].caption}
              </p>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </motion.section>
  );
}
