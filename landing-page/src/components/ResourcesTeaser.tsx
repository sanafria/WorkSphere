import React from 'react';
import {
  ArrowRight,
  BookOpen,
  Calendar,
  CalendarClock,
  ExternalLink,
  FileText,
  GraduationCap,
  Sparkles,
} from 'lucide-react';
import { ACADEMIC_YEAR_RESOURCES } from '../data/departmentData';
import { Reveal } from './Reveal';

interface ResourcesTeaserProps {
  onOpenResources: (options?: { year?: 1 | 2 | 3 | 4; category?: 'all' | 'timetables' | 'syllabus' | 'pyq' | 'calendar' }) => void;
}

const YEAR_CARDS: {
  year: 1 | 2 | 3 | 4;
  title: string;
  semesters: string;
  badge: string;
  highlights: string[];
}[] = [
  {
    year: 1,
    title: '1st Year B.E.',
    semesters: 'Sem 1 & 2',
    badge: 'Basic Sciences',
    highlights: ['Mathematics for Computing', 'C Programming Foundations', 'Physics & Basic Electronics'],
  },
  {
    year: 2,
    title: '2nd Year B.E.',
    semesters: 'Sem 3 & 4',
    badge: 'Core Fundamentals',
    highlights: ['Data Structures & Java OOP', 'Operating Systems & DAA', 'Computer Architecture & Analog Design'],
  },
  {
    year: 3,
    title: '3rd Year B.E.',
    semesters: 'Sem 5 & 6',
    badge: 'Advanced ISE',
    highlights: ['Automata & Compiler Design', 'Computer Networks & DBMS', 'Machine Learning & Cloud Computing'],
  },
  {
    year: 4,
    title: '4th Year B.E.',
    semesters: 'Sem 7 & 8',
    badge: 'Capstone & AI',
    highlights: ['Artificial Intelligence & Deep Learning', 'Big Data & IoT Systems', 'Capstone Project & Defense'],
  },
];

