import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Heart, Sparkles, X } from 'lucide-react';
import {
  DEFAULT_SURPRISE_CONFIG,
  FONTS,
  TEXT_SIZES,
  resolveThemePalette,
} from '../../constants/themes';
import type { Surprise, SurprisePageToggles } from '../../types/surprise';
import { soundEngine } from '../../utils/soundEngine';
import { EnvelopeTeddyScene, type EnvelopeStage } from '../three/EnvelopeTeddyScene';
import { RomanticBackdropCanvas } from '../three/RomanticBackdropCanvas';
import { WelcomeHeartCanvas } from '../three/WelcomeHeartCanvas';
import { ElapsedStoryCounter } from './ElapsedStoryCounter';
import { HeartConfettiCanvas } from './HeartConfettiCanvas';
import { ParallaxCard } from './ParallaxCard';
import { PhotoMemoriesCarousel } from './PhotoMemoriesCarousel';
import { SoundControlBar } from './SoundControlBar';

interface PublicSurpriseViewProps {
  surprise: Surprise;
}

type ScenePhase = 'welcome' | 'envelope' | 'story' | 'exited';

function getInitialPhase(pages: SurprisePageToggles): ScenePhase {
  if (pages.welcome) return 'welcome';
  if (pages.envelope) return 'envelope';
  return 'story';
}

