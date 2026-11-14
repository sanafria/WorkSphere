import React from 'react';
import { Compass, Target } from 'lucide-react';
import { VISION_MISSION } from '../data/departmentData';
import { Reveal } from './Reveal';

export const VisionMission: React.FC = () => {
  return (
    <section
      id="vision-mission"
      aria-labelledby="vision-mission-heading"
      className="bg-[var(--color-sand-100)]/65 py-[var(--section-padding-y)] border-b border-[var(--color-border-hairline)]"
    >
      <div className="mx-auto max-w-[var(--container-max-width)] px-4 sm:px-6 lg:px-8">
        <Reveal>
          <p className="text-xs font-semibold uppercase tracking-widest text-[var(--color-ocean-800)]">
            Guiding Principles
          </p>
          <h2
            id="vision-mission-heading"
            className="mt-2 text-3xl sm:text-4xl font-bold tracking-tight text-[var(--color-text-primary)]"
            style={{ textWrap: 'balance' }}
          >
            Vision &amp; Mission
          </h2>
        </Reveal>

        <div className="mt-10 grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-stretch">
          {/* Left Column: Official Vision in Sage */}
          <Reveal className="lg:col-span-5 flex">
            <div className="flex w-full flex-col justify-between rounded-[var(--radius-xl)] bg-[var(--color-sage-800)] p-7 sm:p-9 text-white shadow-[var(--shadow-md)]">
              <div>
                <div className="inline-flex h-11 w-11 items-center justify-center rounded-[var(--radius-md)] border border-[var(--color-sand-200)]/35 bg-[var(--color-sage-700)] text-[var(--color-ivory-50)]">
                  <Compass className="h-5 w-5" aria-hidden="true" />
                </div>
                <p className="mt-6 text-xs font-semibold uppercase tracking-widest text-[var(--color-sand-200)]">
                  Department Vision
                </p>
                <blockquote
                  className="mt-4 text-xl sm:text-2xl font-semibold leading-snug text-[var(--color-ivory-50)]"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  “{VISION_MISSION.vision}”
                </blockquote>
              </div>
              <p className="mt-8 border-t border-white/15 pt-4 text-xs text-[var(--color-sand-100)]">
                Department of Information Science &amp; Engineering · SDM CET, Dharwad
              </p>
            </div>
          </Reveal>

          {/* Right Column: Official Mission in Ivory/White with Ocean Accents */}
          <Reveal delay={0.08} className="lg:col-span-7 flex">
            <div className="w-full rounded-[var(--radius-xl)] border border-[var(--color-sand-200)] bg-white p-7 sm:p-9">
              <div className="flex items-center gap-3">
                <div className="inline-flex h-10 w-10 items-center justify-center rounded-[var(--radius-md)] bg-[var(--color-ocean-50)] text-[var(--color-ocean-700)]">
                  <Target className="h-5 w-5" aria-hidden="true" />
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-widest text-[var(--color-ocean-700)]">
                    Department Mission
                  </p>
                  <h3
                    className="text-xl font-bold text-[var(--color-text-primary)]"
                    style={{ fontFamily: 'var(--font-display)' }}
                  >
                    Five Core Commitments
                  </h3>
                </div>
              </div>

              <ol className="mt-6 divide-y divide-[var(--color-border-hairline)]">
                {VISION_MISSION.mission.map((statement, index) => (
                  <li
                    key={statement}
                    className="flex items-start gap-4 py-4 first:pt-2 last:pb-0"
                  >
                    <span className="font-mono-tabular mt-0.5 text-sm font-semibold text-[var(--color-ocean-700)] shrink-0">
                      0{index + 1}.
                    </span>
                    <p className="text-base leading-relaxed text-[var(--color-text-secondary)]">
                      {statement}
                    </p>
                  </li>
                ))}
              </ol>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
};
