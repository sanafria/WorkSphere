import React, { useEffect, useMemo, useState } from 'react';
import { Mail, User, X } from 'lucide-react';
import { FACULTY_MEMBERS, FacultyMember } from '../data/departmentData';
import { Reveal } from './Reveal';

const INITIAL_SUBSET_COUNT = 6;

const AVATAR_TONES = [
  'bg-[var(--color-sage-700)] text-[var(--color-ivory-50)]',
  'bg-[var(--color-ocean-700)] text-[var(--color-ivory-50)]',
  'bg-[var(--color-sand-700)] text-[var(--color-ivory-50)]',
  'bg-[var(--color-plum-800)] text-[var(--color-ivory-50)]',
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
        className="h-20 w-20 rounded-full object-cover border border-[var(--color-border-hairline)] shrink-0"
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
  const [showAll, setShowAll] = useState(false);
  const [selectedMember, setSelectedMember] = useState<FacultyMember | null>(null);

  const visibleFaculty = useMemo(() => {
    if (showAll) return FACULTY_MEMBERS;
    return FACULTY_MEMBERS.slice(0, INITIAL_SUBSET_COUNT);
  }, [showAll]);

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
      className="bg-white py-[var(--section-padding-y)] border-b border-[var(--color-border-hairline)]"
    >
      <div className="mx-auto max-w-[var(--container-max-width)] px-4 sm:px-6 lg:px-8">
        <Reveal>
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
        </Reveal>

        {/* Faculty Grid */}
        <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {visibleFaculty.map((member, index) => (
            <Reveal key={member.id} delay={(index % 3) * 0.04}>
              <article className="flex h-full flex-col justify-between rounded-[var(--radius-xl)] border border-[var(--color-border-hairline)] bg-[var(--color-ivory-50)]/55 p-6 transition-all duration-200 hover:bg-white hover:border-[var(--color-ocean-700)]/45 hover:shadow-[var(--shadow-md)]">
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

                {/* Optional Editable Fields */}
                <div className="mt-5 space-y-2 border-t border-[var(--color-border-hairline)] pt-4 text-xs text-[var(--color-text-secondary)]">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[var(--color-text-muted)]">Specialization</span>
                    <span className="font-medium text-right">
                      {member.specialization || 'To be updated'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[var(--color-text-muted)]">Official Email</span>
                    {member.email ? (
                      <a
                        href={`mailto:${member.email}`}
                        className="font-medium text-[var(--color-ocean-800)] hover:underline truncate"
                      >
                        {member.email}
                      </a>
                    ) : (
                      <span className="font-medium text-[var(--color-text-muted)]">
                        To be updated
                      </span>
                    )}
                  </div>
                </div>

                <div className="mt-5 flex items-center justify-between border-t border-[var(--color-border-hairline)] pt-4">
                  <button
                    type="button"
                    onClick={() => setSelectedMember(member)}
                    className="inline-flex min-h-[38px] items-center gap-1.5 text-xs font-semibold text-[var(--color-sage-800)] transition-colors hover:text-[var(--color-ocean-800)] cursor-pointer"
                  >
                    <User className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Faculty Profile</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setSelectedMember(member)}
                    aria-label={`Contact details for ${member.name}`}
                    className="inline-flex h-9 w-9 items-center justify-center rounded-[var(--radius-md)] border border-[var(--color-border-hairline)] bg-white text-[var(--color-text-secondary)] transition-colors hover:border-[var(--color-ocean-700)] hover:text-[var(--color-ocean-800)] cursor-pointer"
                  >
                    <Mail className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </article>
            </Reveal>
          ))}
        </div>

        {/* View All Faculty Toggle */}
        {FACULTY_MEMBERS.length > INITIAL_SUBSET_COUNT && (
          <div className="mt-10 flex justify-center">
            <button
              type="button"
              onClick={() => setShowAll((prev) => !prev)}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-[var(--radius-md)] border border-[var(--color-sage-700)] bg-white px-6 py-2.5 text-sm font-semibold text-[var(--color-sage-800)] transition-colors hover:bg-[var(--color-sage-700)] hover:text-white cursor-pointer"
            >
              {showAll
                ? 'Show Featured Faculty'
                : `View All Faculty (${FACULTY_MEMBERS.length})`}
            </button>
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
              <FacultyAvatar member={selectedMember} index={0} />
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

            <dl className="mt-6 divide-y divide-[var(--color-border-hairline)] text-sm">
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
              Official profile fields (qualification, specialization, email, and portrait
              photo) can be populated directly in <code className="font-mono">src/data/departmentData.ts</code>.
            </p>
          </div>
        </div>
      )}
    </section>
  );
};
