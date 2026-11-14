import React from 'react';
import { ExternalLink, Phone } from 'lucide-react';
import { DEPARTMENT_INFO, SYLLABUS_LINKS } from '../data/departmentData';
import { NAV_ITEMS } from './Navbar';

interface FooterProps {
  onNavigateSection: (sectionId: string) => void;
  onNavigateLogin: () => void;
}

export const Footer: React.FC<FooterProps> = ({
  onNavigateSection,
  onNavigateLogin,
}) => {
  return (
    <footer className="bg-[var(--color-plum-950)] text-[var(--color-ivory-100)]">
      <div className="mx-auto max-w-[var(--container-max-width)] px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-12">
          {/* Brand Column */}
          <div className="md:col-span-5">
            <div className="flex items-center gap-3">
              <img
                src={DEPARTMENT_INFO.logoPath}
                alt={DEPARTMENT_INFO.logoAlt}
                referrerPolicy="no-referrer"
                className="h-10 w-10 rounded-md object-contain"
              />
              <div>
                <p
                  className="text-base font-bold text-white"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  {DEPARTMENT_INFO.departmentName}
                </p>
                <p className="text-xs text-[var(--color-sand-200)]">
                  {DEPARTMENT_INFO.institutionName}
                </p>
              </div>
            </div>

            <p className="mt-5 max-w-sm text-sm leading-relaxed text-[var(--color-sand-200)]/85">
              Established in {DEPARTMENT_INFO.established}. Offering the B.E. program in
              Information Science and Engineering, recognized as a VTU Research Centre and
              NBA accredited.
            </p>

            <div className="mt-5 flex items-center gap-2 text-sm text-white">
              <Phone className="h-4 w-4 text-[var(--color-sage-400)]" aria-hidden="true" />
              <span>Phone: </span>
              <a
                href={`tel:+91${DEPARTMENT_INFO.phone}`}
                className="font-mono-tabular font-semibold hover:text-[var(--color-sage-400)]"
              >
                {DEPARTMENT_INFO.phone}
              </a>
            </div>
          </div>

          {/* Quick Section Links */}
          <div className="md:col-span-3">
            <h3 className="text-xs font-semibold uppercase tracking-widest text-[var(--color-ocean-400)]">
              Department Sections
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm">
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
              <li>
                <button
                  type="button"
                  onClick={onNavigateLogin}
                  className="text-[var(--color-ivory-100)] transition-colors hover:text-white cursor-pointer"
                >
                  Portal Login
                </button>
              </li>
            </ul>
          </div>

          {/* Official Syllabus Links */}
          <div className="md:col-span-4">
            <h3 className="text-xs font-semibold uppercase tracking-widest text-[var(--color-ocean-400)]">
              Official UG Syllabus (2026–27)
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              {SYLLABUS_LINKS.map((link) => (
                <li key={link.id}>
                  <a
                    href={link.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-[var(--color-ivory-100)] transition-colors hover:text-white"
                  >
                    <span>
                      {link.title} ({link.academicYear})
                    </span>
                    <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col gap-3 border-t border-white/15 pt-7 text-xs text-[var(--color-sand-200)]/80 sm:flex-row sm:items-center sm:justify-between">
          <p>
            &copy; {new Date().getFullYear()} {DEPARTMENT_INFO.departmentName},{' '}
            {DEPARTMENT_INFO.institutionName}.
          </p>
          <p>Dharwad, Karnataka</p>
        </div>
      </div>
    </footer>
  );
};
