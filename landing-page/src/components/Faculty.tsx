import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Clock,
  GraduationCap,
  Mail,
  MapPin,
  User,
  Users,
  X,
} from 'lucide-react';
import {
  AnimatePresence,
  motion,
  useInView,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
} from 'motion/react';
import { FACULTY_MEMBERS, FacultyMember } from '../data/departmentData';
import { Reveal } from './Reveal';

const AUTO_ADVANCE_MS = 5000;

const AVATAR_TONES = [
  'bg-amber-900/90 text-amber-100 border border-amber-400/40',
  'bg-[#3a2810] text-amber-100 border border-amber-400/40',
  'bg-[#4c3516] text-amber-100 border border-amber-400/40',
  'bg-[#2d1f0b] text-amber-100 border border-amber-400/40',
];

const BACKDROP_GRADIENTS = [
  'linear-gradient(135deg, #1c1409 0%, #3a280e 45%, #593f14 100%)',
  'linear-gradient(135deg, #22180a 0%, #433012 48%, #664917 100%)',
  'linear-gradient(135deg, #2a1d0b 0%, #4f3715 50%, #75521b 100%)',
  'linear-gradient(135deg, #1f1508 0%, #3d2a10 52%, #5e4315 100%)',
];

function getInitials(fullName: string): string {
  const cleaned = fullName
    .replace(/^(Dr\.|Prof\.)\s+/i, '')
    .trim()
    .split(/\s+/);
  if (cleaned.length === 1) return cleaned[0].slice(0, 2).toUpperCase();
  return `${cleaned[0][0]}${cleaned[cleaned.length - 1][0]}`.toUpperCase();
}

const FacultyAvatar: React.FC<{ member: FacultyMember; index: number }> = ({
  member,
  index,
}) => {
  const [imgFailed, setImgFailed] = useState(false);
  const avatarSrc = member.avatar || member.image;

  if (avatarSrc && !imgFailed) {
    return (
      <img
        src={avatarSrc}
        alt={`Portrait of ${member.name}, ${member.designation}`}
        referrerPolicy="no-referrer"
        onError={() => setImgFailed(true)}
        className="h-20 w-20 rounded-full object-cover object-center border-2 border-amber-400/50 shadow-sm shrink-0"
      />
    );
  }

  const toneClass = AVATAR_TONES[index % AVATAR_TONES.length];

  return (
    <div
      aria-label={`${member.name} academic portrait placeholder`}
      className={`flex h-20 w-20 shrink-0 items-center justify-center rounded-full border-2 border-amber-400/50 shadow-sm text-lg font-bold ${toneClass}`}
      style={{ fontFamily: 'var(--font-display)' }}
    >
      {getInitials(member.name)}
    </div>
  );
};

