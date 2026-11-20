import React, { useId, useMemo, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  Calendar,
  CalendarClock,
  CheckCircle2,
  ChevronRight,
  Download,
  ExternalLink,
  FileDown,
  FileText,
  GraduationCap,
  Home,
  Layers,
  LogIn,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Navbar } from './Navbar';
import {
  ACADEMIC_CALENDAR_EVENTS,
  ACADEMIC_YEAR_RESOURCES,
  DEPARTMENT_INFO,
  QuestionPaperItem,
  YearResourceBundle,
} from '../data/departmentData';

export type ResourceCategoryFilter = 'all' | 'timetables' | 'syllabus' | 'pyq' | 'calendar';

interface ResourcesPageProps {
  onBackToHome: () => void;
  onNavigateSection?: (sectionId: string) => void;
  initialYear?: 1 | 2 | 3 | 4;
  initialCategory?: ResourceCategoryFilter;
}

interface ActivePdfModalData {
  title: string;
  subtitle?: string;
  url: string;
  badge?: string;
  examType?: string;
  academicYear?: string;
}

const YEAR_TABS: { year: 1 | 2 | 3 | 4; label: string; sub: string; badge: string }[] = [
  { year: 1, label: '1st Year B.E.', sub: 'Sem 1 & 2', badge: 'Basic Sciences' },
  { year: 2, label: '2nd Year B.E.', sub: 'Sem 3 & 4', badge: 'Core Fundamentals' },
  { year: 3, label: '3rd Year B.E.', sub: 'Sem 5 & 6', badge: 'Advanced ISE & Electives' },
  { year: 4, label: '4th Year B.E.', sub: 'Sem 7 & 8', badge: 'Capstone & AI' },
];

const CATEGORY_FILTERS: { key: ResourceCategoryFilter; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { key: 'all', label: 'All Resources', icon: Layers },
  { key: 'pyq', label: 'Question Papers (PYQ Vault)', icon: FileText },
  { key: 'timetables', label: 'Class & Lab Timetables', icon: CalendarClock },
  { key: 'syllabus', label: 'Syllabus & Schemes', icon: BookOpen },
  { key: 'calendar', label: 'Academic Calendar', icon: Calendar },
];

