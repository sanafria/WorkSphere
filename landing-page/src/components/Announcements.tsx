import React, { useMemo, useState } from 'react';
import { Bell, Info } from 'lucide-react';
import { ANNOUNCEMENTS, AnnouncementCategory } from '../data/departmentData';
import { Reveal } from './Reveal';

type CategoryFilter = 'All' | AnnouncementCategory;

const CATEGORIES: CategoryFilter[] = [
  'All',
  'Department announcements',
  'Academic timetable updates',
  'Syllabus updates',
  'Workshops and technical events',
  'Student activities',
];

export const Announcements: React.FC = () => {
  const [selectedCategory, setSelectedCategory] = useState<CategoryFilter>('All');

  const filteredItems = useMemo(() => {
    if (selectedCategory === 'All') return ANNOUNCEMENTS;
    return ANNOUNCEMENTS.filter((item) => item.category === selectedCategory);
  }, [selectedCategory]);

  return (
    <section
      id="announcements"
      aria-labelledby="announcements-heading"
      className="bg-[var(--color-sage-50)]/85 py-[var(--section-padding-y)] border-b border-[var(--color-border-hairline)]"
    >
      <div className="mx-auto max-w-[var(--container-max-width)] px-4 sm:px-6 lg:px-8">
        <Reveal>
          <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-widest text-[var(--color-sage-800)]">
                Department Notice Board
              </p>
              <h2
                id="announcements-heading"
                className="mt-2 text-3xl sm:text-4xl font-bold tracking-tight text-[var(--color-text-primary)]"
                style={{ textWrap: 'balance' }}
              >
                Announcements &amp; Academic Updates
              </h2>
              <p className="mt-3 text-base leading-relaxed text-[var(--color-text-secondary)]">
                Structured notice board template for department circulars, schedules,
                syllabus notices, workshops, and student activities.
              </p>
            </div>

            <div className="inline-flex items-center gap-2 rounded-[var(--radius-md)] border border-[var(--color-border-hairline)] bg-white px-3.5 py-2 text-xs text-[var(--color-text-secondary)]">
              <Info className="h-4 w-4 text-[var(--color-ocean-700)] shrink-0" aria-hidden="true" />
              <span>Sample placeholders — edit in departmentData.ts before publishing</span>
            </div>
          </div>
        </Reveal>

        {/* Category Filter Tabs */}
        <div
          role="group"
          aria-label="Filter announcements by category"
          className="mt-8 flex flex-wrap gap-2"
        >
          {CATEGORIES.map((category) => {
            const isActive = selectedCategory === category;
            return (
              <button
                key={category}
                type="button"
                onClick={() => setSelectedCategory(category)}
                aria-pressed={isActive}
                className={`min-h-[38px] rounded-[var(--radius-md)] border px-3.5 py-1.5 text-xs sm:text-sm font-medium whitespace-nowrap transition-colors cursor-pointer ${
                  isActive
                    ? 'border-[var(--color-accent-primary)] bg-[var(--color-accent-primary)] text-white'
                    : 'border-[var(--color-border-hairline)] bg-white text-[var(--color-text-secondary)] hover:border-[var(--color-accent-primary-border)] hover:text-[var(--color-text-primary)]'
                }`}
              >
                {category}
              </button>
            );
          })}
        </div>

        {/* Announcements List */}
        {filteredItems.length === 0 ? (
          <div className="mt-8 rounded-[var(--radius-lg)] border border-[var(--color-border-hairline)] bg-white p-10 text-center text-sm text-[var(--color-text-muted)]">
            No announcements available in this category.
          </div>
        ) : (
          <div className="mt-8 divide-y divide-[var(--color-border-hairline)] rounded-[var(--radius-xl)] border border-[var(--color-border-hairline)] bg-white">
            {filteredItems.map((item) => (
              <article
                key={item.id}
                className="flex flex-col gap-3 p-6 sm:flex-row sm:items-start sm:justify-between"
              >
                <div className="flex items-start gap-4">
                  <div className="mt-0.5 hidden sm:flex h-9 w-9 shrink-0 items-center justify-center rounded-[var(--radius-md)] bg-[var(--color-ocean-50)] text-[var(--color-ocean-700)]">
                    <Bell className="h-4 w-4" aria-hidden="true" />
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--color-text-muted)]">
                      <span className="font-semibold text-[var(--color-ocean-800)]">
                        {item.category}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{item.dateLabel}</span>
                      {item.isEditableSample && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-medium text-[var(--color-plum-700)]">
                            Editable Sample Placeholder
                          </span>
                        </>
                      )}
                    </div>
                    <h3
                      className="mt-1.5 text-lg font-bold text-[var(--color-text-primary)]"
                      style={{ fontFamily: 'var(--font-display)' }}
                    >
                      {item.title}
                    </h3>
                    <p className="mt-1.5 max-w-3xl text-sm leading-relaxed text-[var(--color-text-secondary)]">
                      {item.summary}
                    </p>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
};
