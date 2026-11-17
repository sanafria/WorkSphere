import React from 'react';
import { ExternalLink, LogIn, MapPin, Phone } from 'lucide-react';
import { DEPARTMENT_INFO } from '../data/departmentData';
import { NAV_ITEMS } from './Navbar';

interface FooterProps {
  onNavigateSection: (sectionId: string) => void;
  onOpenResources?: () => void;
}

export const Footer: React.FC<FooterProps> = ({
  onNavigateSection,
  onOpenResources,
}) => {
  return (
    <footer className="border-t-2 border-[var(--color-accent-primary)] bg-[var(--color-footer-bg)] text-[var(--color-ivory-100)]">
      <div className="mx-auto max-w-[var(--container-max-width)] px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-12">
          {/* Brand & Institution Info Column */}
          <div className="md:col-span-5">
            <div className="flex items-center gap-3">
              <img
                src={DEPARTMENT_INFO.logoPath}
                alt={DEPARTMENT_INFO.logoAlt}
                referrerPolicy="no-referrer"
                className="h-10 w-10 rounded-md object-contain bg-white/10 p-1"
              />
              <div>
                <p
                  className="text-base font-bold text-white leading-tight"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  {DEPARTMENT_INFO.departmentName}
                </p>
                <p className="text-xs text-[var(--color-sand-200)] mt-0.5">
                  {DEPARTMENT_INFO.institutionName}
                </p>
              </div>
            </div>

            <p className="mt-4 max-w-sm text-sm leading-relaxed text-[var(--color-sand-200)]/85">
              Established in {DEPARTMENT_INFO.established}. Recognized as a VTU Research Centre and accredited by the National Board of Accreditation (NBA).
            </p>

            <div className="mt-5 space-y-2 text-xs text-[var(--color-sand-100)]">
              <div className="flex items-center gap-2">
                <MapPin className="h-4 w-4 text-[var(--color-sage-400)] shrink-0" aria-hidden="true" />
                <span>Dhavalagiri, Dharwad &bull; Karnataka 580002</span>
              </div>
              <div className="flex items-center gap-2">
                <Phone className="h-4 w-4 text-[var(--color-sage-400)] shrink-0" aria-hidden="true" />
                <span>Department Desk: </span>
                <a
                  href={`tel:+91${DEPARTMENT_INFO.phone}`}
                  className="font-mono-tabular font-semibold text-white hover:text-[var(--color-sage-400)] transition-colors"
                >
                  {DEPARTMENT_INFO.phone}
                </a>
              </div>
            </div>
          </div>

          {/* Quick Department Section Links */}
          <div className="md:col-span-3">
            <h3 className="text-xs font-semibold uppercase tracking-widest text-[var(--color-ocean-400)]">
              Department Navigation
            </h3>
            <ul className="mt-4 space-y-2 text-sm">
              {NAV_ITEMS.map((item) => (
                <li key={item.id}>
                  <a
                    href={`#${item.id}`}
                    onClick={(e) => {
                      e.preventDefault();
                      onNavigateSection(item.id);
                    }}
                    className="text-[var(--color-ivory-100)] transition-colors hover:text-white"
                  >
                    {item.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Academic Portal & Repository Links (Replacing removed syllabus PDFs) */}
          <div className="md:col-span-4">
            <h3 className="text-xs font-semibold uppercase tracking-widest text-[var(--color-ocean-400)]">
              WorkSphere Portal &amp; Resources
            </h3>
            <p className="mt-3 text-xs leading-relaxed text-[var(--color-sand-200)]/80">
              Access timetables, syllabus schemes, previous question papers, and internal assessment schedules in the Resources section.
            </p>

            <div className="mt-4 space-y-2.5">
              <button
                type="button"
                onClick={() => {
                  if (onOpenResources) {
                    onOpenResources();
                  } else {
                    onNavigateSection('resources');
                  }
                }}
                className="inline-flex items-center gap-2 rounded-[var(--radius-md)] border border-white/20 bg-white/10 px-4 py-2 text-xs font-semibold text-white hover:bg-white/20 transition-colors w-full sm:w-auto cursor-pointer"
              >
                <span>Open Full Resources Portal</span>
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </button>

              <div className="pt-2">
                <a
                  href="/client/login.html"
                  className="inline-flex items-center gap-2 rounded-[var(--radius-md)] bg-[var(--color-accent-primary)] px-4 py-2 text-xs font-semibold text-white hover:bg-[var(--color-accent-primary-hover)] transition-colors w-full sm:w-auto"
                >
                  <LogIn className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Sign In to WorkSphere Portal</span>
                </a>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-12 flex flex-col gap-3 border-t border-white/15 pt-7 text-xs text-[var(--color-sand-200)]/80 sm:flex-row sm:items-center sm:justify-between">
          <p>
            &copy; {new Date().getFullYear()} {DEPARTMENT_INFO.departmentName},{' '}
            {DEPARTMENT_INFO.institutionName}.
          </p>
          <p>Autonomous Institution &bull; Affiliated to VTU Belagavi &bull; NBA Accredited</p>
        </div>
      </div>
    </footer>
  );
};
