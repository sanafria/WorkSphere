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
import { LoginPage } from './components/LoginPage';
import { NAV_ITEMS, Navbar } from './components/Navbar';
import { ProgramOutcomes } from './components/ProgramOutcomes';
import { Resources } from './components/Resources';
import { ScrollProgressBar } from './components/ScrollProgressBar';
import { VisionMission } from './components/VisionMission';

function isLoginRoute(pathname: string): boolean {
  return pathname.replace(/\/+$/, '') === '/login';
}

export default function App() {
  const [route, setRoute] = useState<'home' | 'login'>(() =>
    typeof window !== 'undefined' && isLoginRoute(window.location.pathname)
      ? 'login'
      : 'home'
  );
  const [activeSection, setActiveSection] = useState<string>('home');
  const [showScrollTop, setShowScrollTop] = useState<boolean>(false);

  // Sync route on browser Back / Forward navigation
  useEffect(() => {
    const handlePopState = () => {
      setRoute(isLoginRoute(window.location.pathname) ? 'login' : 'home');
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  // Track active section while scrolling on landing page
  useEffect(() => {
    if (route !== 'home') return;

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
  }, [route]);

  // Show Scroll-to-Top button after scrolling down
  useEffect(() => {
    if (route !== 'home') {
      setShowScrollTop(false);
      return;
    }
    const onScroll = () => {
      setShowScrollTop(window.scrollY > 480);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [route]);

  const navigateToLogin = useCallback(() => {
    window.location.href = 'login.html';
  }, []);

  const navigateToHome = useCallback(() => {
    window.history.pushState({}, '', '/');
    setRoute('home');
    setActiveSection('home');
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const scrollToSection = useCallback((sectionId: string) => {
    const target = document.getElementById(sectionId);
    if (!target) return;
    const headerOffset = 68;
    const elementTop = target.getBoundingClientRect().top + window.scrollY;
    window.scrollTo({
      top: Math.max(0, elementTop - headerOffset),
      behavior: 'smooth',
    });
  }, []);

  const handleScrollTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  if (route === 'login') {
    return <LoginPage onBackHome={navigateToHome} />;
  }

  return (
    <div className="min-h-screen bg-[var(--color-bg-canvas)] text-[var(--color-text-primary)]">
      {/* Top Visual Scroll Progress Bar */}
      <ScrollProgressBar />

      {/* Skip Navigation Link for Keyboard & Screen Reader Users */}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-[var(--radius-md)] focus:bg-[var(--color-plum-900)] focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
      >
        Skip to main content
      </a>

      <Navbar
        activeSection={activeSection}
        onNavigateSection={scrollToSection}
        onNavigateLogin={navigateToLogin}
      />

      <main id="main-content">
        <Hero
          onExploreDepartment={() => scrollToSection('about')}
          onNavigateLogin={navigateToLogin}
        />
        <AboutDepartment />
        <VisionMission />
        <AcademicProgram />
        <Laboratories />
        <Faculty />
        <Resources onNavigateSection={scrollToSection} />
        <ProgramOutcomes />
        <Announcements />
        <Contact />
      </main>

      <Footer
        onNavigateSection={scrollToSection}
        onNavigateLogin={navigateToLogin}
      />

      {/* Scroll-to-Top Floating Action Button */}
      {showScrollTop && (
        <button
          type="button"
          onClick={handleScrollTop}
          aria-label="Scroll back to top"
          className="fixed bottom-6 right-6 z-30 inline-flex h-11 w-11 items-center justify-center rounded-full border border-[var(--color-border-strong)] bg-[var(--color-ocean-700)] text-white shadow-[var(--shadow-md)] transition-transform duration-150 hover:-translate-y-0.5 hover:bg-[var(--color-sage-700)] cursor-pointer"
        >
          <ArrowUp className="h-5 w-5" aria-hidden="true" />
        </button>
      )}
    </div>
  );
}
