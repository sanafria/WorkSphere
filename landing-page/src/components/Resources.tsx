import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  CalendarClock,
  Compass,
  ExternalLink,
  FileText,
  Layers,
  Target,
  X,
} from 'lucide-react';
import {
  DEPARTMENT_RESOURCES,
  DepartmentResource,
  EDITABLE_DOCUMENT_LINKS,
  SYLLABUS_LINKS,
} from '../data/departmentData';
import { Reveal } from './Reveal';

const RESOURCE_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  'res-vision-mission': Compass,
  'res-peo': Target,
  'res-po': Layers,
  'res-pso': BookOpen,
  'res-syllabus': FileText,
  'res-timetable': CalendarClock,
  'res-infrastructure': Layers,
};

const ICON_TONES = [
  'bg-[var(--color-ocean-50)] text-[var(--color-ocean-700)]',
  'bg-[var(--color-sage-50)] text-[var(--color-sage-700)]',
  'bg-[var(--color-sand-100)] text-[var(--color-sand-700)]',
  'bg-[var(--color-plum-50)] text-[var(--color-plum-700)]',
];

interface ResourcesProps {
  onNavigateSection: (sectionId: string) => void;
}

export const Resources: React.FC<ResourcesProps> = ({ onNavigateSection }) => {
  const [modalResource, setModalResource] = useState<DepartmentResource | null>(null);

  useEffect(() => {
    if (!modalResource) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setModalResource(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [modalResource]);

  const handleResourceClick = (resource: DepartmentResource) => {
    if ((resource.actionType === 'scroll' || resource.actionType === 'syllabus') && resource.target) {
      const cleanId = resource.target.replace(/^#/, '');
      onNavigateSection(cleanId);
      return;
    }
    setModalResource(resource);
  };

  return (
    <section
      id="resources"
      aria-labelledby="resources-heading"
      className="bg-[var(--color-ivory-100)]/65 py-[var(--section-padding-y)] border-b border-[var(--color-border-hairline)]"
    >
      <div className="mx-auto max-w-[var(--container-max-width)] px-4 sm:px-6 lg:px-8">
        <Reveal>
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-widest text-[var(--color-sage-700)]">
              Academic Documents &amp; Downloads
            </p>
            <h2
              id="resources-heading"
              className="mt-2 text-3xl sm:text-4xl font-bold tracking-tight text-[var(--color-text-primary)]"
              style={{ textWrap: 'balance' }}
            >
              Department Resources
            </h2>
            <p className="mt-3 text-base leading-relaxed text-[var(--color-text-secondary)]">
              Access official curriculum syllabi, educational frameworks, and editable
              department documentation links.
            </p>
          </div>
        </Reveal>

        {/* Core Resource Directory */}
        <div className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {DEPARTMENT_RESOURCES.map((resource, index) => {
            const Icon = RESOURCE_ICONS[resource.id] ?? FileText;
            const iconTone = ICON_TONES[index % ICON_TONES.length];
            return (
              <Reveal key={resource.id} delay={index * 0.04}>
                <button
                  type="button"
                  onClick={() => handleResourceClick(resource)}
                  className="group flex h-full w-full flex-col justify-between rounded-[var(--radius-lg)] border border-[var(--color-border-hairline)] bg-white p-5 text-left transition-all duration-150 hover:-translate-y-0.5 hover:border-[var(--color-ocean-700)]/55 hover:shadow-[var(--shadow-md)] cursor-pointer"
                >
                  <div>
                    <div
                      className={`inline-flex h-10 w-10 items-center justify-center rounded-[var(--radius-md)] ${iconTone}`}
                    >
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <h3
                      className="mt-4 text-lg font-bold text-[var(--color-text-primary)]"
                      style={{ fontFamily: 'var(--font-display)' }}
                    >
                      {resource.title}
                    </h3>
                    <p className="mt-2 text-xs leading-relaxed text-[var(--color-text-secondary)]">
                      {resource.description}
                    </p>
                  </div>
                  <div className="mt-5 flex items-center gap-1.5 text-xs font-semibold text-[var(--color-ocean-800)]">
                    <span>
                      {resource.actionType === 'placeholder' ? 'View Placeholder Note' : 'Open Section'}
                    </span>
                    <ArrowRight
                      className="h-3.5 w-3.5 transition-transform duration-150 group-hover:translate-x-0.5"
                      aria-hidden="true"
                    />
                  </div>
                </button>
              </Reveal>
            );
          })}
        </div>

        {/* Official 2026–27 Syllabus Documents + Editable Timetable & Infrastructure Links */}
        <div
          id="syllabus-documents"
          className="mt-12 grid grid-cols-1 gap-8 lg:grid-cols-12"
        >
          <Reveal className="lg:col-span-7">
            <div className="h-full rounded-[var(--radius-xl)] border border-[var(--color-border-hairline)] bg-white p-6 sm:p-8">
              <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[var(--color-border-hairline)] pb-4">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-widest text-[var(--color-sage-700)]">
                    Official Curriculum PDFs
                  </p>
                  <h3
                    className="mt-1 text-2xl font-bold text-[var(--color-text-primary)]"
                    style={{ fontFamily: 'var(--font-display)' }}
                  >
                    UG Syllabus 2026–27
                  </h3>
                </div>
                <span className="font-mono-tabular text-xs text-[var(--color-text-muted)]">
                  B.E. Information Science &amp; Engineering
                </span>
              </div>

              <ul className="mt-4 divide-y divide-[var(--color-border-hairline)]">
                {SYLLABUS_LINKS.map((item) => (
                  <li key={item.id}>
                    <a
                      href={item.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="group flex min-h-[56px] items-center justify-between gap-4 py-3 text-sm transition-colors hover:text-[var(--color-ocean-800)]"
                    >
                      <div>
                        <p className="font-semibold text-[var(--color-text-primary)] group-hover:text-[var(--color-ocean-800)]">
                          {item.title} ({item.academicYear})
                        </p>
                        <p className="mt-0.5 text-xs text-[var(--color-text-muted)]">
                          Official SDM CET PDF Document
                        </p>
                      </div>
                      <span className="inline-flex items-center gap-1.5 rounded-[var(--radius-md)] border border-[var(--color-ocean-700)]/30 bg-[var(--color-ocean-50)] px-3 py-1.5 text-xs font-semibold text-[var(--color-ocean-800)] whitespace-nowrap shrink-0 group-hover:bg-[var(--color-ocean-700)] group-hover:text-white transition-colors">
                        <span>Download PDF</span>
                        <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                      </span>
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          </Reveal>

          <Reveal delay={0.08} className="lg:col-span-5">
            <div className="h-full rounded-[var(--radius-xl)] border border-[var(--color-border-hairline)] bg-white p-6 sm:p-8">
              <p className="text-xs font-semibold uppercase tracking-widest text-[var(--color-ocean-700)]">
                Editable Document Slots
              </p>
              <h3
                className="mt-1 text-2xl font-bold text-[var(--color-text-primary)]"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                Timetable &amp; Infrastructure
              </h3>
              <p className="mt-2 text-sm text-[var(--color-text-secondary)]">
                Update these links in <code className="font-mono text-xs">src/data/departmentData.ts</code> when
                new semester files are published.
              </p>

              <ul className="mt-5 divide-y divide-[var(--color-border-hairline)]">
                {EDITABLE_DOCUMENT_LINKS.map((doc) => (
                  <li key={doc.id} className="py-3.5">
                    {doc.url ? (
                      <a
                        href={doc.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center justify-between gap-3 text-sm font-semibold text-[var(--color-ocean-800)] hover:underline"
                      >
                        <span>{doc.label}</span>
                        <ExternalLink className="h-4 w-4 shrink-0" aria-hidden="true" />
                      </a>
                    ) : (
                      <div className="flex items-center justify-between gap-3">
                        <div>
                          <p className="text-sm font-semibold text-[var(--color-text-primary)]">
                            {doc.label}
                          </p>
                          <p className="mt-0.5 text-xs text-[var(--color-text-muted)]">
                            {doc.status}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            setModalResource({
                              id: doc.id,
                              title: doc.label,
                              description: doc.status,
                              actionType: 'placeholder',
                              note: 'Add the official PDF URL to EDITABLE_DOCUMENT_LINKS in src/data/departmentData.ts to enable direct download.',
                            })
                          }
                          className="rounded-[var(--radius-md)] border border-[var(--color-border-hairline)] px-3 py-1.5 text-xs font-medium text-[var(--color-text-secondary)] whitespace-nowrap shrink-0 hover:bg-[var(--color-sand-50)] cursor-pointer"
                        >
                          Configure
                        </button>
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          </Reveal>
        </div>
      </div>

      {/* Resource Placeholder Information Modal */}
      {modalResource && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="resource-modal-title"
          onClick={() => setModalResource(null)}
        >
          <div
            className="relative w-full max-w-md rounded-[var(--radius-xl)] border border-[var(--color-border-hairline)] bg-white p-6 sm:p-7 shadow-[var(--shadow-lg)]"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setModalResource(null)}
              aria-label="Close resource notice"
              className="absolute right-4 top-4 inline-flex h-9 w-9 items-center justify-center rounded-full border border-[var(--color-border-hairline)] text-[var(--color-text-secondary)] hover:bg-[var(--color-ivory-50)] cursor-pointer"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>

            <p className="text-xs font-semibold uppercase tracking-widest text-[var(--color-ocean-700)]">
              Editable Resource Link
            </p>
            <h3
              id="resource-modal-title"
              className="mt-1.5 text-xl font-bold text-[var(--color-text-primary)]"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              {modalResource.title}
            </h3>
            <p className="mt-3 text-sm leading-relaxed text-[var(--color-text-secondary)]">
              {modalResource.note || modalResource.description}
            </p>
            <div className="mt-6 flex justify-end">
              <button
                type="button"
                onClick={() => setModalResource(null)}
                className="rounded-[var(--radius-md)] bg-[var(--color-ocean-700)] px-5 py-2 text-sm font-semibold text-white hover:bg-[var(--color-ocean-800)] cursor-pointer"
              >
                Got it
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
