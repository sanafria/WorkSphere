import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { LABORATORIES, LaboratoryItem } from '../data/departmentData';
import { Reveal } from './Reveal';

export const Laboratories: React.FC = () => {
  const [selectedLab, setSelectedLab] = useState<LaboratoryItem | null>(null);

  useEffect(() => {
    if (!selectedLab) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setSelectedLab(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedLab]);

  return (
    <section
      id="laboratories"
      aria-labelledby="laboratories-heading"
      className="bg-[var(--color-sand-50)] py-[var(--section-padding-y)] border-b border-[var(--color-border-hairline)]"
    >
      <div className="mx-auto max-w-[var(--container-max-width)] px-4 sm:px-6 lg:px-8">
        <Reveal>
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-widest text-[var(--color-sage-700)]">
              Laboratories &amp; Infrastructure
            </p>
            <h2
              id="laboratories-heading"
              className="mt-2 text-3xl sm:text-4xl font-bold tracking-tight text-[var(--color-text-primary)]"
              style={{ textWrap: 'balance' }}
            >
              Department Computing Laboratories
            </h2>
          </div>
        </Reveal>

        {/* Image-only Gallery Cards */}
        <div className="mt-10 grid grid-cols-1 gap-7 md:grid-cols-2 lg:grid-cols-3">
          {LABORATORIES.map((lab, idx) => (
            <Reveal key={lab.id} delay={idx * 0.06}>
              <article className="group overflow-hidden rounded-[var(--radius-xl)] border border-[var(--color-sand-300)]/70 bg-white shadow-[var(--shadow-sm)] transition-all duration-300 ease-[var(--ease-academic)] hover:-translate-y-1.5 hover:shadow-[var(--shadow-lg)]">
                <button
                  type="button"
                  onClick={() => setSelectedLab(lab)}
                  aria-label={`View ${lab.name} image`}
                  className="block relative aspect-[4/3] w-full overflow-hidden bg-[var(--color-sand-100)] cursor-pointer"
                >
                  <img
                    src={lab.image}
                    alt={lab.alt}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover transition-transform duration-500 ease-[var(--ease-academic)] group-hover:scale-105"
                  />
                </button>
              </article>
            </Reveal>
          ))}
        </div>
      </div>

      {/* Clean Lightbox Modal when a lab image is clicked */}
      {selectedLab && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-label={selectedLab.alt}
          onClick={() => setSelectedLab(null)}
        >
          <div
            className="relative w-full max-w-3xl overflow-hidden rounded-[var(--radius-xl)] border border-[var(--color-sand-200)] bg-white shadow-[var(--shadow-lg)]"
            onClick={(e) => e.stopPropagation()}
          >
            <img
              src={selectedLab.image}
              alt={selectedLab.alt}
              referrerPolicy="no-referrer"
              className="max-h-[82vh] w-full object-contain bg-[var(--color-ivory-50)]"
            />
            <button
              type="button"
              onClick={() => setSelectedLab(null)}
              aria-label="Close laboratory image"
              className="absolute right-4 top-4 inline-flex h-10 w-10 items-center justify-center rounded-full bg-[var(--color-ocean-800)]/90 text-white transition-colors hover:bg-[var(--color-ocean-900)] cursor-pointer"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}
    </section>
  );
};
