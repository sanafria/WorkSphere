import React, { useCallback, useEffect, useState } from 'react';
import { ArrowUp } from 'lucide-react';
import { AboutDepartment } from './components/AboutDepartment';
import { AcademicProgram } from './components/AcademicProgram';
import { Announcements } from './components/Announcements';
import { Contact } from './components/Contact';
import { Faculty } from './components/Faculty';
import { Footer } from './components/Footer';
import { Hero } from './components/Hero';
import { Laboratories } from './components/Laboratories';
import { NAV_ITEMS, Navbar } from './components/Navbar';
import { ProgramOutcomes } from './components/ProgramOutcomes';
import { ResourceCategoryFilter, ResourcesPage } from './components/ResourcesPage';
import { ResourcesTeaser } from './components/ResourcesTeaser';
import { ScrollProgressBar } from './components/ScrollProgressBar';
import { SectionDivider } from './components/SectionDivider';
import { VisionMission } from './components/VisionMission';

function parseUrlState(): {
  view: 'home' | 'resources';
  year?: 1 | 2 | 3 | 4;
  category?: ResourceCategoryFilter;
} {
  if (typeof window === 'undefined') return { view: 'home' };
  const hash = window.location.hash.toLowerCase();
  const path = window.location.pathname.toLowerCase();
  const search = window.location.search.toLowerCase();

  const isResources =
    hash.startsWith('#/resources') ||
    hash === '#resources' ||
    path.endsWith('/resources') ||
    path.endsWith('/resources.html') ||
    search.includes('page=resources');

  if (!isResources) return { view: 'home' };

  let year: 1 | 2 | 3 | 4 | undefined;
  let category: ResourceCategoryFilter | undefined;

  const matchYear = hash.match(/year=([1-4])/i) || search.match(/year=([1-4])/i);
  if (matchYear) {
    const y = parseInt(matchYear[1], 10);
    if (y >= 1 && y <= 4) year = y as 1 | 2 | 3 | 4;
  }

  const matchCat = hash.match(/cat=([a-z]+)/i) || search.match(/cat=([a-z]+)/i);
  if (matchCat && ['all', 'timetables', 'syllabus', 'pyq', 'calendar'].includes(matchCat[1])) {
    category = matchCat[1] as ResourceCategoryFilter;
  }

  return { view: 'resources', year, category };
}