export const ResourcesPage: React.FC<ResourcesPageProps> = ({
  onBackToHome,
  onNavigateSection,
  initialYear = 3,
  initialCategory = 'all',
}) => {
  const [activeYear, setActiveYear] = useState<1 | 2 | 3 | 4>(initialYear);
  const [activeCategory, setActiveCategory] = useState<ResourceCategoryFilter>(initialCategory);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [activePdfModal, setActivePdfModal] = useState<ActivePdfModalData | null>(null);
  const [selectedExamTypeFilter, setSelectedExamTypeFilter] = useState<'ALL' | 'IA-1' | 'IA-2' | 'IA-3' | 'SEE'>('ALL');

  const prefersReducedMotion = useReducedMotion();
  const searchInputId = useId();

  // Synchronize with external prop changes
  React.useEffect(() => {
    setActiveYear(initialYear);
  }, [initialYear]);

  React.useEffect(() => {
    setActiveCategory(initialCategory);
  }, [initialCategory]);

  // Current year bundle
  const currentBundle: YearResourceBundle = ACADEMIC_YEAR_RESOURCES[activeYear];

  // Filtered Question Papers
  const filteredQuestionPapers = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return currentBundle.questionPapers.filter((qp) => {
      const matchesSearch =
        query === '' ||
        qp.subjectCode.toLowerCase().includes(query) ||
        qp.subjectName.toLowerCase().includes(query) ||
        qp.examType.toLowerCase().includes(query) ||
        qp.academicYear.toLowerCase().includes(query);

      const matchesExamType =
        selectedExamTypeFilter === 'ALL' || qp.examType === selectedExamTypeFilter;

      return matchesSearch && matchesExamType;
    });
  }, [currentBundle.questionPapers, searchQuery, selectedExamTypeFilter]);

  // Filtered Syllabus Links
  const filteredSyllabus = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    if (!query) return currentBundle.syllabus;
    return currentBundle.syllabus.filter(
      (s) =>
        s.title.toLowerCase().includes(query) ||
        s.description.toLowerCase().includes(query)
    );
  }, [currentBundle.syllabus, searchQuery]);

  // Filtered Timetables
  const filteredTimetables = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    if (!query) return currentBundle.timetables;
    return currentBundle.timetables.filter(
      (t) =>
        t.title.toLowerCase().includes(query) ||
        t.semesterType.toLowerCase().includes(query) ||
        t.academicYear.toLowerCase().includes(query)
    );
  }, [currentBundle.timetables, searchQuery]);

  const handleOpenResourcesFromNav = (options?: {
    year?: 1 | 2 | 3 | 4;
    category?: 'all' | 'timetables' | 'syllabus' | 'pyq' | 'calendar';
  }) => {
    if (options?.year) setActiveYear(options.year);
    if (options?.category) setActiveCategory(options.category);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleNavigateSection = onNavigateSection || (() => onBackToHome());

  return (
    <div className="min-h-screen bg-[var(--color-bg-canvas)] text-[var(--color-text-primary)]">
      {/* 1. Standard Landing Page Navbar (without "Back to" or "Sign In" buttons) */}
      <Navbar
        activeSection="resources"
        currentView="resources"
        hideSignIn={true}
        onNavigateSection={handleNavigateSection}
        onOpenResources={handleOpenResourcesFromNav}
      />

      {/* 2. Resources Page Hero Banner */}
      <section className="relative overflow-hidden bg-[var(--color-bg-ocean)]/85 py-12 sm:py-16 border-b border-[var(--color-border-hairline)]">
        {/* Ambient Bloom Aura */}
        <div
          className="absolute -top-24 left-1/2 -translate-x-1/2 h-80 w-full max-w-4xl rounded-full bg-[var(--color-ocean-400)]/15 blur-3xl pointer-events-none"
          aria-hidden="true"
        />

        <div className="relative mx-auto max-w-[var(--container-max-width)] px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-[var(--color-ocean-400)]/40 bg-white/80 px-3.5 py-1 text-xs font-semibold text-[var(--color-ocean-800)] backdrop-blur-xs">
              <Sparkles className="h-3.5 w-3.5 text-[var(--color-ocean-700)]" aria-hidden="true" />
              <span>Official Department of Information Science &amp; Engineering Repository</span>
            </div>

            <h1
              className="mt-4 text-3xl sm:text-5xl font-extrabold tracking-tight text-[var(--color-text-primary)]"
              style={{ fontFamily: 'var(--font-display)', textWrap: 'balance' }}
            >
              Academic Resource Portal
            </h1>
            <p className="mt-3 text-base sm:text-lg leading-relaxed text-[var(--color-text-secondary)]">
              Centralized repository for SDMCET ISE autonomous curriculum schemes, semester timetables, Continuous Internal Evaluation (IA) question papers with solution keys, and academic event calendars.
            </p>
          </div>

          {/* Quick Breadcrumbs */}
          <nav aria-label="Breadcrumbs" className="mt-6 flex items-center gap-2 text-xs text-[var(--color-text-muted)]">
            <button
              type="button"
              onClick={onBackToHome}
              className="hover:text-[var(--color-accent-primary)] hover:underline inline-flex items-center gap-1 cursor-pointer"
            >
              <Home className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Home</span>
            </button>
            <ChevronRight className="h-3.5 w-3.5 text-[var(--color-border-strong)]" aria-hidden="true" />
            <span className="font-semibold text-[var(--color-ocean-900)]">Resources</span>
            <ChevronRight className="h-3.5 w-3.5 text-[var(--color-border-strong)]" aria-hidden="true" />
            <span className="font-semibold text-[var(--color-accent-primary)]">{currentBundle.yearTitle}</span>
          </nav>
        </div>
      </section>

      {/* 3. Main Resources Content Container */}
      <main className="mx-auto max-w-[var(--container-max-width)] px-4 sm:px-6 lg:px-8 py-10">
        {/* Sticky Year Switcher Tabs */}
        <div className="sticky top-[72px] z-30 rounded-[var(--radius-xl)] border border-[var(--color-border-hairline)] bg-white/95 p-2 shadow-sm backdrop-blur-md">
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {YEAR_TABS.map((tab) => {
              const isSelected = activeYear === tab.year;
              return (
                <button
                  key={tab.year}
                  type="button"
                  onClick={() => setActiveYear(tab.year)}
                  className={`group relative flex flex-col items-center justify-center rounded-[var(--radius-lg)] py-3 px-4 text-center transition-all duration-200 cursor-pointer ${
                    isSelected
                      ? 'bg-[var(--color-accent-primary)] text-white shadow-[var(--shadow-md)] ring-2 ring-[var(--color-accent-primary)]/20'
                      : 'bg-transparent text-[var(--color-text-secondary)] hover:bg-[var(--color-sand-100)]/70 hover:text-[var(--color-text-primary)]'
                  }`}
                >
                  <span className="text-sm sm:text-base font-bold tracking-tight">
                    {tab.label}
                  </span>
                  <span
                    className={`mt-0.5 text-xs ${
                      isSelected
                        ? 'text-white/80 font-medium'
                        : 'text-[var(--color-text-muted)] group-hover:text-[var(--color-text-secondary)]'
                    }`}
                  >
                    {tab.sub}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Search Input & Category Filter Toolbar */}
        <div className="mt-8 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          {/* Instant Search Bar */}
          <div className="relative flex-1 max-w-2xl">
            <label htmlFor={searchInputId} className="sr-only">
              Search by subject code or name
            </label>
            <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-[var(--color-text-muted)]">
              <Search className="h-4 w-4" aria-hidden="true" />
            </div>
            <input
              id={searchInputId}
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by subject code (e.g. 21IS51) or name (e.g. Automata, Networks)..."
              className="block w-full rounded-[var(--radius-lg)] border border-[var(--color-border-strong)] bg-white py-2.5 pl-10 pr-10 text-sm text-[var(--color-text-primary)] placeholder-[var(--color-text-muted)] shadow-2xs transition-all focus:border-[var(--color-ocean-700)] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[var(--color-ocean-700)]/20"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search"
                className="absolute inset-y-0 right-0 flex items-center pr-3 text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)] cursor-pointer"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
          </div>

          {/* Category Filter Pills */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
            {CATEGORY_FILTERS.map((cat) => {
              const Icon = cat.icon;
              const isCatActive = activeCategory === cat.key;
              return (
                <button
                  key={cat.key}
                  type="button"
                  onClick={() => setActiveCategory(cat.key)}
                  className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                    isCatActive
                      ? 'bg-[var(--color-ocean-800)] text-white shadow-2xs'
                      : 'border border-[var(--color-border-hairline)] bg-white text-[var(--color-text-secondary)] hover:bg-[var(--color-sand-50)]'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{cat.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Active Year Scheme Meta Banner */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius-md)] border border-[var(--color-ocean-400)]/30 bg-[var(--color-ocean-50)]/70 px-4 py-2.5 text-xs text-[var(--color-ocean-900)]">
          <div className="flex items-center gap-2 font-medium">
            <span className="font-bold">{currentBundle.yearTitle}</span>
            <span className="text-[var(--color-text-muted)]">&bull;</span>
            <span>{currentBundle.semesters}</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="rounded-md bg-white px-2 py-0.5 font-mono text-[11px] font-semibold text-[var(--color-ocean-800)] border border-[var(--color-ocean-400)]/30">
              {currentBundle.scheme}
            </span>
          </div>
        </div>

        {/* Three-Card Grid Layout for the Active Year */}
        <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* CARD 1: Class & Lab Timetables */}
          {(activeCategory === 'all' || activeCategory === 'timetables') && (
            <div className={activeCategory === 'timetables' ? 'lg:col-span-12' : 'lg:col-span-4'}>
              <div className="flex h-full flex-col justify-between rounded-[var(--radius-xl)] border border-[var(--color-border-hairline)] bg-white p-6 shadow-xs transition-shadow duration-200 hover:shadow-[var(--shadow-md)]">
                <div>
                  <div className="flex items-center justify-between">
                    <div className="inline-flex h-10 w-10 items-center justify-center rounded-[var(--radius-md)] bg-[var(--color-ocean-50)] text-[var(--color-ocean-700)]">
                      <CalendarClock className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <span className="rounded-full bg-[var(--color-ocean-50)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--color-ocean-800)] border border-[var(--color-ocean-400)]/30">
                      {filteredTimetables.length} Schedules
                    </span>
                  </div>

                  <h3
                    className="mt-4 text-xl font-bold text-[var(--color-text-primary)]"
                    style={{ fontFamily: 'var(--font-display)' }}
                  >
                    Class &amp; Lab Timetables
                  </h3>
                  <p className="mt-1 text-xs text-[var(--color-text-muted)]">
                    Theory lecture slots, laboratory batches &amp; classroom allocations.
                  </p>

                  <div className="mt-5 space-y-3">
                    {filteredTimetables.length > 0 ? (
                      filteredTimetables.map((item, idx) => (
                        <div
                          key={idx}
                          className="group rounded-[var(--radius-lg)] border border-[var(--color-border-hairline)] bg-[var(--color-bg-canvas)] p-3.5 transition-all hover:border-[var(--color-ocean-400)] hover:bg-white"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <div className="flex items-center gap-1.5">
                                <span className="inline-block rounded-md bg-[var(--color-ocean-100)] px-2 py-0.5 text-[10px] font-bold text-[var(--color-ocean-900)]">
                                  {item.semesterType}
                                </span>
                                <span className="text-[11px] text-[var(--color-text-muted)] font-mono">
                                  {item.academicYear}
                                </span>
                              </div>
                              <p className="mt-1 text-xs font-semibold text-[var(--color-text-primary)]">
                                {item.title}
                              </p>
                            </div>
                          </div>

                          <div className="mt-3 flex items-center justify-end gap-2 border-t border-[var(--color-border-hairline)] pt-2">
                            <button
                              type="button"
                              onClick={() =>
                                setActivePdfModal({
                                  title: item.title,
                                  subtitle: `${item.semesterType} · Academic Year ${item.academicYear}`,
                                  url: item.url,
                                  badge: 'Official Timetable',
                                })
                              }
                              className="inline-flex items-center gap-1 rounded-[var(--radius-sm)] bg-[var(--color-ocean-50)] px-2.5 py-1 text-xs font-semibold text-[var(--color-ocean-800)] hover:bg-[var(--color-ocean-700)] hover:text-white transition-colors cursor-pointer"
                            >
                              <span>View PDF</span>
                              <ExternalLink className="h-3 w-3" aria-hidden="true" />
                            </button>
                            <a
                              href={item.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              download
                              className="inline-flex items-center gap-1 rounded-[var(--radius-sm)] border border-[var(--color-border-hairline)] px-2 py-1 text-xs text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)] transition-colors"
                              title="Download to computer"
                            >
                              <Download className="h-3 w-3" aria-hidden="true" />
                            </a>
                          </div>
                        </div>
                      ))
                    ) : (
                      <p className="text-xs text-[var(--color-text-muted)] italic py-3 text-center">
                        No timetables matching your search query.
                      </p>
                    )}
                  </div>
                </div>

                <div className="mt-6 border-t border-[var(--color-border-hairline)] pt-3 text-[11px] text-[var(--color-text-muted)]">
                  <span>Room: IT Block Wing B &bull; Current academic session</span>
                </div>
              </div>
            </div>
          )}

          {/* CARD 2: Syllabus & Curriculum (Scheme copies, COs, Bloom's Taxonomy) */}
          {(activeCategory === 'all' || activeCategory === 'syllabus') && (
            <div className={activeCategory === 'syllabus' ? 'lg:col-span-12' : 'lg:col-span-4'}>
              <div className="flex h-full flex-col justify-between rounded-[var(--radius-xl)] border border-[var(--color-border-hairline)] bg-white p-6 shadow-xs transition-shadow duration-200 hover:shadow-[var(--shadow-md)]">
                <div>
                  <div className="flex items-center justify-between">
                    <div className="inline-flex h-10 w-10 items-center justify-center rounded-[var(--radius-md)] bg-[var(--color-sage-50)] text-[var(--color-sage-700)]">
                      <BookOpen className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <span className="rounded-full bg-[var(--color-sage-50)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--color-sage-800)] border border-[var(--color-sage-400)]/40">
                      Curriculum Vault
                    </span>
                  </div>

                  <h3
                    className="mt-4 text-xl font-bold text-[var(--color-text-primary)]"
                    style={{ fontFamily: 'var(--font-display)' }}
                  >
                    Syllabus &amp; Curriculum
                  </h3>
                  <p className="mt-1 text-xs text-[var(--color-text-muted)]">
                    Autonomous scheme copies, Course Outcomes (COs) &amp; Bloom's taxonomy.
                  </p>

                  <div className="mt-5 space-y-3">
                    {filteredSyllabus.length > 0 ? (
                      filteredSyllabus.map((item, idx) => (
                        <div
                          key={idx}
                          className="group rounded-[var(--radius-lg)] border border-[var(--color-border-hairline)] bg-[var(--color-bg-canvas)] p-3.5 transition-all hover:border-[var(--color-sage-400)] hover:bg-white"
                        >
                          <h4 className="text-xs font-bold text-[var(--color-text-primary)] group-hover:text-[var(--color-sage-900)]">
                            {item.title}
                          </h4>
                          <p className="mt-1 text-[11px] leading-relaxed text-[var(--color-text-secondary)] line-clamp-2">
                            {item.description}
                          </p>

                          <div className="mt-3 flex items-center justify-between border-t border-[var(--color-border-hairline)] pt-2">
                            <span className="text-[10px] text-[var(--color-sage-700)] font-semibold">
                              SDM CET Autonomous Scheme
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                setActivePdfModal({
                                  title: item.title,
                                  subtitle: item.description,
                                  url: item.url,
                                  badge: 'Official Syllabus Scheme',
                                })
                              }
                              className="inline-flex items-center gap-1 rounded-[var(--radius-sm)] bg-[var(--color-sage-50)] px-2.5 py-1 text-xs font-semibold text-[var(--color-sage-800)] hover:bg-[var(--color-sage-700)] hover:text-white transition-colors cursor-pointer"
                            >
                              <span>View Syllabus</span>
                              <ExternalLink className="h-3 w-3" aria-hidden="true" />
                            </button>
                          </div>
                        </div>
                      ))
                    ) : (
                      <p className="text-xs text-[var(--color-text-muted)] italic py-3 text-center">
                        No syllabus links matching your query.
                      </p>
                    )}
                  </div>
                </div>

                <div className="mt-6 border-t border-[var(--color-border-hairline)] pt-3 text-[11px] text-[var(--color-text-muted)]">
                  <span>Approved by Academic Council &bull; SDM CET Autonomous</span>
                </div>
              </div>
            </div>
          )}

          {/* CARD 3: Previous Years' Question Papers (PYQ Vault) */}
          {(activeCategory === 'all' || activeCategory === 'pyq') && (
            <div className={activeCategory === 'pyq' ? 'lg:col-span-12' : 'lg:col-span-4'}>
              <div className="flex h-full flex-col justify-between rounded-[var(--radius-xl)] border border-[var(--color-border-hairline)] bg-white p-6 shadow-xs transition-shadow duration-200 hover:shadow-[var(--shadow-md)]">
                <div>
                  <div className="flex items-center justify-between">
                    <div className="inline-flex h-10 w-10 items-center justify-center rounded-[var(--radius-md)] bg-[var(--color-plum-50)] text-[var(--color-plum-800)]">
                      <FileText className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <span className="rounded-full bg-[var(--color-plum-50)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--color-plum-800)] border border-[var(--color-plum-400)]/40">
                      {filteredQuestionPapers.length} Question Papers
                    </span>
                  </div>

                  <h3
                    className="mt-4 text-xl font-bold text-[var(--color-text-primary)]"
                    style={{ fontFamily: 'var(--font-display)' }}
                  >
                    Question Papers (PYQ Vault)
                  </h3>
                  <p className="mt-1 text-xs text-[var(--color-text-muted)]">
                    Internal Assessments (IA-1, IA-2, IA-3) &amp; Semester End Exams (SEE).
                  </p>

                  {/* Exam Type Sub-Filter Tabs */}
                  <div className="mt-4 flex flex-wrap gap-1">
                    {(['ALL', 'IA-1', 'IA-2', 'IA-3', 'SEE'] as const).map((type) => (
                      <button
                        key={type}
                        type="button"
                        onClick={() => setSelectedExamTypeFilter(type)}
                        className={`rounded-md px-2 py-1 text-[11px] font-semibold transition-colors cursor-pointer ${
                          selectedExamTypeFilter === type
                            ? 'bg-[var(--color-plum-800)] text-white'
                            : 'bg-[var(--color-sand-100)] text-[var(--color-text-secondary)] hover:bg-[var(--color-sand-200)]'
                        }`}
                      >
                        {type}
                      </button>
                    ))}
                  </div>

                  {/* PYQ Scrollable List */}
                  <div className="mt-4 space-y-3 max-h-[380px] overflow-y-auto pr-1">
                    {filteredQuestionPapers.length > 0 ? (
                      filteredQuestionPapers.map((qp) => {
                        const isSee = qp.examType === 'SEE';
                        return (
                          <div
                            key={qp.id}
                            className="group rounded-[var(--radius-lg)] border border-[var(--color-border-hairline)] bg-[var(--color-bg-canvas)] p-3 transition-all hover:border-[var(--color-plum-400)] hover:bg-white"
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div className="min-w-0">
                                <div className="flex items-center gap-1.5 flex-wrap">
                                  <span className="rounded-sm bg-white px-1.5 py-0.5 font-mono text-[10px] font-bold text-[var(--color-ocean-900)] border border-[var(--color-border-hairline)]">
                                    {qp.subjectCode}
                                  </span>
                                  <span
                                    className={`rounded-sm px-1.5 py-0.5 text-[10px] font-bold ${
                                      isSee
                                        ? 'bg-[var(--color-plum-800)] text-white'
                                        : 'bg-[var(--color-ocean-100)] text-[var(--color-ocean-900)]'
                                    }`}
                                  >
                                    {qp.examType}
                                  </span>
                                  <span className="font-mono text-[10px] text-[var(--color-text-muted)]">
                                    {qp.academicYear}
                                  </span>
                                </div>
                                <h4 className="mt-1 text-xs font-bold text-[var(--color-text-primary)] leading-tight truncate">
                                  {qp.subjectName}
                                </h4>
                              </div>
                            </div>

                            <div className="mt-3 flex items-center justify-between border-t border-[var(--color-border-hairline)] pt-2">
                              {qp.solutionKeyUrl ? (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setActivePdfModal({
                                      title: `${qp.subjectCode}: ${qp.subjectName} — Solution Key / Scheme of Evaluation`,
                                      subtitle: `${qp.examType} · Academic Year ${qp.academicYear}`,
                                      url: qp.solutionKeyUrl!,
                                      badge: 'Solution Key / Scheme',
                                      examType: qp.examType,
                                      academicYear: qp.academicYear,
                                    })
                                  }
                                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--color-sage-800)] hover:underline cursor-pointer"
                                >
                                  <CheckCircle2 className="h-3 w-3 text-[var(--color-sage-700)]" aria-hidden="true" />
                                  <span>Scheme Key</span>
                                </button>
                              ) : (
                                <span className="text-[10px] text-[var(--color-text-muted)] italic">
                                  Standard Evaluation
                                </span>
                              )}

                              <button
                                type="button"
                                onClick={() =>
                                  setActivePdfModal({
                                    title: `${qp.subjectCode}: ${qp.subjectName}`,
                                    subtitle: `${qp.examType} Question Paper · Academic Year ${qp.academicYear}`,
                                    url: qp.fileUrl,
                                    badge: `${qp.examType} Question Paper`,
                                    examType: qp.examType,
                                    academicYear: qp.academicYear,
                                  })
                                }
                                className="inline-flex items-center gap-1 rounded-[var(--radius-sm)] bg-[var(--color-plum-50)] px-2.5 py-1 text-xs font-semibold text-[var(--color-plum-800)] hover:bg-[var(--color-plum-800)] hover:text-white transition-colors cursor-pointer"
                              >
                                <span>View PDF</span>
                                <ExternalLink className="h-3 w-3" aria-hidden="true" />
                              </button>
                            </div>
                          </div>
                        );
                      })
                    ) : (
                      <p className="text-xs text-[var(--color-text-muted)] italic py-4 text-center">
                        No question papers found matching filters.
                      </p>
                    )}
                  </div>
                </div>

                <div className="mt-6 border-t border-[var(--color-border-hairline)] pt-3 text-[11px] text-[var(--color-text-muted)] flex justify-between items-center">
                  <span>Continuous Internal Evaluation (CIE) &amp; SEE</span>
                  <span className="font-semibold text-[var(--color-plum-800)]">SDMCET Exam Section</span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* 4. Academic Calendar Section */}
        {(activeCategory === 'all' || activeCategory === 'calendar') && (
          <div className="mt-10 rounded-[var(--radius-xl)] border border-[var(--color-border-hairline)] bg-white p-6 sm:p-7 shadow-xs">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-[var(--color-border-hairline)] pb-4">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[var(--radius-md)] bg-[var(--color-sand-100)] text-[var(--color-sand-700)]">
                  <Calendar className="h-5 w-5" aria-hidden="true" />
                </div>
                <div>
                  <h3
                    className="text-lg font-bold text-[var(--color-text-primary)]"
                    style={{ fontFamily: 'var(--font-display)' }}
                  >
                    Academic Calendar of Events (2024–25)
                  </h3>
                  <p className="text-xs text-[var(--color-text-muted)]">
                    Key semester milestones: commencement, CIE / IA assessment windows, practical exams &amp; vacation.
                  </p>
                </div>
              </div>
              <span className="rounded-full bg-[var(--color-sand-50)] px-3 py-1 font-mono text-xs font-semibold text-[var(--color-sand-700)] border border-[var(--color-sand-200)] self-start sm:self-auto">
                Odd &amp; Even Semesters
              </span>
            </div>

            <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
              {ACADEMIC_CALENDAR_EVENTS.map((event) => (
                <div
                  key={event.id}
                  className="flex flex-col justify-between rounded-[var(--radius-lg)] border border-[var(--color-border-hairline)] bg-[var(--color-bg-canvas)] p-4 transition-all hover:border-[var(--color-sand-300)] hover:bg-white"
                >
                  <div>
                    <span className="inline-block rounded-md bg-[var(--color-sand-100)] px-2 py-0.5 text-[10px] font-bold text-[var(--color-sand-700)]">
                      {event.category}
                    </span>
                    <h4 className="mt-2 text-xs font-bold leading-snug text-[var(--color-text-primary)]">
                      {event.title}
                    </h4>
                    <p className="mt-1 text-[11px] font-medium text-[var(--color-ocean-800)]">
                      {event.semester}
                    </p>
                    <p className="mt-1 text-[11px] text-[var(--color-text-muted)]">
                      Timeline: <span className="font-semibold text-[var(--color-text-secondary)]">{event.dateRange}</span>
                    </p>
                  </div>

                  <div className="mt-4 pt-3 border-t border-[var(--color-border-hairline)] flex items-center justify-between">
                    <span className="text-[10px] text-[var(--color-text-muted)]">
                      Official SDMCET PDF
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setActivePdfModal({
                          title: event.title,
                          subtitle: `${event.semester} · ${event.dateRange}`,
                          url: event.fileUrl,
                          badge: 'Academic Calendar',
                        })
                      }
                      className="inline-flex items-center gap-1 rounded-[var(--radius-sm)] bg-[var(--color-sand-100)] px-2.5 py-1 text-xs font-semibold text-[var(--color-sand-700)] hover:bg-[var(--color-sand-700)] hover:text-white transition-colors cursor-pointer"
                    >
                      <span>View PDF</span>
                      <ExternalLink className="h-3 w-3" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </main>

      {/* 5. Document Preview Modal */}
      <AnimatePresence>
        {activePdfModal && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
            role="dialog"
            aria-modal="true"
            aria-labelledby="pdf-modal-title"
            onClick={() => setActivePdfModal(null)}
          >
            <motion.div
              initial={prefersReducedMotion ? undefined : { opacity: 0, scale: 0.96, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={prefersReducedMotion ? undefined : { opacity: 0, scale: 0.96, y: 8 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              className="relative flex flex-col w-full max-w-4xl max-h-[90vh] rounded-[var(--radius-xl)] border border-[var(--color-border-hairline)] bg-white shadow-[var(--shadow-lg)] overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between border-b border-[var(--color-border-hairline)] bg-[var(--color-ivory-50)] px-6 py-4">
                <div className="min-w-0 pr-4">
                  {activePdfModal.badge && (
                    <span className="inline-block rounded-md bg-[var(--color-ocean-50)] px-2 py-0.5 text-[10px] font-bold text-[var(--color-ocean-800)] border border-[var(--color-ocean-400)]/30">
                      {activePdfModal.badge}
                    </span>
                  )}
                  <h3
                    id="pdf-modal-title"
                    className="mt-1 text-base sm:text-lg font-bold text-[var(--color-text-primary)] truncate"
                    style={{ fontFamily: 'var(--font-display)' }}
                  >
                    {activePdfModal.title}
                  </h3>
                  {activePdfModal.subtitle && (
                    <p className="mt-0.5 text-xs text-[var(--color-text-muted)] truncate">
                      {activePdfModal.subtitle}
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <a
                    href={activePdfModal.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-[var(--radius-md)] border border-[var(--color-border-strong)] bg-white px-3 py-1.5 text-xs font-semibold text-[var(--color-text-primary)] hover:bg-[var(--color-sand-100)] transition-colors"
                  >
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                    <span className="hidden sm:inline">Open in New Tab</span>
                  </a>
                  <button
                    type="button"
                    onClick={() => setActivePdfModal(null)}
                    aria-label="Close document preview"
                    className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[var(--color-border-hairline)] bg-white text-[var(--color-text-secondary)] hover:bg-[var(--color-sand-100)] hover:text-[var(--color-text-primary)] transition-colors cursor-pointer"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>

              <div className="flex-1 overflow-y-auto p-6 bg-[var(--color-bg-canvas)] min-h-[350px]">
                <div className="h-full flex flex-col items-center justify-center rounded-[var(--radius-lg)] border-2 border-dashed border-[var(--color-border-strong)] bg-white p-8 text-center">
                  <div className="flex h-16 w-16 items-center justify-center rounded-full bg-[var(--color-ocean-50)] text-[var(--color-ocean-700)] shadow-xs">
                    <FileDown className="h-8 w-8" aria-hidden="true" />
                  </div>
                  <h4
                    className="mt-4 text-xl font-bold text-[var(--color-text-primary)]"
                    style={{ fontFamily: 'var(--font-display)' }}
                  >
                    {activePdfModal.title}
                  </h4>
                  <p className="mt-2 max-w-md text-sm text-[var(--color-text-secondary)]">
                    Official SDM College of Engineering &amp; Technology academic record.
                  </p>

                  <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                    <a
                      href={activePdfModal.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 rounded-[var(--radius-md)] bg-[var(--color-ocean-700)] px-5 py-2.5 text-sm font-semibold text-white shadow-xs hover:bg-[var(--color-ocean-800)] transition-colors"
                    >
                      <span>Open Full PDF in Browser</span>
                      <ExternalLink className="h-4 w-4" aria-hidden="true" />
                    </a>
                    <a
                      href={activePdfModal.url}
                      download
                      className="inline-flex items-center gap-2 rounded-[var(--radius-md)] border border-[var(--color-border-strong)] bg-white px-5 py-2.5 text-sm font-semibold text-[var(--color-text-primary)] hover:bg-[var(--color-sand-100)] transition-colors"
                    >
                      <Download className="h-4 w-4" aria-hidden="true" />
                      <span>Download PDF</span>
                    </a>
                  </div>

                  <p className="mt-5 text-[11px] text-[var(--color-text-muted)]">
                    Department of Information Science &amp; Engineering &bull; SDM CET, Dharwad
                  </p>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* 6. Dedicated Footer for Resources Page */}
      <footer className="mt-16 border-t-2 border-[var(--color-accent-primary)] bg-[var(--color-footer-bg)] text-[var(--color-ivory-100)] py-10">
        <div className="mx-auto max-w-[var(--container-max-width)] px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <p
                className="text-base font-bold text-white"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                {DEPARTMENT_INFO.departmentName}
              </p>
              <p className="text-xs text-[var(--color-sand-200)] mt-0.5">
                {DEPARTMENT_INFO.institutionName} &bull; Autonomous Institution
              </p>
            </div>
            <div className="flex items-center gap-3 text-xs font-medium text-[var(--color-sand-200)]">
              <button
                type="button"
                onClick={() => handleNavigateSection('home')}
                className="hover:text-white transition-colors cursor-pointer"
              >
                Department Home
              </button>
              <span>&bull;</span>
              <button
                type="button"
                onClick={() => handleNavigateSection('faculty')}
                className="hover:text-white transition-colors cursor-pointer"
              >
                Faculty
              </button>
              <span>&bull;</span>
              <button
                type="button"
                onClick={() => handleNavigateSection('contact')}
                className="hover:text-white transition-colors cursor-pointer"
              >
                Contact
              </button>
            </div>
          </div>
          <p className="mt-8 border-t border-white/15 pt-5 text-xs text-[var(--color-sand-200)]/70">
            &copy; {new Date().getFullYear()} Department of Information Science &amp; Engineering, SDM CET Dharwad. All academic question papers and syllabi are autonomous curriculum publications.
          </p>
        </div>
      </footer>
    </div>
  );
};
