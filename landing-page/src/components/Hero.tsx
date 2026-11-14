import React, { useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowRight, LogIn } from 'lucide-react';
import { AnimatePresence, motion, useInView, useReducedMotion } from 'motion/react';
import { DEPARTMENT_INFO, HERO_CONTENT } from '../data/departmentData';

const CIPHER_UPPER = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
const CIPHER_LOWER = 'abcdefghijklmnopqrstuvwxyz0123456789';

interface CipherRevealTextProps {
  text: string;
  active: boolean;
  prefersReducedMotion: boolean | null;
}

const CipherRevealText: React.FC<CipherRevealTextProps> = ({
  text,
  active,
  prefersReducedMotion,
}) => {
  const [displayText, setDisplayText] = useState<string>(text);
  const hasPlayedRef = useRef<boolean>(false);

  useEffect(() => {
    if (prefersReducedMotion) {
      setDisplayText(text);
      return;
    }
    if (!active || hasPlayedRef.current) return;

    hasPlayedRef.current = true;
    let frameId = 0;
    const duration = 850;
    const startTime = performance.now();
    let lastScrambleStep = -1;

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / duration);
      const revealedCount = Math.floor(progress * text.length);
      const step = Math.floor(elapsed / 38);

      if (step !== lastScrambleStep || progress >= 1) {
        lastScrambleStep = step;
        let next = '';
        for (let i = 0; i < text.length; i += 1) {
          const ch = text[i];
          if (ch === ' ' || ch === '&' || ch === ',' || ch === '.') {
            next += ch;
          } else if (i < revealedCount) {
            next += ch;
          } else {
            const pool = ch >= 'A' && ch <= 'Z' ? CIPHER_UPPER : CIPHER_LOWER;
            const idx = (step * 7 + i * 13) % pool.length;
            next += pool[idx];
          }
        }
        setDisplayText(next);
      }

      if (progress < 1) {
        frameId = window.requestAnimationFrame(tick);
      } else {
        setDisplayText(text);
      }
    };

    frameId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(frameId);
  }, [active, prefersReducedMotion, text]);

  return (
    <>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true">{displayText}</span>
    </>
  );
};

interface HeroProps {
  onExploreDepartment: () => void;
  onNavigateLogin: () => void;
}