export const Faculty: React.FC = () => {
  const [activeIndex, setActiveIndex] = useState<number>(0);
  const [timerResetKey, setTimerResetKey] = useState<number>(0);
  const [showAllDirectory, setShowAllDirectory] = useState<boolean>(false);
  const [selectedMember, setSelectedMember] = useState<FacultyMember | null>(null);

  const scrollZoneRef = useRef<HTMLDivElement>(null);
  const showcaseCardRef = useRef<HTMLDivElement>(null);
  const lastScrollBandRef = useRef<number>(0);
  const prefersReducedMotion = useReducedMotion();

  const isShowcaseInView = useInView(showcaseCardRef, { amount: 0.3 });

  const totalMembers = FACULTY_MEMBERS.length;
  const activeMember = FACULTY_MEMBERS[activeIndex];

  const previewMembers = useMemo(() => {
    return [1, 2, 3].map((offset) => {
      const idx = (activeIndex + offset) % totalMembers;
      return { member: FACULTY_MEMBERS[idx], index: idx };
    });
  }, [activeIndex, totalMembers]);

  const goToIndex = useCallback(
    (nextIndex: number) => {
      const normalized = ((nextIndex % totalMembers) + totalMembers) % totalMembers;
      setActiveIndex(normalized);
      setTimerResetKey((k) => k + 1);
    },
    [totalMembers]
  );

  const goNext = useCallback(() => {
    setActiveIndex((prev) => (prev + 1) % totalMembers);
    setTimerResetKey((k) => k + 1);
  }, [totalMembers]);

  const goPrev = useCallback(() => {
    setActiveIndex((prev) => (prev - 1 + totalMembers) % totalMembers);
    setTimerResetKey((k) => k + 1);
  }, [totalMembers]);

  // 5-second automatic progression while showcase is visible
  useEffect(() => {
    if (!isShowcaseInView || selectedMember) return;
    const timeoutId = window.setTimeout(() => {
      goNext();
    }, AUTO_ADVANCE_MS);
    return () => window.clearTimeout(timeoutId);
  }, [activeIndex, timerResetKey, isShowcaseInView, selectedMember, goNext]);

  // Advance profile when the user scrolls inside the pinned Faculty showcase zone
  const { scrollYProgress } = useScroll({
    target: scrollZoneRef,
    offset: ['start 88px', 'end 618px'],
  });

  useMotionValueEvent(scrollYProgress, 'change', (latest) => {
    if (prefersReducedMotion) return;
    const clamped = Math.max(0, Math.min(0.9999, latest));
    const currentBand = Math.floor(clamped * totalMembers);
    if (currentBand !== lastScrollBandRef.current) {
      const delta = currentBand - lastScrollBandRef.current;
      lastScrollBandRef.current = currentBand;
      setActiveIndex((prev) => (((prev + delta) % totalMembers) + totalMembers) % totalMembers);
      setTimerResetKey((k) => k + 1);
    }
  });

  useEffect(() => {
    if (!selectedMember) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setSelectedMember(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedMember]);

  return (
    <section
      id="faculty"
      aria-labelledby="faculty-heading"
      className="bg-[var(--color-bg-canvas)] py-[var(--section-padding-y)]"
    >
      <div className="mx-auto max-w-[var(--container-max-width)] px-4 sm:px-6 lg:px-8">
        <Reveal>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-widest text-[var(--color-ocean-700)]">
                Academic Leadership &amp; Faculty
              </p>
              <h2
                id="faculty-heading"
                className="mt-2 text-3xl sm:text-4xl font-bold tracking-tight text-[var(--color-text-primary)]"
                style={{ textWrap: 'balance' }}
              >
                Department Faculty
              </h2>
            </div>
            <p className="font-mono-tabular text-xs font-medium text-[var(--color-text-muted)]">
              Scroll or wait 5s to cycle faculty spotlights · {totalMembers} Members
            </p>
          </div>
        </Reveal>

        {/* Contained Scroll-Stepped & Auto-Advancing Faculty Spotlight Stage (div:nth-of-type(2)) */}
        <div
          ref={scrollZoneRef}
          className="mt-10 relative min-h-[2100px] sm:min-h-[2350px]"
        >
          <div
            ref={showcaseCardRef}
            className="sticky top-[76px] md:top-[88px]"
          >
            <div className="relative flex min-h-[500px] sm:min-h-[530px] w-full flex-col justify-between overflow-hidden rounded-[var(--radius-xl)] border-2 border-amber-400/50 bg-[#1c150b] shadow-[0_16px_50px_rgba(217,119,6,0.22),0_4px_16px_rgba(0,0,0,0.35)]">
              {/* Top ambient golden edge highlight */}
              <div className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-transparent via-amber-400/70 to-transparent z-20" aria-hidden="true" />

              {/* Background Profile Portrait / Editorial Golden Atmosphere */}
              <AnimatePresence mode="wait">
                <motion.div
                  key={activeMember.id}
                  initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, scale: 1.03 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0 }}
                  transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
                  className="absolute inset-0"
                  aria-hidden="true"
                >
                  {activeMember.image ? (
                    <div className="relative h-full w-full">
                      <img
                        src={activeMember.image}
                        alt={`Portrait of ${activeMember.name}`}
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover transition-all duration-700"
                        style={{
                          objectPosition: activeMember.imagePosition || 'center 40%',
                        }}
                      />
                      {/* Golden ambient warmth and gradient scrim (NO black screen or dark filter) */}
                      <div className="absolute inset-0 bg-gradient-to-r from-[#181105]/85 via-[#251a08]/40 to-transparent pointer-events-none" />
                      <div className="absolute inset-0 bg-gradient-to-t from-[#181105]/75 via-transparent to-amber-500/10 pointer-events-none" />
                      <div className="absolute inset-0 bg-gradient-to-tr from-amber-500/15 via-transparent to-amber-300/15 pointer-events-none mix-blend-screen" />
                    </div>
                  ) : (
                    <div
                      className="relative h-full w-full overflow-hidden"
                      style={{
                        background:
                          BACKDROP_GRADIENTS[activeIndex % BACKDROP_GRADIENTS.length],
                      }}
                    >
                      {/* Subtle atmospheric golden monogram watermark when official portrait is awaiting upload */}
                      <div
                        className="absolute -right-6 top-1/2 -translate-y-1/2 select-none text-[12rem] sm:text-[16rem] font-bold leading-none text-amber-300/[0.08]"
                        style={{ fontFamily: 'var(--font-display)' }}
                      >
                        {getInitials(activeMember.name)}
                      </div>
                    </div>
                  )}
                </motion.div>
              </AnimatePresence>

              {/* Main Foreground Content Inside the Contained Frame */}
              <div className="relative z-10 grid flex-1 grid-cols-1 items-end gap-6 p-6 sm:p-9 lg:grid-cols-12 lg:p-11">
                {/* Left Spotlight Column: Position, Name, Qualifications, Quote */}
                <div className="lg:col-span-7">
                  <AnimatePresence mode="wait">
                    <motion.div
                      key={activeMember.id}
                      initial={prefersReducedMotion ? false : { opacity: 0, y: 14 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -10 }}
                      transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
                      className="[text-shadow:0_2px_12px_rgba(24,17,5,0.9),0_0_24px_rgba(24,17,5,0.7)]"
                    >
                      <div className="flex items-center gap-3">
                        <span className="h-0.5 w-8 bg-gradient-to-r from-amber-400 to-amber-200 shadow-sm" aria-hidden="true" />
                        <p className="text-xs sm:text-sm font-semibold uppercase tracking-widest text-amber-300">
                          {activeMember.designation} · Dept. of ISE
                        </p>
                      </div>

                      <h3
                        className="mt-3 text-3xl sm:text-4xl lg:text-[2.6rem] font-bold leading-[1.12] tracking-tight text-white drop-shadow-[0_2px_8px_rgba(20,14,5,0.9)]"
                        style={{ fontFamily: 'var(--font-display)', textWrap: 'balance' }}
                      >
                        {activeMember.name}
                      </h3>

                      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs sm:text-sm font-medium text-amber-100">
                        <div className="flex items-center gap-1.5 rounded-full bg-amber-950/40 border border-amber-500/30 px-3 py-1 backdrop-blur-xs">
                          <GraduationCap
                            className="h-4 w-4 shrink-0 text-amber-300"
                            aria-hidden="true"
                          />
                          <span>
                            {activeMember.qualification ||
                              'Academic Qualification: Official profile editable in departmentData.ts'}
                          </span>
                        </div>
                        {activeMember.cabin && (
                          <div className="flex items-center gap-1.5 rounded-full bg-amber-950/40 border border-amber-500/30 px-3 py-1 backdrop-blur-xs text-amber-200">
                            <MapPin className="h-3.5 w-3.5 shrink-0 text-amber-400" aria-hidden="true" />
                            <span>{activeMember.cabin}</span>
                          </div>
                        )}
                        {activeMember.consultationHours && (
                          <div className="flex items-center gap-1.5 rounded-full bg-amber-950/40 border border-amber-500/30 px-3 py-1 backdrop-blur-xs text-amber-200">
                            <Clock className="h-3.5 w-3.5 shrink-0 text-amber-300" aria-hidden="true" />
                            <span>Student Consultation: {activeMember.consultationHours}</span>
                          </div>
                        )}
                      </div>

                      {activeMember.quote && (
                        <blockquote className="mt-4 border-l-2 border-amber-400 pl-3.5 text-sm leading-relaxed italic text-amber-50/95 max-w-xl drop-shadow-[0_1px_4px_rgba(0,0,0,0.6)]">
                          “{activeMember.quote}”
                        </blockquote>
                      )}
                    </motion.div>
                  </AnimatePresence>
                </div>

                {/* Compact Right Upcoming Faculty Preview Cards with Prev / Next Arrow Buttons */}
                <div className="hidden lg:flex lg:col-span-5 lg:self-end items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={goPrev}
                    aria-label="Previous faculty profile"
                    className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[var(--radius-md)] border border-amber-400/40 bg-amber-950/60 text-amber-200 backdrop-blur-xs transition-all hover:border-amber-300 hover:bg-amber-500 hover:text-black cursor-pointer shadow-md"
                  >
                    <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                  </button>

                  {previewMembers.map(({ member, index }) => {
                    const toneClass = AVATAR_TONES[index % AVATAR_TONES.length];
                    return (
                      <button
                        key={member.id}
                        type="button"
                        onClick={() => goToIndex(index)}
                        aria-label={`Preview ${member.name}, ${member.designation}`}
                        className="group relative h-[126px] w-[92px] shrink-0 overflow-hidden rounded-[var(--radius-md)] border border-amber-400/40 bg-[#251a0d] text-left shadow-md transition-all duration-300 hover:-translate-y-1 hover:border-amber-300 hover:shadow-[0_0_15px_rgba(245,158,11,0.35)] cursor-pointer"
                      >
                        {member.avatar || member.image ? (
                          <img
                            src={member.avatar || member.image}
                            alt={member.name}
                            referrerPolicy="no-referrer"
                            className="h-full w-full object-cover object-center transition-transform duration-500 group-hover:scale-105"
                          />
                        ) : (
                          <div
                            className={`flex h-full w-full items-center justify-center ${toneClass}`}
                          >
                            <span
                              className="text-2xl font-bold opacity-85"
                              style={{ fontFamily: 'var(--font-display)' }}
                            >
                              {getInitials(member.name)}
                            </span>
                          </div>
                        )}
                        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#1b1206]/95 via-[#1b1206]/65 to-transparent p-2 [text-shadow:0_1px_8px_rgba(0,0,0,0.95)]">
                          <p className="text-[9px] font-semibold uppercase tracking-wider text-amber-300 truncate">
                            {member.designation}
                          </p>
                          <p
                            className="mt-0.5 text-[11px] font-bold leading-tight text-white line-clamp-2"
                            style={{ fontFamily: 'var(--font-display)' }}
                          >
                            {member.name}
                          </p>
                        </div>
                      </button>
                    );
                  })}

                  <button
                    type="button"
                    onClick={goNext}
                    aria-label="Next faculty profile"
                    className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[var(--radius-md)] border border-amber-400/40 bg-amber-950/60 text-amber-200 backdrop-blur-xs transition-all hover:border-amber-300 hover:bg-amber-500 hover:text-black cursor-pointer shadow-md"
                  >
                    <ChevronRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Toggle Full 11-Member Directory Grid */}
        <div className="mt-10 flex justify-center">
          <button
            type="button"
            onClick={() => setShowAllDirectory((prev) => !prev)}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-[var(--radius-md)] border border-[var(--color-accent-primary)] bg-white px-6 py-2.5 text-sm font-semibold text-[var(--color-accent-primary)] transition-colors hover:bg-[var(--color-accent-primary)] hover:text-white cursor-pointer"
          >
            <Users className="h-4 w-4" aria-hidden="true" />
            <span>
              {showAllDirectory
                ? 'Hide Faculty Directory Grid'
                : `View All Faculty (${totalMembers})`}
            </span>
          </button>
        </div>

        {/* Optional Expandable Full Faculty Directory Grid */}
        {showAllDirectory && (
          <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {FACULTY_MEMBERS.map((member, index) => (
              <article
                key={member.id}
                className="flex h-full flex-col justify-between rounded-[var(--radius-xl)] border border-[var(--color-border-hairline)] bg-[var(--color-surface-card)] p-6 transition-all duration-200 hover:border-[var(--color-accent-primary-border)] hover:shadow-[var(--shadow-md)]"
              >
                <div className="flex items-start gap-4">
                  <FacultyAvatar member={member} index={index} />
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-semibold uppercase tracking-wider text-[var(--color-ocean-800)]">
                      {member.designation}
                    </p>
                    <h3
                      className="mt-1 text-lg font-bold leading-snug text-[var(--color-text-primary)]"
                      style={{ fontFamily: 'var(--font-display)' }}
                    >
                      {member.name}
                    </h3>
                    <p className="mt-1 text-xs text-[var(--color-text-muted)]">
                      Dept. of Information Science &amp; Engineering
                    </p>
                  </div>
                </div>

                {/* Cabin & Consultation Hours Badges */}
                <div className="mt-4 space-y-1.5 text-xs text-[var(--color-text-secondary)] border-t border-[var(--color-border-hairline)] pt-3">
                  {member.cabin && (
                    <div className="flex items-center gap-2 text-[var(--color-text-secondary)]">
                      <MapPin className="h-3.5 w-3.5 shrink-0 text-[var(--color-sage-700)]" aria-hidden="true" />
                      <span className="truncate font-medium">{member.cabin}</span>
                    </div>
                  )}
                  {member.consultationHours && (
                    <div className="flex items-center gap-2 text-[var(--color-text-muted)]">
                      <Clock className="h-3.5 w-3.5 shrink-0 text-[var(--color-ocean-700)]" aria-hidden="true" />
                      <span className="truncate">Consultation: {member.consultationHours}</span>
                    </div>
                  )}
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-[var(--color-border-hairline)] pt-4">
                  <button
                    type="button"
                    onClick={() => {
                      goToIndex(index);
                      setSelectedMember(member);
                    }}
                    className="inline-flex min-h-[38px] items-center gap-1.5 text-xs font-semibold text-[var(--color-sage-800)] transition-colors hover:text-[var(--color-accent-primary)] cursor-pointer"
                  >
                    <User className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Faculty Profile</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setSelectedMember(member)}
                    aria-label={`Contact details for ${member.name}`}
                    className="inline-flex h-9 w-9 items-center justify-center rounded-[var(--radius-md)] border border-[var(--color-border-hairline)] bg-white text-[var(--color-text-secondary)] transition-colors hover:border-[var(--color-accent-primary)] hover:text-[var(--color-accent-primary)] cursor-pointer"
                  >
                    <Mail className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>

      {/* Faculty Profile Modal */}
      {selectedMember && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="faculty-modal-title"
          onClick={() => setSelectedMember(null)}
        >
          <div
            className="relative w-full max-w-lg rounded-[var(--radius-xl)] border border-[var(--color-border-hairline)] bg-white p-6 sm:p-8 shadow-[var(--shadow-lg)]"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setSelectedMember(null)}
              aria-label="Close faculty profile"
              className="absolute right-4 top-4 inline-flex h-10 w-10 items-center justify-center rounded-full border border-[var(--color-border-hairline)] text-[var(--color-text-secondary)] hover:bg-[var(--color-ivory-50)] cursor-pointer"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>

            <div className="flex items-center gap-4">
              <FacultyAvatar
                member={selectedMember}
                index={FACULTY_MEMBERS.findIndex((m) => m.id === selectedMember.id)}
              />
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[var(--color-ocean-800)]">
                  {selectedMember.designation}
                </p>
                <h3
                  id="faculty-modal-title"
                  className="mt-1 text-2xl font-bold text-[var(--color-text-primary)]"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  {selectedMember.name}
                </h3>
              </div>
            </div>

            {selectedMember.quote && (
              <blockquote className="mt-5 border-l-2 border-[var(--color-accent-primary)] pl-3.5 text-sm italic text-[var(--color-text-secondary)]">
                “{selectedMember.quote}”
              </blockquote>
            )}

            <dl className="mt-5 divide-y divide-[var(--color-border-hairline)] text-sm">
              <div className="flex justify-between gap-4 py-3">
                <dt className="text-[var(--color-text-muted)]">Department</dt>
                <dd className="font-medium text-right text-[var(--color-text-primary)]">
                  Information Science &amp; Engineering
                </dd>
              </div>
              {selectedMember.cabin && (
                <div className="flex justify-between gap-4 py-3">
                  <dt className="text-[var(--color-text-muted)]">Faculty Cabin</dt>
                  <dd className="font-medium text-right text-[var(--color-text-primary)]">
                    {selectedMember.cabin}
                  </dd>
                </div>
              )}
              {selectedMember.consultationHours && (
                <div className="flex justify-between gap-4 py-3">
                  <dt className="text-[var(--color-text-muted)]">Consultation Hours</dt>
                  <dd className="font-medium text-right text-[var(--color-ocean-800)]">
                    {selectedMember.consultationHours}
                  </dd>
                </div>
              )}
              <div className="flex justify-between gap-4 py-3">
                <dt className="text-[var(--color-text-muted)]">Qualification</dt>
                <dd className="font-medium text-right text-[var(--color-text-secondary)]">
                  {selectedMember.qualification || 'Editable placeholder field'}
                </dd>
              </div>
              <div className="flex justify-between gap-4 py-3">
                <dt className="text-[var(--color-text-muted)]">Specialization</dt>
                <dd className="font-medium text-right text-[var(--color-text-secondary)]">
                  {selectedMember.specialization || 'Editable placeholder field'}
                </dd>
              </div>
              <div className="flex justify-between gap-4 py-3">
                <dt className="text-[var(--color-text-muted)]">Email</dt>
                <dd className="font-medium text-right text-[var(--color-text-secondary)]">
                  {selectedMember.email || 'Editable placeholder field'}
                </dd>
              </div>
            </dl>

            <p className="mt-5 rounded-[var(--radius-md)] bg-[var(--color-ivory-50)] p-3.5 text-xs text-[var(--color-text-muted)]">
              Official profile fields (qualification, specialization, email, quote, and portrait
              photo) can be populated directly in <code className="font-mono">src/data/departmentData.ts</code>.
            </p>
          </div>
        </div>
      )}
    </section>
  );
};
