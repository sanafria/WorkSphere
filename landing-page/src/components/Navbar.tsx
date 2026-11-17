import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Calendar,
  CalendarClock,
  ChevronDown,
  ChevronRight,
  FileText,
  GraduationCap,
  LogIn,
  Menu,
  Sparkles,
  X,
} from 'lucide-react';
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

export const ACADEMIC_YEAR_NAV_ITEMS: {
  year: 1 | 2 | 3 | 4;
  title: string;
  subtitle: string;
  badge: string;
}[] = [
  {
    year: 1,
    title: '1st Year B.E.',
    subtitle: 'Sem 1 & 2 — Basic Sciences',
    badge: 'Basic Sciences',
  },
  {
    year: 2,
    title: '2nd Year B.E.',
    subtitle: 'Sem 3 & 4 — Core Fundamentals',
    badge: 'Core Fundamentals',
  },
  {
    year: 3,
    title: '3rd Year B.E.',
    subtitle: 'Sem 5 & 6 — Advanced ISE & Electives',
    badge: 'Advanced ISE',
  },
  {
    year: 4,
    title: '4th Year B.E.',
    subtitle: 'Sem 7 & 8 — Capstone & AI',
    badge: 'Capstone & AI',
  },
];

export const DOCUMENT_TYPE_NAV_ITEMS: {
  category: 'pyq' | 'timetables' | 'syllabus' | 'calendar';
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  subtitle: string;
}[] = [
  {
    category: 'pyq',
    icon: FileText,
    title: 'Previous Question Papers',
    subtitle: 'IA-1, IA-2, IA-3 & SEE with Scheme Keys',
  },
  {
    category: 'timetables',
    icon: CalendarClock,
    title: 'Class & Lab Timetables',
    subtitle: 'Odd & Even Semester Lecture Schedules',
  },
  {
    category: 'syllabus',
    icon: BookOpen,
    title: 'Autonomous & NEP Syllabus Schemes',
    subtitle: 'Course Outcomes (COs) & Bloom’s Taxonomy',
  },
  {
    category: 'calendar',
    icon: Calendar,
    title: 'Academic Calendar of Events',
    subtitle: 'Key Milestones, CIE Windows & Exam Dates',
  },
];

interface NavbarProps {
  activeSection: string;
  onNavigateSection: (sectionId: string) => void;
  onOpenResources: (options?: { year?: 1 | 2 | 3 | 4; category?: 'all' | 'timetables' | 'syllabus' | 'pyq' | 'calendar' }) => void;
  currentView?: 'home' | 'resources';
  hideSignIn?: boolean;
}