export const Hero: React.FC<HeroProps> = ({
  onExploreDepartment,
  onNavigateLogin,
}) => {
  const prefersReducedMotion = useReducedMotion();
  const heroCardRef = useRef<HTMLDivElement>(null);
  const isHeroCardInView = useInView(heroCardRef, { once: true, amount: 0.15 });
  const [showWelcomeScreen, setShowWelcomeScreen] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });

  useEffect(() => {
    if (!showWelcomeScreen) return;
    const timer = window.setTimeout(() => {
      setShowWelcomeScreen(false);
    }, 1450);
    return () => window.clearTimeout(timer);
  }, [showWelcomeScreen]);

  const shouldRevealHeroCard = Boolean(prefersReducedMotion || (!showWelcomeScreen && isHeroCardInView));

  return (
    <section
      id="home"
      aria-label="Department Hero"
      className="relative min-h-[600px] lg:min-h-[690px] flex items-center overflow-hidden bg-[var(--color-ivory-50)] border-b border-[var(--color-border-hairline)]"
    >
      {/* Initial White Opaque Welcome Screen Veil */}
      <AnimatePresence>
        {showWelcomeScreen && (
          <motion.div
            key="welcome-veil"
            initial={{ opacity: 1 }}
            animate={{ opacity: 1 }}
            exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0 }}
            transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
            onClick={() => setShowWelcomeScreen(false)}
            role="status"
            aria-label="Welcome to Department of Information Science and Engineering"
            className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-white px-6 text-center cursor-pointer"
          >
            <motion.div
              initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
              className="max-w-2xl"
            >
              <img
                src={DEPARTMENT_INFO.logoPath}
                alt={DEPARTMENT_INFO.logoAlt}
                referrerPolicy="no-referrer"
                className="mx-auto mb-6 h-16 w-16 rounded-xl object-contain"
              />
              <p
                className="text-sm font-semibold tracking-wider text-[var(--color-sage-700)] uppercase"
                style={{ fontFamily: 'var(--font-body)' }}
              >
                {HERO_CONTENT.welcomeKicker}
              </p>
              <h2
                className="mt-2 text-2xl sm:text-4xl font-bold text-[var(--color-text-primary)]"
                style={{ fontFamily: 'var(--font-display)', textWrap: 'balance' }}
              >
                {HERO_CONTENT.title}
              </h2>
              <p
                className="mt-3 text-sm sm:text-base font-medium text-[var(--color-ocean-800)]"
                style={{ fontFamily: 'var(--font-body)' }}
              >
                {HERO_CONTENT.subtitle}
              </p>
              <div className="mt-8">
                <button
                  type="button"
                  onClick={() => setShowWelcomeScreen(false)}
                  style={{ fontFamily: 'var(--font-body)' }}
                  className="inline-flex items-center gap-2 rounded-[var(--radius-md)] border border-[var(--color-sand-300)] bg-[var(--color-ivory-50)] px-4 py-2 text-xs font-semibold text-[var(--color-text-primary)] transition-colors hover:bg-[var(--color-sand-100)] cursor-pointer"
                >
                  <span>Continue to Department Website</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Hero Background Image Showing Full Uncropped Entrance Photo */}
      <div className="absolute inset-0 overflow-hidden bg-[#FBF3DE]" aria-hidden="true">
        <img
          src={DEPARTMENT_INFO.heroImagePath}
          alt={DEPARTMENT_INFO.heroImageAlt}
          referrerPolicy="no-referrer"
          className="h-full w-full object-contain object-center"
        />
        {/* Gentle golden-light veil: preserves full photo clarity while harmonizing with the light theme */}
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(90deg, rgba(251, 242, 216, 0.34) 0%, rgba(253, 247, 229, 0.12) 50%, rgba(251, 242, 216, 0.34) 100%), linear-gradient(180deg, rgba(253, 247, 229, 0.16) 0%, rgba(251, 241, 212, 0.06) 45%, rgba(251, 242, 216, 0.24) 100%)',
          }}
        />
      </div>

      {/* Hero Content */}
      <div className="relative z-10 mx-auto w-full max-w-[var(--container-max-width)] px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
        <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
          {/* Left Column: Transparent Background with Scroll-Triggered Fade & Cipher Title Reveal */}
          <div className="lg:col-span-8">
            <motion.div
              ref={heroCardRef}
              initial={prefersReducedMotion ? false : { opacity: 0, y: 18 }}
              animate={shouldRevealHeroCard ? { opacity: 1, y: 0 } : { opacity: 0, y: 18 }}
              transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
              className="bg-transparent p-2 sm:p-4 [text-shadow:0_1px_14px_rgba(253,248,233,0.98),0_0_28px_rgba(251,241,214,0.95)]"
            >
              <p
                className="text-sm sm:text-base font-bold tracking-wide text-[var(--color-ocean-900)]"
                style={{ fontFamily: 'var(--font-body)' }}
              >
                {HERO_CONTENT.subtitle}
              </p>

              <h1
                className="mt-3 text-[clamp(2rem,4vw,3.4rem)] font-bold leading-[1.12] tracking-tight text-[var(--color-text-primary)]"
                style={{ fontFamily: 'var(--font-display)', textWrap: 'balance' }}
              >
                <CipherRevealText
                  text={HERO_CONTENT.title}
                  active={shouldRevealHeroCard}
                  prefersReducedMotion={prefersReducedMotion}
                />
              </h1>

              <div
                aria-hidden="true"
                className="mt-5 h-0.5 w-20 bg-[var(--color-sage-800)]"
              />

              <p
                className="mt-5 max-w-2xl text-base sm:text-lg font-semibold leading-relaxed text-[var(--color-text-primary)]"
                style={{ fontFamily: 'var(--font-body)' }}
              >
                {HERO_CONTENT.supportingText}
              </p>

              <div
                className="mt-8 flex flex-wrap items-center gap-4 [text-shadow:none]"
                style={{ fontFamily: 'var(--font-body)' }}
              >
                <button
                  type="button"
                  onClick={onExploreDepartment}
                  className="inline-flex min-h-[46px] items-center gap-2.5 rounded-[var(--radius-md)] bg-[var(--color-ocean-700)] px-6 py-3 text-sm font-semibold text-white whitespace-nowrap shadow-[var(--shadow-sm)] transition-colors duration-150 hover:bg-[var(--color-ocean-800)] cursor-pointer"
                >
                  <span>Explore Department</span>
                  <ArrowDown className="h-4 w-4" aria-hidden="true" />
                </button>

                <button
                  type="button"
                  onClick={onNavigateLogin}
                  className="inline-flex min-h-[46px] items-center gap-2.5 rounded-[var(--radius-md)] border border-[var(--color-sage-700)] bg-[var(--color-sage-700)] px-6 py-3 text-sm font-semibold text-white whitespace-nowrap shadow-[var(--shadow-sm)] transition-colors duration-150 hover:bg-[var(--color-sage-800)] cursor-pointer"
                >
                  <LogIn className="h-4 w-4 text-white" aria-hidden="true" />
                  <span>Student / Faculty Login</span>
                </button>
              </div>
            </motion.div>
          </div>

          {/* Right Column: Transparent Institutional Summary Panel */}
          <div className="lg:col-span-4">
            <motion.div
              initial={prefersReducedMotion ? false : { opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.2, ease: [0.16, 1, 0.3, 1] }}
              className="rounded-[var(--radius-xl)] border border-[var(--color-sand-600)]/35 bg-transparent p-6 [text-shadow:0_1px_14px_rgba(253,248,233,0.98),0_0_24px_rgba(251,241,214,0.95)]"
              style={{ fontFamily: 'var(--font-body)' }}
            >
              <p className="text-xs font-bold uppercase tracking-widest text-[var(--color-sage-900)]">
                Official Department Profile
              </p>
              <dl className="mt-4 divide-y divide-[var(--color-sand-600)]/25 text-sm">
                <div className="flex items-baseline justify-between gap-4 py-3">
                  <dt className="font-semibold text-[var(--color-text-secondary)]">Established</dt>
                  <dd className="font-bold tabular-nums text-[var(--color-text-primary)]">
                    {DEPARTMENT_INFO.established}
                  </dd>
                </div>
                <div className="flex items-baseline justify-between gap-4 py-3">
                  <dt className="font-semibold text-[var(--color-text-secondary)]">Program</dt>
                  <dd className="font-bold text-right text-[var(--color-text-primary)]">
                    B.E. in ISE
                  </dd>
                </div>
                <div className="flex items-baseline justify-between gap-4 py-3">
                  <dt className="font-semibold text-[var(--color-text-secondary)]">Current Intake</dt>
                  <dd className="font-bold tabular-nums text-[var(--color-text-primary)]">
                    {DEPARTMENT_INFO.currentIntake} Students
                  </dd>
                </div>
                <div className="flex items-baseline justify-between gap-4 py-3">
                  <dt className="font-semibold text-[var(--color-text-secondary)]">Research Status</dt>
                  <dd className="font-bold text-right text-[var(--color-text-primary)]">
                    VTU Research Centre
                  </dd>
                </div>
                <div className="flex items-baseline justify-between gap-4 pt-3">
                  <dt className="font-semibold text-[var(--color-text-secondary)]">Head of Dept.</dt>
                  <dd className="font-bold text-right text-[var(--color-text-primary)]">
                    {DEPARTMENT_INFO.hodName}
                  </dd>
                </div>
              </dl>
            </motion.div>
          </div>
        </div>
      </div>
    </section>
  );
};
