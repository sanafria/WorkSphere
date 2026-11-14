import React, { useRef, useState } from 'react';
import { ChevronDown, X } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { PROGRAM_OUTCOMES } from '../data/departmentData';

interface ProgramOutcomesProps {
  isOpen: boolean;
  onClose: () => void;
}

export const ProgramOutcomes: React.FC<ProgramOutcomesProps> = ({ isOpen, onClose }) => {
  const [openCodes, setOpenCodes] = useState<Record<string, boolean>>({
    PO1: true,
  });
  const buttonRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const prefersReducedMotion = useReducedMotion();

  const allExpanded = PROGRAM_OUTCOMES.every((po) => Boolean(openCodes[po.code]));

  const toggleItem = (code: string) => {
    setOpenCodes((prev) => ({
      ...prev,
      [code]: !prev[code],
    }));
  };

  const toggleAll = () => {
    if (allExpanded) {
      setOpenCodes({});
    } else {
      const next: Record<string, boolean> = {};
      PROGRAM_OUTCOMES.forEach((po) => {
        next[po.code] = true;
      });
      setOpenCodes(next);
    }
  };

  const handleKeyDown = (
    event: React.KeyboardEvent<HTMLButtonElement>,
    index: number
  ) => {
    const lastIndex = PROGRAM_OUTCOMES.length - 1;
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      const nextIndex = index === lastIndex ? 0 : index + 1;
      buttonRefs.current[nextIndex]?.focus();
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      const prevIndex = index === 0 ? lastIndex : index - 1;
      buttonRefs.current[prevIndex]?.focus();
    } else if (event.key === 'Home') {
      event.preventDefault();
      buttonRefs.current[0]?.focus();
    } else if (event.key === 'End') {
      event.preventDefault();
      buttonRefs.current[lastIndex]?.focus();
    }
  };

  return (
    <section
      id="program-outcomes"
      aria-labelledby="po-heading"
      hidden={!isOpen}
      className={
        isOpen
          ? 'bg-white py-[var(--section-padding-y)] border-b border-[var(--color-border-hairline)]'
          : undefined
      }
    >
      <AnimatePresence initial={false}>
        {isOpen && (
          <motion.div
            key="program-outcomes-content"
            initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 8 }}
            transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
            className="mx-auto max-w-[var(--container-max-width)] px-4 sm:px-6 lg:px-8"
          >
            <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
              <div className="max-w-2xl">
                <p className="text-xs font-semibold uppercase tracking-widest text-[var(--color-accent-primary)]">
                  Graduate Attributes
                </p>
                <h2
                  id="po-heading"
                  className="mt-2 text-3xl sm:text-4xl font-bold tracking-tight text-[var(--color-text-primary)]"
                  style={{ textWrap: 'balance' }}
                >
                  Program Outcomes (PO1–PO12)
                </h2>
                <p className="mt-3 text-base leading-relaxed text-[var(--color-text-secondary)]">
                  Standard engineering graduate attributes defining the knowledge,
                  analytical skills, and professional values cultivated across the B.E.
                  curriculum.
                </p>
              </div>

              <div className="flex items-center gap-2.5 self-start sm:self-auto">
                <button
                  type="button"
                  onClick={toggleAll}
                  className="min-h-[40px] rounded-[var(--radius-md)] border border-[var(--color-border-strong)] bg-[var(--color-ivory-50)] px-4 py-2 text-xs font-semibold text-[var(--color-text-primary)] whitespace-nowrap transition-colors hover:bg-[var(--color-sand-100)] cursor-pointer"
                >
                  {allExpanded ? 'Collapse All' : 'Expand All'}
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close Program Outcomes"
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-[var(--radius-md)] border border-[var(--color-border-strong)] bg-white px-3.5 py-2 text-xs font-semibold text-[var(--color-text-primary)] whitespace-nowrap transition-colors hover:bg-[var(--color-sand-100)] cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Close</span>
                </button>
              </div>
            </div>

        <div className="mt-10 grid grid-cols-1 gap-3 md:grid-cols-2">
          {PROGRAM_OUTCOMES.map((item, index) => {
            const isOpen = Boolean(openCodes[item.code]);
            const panelId = `po-panel-${item.code}`;
            const buttonId = `po-button-${item.code}`;

            return (
              <div
                key={item.code}
                className="rounded-[var(--radius-lg)] border border-[var(--color-border-hairline)] bg-[var(--color-ivory-50)] transition-colors"
              >
                <h3 className="m-0 font-sans">
                  <button
                    ref={(el) => {
                      buttonRefs.current[index] = el;
                    }}
                    id={buttonId}
                    type="button"
                    aria-expanded={isOpen}
                    aria-controls={panelId}
                    onClick={() => toggleItem(item.code)}
                    onKeyDown={(e) => handleKeyDown(e, index)}
                    className="flex min-h-[58px] w-full items-center justify-between gap-4 px-5 py-4 text-left cursor-pointer"
                  >
                    <div className="flex items-baseline gap-3">
                      <span className="font-mono-tabular text-xs font-semibold text-[var(--color-sage-700)] shrink-0">
                        {item.code}
                      </span>
                      <span className="text-sm sm:text-base font-semibold text-[var(--color-text-primary)]">
                        {item.title}
                      </span>
                    </div>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 text-[var(--color-text-muted)] transition-transform duration-200 ${
                        isOpen ? 'rotate-180 text-[var(--color-accent-primary)]' : ''
                      }`}
                      aria-hidden="true"
                    />
                  </button>
                </h3>

                <div
                  id={panelId}
                  role="region"
                  aria-labelledby={buttonId}
                  hidden={!isOpen}
                  className="border-t border-[var(--color-border-hairline)] bg-white px-5 py-4 rounded-b-[var(--radius-lg)]"
                >
                  <p className="text-sm leading-relaxed text-[var(--color-text-secondary)]">
                    {item.description}
                  </p>
                </div>
              </div>
            );
          })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
};