export function PublicSurpriseView({ surprise }: PublicSurpriseViewProps) {
  const { config, photos, recipientName } = surprise;
  const theme = resolveThemePalette(config);
  const font = FONTS[config.font] || FONTS.elegant;
  const textSize = TEXT_SIZES[config.textSize] || TEXT_SIZES.medium;
  const pages: SurprisePageToggles = {
    ...DEFAULT_SURPRISE_CONFIG.pages,
    ...(config.pages || {}),
  };

  const [phase, setPhase] = useState<ScenePhase>(() => getInitialPhase(pages));
  const [isLeavingWelcome, setIsLeavingWelcome] = useState(false);
  const [envelopeStage, setEnvelopeStage] = useState<EnvelopeStage>('idle');
  const [hasInteracted, setHasInteracted] = useState(false);
  const [showFinalModal, setShowFinalModal] = useState(false);
  const [confettiActive, setConfettiActive] = useState(false);

  const timersRef = useRef<number[]>([]);

  const clearSequenceTimers = () => {
    timersRef.current.forEach((t) => window.clearTimeout(t));
    timersRef.current = [];
  };

  useEffect(() => {
    soundEngine.configureBgMusic(
      config.sounds?.backgroundMusic,
      config.sounds?.bgMusicVolume ?? 0.35
    );
    return () => {
      clearSequenceTimers();
    };
  }, [config.sounds?.backgroundMusic, config.sounds?.bgMusicVolume]);

  // Ensure audio cleans up if unmounted (e.g. exiting preview)
  useEffect(() => {
    return () => {
      soundEngine.stopPreviousSfx();
      soundEngine.stopBgMusic();
    };
  }, []);

  const handleEnterSurprise = () => {
    if (isLeavingWelcome) return;
    setHasInteracted(true);
    setIsLeavingWelcome(true);
    soundEngine.playSlot('enterSurprise', config.sounds);
    soundEngine.playBgMusic();

    const nextPhase: ScenePhase = pages.envelope ? 'envelope' : 'story';
    const t = window.setTimeout(() => {
      setPhase(nextPhase);
      setIsLeavingWelcome(false);
    }, 680);
    timersRef.current.push(t);
  };

  const handleEnvelopeOpen = () => {
    if (envelopeStage !== 'idle') return;
    setHasInteracted(true);
    clearSequenceTimers();

    // STEP 1: Wax seal glows and dissolves with particle burst
    setEnvelopeStage('seal-burst');
    soundEngine.playSlot('envelopeOpen', config.sounds);

    // STEP 2: Envelope flap opens smoothly in 3D
    timersRef.current.push(
      window.setTimeout(() => {
        setEnvelopeStage('flap-open');
      }, 700)
    );

    // STEP 3: Teddy bear emerges from inside the envelope
    timersRef.current.push(
      window.setTimeout(() => {
        setEnvelopeStage('teddy-emerge');
        soundEngine.playSlot('teddyReveal', config.sounds);
      }, 1500)
    );

    // STEP 4: Glowing heart rises alongside the teddy
    timersRef.current.push(
      window.setTimeout(() => {
        setEnvelopeStage('heart-rise');
      }, 2200)
    );

    // STEP 5: Celebration particles & gentle glow
    timersRef.current.push(
      window.setTimeout(() => {
        setEnvelopeStage('celebrate');
      }, 2800)
    );

    // STEP 6: Keep teddy & heart clearly visible before transitioning to time counter
    timersRef.current.push(
      window.setTimeout(() => {
        setEnvelopeStage('ready');
      }, 3600)
    );

    timersRef.current.push(
      window.setTimeout(() => {
        setPhase('story');
      }, 5600)
    );
  };

  const handleFinalSurprise = () => {
    soundEngine.playSlot('finalSurprise', config.sounds);
    setConfettiActive(true);
    setShowFinalModal(true);
    timersRef.current.push(
      window.setTimeout(() => {
        setConfettiActive(false);
      }, 5500)
    );
  };

  const handleDismissModal = () => {
    setShowFinalModal(false);
  };

  const handleExitWebsite = () => {
    soundEngine.playSlot('keepSmile', config.sounds);
    setShowFinalModal(false);
    setConfettiActive(false);
    clearSequenceTimers();

    // Fade out music & transition out of the surprise experience
    timersRef.current.push(
      window.setTimeout(() => {
        soundEngine.stopBgMusic();
        setPhase('exited');
        // Attempt native tab close if permitted by the browser context
        try {
          window.close();
        } catch {
          // Modern browsers restrict closing non-script-opened tabs; exited screen remains visible
        }
      }, 420)
    );
  };

  const envelopeStepCaption: Record<EnvelopeStage, string> = {
    idle: recipientName
      ? `Sealed with care for ${recipientName} — tap the wax seal to open`
      : 'Tap the wax seal to open your letter',
    'seal-burst': 'Breaking the seal…',
    'flap-open': 'Opening your letter…',
    'teddy-emerge': 'A warm little hug just for you…',
    'heart-rise': 'Carrying a glowing heart…',
    celebrate: 'Made with every fond memory…',
    ready: 'Revealing your story…',
  };

  return (
    <div
      className="relative min-h-screen w-full overflow-x-hidden transition-colors duration-700"
      style={{
        background: theme.bgGradient,
        color: theme.textPrimary,
        fontFamily: font.bodyFont,
      }}
    >
      <SoundControlBar
        theme={theme}
        hasInteracted={(hasInteracted || phase === 'story') && phase !== 'exited'}
      />
      <HeartConfettiCanvas active={confettiActive} theme={theme} />

      {/* SCENE 1: CINEMATIC WELCOME SCREEN */}
      <AnimatePresence mode="wait">
        {phase === 'welcome' && pages.welcome && (
          <motion.main
            key="scene-welcome"
            initial={{ opacity: 0 }}
            animate={{ opacity: isLeavingWelcome ? 0 : 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
            className="relative min-h-screen w-full flex flex-col items-center justify-between px-6 py-10 sm:py-14 overflow-hidden"
          >
            <WelcomeHeartCanvas theme={theme} isTransitioningOut={isLeavingWelcome} />

            {/* Top soft greeting */}
            <div className="relative z-10 text-center pt-2">
              {recipientName && (
                <p
                  className="text-sm sm:text-base tracking-wide opacity-85"
                  style={{ color: theme.textAccent, fontFamily: font.bodyFont }}
                >
                  For {recipientName}
                </p>
              )}
            </div>

            {/* Bottom-center clean semantic overlay leaving 3D heart unobstructed in the center */}
            <div className="relative z-10 max-w-2xl w-full mx-auto text-center pb-4 sm:pb-8 mt-auto pt-56 sm:pt-64">
              <motion.h1
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.8, delay: 0.15, ease: [0.16, 1, 0.3, 1] }}
                className="font-semibold tracking-tight text-balance mb-3 drop-shadow-md"
                style={{
                  fontFamily: font.displayFont,
                  fontSize: textSize.heroHeading,
                  color: theme.textPrimary,
                }}
              >
                {config.welcomeHeading}
              </motion.h1>

              <motion.p
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.8, delay: 0.3, ease: [0.16, 1, 0.3, 1] }}
                className="mb-8 opacity-90 max-w-lg mx-auto"
                style={{
                  fontFamily: font.bodyFont,
                  fontSize: textSize.bodyText,
                  color: theme.textSecondary,
                }}
              >
                {config.welcomeSubtitle}
              </motion.p>

              <motion.button
                type="button"
                onClick={handleEnterSurprise}
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.96 }}
                className="inline-flex items-center justify-center gap-2.5 px-7 py-4 rounded-2xl font-medium text-base sm:text-lg transition-shadow focus-visible:outline-2 focus-visible:outline-white cursor-pointer"
                style={{
                  background: theme.buttonBg,
                  color: theme.buttonText,
                  boxShadow: theme.buttonGlow,
                }}
              >
                <Sparkles className="w-5 h-5" aria-hidden="true" />
                <span>{config.enterButtonText}</span>
              </motion.button>
            </div>
          </motion.main>
        )}

        {/* SCENE 2: INTERACTIVE 3D LOVE ENVELOPE + EMERGING TEDDY & GLOWING HEART */}
        {phase === 'envelope' && pages.envelope && (
          <motion.section
            key="scene-envelope"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
            className="relative w-full h-screen overflow-hidden flex flex-col justify-between"
            aria-label="Interactive 3D love envelope"
          >
            {/* Full-bleed 3D Canvas */}
            <div className="absolute inset-0">
              <EnvelopeTeddyScene
                theme={theme}
                stage={envelopeStage}
                onEnvelopeClick={handleEnvelopeOpen}
              />
            </div>

            {/* Minimal Top Title */}
            <div className="relative z-10 text-center pt-7 sm:pt-10 px-6 pointer-events-none">
              <p
                className="text-sm sm:text-base font-medium tracking-wide"
                style={{ color: theme.textAccent, fontFamily: font.bodyFont }}
              >
                {envelopeStepCaption[envelopeStage]}
              </p>
            </div>

            {/* Bottom Unified Compact Action Dock (zero backdrop-filter over WebGL) */}
            <div className="relative z-10 pb-8 px-6 flex justify-center">
              {envelopeStage === 'idle' ? (
                <button
                  type="button"
                  onClick={handleEnvelopeOpen}
                  className="px-7 py-3.5 rounded-2xl font-medium text-sm sm:text-base transition-transform active:scale-95 focus-visible:outline-2 focus-visible:outline-white cursor-pointer"
                  style={{
                    background: theme.buttonBg,
                    color: theme.buttonText,
                    boxShadow: theme.buttonGlow,
                  }}
                >
                  Open Envelope ♡
                </button>
              ) : envelopeStage === 'ready' ? (
                <button
                  type="button"
                  onClick={() => {
                    clearSequenceTimers();
                    setPhase('story');
                  }}
                  className="px-7 py-3.5 rounded-2xl font-medium text-sm sm:text-base transition-transform active:scale-95 focus-visible:outline-2 focus-visible:outline-white cursor-pointer"
                  style={{
                    background: theme.cardBg,
                    border: `1px solid ${theme.cardBorder}`,
                    color: theme.textPrimary,
                  }}
                >
                  Continue to Our Story
                </button>
              ) : null}
            </div>
          </motion.section>
        )}

        {/* SCENES 3, 4, 5 & 6: STORY REVEAL JOURNEY */}
        {phase === 'story' && (
          <motion.main
            key="scene-story"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
            className="relative min-h-screen w-full pb-24"
          >
            {/* 3D Floating Hearts, Bokeh & Starlight Backdrop */}
            <RomanticBackdropCanvas theme={theme} />

            <div className="relative z-10 pt-8 sm:pt-14">
              {/* SCENE 3: ELAPSED TIME COUNTER */}
              {pages.counter && (
                <ElapsedStoryCounter
                  startDate={config.startDate}
                  startTime={config.startTime}
                  heading={config.timerHeading}
                  subtitle={config.timerSubtitle}
                  theme={theme}
                  font={font}
                  textSize={textSize}
                />
              )}

              {/* SCENE 4: PERSONAL MESSAGE */}
              {pages.message && (
                <motion.section
                  initial={{ opacity: 0, y: 28 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.2 }}
                  transition={{ duration: 0.85, delay: 0.15, ease: [0.16, 1, 0.3, 1] }}
                  className="w-full max-w-3xl mx-auto px-4 sm:px-6 py-10"
                  aria-label="Personal message"
                >
                  <ParallaxCard
                    tiltMax={2.8}
                    shiftMax={5}
                    glareOpacity={0.07}
                    className="relative rounded-3xl p-7 sm:p-12 border text-center overflow-hidden"
                    style={{
                      backgroundColor: theme.cardBg,
                      borderColor: theme.cardBorder,
                      boxShadow: theme.cardGlow,
                    }}
                  >
                    <div className="flex justify-center mb-5">
                      <motion.div
                        animate={{ scale: [1, 1.12, 1] }}
                        transition={{
                          repeat: Infinity,
                          duration: 2.6,
                          ease: 'easeInOut',
                        }}
                        className="w-11 h-11 rounded-2xl flex items-center justify-center border"
                        style={{
                          borderColor: theme.cardBorder,
                          backgroundColor: 'rgba(255,255,255,0.06)',
                        }}
                      >
                        <Heart
                          className="w-5 h-5"
                          style={{ color: theme.textAccent, fill: theme.textAccent }}
                          aria-hidden="true"
                        />
                      </motion.div>
                    </div>

                    <h2
                      className="font-semibold tracking-tight text-balance mb-6"
                      style={{
                        fontFamily: font.displayFont,
                        fontSize: textSize.sectionHeading,
                        color: theme.textPrimary,
                      }}
                    >
                      {config.messageHeading}
                    </h2>

                    <div
                      className="space-y-4 leading-relaxed max-w-xl mx-auto"
                      style={{
                        fontFamily: font.bodyFont,
                        fontSize: textSize.bodyText,
                        color: theme.textSecondary,
                      }}
                    >
                      {config.specialMessage
                        .split('\n')
                        .filter((p) => p.trim().length > 0)
                        .map((paragraph, idx) => (
                          <motion.p
                            key={idx}
                            initial={{ opacity: 0, y: 10 }}
                            whileInView={{ opacity: 1, y: 0 }}
                            viewport={{ once: true }}
                            transition={{ duration: 0.6, delay: 0.12 * idx }}
                          >
                            {paragraph}
                          </motion.p>
                        ))}
                    </div>
                  </ParallaxCard>
                </motion.section>
              )}

              {/* SCENE 5: PHOTO MEMORIES */}
              {pages.photos && (
                <PhotoMemoriesCarousel
                  photos={photos}
                  sounds={config.sounds}
                  theme={theme}
                  font={font}
                  textSize={textSize}
                />
              )}

              {/* SCENE 6: FINAL SURPRISE */}
              {pages.finalSurprise && (
                <motion.section
                  initial={{ opacity: 0, y: 24 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.2 }}
                  transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
                  className="w-full max-w-2xl mx-auto px-4 sm:px-6 pt-8 pb-12 text-center"
                  aria-label="Final surprise"
                >
                  <motion.button
                    type="button"
                    onClick={handleFinalSurprise}
                    whileHover={{ scale: 1.04 }}
                    whileTap={{ scale: 0.96 }}
                    className="inline-flex items-center justify-center gap-2.5 px-8 py-4 rounded-2xl font-medium text-base sm:text-lg transition-shadow focus-visible:outline-2 focus-visible:outline-white cursor-pointer"
                    style={{
                      background: theme.buttonBg,
                      color: theme.buttonText,
                      boxShadow: theme.buttonGlow,
                    }}
                  >
                    <Heart className="w-5 h-5 fill-current" aria-hidden="true" />
                    <span>{config.finalButtonText}</span>
                  </motion.button>
                </motion.section>
              )}

              {!pages.counter &&
                !pages.message &&
                !pages.photos &&
                !pages.finalSurprise && (
                  <div className="min-h-[70vh] flex items-center justify-center px-6">
                    <ParallaxCard
                      tiltMax={2.8}
                      shiftMax={4}
                      glareOpacity={0.06}
                      className="relative max-w-md w-full rounded-3xl p-8 border text-center overflow-hidden"
                      style={{
                        backgroundColor: theme.cardBg,
                        borderColor: theme.cardBorder,
                        boxShadow: theme.cardGlow,
                      }}
                    >
                      <Heart
                        className="w-8 h-8 mx-auto mb-4"
                        style={{ color: theme.textAccent, fill: theme.textAccent }}
                        aria-hidden="true"
                      />
                      <h2
                        className="text-2xl font-semibold mb-2"
                        style={{ fontFamily: font.displayFont, color: theme.textPrimary }}
                      >
                        {config.welcomeHeading}
                      </h2>
                      <p
                        className="text-sm opacity-90"
                        style={{ fontFamily: font.bodyFont, color: theme.textSecondary }}
                      >
                        {recipientName
                          ? `A quiet keepsake made for ${recipientName}.`
                          : config.welcomeSubtitle}
                      </p>
                    </ParallaxCard>
                  </div>
                )}
            </div>
          </motion.main>
        )}

        {/* EXITED / GOODBYE SCREEN */}
        {phase === 'exited' && (
          <motion.main
            key="scene-exited"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
            className="min-h-screen w-full flex items-center justify-center px-6 py-12 text-center"
          >
            <ParallaxCard
              tiltMax={3}
              shiftMax={4}
              glareOpacity={0.07}
              className="relative max-w-md w-full rounded-3xl p-8 sm:p-10 border overflow-hidden"
              style={{
                backgroundColor: theme.cardBg,
                borderColor: theme.cardBorder,
                boxShadow: theme.cardGlow,
              }}
            >
              <Heart
                className="w-8 h-8 mx-auto mb-4"
                style={{ color: theme.textAccent, fill: theme.textAccent }}
                aria-hidden="true"
              />
              <h2
                className="text-2xl sm:text-3xl font-semibold mb-3 text-balance"
                style={{ fontFamily: font.displayFont, color: theme.textPrimary }}
              >
                Keep Smiling ♡
              </h2>
              <p
                className="text-sm sm:text-base leading-relaxed opacity-90"
                style={{ fontFamily: font.bodyFont, color: theme.textSecondary }}
              >
                You have exited this surprise. You may safely close this browser tab whenever you are ready.
              </p>
            </ParallaxCard>
          </motion.main>
        )}
      </AnimatePresence>

      {/* FINAL NOTE POPUP MODAL */}
      <AnimatePresence>
        {showFinalModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-black/75 backdrop-blur-sm"
            onClick={handleDismissModal}
            role="dialog"
            aria-modal="true"
            aria-label="Final surprise note"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.92, y: 16 }}
              transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="relative max-w-lg w-full rounded-3xl p-8 sm:p-10 border text-center shadow-2xl"
              style={{
                background: theme.bgGradient,
                borderColor: theme.cardBorder,
                boxShadow: theme.cardGlow,
              }}
            >
              <button
                type="button"
                onClick={handleDismissModal}
                className="absolute top-4 right-4 p-2 rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors"
                aria-label="Close final note"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>

              <div
                className="w-14 h-14 mx-auto mb-5 rounded-2xl flex items-center justify-center border"
                style={{
                  borderColor: theme.cardBorder,
                  backgroundColor: 'rgba(255,255,255,0.08)',
                }}
              >
                <Heart
                  className="w-7 h-7"
                  style={{ color: theme.textAccent, fill: theme.textAccent }}
                  aria-hidden="true"
                />
              </div>

              <h3
                className="text-2xl sm:text-3xl font-semibold mb-4 text-balance"
                style={{ fontFamily: font.displayFont, color: theme.textPrimary }}
              >
                For Always ♡
              </h3>

              <p
                className="leading-relaxed mb-8 whitespace-pre-line"
                style={{
                  fontFamily: font.bodyFont,
                  fontSize: textSize.bodyText,
                  color: theme.textSecondary,
                }}
              >
                {config.finalNote}
              </p>

              <button
                type="button"
                onClick={handleExitWebsite}
                className="w-full sm:w-auto px-7 py-3.5 rounded-2xl font-medium text-sm sm:text-base transition-transform active:scale-95 cursor-pointer"
                style={{
                  background: theme.buttonBg,
                  color: theme.buttonText,
                  boxShadow: theme.buttonGlow,
                }}
              >
                Keep This Close ♡
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