export const Navbar: React.FC<NavbarProps> = ({
  activeSection,
  onNavigateSection,
  onOpenResources,
  currentView = 'home',
  hideSignIn = false,
}) => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [mobileResourcesAccordion, setMobileResourcesAccordion] = useState(false);
  const [desktopDropdownOpen, setDesktopDropdownOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);

  const dropdownTimerRef = useRef<number | null>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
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
      if (event.key === 'Escape') {
        setMobileOpen(false);
        setDesktopDropdownOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Close dropdown on click outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setDesktopDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleMouseEnterDropdown = () => {
    if (dropdownTimerRef.current) {
      window.clearTimeout(dropdownTimerRef.current);
      dropdownTimerRef.current = null;
    }
    setDesktopDropdownOpen(true);
  };

  const handleMouseLeaveDropdown = () => {
    dropdownTimerRef.current = window.setTimeout(() => {
      setDesktopDropdownOpen(false);
    }, 180);
  };

  const handleLinkClick = (
    event: React.MouseEvent<HTMLAnchorElement>,
    sectionId: string
  ) => {
    event.preventDefault();
    setMobileOpen(false);
    setDesktopDropdownOpen(false);
    onNavigateSection(sectionId);
  };

  const handleYearSelect = (year: 1 | 2 | 3 | 4) => {
    setDesktopDropdownOpen(false);
    setMobileOpen(false);
    onOpenResources({ year, category: 'all' });
  };

  const handleCategorySelect = (category: 'pyq' | 'timetables' | 'syllabus' | 'calendar') => {
    setDesktopDropdownOpen(false);
    setMobileOpen(false);
    onOpenResources({ category });
  };

  return (
    <header
      className={`sticky top-0 z-40 w-full transition-all duration-200 border-b border-[var(--color-border-hairline)] bg-[var(--color-ivory-50)]/95 backdrop-blur-md ${
        isScrolled ? 'shadow-[var(--shadow-sm)]' : ''
      }`}
    >
      <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between gap-4 px-4 sm:px-6 md:px-8 lg:px-10 xl:px-12">
        {/* Brand Zone: Crest + Department Title */}
        <a
          href="#home"
          onClick={(e) => handleLinkClick(e, 'home')}
          className="flex items-center gap-3 whitespace-nowrap shrink-0 rounded-md py-1 focus-visible:outline-2 focus-visible:outline-[var(--color-accent-primary)]"
        >
          <img
            src={DEPARTMENT_INFO.logoPath}
            alt={DEPARTMENT_INFO.logoAlt}
            referrerPolicy="no-referrer"
            className="h-9 w-9 rounded-md object-contain shrink-0"
          />
          <div className="flex flex-col">
            <span
              className="text-base sm:text-lg font-bold tracking-tight text-[var(--color-sage-800)] whitespace-nowrap leading-tight"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              {DEPARTMENT_INFO.shortName}
            </span>
            <span className="hidden sm:inline-block text-[10px] font-medium text-[var(--color-text-muted)] tracking-wider uppercase">
              Dept. of ISE &bull; SDM CET
            </span>
          </div>
        </a>

        {/* Desktop Navigation Links + Interactive Dropdown */}
        <nav
          aria-label="Primary department navigation"
          className="hidden lg:flex items-center gap-2 xl:gap-4"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeSection === item.id;

            // Interactive Resources Dropdown Menu
            if (item.id === 'resources') {
              return (
                <div
                  key={item.id}
                  ref={dropdownRef}
                  onMouseEnter={handleMouseEnterDropdown}
                  onMouseLeave={handleMouseLeaveDropdown}
                  className="relative"
                >
                  <button
                    type="button"
                    onClick={() => {
                      onOpenResources();
                    }}
                    onContextMenu={(e) => {
                      e.preventDefault();
                      setDesktopDropdownOpen((prev) => !prev);
                    }}
                    aria-expanded={desktopDropdownOpen}
                    aria-haspopup="true"
                    className={`relative inline-flex items-center gap-1.5 py-2 px-2.5 text-[13px] xl:text-sm font-medium whitespace-nowrap shrink-0 transition-colors duration-150 rounded-[var(--radius-md)] cursor-pointer ${
                      isActive || desktopDropdownOpen || currentView === 'resources'
                        ? 'text-[var(--color-accent-primary)] font-semibold bg-[var(--color-sand-100)]/60'
                        : 'text-[var(--color-text-secondary)] hover:text-[var(--color-sage-800)] hover:bg-[var(--color-sand-100)]/40'
                    }`}
                  >
                    <span>{item.label}</span>
                    <ChevronDown
                      className={`h-3.5 w-3.5 transition-transform duration-200 ${
                        desktopDropdownOpen ? 'rotate-180 text-[var(--color-accent-primary)]' : ''
                      }`}
                      aria-hidden="true"
                    />
                    <span
                      aria-hidden="true"
                      className={`absolute inset-x-2 bottom-0 h-0.5 rounded-full bg-[var(--color-accent-primary)] transition-transform duration-200 origin-left ${
                        isActive || currentView === 'resources' ? 'scale-x-100' : 'scale-x-0'
                      }`}
                    />
                  </button>

                  {/* Desktop Dropdown Floating Card with Two Categorized Columns */}
                  <AnimatePresence>
                    {desktopDropdownOpen && (
                      <motion.div
                        initial={prefersReducedMotion ? undefined : { opacity: 0, y: 8, scale: 0.98 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={prefersReducedMotion ? undefined : { opacity: 0, y: 6, scale: 0.98 }}
                        transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                        className="absolute right-0 top-full mt-2 w-[680px] rounded-[var(--radius-xl)] border border-[var(--color-border-hairline)] bg-white p-6 shadow-[var(--shadow-lg)] ring-1 ring-black/5"
                      >
                        {/* Header kicker inside dropdown */}
                        <div className="flex items-center justify-between border-b border-[var(--color-border-hairline)] pb-3">
                          <div className="flex items-center gap-2">
                            <Sparkles className="h-4 w-4 text-[var(--color-accent-primary)]" aria-hidden="true" />
                            <span className="text-xs font-bold uppercase tracking-wider text-[var(--color-ocean-800)]">
                              SDMCET ISE Resource Portal
                            </span>
                          </div>
                          <span className="text-[11px] font-medium text-[var(--color-text-muted)]">
                            Autonomous &amp; NEP 2022
                          </span>
                        </div>

                        {/* Two Categorized Columns */}
                        <div className="mt-4 grid grid-cols-2 gap-6">
                          {/* Column 1: By Academic Year */}
                          <div>
                            <div className="flex items-center gap-2 mb-3">
                              <GraduationCap className="h-4 w-4 text-[var(--color-sage-700)]" aria-hidden="true" />
                              <h4 className="text-xs font-bold uppercase tracking-wider text-[var(--color-sage-800)]">
                                By Academic Year
                              </h4>
                            </div>

                            <ul className="space-y-1.5">
                              {ACADEMIC_YEAR_NAV_ITEMS.map((y) => (
                                <li key={y.year}>
                                  <button
                                    type="button"
                                    onClick={() => handleYearSelect(y.year)}
                                    className="group flex w-full items-start justify-between rounded-[var(--radius-md)] p-2.5 text-left transition-colors hover:bg-[var(--color-sand-50)] cursor-pointer"
                                  >
                                    <div>
                                      <p className="text-xs font-bold text-[var(--color-text-primary)] group-hover:text-[var(--color-accent-primary)]">
                                        {y.title}
                                      </p>
                                      <p className="text-[11px] text-[var(--color-text-muted)] mt-0.5">
                                        {y.subtitle}
                                      </p>
                                    </div>
                                    <ChevronRight
                                      className="h-3.5 w-3.5 mt-0.5 text-[var(--color-text-muted)] group-hover:text-[var(--color-accent-primary)] group-hover:translate-x-0.5 transition-transform"
                                      aria-hidden="true"
                                    />
                                  </button>
                                </li>
                              ))}
                            </ul>
                          </div>

                          {/* Column 2: By Document Type */}
                          <div>
                            <div className="flex items-center gap-2 mb-3">
                              <BookOpen className="h-4 w-4 text-[var(--color-ocean-700)]" aria-hidden="true" />
                              <h4 className="text-xs font-bold uppercase tracking-wider text-[var(--color-ocean-800)]">
                                By Document Type
                              </h4>
                            </div>

                            <ul className="space-y-1.5">
                              {DOCUMENT_TYPE_NAV_ITEMS.map((doc) => {
                                const DocIcon = doc.icon;
                                return (
                                  <li key={doc.category}>
                                    <button
                                      type="button"
                                      onClick={() => handleCategorySelect(doc.category)}
                                      className="group flex w-full items-start gap-2.5 rounded-[var(--radius-md)] p-2.5 text-left transition-colors hover:bg-[var(--color-ocean-50)]/70 cursor-pointer"
                                    >
                                      <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-[var(--color-ocean-50)] text-[var(--color-ocean-700)] group-hover:bg-[var(--color-ocean-700)] group-hover:text-white transition-colors">
                                        <DocIcon className="h-3.5 w-3.5" aria-hidden="true" />
                                      </div>
                                      <div className="min-w-0 flex-1">
                                        <p className="text-xs font-bold text-[var(--color-text-primary)] group-hover:text-[var(--color-ocean-900)] leading-tight">
                                          {doc.title}
                                        </p>
                                        <p className="text-[11px] text-[var(--color-text-muted)] mt-0.5 truncate">
                                          {doc.subtitle}
                                        </p>
                                      </div>
                                    </button>
                                  </li>
                                );
                              })}
                            </ul>
                          </div>
                        </div>

                        {/* Bottom Banner */}
                        <div className="mt-5 flex items-center justify-between border-t border-[var(--color-border-hairline)] pt-3">
                          <button
                            type="button"
                            onClick={() => {
                              setDesktopDropdownOpen(false);
                              onOpenResources({ category: 'all' });
                            }}
                            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--color-accent-primary)] hover:underline cursor-pointer"
                          >
                            <span>Open Dedicated Resources Portal Page</span>
                            <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                          <span className="text-[11px] text-[var(--color-text-muted)] font-mono">
                            SDM CET ISE Repository
                          </span>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            }

            // Normal Navigation Links
            return (
              <a
                key={item.id}
                href={`#${item.id}`}
                onClick={(e) => handleLinkClick(e, item.id)}
                aria-current={isActive ? 'location' : undefined}
                className={`relative py-2 px-2 text-[13px] xl:text-sm font-medium whitespace-nowrap shrink-0 transition-colors duration-150 ${
                  isActive
                    ? 'text-[var(--color-accent-primary)] font-semibold'
                    : 'text-[var(--color-text-secondary)] hover:text-[var(--color-sage-800)]'
                }`}
              >
                {item.label}
                <span
                  aria-hidden="true"
                  className={`absolute inset-x-0 bottom-0 h-0.5 rounded-full bg-[var(--color-accent-primary)] transition-transform duration-200 origin-left ${
                    isActive ? 'scale-x-100' : 'scale-x-0'
                  }`}
                />
              </a>
            );
          })}
        </nav>

        {/* Portal Sign-In CTA Button (Desktop) */}
        {!hideSignIn && (
          <div className="hidden lg:flex items-center gap-3">
            <a
              href="/client/login.html"
              className="inline-flex items-center gap-2 rounded-[var(--radius-md)] bg-[var(--color-accent-primary)] px-4 py-2 text-xs font-semibold text-white shadow-xs transition-colors duration-150 hover:bg-[var(--color-accent-primary-hover)] whitespace-nowrap cursor-pointer"
            >
              <LogIn className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Sign In to WorkSphere Portal</span>
            </a>
          </div>
        )}

        {/* Mobile Hamburger Button */}
        <div className="flex items-center lg:hidden shrink-0">
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-expanded={mobileOpen}
            aria-controls="mobile-navigation-drawer"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="inline-flex h-10 w-10 items-center justify-center rounded-[var(--radius-md)] border border-[var(--color-border-hairline)] text-[var(--color-text-primary)] transition-colors hover:bg-[var(--color-sand-100)] cursor-pointer"
          >
            {mobileOpen ? (
              <X className="h-5 w-5" aria-hidden="true" />
            ) : (
              <Menu className="h-5 w-5" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer with Resources Accordion */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            id="mobile-navigation-drawer"
            initial={prefersReducedMotion ? undefined : { opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={prefersReducedMotion ? undefined : { opacity: 0, y: -8 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="border-t border-[var(--color-border-hairline)] bg-[var(--color-ivory-50)] px-4 pb-6 pt-3 shadow-[var(--shadow-md)] lg:hidden max-h-[85vh] overflow-y-auto"
          >
            <nav aria-label="Mobile department navigation" className="flex flex-col gap-1">
              {NAV_ITEMS.map((item) => {
                const isActive = activeSection === item.id;

                // Mobile Expandable Accordion for Resources
                if (item.id === 'resources') {
                  return (
                    <div
                      key={item.id}
                      className="rounded-[var(--radius-md)] border border-[var(--color-border-hairline)] bg-white/70 overflow-hidden my-1"
                    >
                      <button
                        type="button"
                        onClick={() => setMobileResourcesAccordion((prev) => !prev)}
                        aria-expanded={mobileResourcesAccordion}
                        className={`flex min-h-[46px] w-full items-center justify-between px-3 text-sm font-semibold transition-colors cursor-pointer ${
                          isActive
                            ? 'text-[var(--color-accent-primary)] bg-[var(--color-sand-100)]/60'
                            : 'text-[var(--color-text-primary)] hover:bg-[var(--color-sand-100)]/40'
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <BookOpen className="h-4 w-4 text-[var(--color-accent-primary)]" aria-hidden="true" />
                          <span>Resources</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <span className="text-[11px] font-normal text-[var(--color-text-muted)]">
                            {mobileResourcesAccordion ? 'Collapse' : 'Explore'}
                          </span>
                          <ChevronDown
                            className={`h-4 w-4 text-[var(--color-text-secondary)] transition-transform duration-200 ${
                              mobileResourcesAccordion ? 'rotate-180 text-[var(--color-accent-primary)]' : ''
                            }`}
                            aria-hidden="true"
                          />
                        </div>
                      </button>

                      <AnimatePresence>
                        {mobileResourcesAccordion && (
                          <motion.div
                            initial={prefersReducedMotion ? undefined : { height: 0, opacity: 0 }}
                            animate={{ height: 'auto', opacity: 1 }}
                            exit={prefersReducedMotion ? undefined : { height: 0, opacity: 0 }}
                            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                            className="overflow-hidden border-t border-[var(--color-border-hairline)] bg-[var(--color-bg-canvas)] px-3 py-3"
                          >
                            {/* By Academic Year */}
                            <div className="mb-3">
                              <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--color-sage-800)] mb-1.5">
                                By Academic Year
                              </p>
                              <div className="grid grid-cols-1 gap-1">
                                {ACADEMIC_YEAR_NAV_ITEMS.map((y) => (
                                  <button
                                    key={y.year}
                                    type="button"
                                    onClick={() => handleYearSelect(y.year)}
                                    className="flex items-center justify-between rounded-md p-2 text-left text-xs hover:bg-[var(--color-sand-100)] transition-colors cursor-pointer"
                                  >
                                    <div>
                                      <span className="font-bold text-[var(--color-text-primary)]">
                                        {y.title}
                                      </span>
                                      <span className="block text-[10px] text-[var(--color-text-muted)]">
                                        {y.subtitle}
                                      </span>
                                    </div>
                                    <ChevronRight className="h-3 w-3 text-[var(--color-text-muted)]" aria-hidden="true" />
                                  </button>
                                ))}
                              </div>
                            </div>

                            {/* By Document Type */}
                            <div className="border-t border-[var(--color-border-hairline)] pt-3">
                              <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--color-ocean-800)] mb-1.5">
                                By Document Type
                              </p>
                              <div className="grid grid-cols-1 gap-1">
                                {DOCUMENT_TYPE_NAV_ITEMS.map((doc) => {
                                  const Icon = doc.icon;
                                  return (
                                    <button
                                      key={doc.category}
                                      type="button"
                                      onClick={() => handleCategorySelect(doc.category)}
                                      className="flex items-center gap-2.5 rounded-md p-2 text-left text-xs hover:bg-[var(--color-ocean-50)] transition-colors cursor-pointer"
                                    >
                                      <Icon className="h-3.5 w-3.5 text-[var(--color-ocean-700)] shrink-0" aria-hidden="true" />
                                      <div className="min-w-0">
                                        <span className="font-bold text-[var(--color-text-primary)] block truncate">
                                          {doc.title}
                                        </span>
                                        <span className="text-[10px] text-[var(--color-text-muted)] block truncate">
                                          {doc.subtitle}
                                        </span>
                                      </div>
                                    </button>
                                  );
                                })}
                              </div>
                            </div>

                            {/* Direct button to open dedicated page */}
                            <div className="border-t border-[var(--color-border-hairline)] pt-3 mt-3">
                              <button
                                type="button"
                                onClick={() => {
                                  setMobileOpen(false);
                                  onOpenResources();
                                }}
                                className="flex w-full items-center justify-center gap-2 rounded-[var(--radius-md)] bg-[var(--color-accent-primary)] py-2 text-xs font-semibold text-white shadow-2xs hover:bg-[var(--color-accent-primary-hover)] transition-colors cursor-pointer"
                              >
                                <span>Open Full Resources Page</span>
                                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                              </button>
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  );
                }

                // Normal mobile link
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

              {/* Mobile Portal Sign-In CTA */}
              {!hideSignIn && (
                <div className="mt-4 pt-4 border-t border-[var(--color-border-hairline)]">
                  <a
                    href="/client/login.html"
                    className="flex min-h-[44px] items-center justify-center gap-2 rounded-[var(--radius-md)] bg-[var(--color-accent-primary)] px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-[var(--color-accent-primary-hover)] cursor-pointer"
                  >
                    <LogIn className="h-4 w-4" aria-hidden="true" />
                    <span>Sign In to WorkSphere Portal</span>
                  </a>
                </div>
              )}
            </nav>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
};