export const ResourcesTeaser: React.FC<ResourcesTeaserProps> = ({
  onOpenResources,
}) => {
  return (
    <section
      id="resources"
      aria-labelledby="resources-teaser-heading"
      className="relative bg-[var(--color-bg-ocean)]/80 py-[var(--section-padding-y)] overflow-hidden"
    >
      {/* Background ambient spotlight */}
      <div
        className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 h-96 w-full max-w-5xl rounded-full bg-[var(--color-ocean-400)]/12 blur-3xl pointer-events-none"
        aria-hidden="true"
      />

      <div className="relative mx-auto max-w-[var(--container-max-width)] px-4 sm:px-6 lg:px-8">
        <Reveal>
          <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-6">
            <div className="max-w-2xl">
              <div className="inline-flex items-center gap-2 rounded-full border border-[var(--color-ocean-400)]/40 bg-white/80 px-3.5 py-1 text-xs font-semibold text-[var(--color-ocean-800)] backdrop-blur-xs">
                <Sparkles className="h-3.5 w-3.5 text-[var(--color-ocean-600)]" aria-hidden="true" />
                <span>Dedicated Academic Repository</span>
              </div>
              <h2
                id="resources-teaser-heading"
                className="mt-3 text-3xl sm:text-4xl font-bold tracking-tight text-[var(--color-text-primary)]"
                style={{ textWrap: 'balance' }}
              >
                Department Academic Resources
              </h2>
              <p className="mt-2 text-base leading-relaxed text-[var(--color-text-secondary)]">
                Access official autonomous curriculum schemes, class &amp; laboratory timetables, and Previous Year Question Papers (PYQ Vault) with solution keys.
              </p>
            </div>

            {/* Main Action to Open Dedicated Page */}
            <div className="shrink-0">
              <button
                type="button"
                onClick={() => onOpenResources({ year: 3, category: 'all' })}
                className="inline-flex items-center gap-2.5 rounded-[var(--radius-md)] bg-[var(--color-accent-primary)] px-6 py-3 text-sm font-semibold text-white shadow-xs transition-all duration-150 hover:bg-[var(--color-accent-primary-hover)] hover:-translate-y-0.5 cursor-pointer"
              >
                <span>Open Full Resources Portal</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </Reveal>

        {/* 4 Quick Academic Year Cards */}
        <div className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {YEAR_CARDS.map((card, idx) => (
            <Reveal key={card.year} delay={idx * 0.04}>
              <div
                onClick={() => onOpenResources({ year: card.year, category: 'all' })}
                className="group flex h-full flex-col justify-between rounded-[var(--radius-xl)] border border-[var(--color-border-hairline)] bg-white p-5 shadow-xs transition-all duration-200 hover:-translate-y-1 hover:border-[var(--color-accent-primary-border)] hover:shadow-[var(--shadow-md)] cursor-pointer"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="rounded-full bg-[var(--color-ocean-50)] px-2.5 py-0.5 text-[11px] font-bold text-[var(--color-ocean-800)] border border-[var(--color-ocean-400)]/30">
                      {card.badge}
                    </span>
                    <span className="font-mono text-xs text-[var(--color-text-muted)]">
                      {card.semesters}
                    </span>
                  </div>

                  <h3
                    className="mt-3 text-xl font-bold text-[var(--color-text-primary)] group-hover:text-[var(--color-accent-primary)] transition-colors"
                    style={{ fontFamily: 'var(--font-display)' }}
                  >
                    {card.title}
                  </h3>

                  <ul className="mt-3 space-y-1.5 text-xs text-[var(--color-text-secondary)]">
                    {card.highlights.map((h, i) => (
                      <li key={i} className="flex items-center gap-1.5 truncate">
                        <span className="h-1 w-1 rounded-full bg-[var(--color-ocean-600)] shrink-0" />
                        <span className="truncate">{h}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-5 flex items-center justify-between border-t border-[var(--color-border-hairline)] pt-3 text-xs font-semibold text-[var(--color-accent-primary)]">
                  <span>View Year Resources</span>
                  <ArrowRight className="h-3.5 w-3.5 group-hover:translate-x-1 transition-transform" aria-hidden="true" />
                </div>
              </div>
            </Reveal>
          ))}
        </div>

        {/* Quick Resource Category Jump Links */}
        <div className="mt-8 rounded-[var(--radius-lg)] border border-[var(--color-border-hairline)] bg-white/70 p-4 backdrop-blur-xs flex flex-wrap items-center justify-between gap-4">
          <span className="text-xs font-bold uppercase tracking-wider text-[var(--color-ocean-800)]">
            Direct Vault Sections:
          </span>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => onOpenResources({ category: 'pyq' })}
              className="inline-flex items-center gap-1.5 rounded-md border border-[var(--color-border-hairline)] bg-white px-3 py-1.5 text-xs font-semibold text-[var(--color-text-primary)] hover:bg-[var(--color-plum-50)] hover:text-[var(--color-plum-800)] transition-colors cursor-pointer"
            >
              <FileText className="h-3.5 w-3.5 text-[var(--color-plum-800)]" aria-hidden="true" />
              <span>Question Papers (PYQ)</span>
            </button>
            <button
              type="button"
              onClick={() => onOpenResources({ category: 'timetables' })}
              className="inline-flex items-center gap-1.5 rounded-md border border-[var(--color-border-hairline)] bg-white px-3 py-1.5 text-xs font-semibold text-[var(--color-text-primary)] hover:bg-[var(--color-ocean-50)] hover:text-[var(--color-ocean-800)] transition-colors cursor-pointer"
            >
              <CalendarClock className="h-3.5 w-3.5 text-[var(--color-ocean-700)]" aria-hidden="true" />
              <span>Class Timetables</span>
            </button>
            <button
              type="button"
              onClick={() => onOpenResources({ category: 'syllabus' })}
              className="inline-flex items-center gap-1.5 rounded-md border border-[var(--color-border-hairline)] bg-white px-3 py-1.5 text-xs font-semibold text-[var(--color-text-primary)] hover:bg-[var(--color-sage-50)] hover:text-[var(--color-sage-800)] transition-colors cursor-pointer"
            >
              <BookOpen className="h-3.5 w-3.5 text-[var(--color-sage-700)]" aria-hidden="true" />
              <span>Syllabus Schemes</span>
            </button>
            <button
              type="button"
              onClick={() => onOpenResources({ category: 'calendar' })}
              className="inline-flex items-center gap-1.5 rounded-md border border-[var(--color-border-hairline)] bg-white px-3 py-1.5 text-xs font-semibold text-[var(--color-text-primary)] hover:bg-[var(--color-sand-100)] hover:text-[var(--color-sand-700)] transition-colors cursor-pointer"
            >
              <Calendar className="h-3.5 w-3.5 text-[var(--color-sand-700)]" aria-hidden="true" />
              <span>Academic Calendar</span>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};