export default function App() {
  const initial = parseUrlState();
  const [currentView, setCurrentView] = useState<'home' | 'resources'>(initial.view);
  const [activeSection, setActiveSection] = useState<string>('home');
  const [showScrollTop, setShowScrollTop] = useState<boolean>(false);
  const [showProgramOutcomes, setShowProgramOutcomes] = useState<boolean>(false);

  // Active filters for the dedicated Resources page
  const [selectedResourceYear, setSelectedResourceYear] = useState<1 | 2 | 3 | 4>(initial.year || 3);
  const [selectedResourceCategory, setSelectedResourceCategory] = useState<ResourceCategoryFilter>(
    initial.category || 'all'
  );

  // Clean any /login url legacy pathname
  useEffect(() => {
    if (typeof window !== 'undefined' && window.location.pathname.replace(/\/+$/, '') === '/login') {
      window.history.replaceState({}, '', '/');
    }
  }, []);

  // Listen to browser navigation (back/forward)
  useEffect(() => {
    const handleUrlChange = () => {
      const parsed = parseUrlState();
      setCurrentView(parsed.view);
      if (parsed.year) setSelectedResourceYear(parsed.year);
      if (parsed.category) setSelectedResourceCategory(parsed.category);
    };

    window.addEventListener('popstate', handleUrlChange);
    window.addEventListener('hashchange', handleUrlChange);
    return () => {
      window.removeEventListener('popstate', handleUrlChange);
      window.removeEventListener('hashchange', handleUrlChange);
    };
  }, []);

  // Track active section while scrolling on landing page
  useEffect(() => {
    if (currentView !== 'home') return;
    const sectionIds = NAV_ITEMS.map((item) => item.id);
    const elements = sectionIds
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => el !== null);

    if (elements.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        if (visible.length > 0) {
          setActiveSection(visible[0].target.id);
        }
      },
      {
        rootMargin: '-25% 0px -55% 0px',
        threshold: [0.1, 0.25, 0.5],
      }
    );

    elements.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [currentView]);

  // Show Scroll-to-Top button after scrolling down
  useEffect(() => {
    const onScroll = () => {
      setShowScrollTop(window.scrollY > 480);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const scrollToSection = useCallback(
    (sectionId: string) => {
      // If we are currently on the resources page, switch to home first
      if (currentView !== 'home') {
        setCurrentView('home');
        window.history.pushState(null, '', `/#${sectionId}`);
        window.setTimeout(() => {
          const target = document.getElementById(sectionId);
          if (!target) return;
          const headerOffset = 68;
          const elementTop = target.getBoundingClientRect().top + window.scrollY;
          window.scrollTo({
            top: Math.max(0, elementTop - headerOffset),
            behavior: 'smooth',
          });
        }, 80);
        return;
      }

      const target = document.getElementById(sectionId);
      if (!target) return;
      const headerOffset = 68;
      const elementTop = target.getBoundingClientRect().top + window.scrollY;
      window.scrollTo({
        top: Math.max(0, elementTop - headerOffset),
        behavior: 'smooth',
      });
    },
    [currentView]
  );

  // Navigate to the Dedicated Resources Page
  const handleOpenResources = useCallback(
    (options?: { year?: 1 | 2 | 3 | 4; category?: ResourceCategoryFilter }) => {
      const year = options?.year || selectedResourceYear;
      const category = options?.category || 'all';

      setSelectedResourceYear(year);
      setSelectedResourceCategory(category);
      setCurrentView('resources');

      const url = `#/resources?year=${year}&cat=${category}`;
      window.history.pushState({ view: 'resources', year, category }, '', url);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [selectedResourceYear]
  );

  // Return from Resources Page back to Department Home
  const handleBackToHome = useCallback(() => {
    setCurrentView('home');
    window.history.pushState({ view: 'home' }, '', '#/');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleScrollTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Render Dedicated Standalone Resources Page
  if (currentView === 'resources') {
    return (
      <ResourcesPage
        onBackToHome={handleBackToHome}
        onNavigateSection={scrollToSection}
        initialYear={selectedResourceYear}
        initialCategory={selectedResourceCategory}
      />
    );
  }

  // Render Public Landing Page
  return (
    <div className="min-h-screen bg-[var(--color-bg-canvas)] text-[var(--color-text-primary)]">
      {/* Top Visual Scroll Progress Bar */}
      <ScrollProgressBar />

      {/* Skip Navigation Link for Keyboard & Screen Reader Users */}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-[var(--radius-md)] focus:bg-[var(--color-accent-primary)] focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
      >
        Skip to main content
      </a>

      <Navbar
        activeSection={activeSection}
        onNavigateSection={scrollToSection}
        onOpenResources={handleOpenResources}
        currentView="home"
      />

      <main id="main-content">
        <Hero
          onExploreDepartment={() => scrollToSection('about')}
        />
        <SectionDivider variant="wave" toColor="var(--color-bg-canvas)" />

        <AboutDepartment />
        <SectionDivider variant="splash" toColor="#eee4d4" />

        <VisionMission />
        <SectionDivider variant="wave" toColor="#ffffff" />

        <AcademicProgram />
        <SectionDivider variant="splash" toColor="var(--color-sand-50)" />

        <Laboratories />
        <SectionDivider variant="wave" toColor="var(--color-bg-canvas)" />

        <Faculty />
        <SectionDivider variant="splash" toColor="#ecf3f5" />

        {/* Resources Teaser Section on Landing Page Linking to the Dedicated Page */}
        <ResourcesTeaser
          onOpenResources={handleOpenResources}
        />
        <ProgramOutcomes
          isOpen={showProgramOutcomes}
          onClose={() => setShowProgramOutcomes(false)}
        />
        <SectionDivider variant="wave" toColor="var(--color-sage-50)" />

        <Announcements />
        <SectionDivider variant="splash" toColor="var(--color-bg-canvas)" />

        <Contact />
        <SectionDivider variant="wave" toColor="var(--color-footer-bg)" />
      </main>

      <Footer
        onNavigateSection={scrollToSection}
        onOpenResources={() => handleOpenResources({ year: 3, category: 'all' })}
      />

      {/* Scroll-to-Top Floating Action Button */}
      {showScrollTop && (
        <button
          type="button"
          onClick={handleScrollTop}
          aria-label="Scroll back to top"
          className="fixed bottom-6 right-6 z-30 inline-flex h-11 w-11 items-center justify-center rounded-full border border-[var(--color-border-strong)] bg-[var(--color-accent-primary)] text-white shadow-[var(--shadow-md)] transition-transform duration-150 hover:-translate-y-0.5 hover:bg-[var(--color-accent-primary-hover)] cursor-pointer"
        >
          <ArrowUp className="h-5 w-5" aria-hidden="true" />
        </button>
      )}
    </div>
  );
}
