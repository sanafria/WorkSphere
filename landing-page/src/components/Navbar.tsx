import React, { useEffect, useState } from 'react';
import { Menu, X, LogIn } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { DEPARTMENT_INFO } from '../data/departmentData';

export interface NavItem {
  id: string;
  label: string;
}

export const NAV_ITEMS: NavItem[] = [
  { id: 'home', label: 'Home' },
  { id: 'about', label: 'About' },
  { id: 'vision-mission', label: 'Vision & Mission' },
  { id: 'academics', label: 'Academics' },
  { id: 'laboratories', label: 'Laboratories' },
  { id: 'faculty', label: 'Faculty' },
  { id: 'resources', label: 'Resources' },
  { id: 'contact', label: 'Contact' },
];

interface NavbarProps {
  activeSection: string;
  onNavigateSection: (sectionId: string) => void;
  onNavigateLogin: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  activeSection,
  onNavigateSection,
  onNavigateLogin,
}) => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const prefersReducedMotion = useReducedMotion();

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 12);
    };
    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && mobileOpen) {
        setMobileOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [mobileOpen]);

  const handleLinkClick = (
    event: React.MouseEvent<HTMLAnchorElement>,
    sectionId: string
  ) => {
    event.preventDefault();
    setMobileOpen(false);
    onNavigateSection(sectionId);
  };

  return (
    <header
      className={`sticky top-0 z-40 w-full transition-shadow duration-200 border-b border-[var(--color-border-hairline)] bg-[var(--color-ivory-50)]/95 backdrop-blur-md ${
        isScrolled ? 'shadow-[var(--shadow-sm)]' : ''
      }`}
    >
      <div className="mx-auto flex h-16 max-w-[1280px] items-center justify-between gap-6 px-4 sm:px-6 lg:px-8">
        {/* Brand Zone: University Crest + Single-line Title */}
        <a
          href="#home"
          onClick={(e) => handleLinkClick(e, 'home')}
          className="flex items-center gap-3 whitespace-nowrap shrink-0 rounded-md py-1 focus-visible:outline-2"
        >
          <img
            src={DEPARTMENT_INFO.logoPath}
            alt={DEPARTMENT_INFO.logoAlt}
            referrerPolicy="no-referrer"
            className="h-9 w-9 rounded-md object-contain shrink-0"
          />
          <span
            className="text-base sm:text-lg font-bold tracking-tight text-[var(--color-sage-800)] whitespace-nowrap"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            {DEPARTMENT_INFO.shortName}
          </span>
        </a>

        {/* Desktop Navigation Links */}
        <nav
          aria-label="Primary department navigation"
          className="hidden lg:flex items-center gap-4 xl:gap-6"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeSection === item.id;
            return (
              <a
                key={item.id}
                href={`#${item.id}`}
                onClick={(e) => handleLinkClick(e, item.id)}
                aria-current={isActive ? 'location' : undefined}
                className={`relative py-2 text-[13px] xl:text-sm font-medium whitespace-nowrap shrink-0 transition-colors duration-150 ${
                  isActive
                    ? 'text-[var(--color-ocean-800)] font-semibold'
                    : 'text-[var(--color-text-secondary)] hover:text-[var(--color-sage-800)]'
                }`}
              >
                {item.label}
                <span
                  aria-hidden="true"
                  className={`absolute inset-x-0 bottom-0 h-0.5 rounded-full bg-[var(--color-ocean-700)] transition-transform duration-200 origin-left ${
                    isActive ? 'scale-x-100' : 'scale-x-0'
                  }`}
                />
              </a>
            );
          })}
        </nav>

        {/* Primary Action: Login + Mobile Hamburger */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onNavigateLogin}
            className="hidden sm:inline-flex items-center gap-2 rounded-[var(--radius-md)] bg-[var(--color-sage-700)] px-4 py-2 text-sm font-semibold text-white whitespace-nowrap shrink-0 transition-colors duration-150 hover:bg-[var(--color-sage-800)] cursor-pointer"
          >
            <LogIn className="h-4 w-4" aria-hidden="true" />
            <span>Login</span>
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-expanded={mobileOpen}
            aria-controls="mobile-navigation-drawer"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="inline-flex h-10 w-10 items-center justify-center rounded-[var(--radius-md)] border border-[var(--color-border-hairline)] text-[var(--color-text-primary)] transition-colors hover:bg-[var(--color-sand-100)] lg:hidden cursor-pointer"
          >
            {mobileOpen ? (
              <X className="h-5 w-5" aria-hidden="true" />
            ) : (
              <Menu className="h-5 w-5" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            id="mobile-navigation-drawer"
            initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -8 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="border-t border-[var(--color-border-hairline)] bg-[var(--color-ivory-50)] px-4 pb-5 pt-3 shadow-[var(--shadow-md)] lg:hidden"
          >
            <nav aria-label="Mobile department navigation" className="flex flex-col gap-1">
              {NAV_ITEMS.map((item) => {
                const isActive = activeSection === item.id;
                return (
                  <a
                    key={item.id}
                    href={`#${item.id}`}
                    onClick={(e) => handleLinkClick(e, item.id)}
                    aria-current={isActive ? 'location' : undefined}
                    className={`flex min-h-[44px] items-center justify-between rounded-[var(--radius-md)] px-3 text-sm font-medium transition-colors ${
                      isActive
                        ? 'bg-[var(--color-ocean-50)] text-[var(--color-ocean-800)] font-semibold'
                        : 'text-[var(--color-text-secondary)] hover:bg-[var(--color-sand-100)] hover:text-[var(--color-text-primary)]'
                    }`}
                  >
                    <span>{item.label}</span>
                    {isActive && (
                      <span className="text-xs font-medium text-[var(--color-ocean-700)]">
                        Current
                      </span>
                    )}
                  </a>
                );
              })}
              <div className="mt-3 border-t border-[var(--color-border-hairline)] pt-3">
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    onNavigateLogin();
                  }}
                  className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-[var(--radius-md)] bg-[var(--color-ocean-700)] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[var(--color-ocean-800)] cursor-pointer"
                >
                  <LogIn className="h-4 w-4" aria-hidden="true" />
                  <span>Student / Faculty Login</span>
                </button>
              </div>
            </nav>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
};
