import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  GraduationCap,
  Mail,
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
  'bg-[var(--color-sage-700)] text-[var(--color-ivory-50)]',
  'bg-[var(--color-ocean-700)] text-[var(--color-ivory-50)]',
  'bg-[var(--color-sand-700)] text-[var(--color-ivory-50)]',
  'bg-[var(--color-plum-800)] text-[var(--color-ivory-50)]',
];

const BACKDROP_GRADIENTS = [
  'linear-gradient(125deg, #1d2f36 0%, #2d4c56 52%, #3d4a32 100%)',
  'linear-gradient(125deg, #273222 0%, #3c4a32 50%, #2d4c56 100%)',
  'linear-gradient(125deg, #331a25 0%, #5a2f42 52%, #2d4c56 100%)',
  'linear-gradient(125deg, #213840 0%, #3d626d 50%, #5a2f42 100%)',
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

  if (member.image && !imgFailed) {
    return (
      <img
        src={member.image}
        alt={`Portrait of ${member.name}, ${member.designation}`}
        referrerPolicy="no-referrer"
        onError={() => setImgFailed(true)}
        className="h-20 w-20 rounded-full object-cover object-[center_20%] border border-[var(--color-border-hairline)] shrink-0"
      />
    );
  }

  const toneClass = AVATAR_TONES[index % AVATAR_TONES.length];

  return (
    <div
      aria-label={`${member.name} academic portrait placeholder`}
      className={`flex h-20 w-20 shrink-0 items-center justify-center rounded-full border border-[var(--color-border-hairline)] text-lg font-bold ${toneClass}`}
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
      className="bg-[var(--color-bg-canvas)] py-[var(--section-padding-y)] border-b border-[var(--color-border-hairline)]"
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
            <div className="relative flex min-h-[500px] sm:min-h-[530px] w-full flex-col justify-between overflow-hidden rounded-[var(--radius-xl)] border border-[var(--color-border-strong)] bg-[#1f2f35] shadow-[var(--shadow-lg)]">
              {/* Background Profile Portrait / Editorial Atmosphere */}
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
                    <img
                      src={activeMember.image}
                      alt=""
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover object-[center_22%]"
                    />
                  ) : (
                    <div
                      className="relative h-full w-full overflow-hidden"
                      style={{
                        background:
                          BACKDROP_GRADIENTS[activeIndex % BACKDROP_GRADIENTS.length],
                      }}
                    >
                      {/* Subtle atmospheric monogram watermark when official portrait is awaiting upload */}
                      <div
                        className="absolute -right-6 top-1/2 -translate-y-1/2 select-none text-[12rem] sm:text-[16rem] font-bold leading-none text-white/[0.06]"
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
                      className="[text-shadow:0_2px_12px_rgba(0,0,0,0.85),0_0_24px_rgba(0,0,0,0.65)]"
                    >
                      <div className="flex items-center gap-3">
                        <span className="h-0.5 w-7 bg-[var(--color-sand-300)] shadow-sm" aria-hidden="true" />
                        <p className="text-xs sm:text-sm font-semibold uppercase tracking-widest text-[var(--color-sand-200)]">
                          {activeMember.designation} · Dept. of ISE
                        </p>
                      </div>

                      <h3
                        className="mt-3 text-3xl sm:text-4xl lg:text-[2.6rem] font-bold leading-[1.12] tracking-tight text-white"
                        style={{ fontFamily: 'var(--font-display)', textWrap: 'balance' }}
                      >
                        {activeMember.name}
                      </h3>

                      <div className="mt-3 flex items-center gap-2 text-xs sm:text-sm font-medium text-[var(--color-sand-100)]">
                        <GraduationCap
                          className="h-4 w-4 shrink-0 text-[var(--color-sand-300)]"
                          aria-hidden="true"
                        />
                        <span>
                          {activeMember.qualification ||
                            'Academic Qualification: Official profile editable in departmentData.ts'}
                        </span>
                      </div>

                      {activeMember.quote && (
                        <blockquote className="mt-4 border-l-2 border-[var(--color-plum-400)] pl-3.5 text-sm leading-relaxed italic text-white/95 max-w-xl">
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
                    className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[var(--radius-md)] border border-white/30 bg-black/35 text-white backdrop-blur-xs transition-colors hover:border-[var(--color-sand-300)] hover:bg-[var(--color-accent-primary)] cursor-pointer"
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
                        className="group relative h-[126px] w-[92px] shrink-0 overflow-hidden rounded-[var(--radius-md)] border border-white/30 bg-[#243b42] text-left shadow-md transition-transform duration-300 hover:-translate-y-1 hover:border-[var(--color-sand-300)] cursor-pointer"
                      >
                        {member.image ? (
                          <img
                            src={member.image}
                            alt={member.name}
                            referrerPolicy="no-referrer"
                            className="h-full w-full object-cover object-[center_20%] transition-transform duration-500 group-hover:scale-105"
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
                        <div className="absolute inset-x-0 bottom-0 p-2 [text-shadow:0_1px_8px_rgba(0,0,0,0.95),0_0_14px_rgba(0,0,0,0.85)]">
                          <p className="text-[9px] font-semibold uppercase tracking-wider text-[var(--color-sand-200)] truncate">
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
                    className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[var(--radius-md)] border border-white/30 bg-black/35 text-white backdrop-blur-xs transition-colors hover:border-[var(--color-sand-300)] hover:bg-[var(--color-accent-primary)] cursor-pointer"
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

                <div className="mt-5 flex items-center justify-between border-t border-[var(--color-border-hairline)] pt-4">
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
