import React, { useState } from 'react';
import {
  Award,
  ChevronDown,
  Compass,
  Sparkles,
  Target,
} from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  PROGRAM_EDUCATIONAL_OBJECTIVES,
  PROGRAM_SPECIFIC_OUTCOMES,
  VISION_MISSION,
} from '../data/departmentData';
import { Reveal } from './Reveal';

type AccordionKey = 'vision' | 'mission' | 'peo' | 'pso';

export const VisionMission: React.FC = () => {
  // Default open state: Vision and Mission open, PEO & PSO collapsible for compact view
  const [openSections, setOpenSections] = useState<Record<AccordionKey, boolean>>({
    vision: true,
    mission: true,
    peo: false,
    pso: false,
  });

  const prefersReducedMotion = useReducedMotion();

  const toggleSection = (key: AccordionKey) => {
    setOpenSections((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
  };

  const expandAll = () => {
    setOpenSections({ vision: true, mission: true, peo: true, pso: true });
  };

  const collapseAll = () => {
    setOpenSections({ vision: false, mission: false, peo: false, pso: false });
  };

  const areAllExpanded = Object.values(openSections).every(Boolean);

  return (
    <section
      id="vision-mission"
      aria-labelledby="vision-mission-heading"
      className="relative bg-[var(--color-sand-100)]/60 py-[var(--section-padding-y)]"
    >
      <div className="mx-auto max-w-[var(--container-max-width)] px-4 sm:px-6 lg:px-8">
        <Reveal>
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-widest text-[var(--color-ocean-800)]">
                Guiding Academic Principles
              </p>
              <h2
                id="vision-mission-heading"
                className="mt-2 text-3xl sm:text-4xl font-bold tracking-tight text-[var(--color-text-primary)]"
                style={{ textWrap: 'balance' }}
              >
                Vision, Mission &amp; Educational Objectives
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-[var(--color-text-secondary)]">
                Institutional framework and educational commitments shaping competent Information Technology engineers.
              </p>
            </div>

            {/* Quick Toggle All Control */}
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={areAllExpanded ? collapseAll : expandAll}
                className="inline-flex items-center gap-1.5 rounded-[var(--radius-md)] border border-[var(--color-border-strong)] bg-white px-3.5 py-1.5 text-xs font-semibold text-[var(--color-text-secondary)] shadow-xs transition-colors hover:bg-[var(--color-sand-100)] hover:text-[var(--color-text-primary)] cursor-pointer"
              >
                <span>{areAllExpanded ? 'Collapse All' : 'Expand All'}</span>
              </button>
            </div>
          </div>
        </Reveal>

        {/* Accordion Container */}
        <div className="mt-8 space-y-4">
          {/* 1. Department Vision Accordion */}
          <Reveal delay={0.02}>
            <div className="overflow-hidden rounded-[var(--radius-xl)] border border-[var(--color-sage-400)]/40 bg-white shadow-xs transition-all duration-200 hover:shadow-[var(--shadow-sm)]">
              <button
                type="button"
                onClick={() => toggleSection('vision')}
                aria-expanded={openSections.vision}
                aria-controls="accordion-vision-content"
                className="flex w-full items-center justify-between gap-4 p-5 sm:p-6 text-left transition-colors hover:bg-[var(--color-sage-50)]/50 cursor-pointer"
              >
                <div className="flex items-center gap-4">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[var(--radius-md)] bg-[var(--color-sage-700)] text-[var(--color-ivory-50)] shadow-xs">
                    <Compass className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-semibold uppercase tracking-wider text-[var(--color-sage-800)]">
                        Strategic Foundation
                      </span>
                      <span className="rounded-full bg-[var(--color-sage-50)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--color-sage-800)] border border-[var(--color-sage-400)]/40">
                        Primary Vision
                      </span>
                    </div>
                    <h3
                      className="mt-0.5 text-lg sm:text-xl font-bold text-[var(--color-text-primary)]"
                      style={{ fontFamily: 'var(--font-display)' }}
                    >
                      Department Vision
                    </h3>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <span className="hidden sm:inline-block text-xs font-medium text-[var(--color-text-muted)]">
                    {openSections.vision ? 'Hide Statement' : 'View Statement'}
                  </span>
                  <div
                    className={`flex h-8 w-8 items-center justify-center rounded-full border border-[var(--color-border-hairline)] bg-[var(--color-ivory-50)] text-[var(--color-text-secondary)] transition-transform duration-200 ${
                      openSections.vision ? 'rotate-180 bg-[var(--color-sage-50)] text-[var(--color-sage-800)]' : ''
                    }`}
                  >
                    <ChevronDown className="h-4 w-4" aria-hidden="true" />
                  </div>
                </div>
              </button>

              <AnimatePresence initial={false}>
                {openSections.vision && (
                  <motion.div
                    id="accordion-vision-content"
                    initial={prefersReducedMotion ? undefined : { height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={prefersReducedMotion ? undefined : { height: 0, opacity: 0 }}
                    transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
                    className="overflow-hidden"
                  >
                    <div className="border-t border-[var(--color-border-hairline)] bg-[var(--color-sage-50)]/40 p-6 sm:p-7">
                      <div className="rounded-[var(--radius-lg)] border border-[var(--color-sage-400)]/30 bg-white p-6 shadow-xs">
                        <blockquote
                          className="text-lg sm:text-xl font-semibold leading-relaxed text-[var(--color-sage-900)] italic"
                          style={{ fontFamily: 'var(--font-display)' }}
                        >
                          “{VISION_MISSION.vision}”
                        </blockquote>
                        <div className="mt-4 flex items-center justify-between border-t border-[var(--color-border-hairline)] pt-3 text-xs text-[var(--color-text-muted)]">
                          <span>Department of Information Science &amp; Engineering</span>
                          <span>SDM CET, Dharwad · Autonomous</span>
                        </div>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </Reveal>

          {/* 2. Department Mission Accordion */}
          <Reveal delay={0.04}>
            <div className="overflow-hidden rounded-[var(--radius-xl)] border border-[var(--color-ocean-400)]/40 bg-white shadow-xs transition-all duration-200 hover:shadow-[var(--shadow-sm)]">
              <button
                type="button"
                onClick={() => toggleSection('mission')}
                aria-expanded={openSections.mission}
                aria-controls="accordion-mission-content"
                className="flex w-full items-center justify-between gap-4 p-5 sm:p-6 text-left transition-colors hover:bg-[var(--color-ocean-50)]/50 cursor-pointer"
              >
                <div className="flex items-center gap-4">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[var(--radius-md)] bg-[var(--color-ocean-700)] text-[var(--color-ivory-50)] shadow-xs">
                    <Target className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-semibold uppercase tracking-wider text-[var(--color-ocean-800)]">
                        Core Commitments
                      </span>
                      <span className="rounded-full bg-[var(--color-ocean-50)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--color-ocean-800)] border border-[var(--color-ocean-400)]/40">
                        5 Mission Pillars
                      </span>
                    </div>
                    <h3
                      className="mt-0.5 text-lg sm:text-xl font-bold text-[var(--color-text-primary)]"
                      style={{ fontFamily: 'var(--font-display)' }}
                    >
                      Department Mission
                    </h3>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <span className="hidden sm:inline-block text-xs font-medium text-[var(--color-text-muted)]">
                    {openSections.mission ? 'Hide Pillars' : 'View Pillars'}
                  </span>
                  <div
                    className={`flex h-8 w-8 items-center justify-center rounded-full border border-[var(--color-border-hairline)] bg-[var(--color-ivory-50)] text-[var(--color-text-secondary)] transition-transform duration-200 ${
                      openSections.mission ? 'rotate-180 bg-[var(--color-ocean-50)] text-[var(--color-ocean-800)]' : ''
                    }`}
                  >
                    <ChevronDown className="h-4 w-4" aria-hidden="true" />
                  </div>
                </div>
              </button>

              <AnimatePresence initial={false}>
                {openSections.mission && (
                  <motion.div
                    id="accordion-mission-content"
                    initial={prefersReducedMotion ? undefined : { height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={prefersReducedMotion ? undefined : { height: 0, opacity: 0 }}
                    transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
                    className="overflow-hidden"
                  >
                    <div className="border-t border-[var(--color-border-hairline)] bg-[var(--color-ocean-50)]/30 p-6 sm:p-7">
                      <ol className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                        {VISION_MISSION.mission.map((statement, idx) => (
                          <li
                            key={statement}
                            className={`flex items-start gap-3.5 rounded-[var(--radius-lg)] border border-[var(--color-border-hairline)] bg-white p-4 shadow-2xs ${
                              idx === VISION_MISSION.mission.length - 1 ? 'sm:col-span-2' : ''
                            }`}
                          >
                            <span className="font-mono-tabular flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[var(--color-ocean-50)] text-xs font-bold text-[var(--color-ocean-800)] border border-[var(--color-ocean-400)]/30">
                              0{idx + 1}
                            </span>
                            <p className="text-sm leading-relaxed text-[var(--color-text-secondary)]">
                              {statement}
                            </p>
                          </li>
                        ))}
                      </ol>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </Reveal>

          {/* 3. Program Educational Objectives (PEOs) Accordion */}
          <Reveal delay={0.06}>
            <div className="overflow-hidden rounded-[var(--radius-xl)] border border-[var(--color-sand-300)] bg-white shadow-xs transition-all duration-200 hover:shadow-[var(--shadow-sm)]">
              <button
                type="button"
                onClick={() => toggleSection('peo')}
                aria-expanded={openSections.peo}
                aria-controls="accordion-peo-content"
                className="flex w-full items-center justify-between gap-4 p-5 sm:p-6 text-left transition-colors hover:bg-[var(--color-sand-50)]/60 cursor-pointer"
              >
                <div className="flex items-center gap-4">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[var(--radius-md)] bg-[var(--color-sand-700)] text-[var(--color-ivory-50)] shadow-xs">
                    <Award className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-semibold uppercase tracking-wider text-[var(--color-sand-700)]">
                        Career Accomplishments
                      </span>
                      <span className="rounded-full bg-[var(--color-sand-100)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--color-sand-700)] border border-[var(--color-sand-300)]">
                        3 PEOs
                      </span>
                    </div>
                    <h3
                      className="mt-0.5 text-lg sm:text-xl font-bold text-[var(--color-text-primary)]"
                      style={{ fontFamily: 'var(--font-display)' }}
                    >
                      Program Educational Objectives (PEOs)
                    </h3>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <span className="hidden sm:inline-block text-xs font-medium text-[var(--color-text-muted)]">
                    {openSections.peo ? 'Hide Objectives' : 'View Objectives'}
                  </span>
                  <div
                    className={`flex h-8 w-8 items-center justify-center rounded-full border border-[var(--color-border-hairline)] bg-[var(--color-ivory-50)] text-[var(--color-text-secondary)] transition-transform duration-200 ${
                      openSections.peo ? 'rotate-180 bg-[var(--color-sand-100)] text-[var(--color-sand-700)]' : ''
                    }`}
                  >
                    <ChevronDown className="h-4 w-4" aria-hidden="true" />
                  </div>
                </div>
              </button>

              <AnimatePresence initial={false}>
                {openSections.peo && (
                  <motion.div
                    id="accordion-peo-content"
                    initial={prefersReducedMotion ? undefined : { height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={prefersReducedMotion ? undefined : { height: 0, opacity: 0 }}
                    transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
                    className="overflow-hidden"
                  >
                    <div className="border-t border-[var(--color-border-hairline)] bg-[var(--color-sand-50)]/40 p-6 sm:p-7">
                      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                        {PROGRAM_EDUCATIONAL_OBJECTIVES.map((item) => (
                          <div
                            key={item.code}
                            className="flex flex-col justify-between rounded-[var(--radius-lg)] border border-[var(--color-sand-200)] bg-white p-5 shadow-2xs"
                          >
                            <div>
                              <span className="inline-block rounded-md bg-[var(--color-sand-100)] px-2 py-0.5 font-mono text-xs font-bold text-[var(--color-sand-700)]">
                                {item.code}
                              </span>
                              <h4
                                className="mt-2 text-base font-bold text-[var(--color-text-primary)]"
                                style={{ fontFamily: 'var(--font-display)' }}
                              >
                                {item.title}
                              </h4>
                              <p className="mt-2 text-xs leading-relaxed text-[var(--color-text-secondary)]">
                                {item.description}
                              </p>
                            </div>
                            <span className="mt-4 text-[11px] font-semibold text-[var(--color-sand-600)]">
                              3-5 Years Post-Graduation
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </Reveal>

          {/* 4. Program Specific Outcomes (PSOs) Accordion */}
          <Reveal delay={0.08}>
            <div className="overflow-hidden rounded-[var(--radius-xl)] border border-[var(--color-plum-400)]/40 bg-white shadow-xs transition-all duration-200 hover:shadow-[var(--shadow-sm)]">
              <button
                type="button"
                onClick={() => toggleSection('pso')}
                aria-expanded={openSections.pso}
                aria-controls="accordion-pso-content"
                className="flex w-full items-center justify-between gap-4 p-5 sm:p-6 text-left transition-colors hover:bg-[var(--color-plum-50)]/50 cursor-pointer"
              >
                <div className="flex items-center gap-4">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[var(--radius-md)] bg-[var(--color-plum-800)] text-[var(--color-ivory-50)] shadow-xs">
                    <Sparkles className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-semibold uppercase tracking-wider text-[var(--color-plum-800)]">
                        Discipline Competencies
                      </span>
                      <span className="rounded-full bg-[var(--color-plum-50)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--color-plum-800)] border border-[var(--color-plum-400)]/40">
                        2 PSOs
                      </span>
                    </div>
                    <h3
                      className="mt-0.5 text-lg sm:text-xl font-bold text-[var(--color-text-primary)]"
                      style={{ fontFamily: 'var(--font-display)' }}
                    >
                      Program Specific Outcomes (PSOs)
                    </h3>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <span className="hidden sm:inline-block text-xs font-medium text-[var(--color-text-muted)]">
                    {openSections.pso ? 'Hide Outcomes' : 'View Outcomes'}
                  </span>
                  <div
                    className={`flex h-8 w-8 items-center justify-center rounded-full border border-[var(--color-border-hairline)] bg-[var(--color-ivory-50)] text-[var(--color-text-secondary)] transition-transform duration-200 ${
                      openSections.pso ? 'rotate-180 bg-[var(--color-plum-50)] text-[var(--color-plum-800)]' : ''
                    }`}
                  >
                    <ChevronDown className="h-4 w-4" aria-hidden="true" />
                  </div>
                </div>
              </button>

              <AnimatePresence initial={false}>
                {openSections.pso && (
                  <motion.div
                    id="accordion-pso-content"
                    initial={prefersReducedMotion ? undefined : { height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={prefersReducedMotion ? undefined : { height: 0, opacity: 0 }}
                    transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
                    className="overflow-hidden"
                  >
                    <div className="border-t border-[var(--color-border-hairline)] bg-[var(--color-plum-50)]/30 p-6 sm:p-7">
                      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                        {PROGRAM_SPECIFIC_OUTCOMES.map((item) => (
                          <div
                            key={item.code}
                            className="flex flex-col justify-between rounded-[var(--radius-lg)] border border-[var(--color-plum-400)]/30 bg-white p-5 shadow-2xs"
                          >
                            <div>
                              <span className="inline-block rounded-md bg-[var(--color-plum-50)] px-2.5 py-0.5 font-mono text-xs font-bold text-[var(--color-plum-800)]">
                                {item.code}
                              </span>
                              <h4
                                className="mt-2 text-base font-bold text-[var(--color-text-primary)]"
                                style={{ fontFamily: 'var(--font-display)' }}
                              >
                                {item.title}
                              </h4>
                              <p className="mt-2 text-xs leading-relaxed text-[var(--color-text-secondary)]">
                                {item.description}
                              </p>
                            </div>
                            <span className="mt-4 text-[11px] font-semibold text-[var(--color-plum-700)]">
                              SDMCET ISE Graduate Competency
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
};
