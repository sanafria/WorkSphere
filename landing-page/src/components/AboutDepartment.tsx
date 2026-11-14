import React from 'react';
import { Award, Building2, Calendar, GraduationCap, Users } from 'lucide-react';
import { ABOUT_CONTENT, DEPARTMENT_INFO } from '../data/departmentData';
import { Reveal } from './Reveal';

const FACT_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  established: Calendar,
  program: GraduationCap,
  intake: Users,
  research: Building2,
  accreditation: Award,
};

const FACT_ACCENTS = [
  'bg-[var(--color-sage-50)] text-[var(--color-sage-800)]',
  'bg-[var(--color-ocean-50)] text-[var(--color-ocean-800)]',
  'bg-[var(--color-sand-100)] text-[var(--color-sand-700)]',
  'bg-[var(--color-plum-50)] text-[var(--color-plum-800)]',
  'bg-[var(--color-sage-50)] text-[var(--color-sage-800)]',
];

export const AboutDepartment: React.FC = () => {
  return (
    <section
      id="about"
      aria-labelledby="about-heading"
      className="bg-[var(--color-bg-canvas)] py-[var(--section-padding-y)] border-b border-[var(--color-border-hairline)]"
    >
      <div className="mx-auto max-w-[var(--container-max-width)] px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-start">
          {/* Left Narrative Column */}
          <Reveal className="lg:col-span-7">
            <p className="text-xs font-semibold uppercase tracking-widest text-[var(--color-accent-primary)]">
              About the Department
            </p>
            <h2
              id="about-heading"
              className="mt-2 text-3xl sm:text-4xl font-bold tracking-tight text-[var(--color-text-primary)]"
              style={{ textWrap: 'balance' }}
            >
              Advancing Information Science Education Since {DEPARTMENT_INFO.established}
            </h2>
            <p className="mt-5 max-w-prose text-sm leading-relaxed text-[var(--color-text-secondary)]">
              {ABOUT_CONTENT.paragraph}
            </p>
            <p className="mt-4 max-w-prose text-sm leading-relaxed text-[var(--color-text-secondary)]">
              {DEPARTMENT_INFO.accreditationSummary}
            </p>
          </Reveal>

          {/* Right Leadership & Official Standing Summary */}
          <Reveal delay={0.08} className="lg:col-span-5">
            <div className="rounded-[var(--radius-lg)] border border-[var(--color-sage-400)]/50 bg-[var(--color-sage-50)] p-6 sm:p-7">
              <p className="text-xs font-semibold uppercase tracking-widest text-[var(--color-sage-800)]">
                Department Administration &amp; Recognition
              </p>
              <dl className="mt-4 space-y-4 divide-y divide-[var(--color-sage-400)]/35 text-sm">
                <div className="pt-1">
                  <dt className="text-[var(--color-text-muted)]">Head of Department</dt>
                  <dd className="mt-1 text-base font-semibold text-[var(--color-text-primary)]">
                    {DEPARTMENT_INFO.hodName}
                  </dd>
                </div>
                <div className="pt-4">
                  <dt className="text-[var(--color-text-muted)]">Affiliated Research Recognition</dt>
                  <dd className="mt-1 font-medium text-[var(--color-text-primary)]">
                    {DEPARTMENT_INFO.researchStatus}
                  </dd>
                </div>
                <div className="pt-4">
                  <dt className="text-[var(--color-text-muted)]">NBA Accreditation Cycles</dt>
                  <dd className="mt-1 font-medium text-[var(--color-text-primary)] tabular-nums">
                    2020–2021, 2021–2022, 2022–2023 &amp; 2023–2024, 2024–2025, 2025–2026
                  </dd>
                </div>
              </dl>
            </div>
          </Reveal>
        </div>

        {/* Official Information Cards (Balanced across Sage, Ocean, Sand, Plum) */}
        <div className="mt-12 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-5">
          {ABOUT_CONTENT.facts.map((fact, idx) => {
            const IconComponent = FACT_ICONS[fact.id] ?? GraduationCap;
            const iconTone = FACT_ACCENTS[idx % FACT_ACCENTS.length];
            return (
              <Reveal key={fact.id} delay={idx * 0.05}>
                <div className="flex h-full flex-col justify-between rounded-[var(--radius-lg)] border border-[var(--color-border-hairline)] bg-[var(--color-surface-card)] p-5 transition-all duration-200 hover:border-[var(--color-accent-primary-border)] hover:shadow-[var(--shadow-md)]">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold uppercase tracking-wider text-[var(--color-text-muted)]">
                        {fact.label}
                      </span>
                      <span
                        className={`inline-flex h-7 w-7 items-center justify-center rounded-[var(--radius-sm)] shrink-0 ${iconTone}`}
                      >
                        <IconComponent className="h-3.5 w-3.5" aria-hidden="true" />
                      </span>
                    </div>
                    <p
                      className="mt-3 text-xl font-bold text-[var(--color-text-primary)] tabular-nums"
                      style={{ fontFamily: 'var(--font-display)' }}
                    >
                      {fact.value}
                    </p>
                  </div>
                  <p className="mt-3 text-xs leading-relaxed text-[var(--color-text-secondary)]">
                    {fact.detail}
                  </p>
                </div>
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
};
