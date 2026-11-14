import React, { useRef } from 'react';
import {
  Code2,
  Cpu,
  Database,
  FlaskConical,
  Network,
  ShieldCheck,
} from 'lucide-react';
import {
  motion,
  MotionValue,
  useReducedMotion,
  useScroll,
  useTransform,
} from 'motion/react';
import { ACADEMIC_PROGRAM, FocusArea } from '../data/departmentData';
import { Reveal } from './Reveal';

const FOCUS_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  it: Cpu,
  software: Code2,
  data: Database,
  networks: Network,
  research: FlaskConical,
  ethics: ShieldCheck,
};

interface PaletteCardTheme {
  cardBg: string;
  border: string;
  kickerText: string;
  titleText: string;
  bodyText: string;
  iconBox: string;
  divider: string;
}

const PALETTE_CARD_THEMES: PaletteCardTheme[] = [
  {
    // Ocean
    cardBg: 'bg-[#3e606b]',
    border: 'border-[#517682]',
    kickerText: 'text-[#eff4f6]/85',
    titleText: 'text-[#fbf9f5]',
    bodyText: 'text-[#eff4f6]/95',
    iconBox: 'bg-[#2f4e57] text-[#fbf9f5] border-[#93b3bc]/40',
    divider: 'bg-[#93b3bc]/55',
  },
  {
    // Sage
    cardBg: 'bg-[#4f5d43]',
    border: 'border-[#637355]',
    kickerText: 'text-[#f1f4ee]/85',
    titleText: 'text-[#fbf9f5]',
    bodyText: 'text-[#f1f4ee]/95',
    iconBox: 'bg-[#3d4a33] text-[#fbf9f5] border-[#a5b496]/40',
    divider: 'bg-[#a5b496]/55',
  },
  {
    // Sand
    cardBg: 'bg-[#e2ccb0]',
    border: 'border-[#cbb79e]',
    kickerText: 'text-[#5b4a38]',
    titleText: 'text-[#252726]',
    bodyText: 'text-[#35312c]',
    iconBox: 'bg-[#6e5b47] text-[#fbf9f5] border-[#85705a]/40',
    divider: 'bg-[#85705a]/45',
  },
  {
    // Plum
    cardBg: 'bg-[#593041]',
    border: 'border-[#6e3e52]',
    kickerText: 'text-[#f8f1f4]/85',
    titleText: 'text-[#fbf9f5]',
    bodyText: 'text-[#f8f1f4]/95',
    iconBox: 'bg-[#3e1f2d] text-[#fbf9f5] border-[#b88e9e]/40',
    divider: 'bg-[#b88e9e]/55',
  },
  {
    // Ivory
    cardBg: 'bg-[#f4ede2]',
    border: 'border-[#cbb79e]',
    kickerText: 'text-[#4f5d43]',
    titleText: 'text-[#252726]',
    bodyText: 'text-[#424542]',
    iconBox: 'bg-[#4f5d43] text-[#fbf9f5] border-[#3d4a33]/30',
    divider: 'bg-[#a5b496]',
  },
  {
    // Deep Botanical Sage with Sand accents
    cardBg: 'bg-[#33412b]',
    border: 'border-[#4f5d43]',
    kickerText: 'text-[#e2d5c3]',
    titleText: 'text-[#fbf9f5]',
    bodyText: 'text-[#f1f4ee]/95',
    iconBox: 'bg-[#243b42] text-[#fbf9f5] border-[#cbb79e]/45',
    divider: 'bg-[#cbb79e]/65',
  },
];

interface ScrollStackCardProps {
  area: FocusArea;
  index: number;
  total: number;
  progress: MotionValue<number>;
  prefersReducedMotion: boolean | null;
}

const ScrollStackCard: React.FC<ScrollStackCardProps> = ({
  area,
  index,
  total,
  progress,
  prefersReducedMotion,
}) => {
  const Icon = FOCUS_ICONS[area.id] ?? Cpu;
  const theme = PALETTE_CARD_THEMES[index % PALETTE_CARD_THEMES.length];

  const targetScale = 1 - (total - 1 - index) * 0.032;
  const rangeStart = index / total;
  const scale = useTransform(progress, [rangeStart, 1], [1, targetScale]);

  return (
    <div
      className="sticky"
      style={{
        top: `${92 + index * 18}px`,
        zIndex: index + 1,
      }}
    >
      <motion.article
        style={{
          scale: prefersReducedMotion ? 1 : scale,
          transformOrigin: 'top center',
        }}
        className={`mx-auto max-w-4xl rounded-[var(--radius-xl)] border ${theme.border} ${theme.cardBg} p-7 sm:p-9 shadow-[0_14px_34px_-10px_rgba(37,39,38,0.22)] transition-shadow duration-200`}
      >
        <div className="flex items-center justify-between gap-4">
          <span className={`font-mono-tabular text-xs font-semibold uppercase tracking-widest ${theme.kickerText}`}>
            0{index + 1} · Focus Area
          </span>

          <div
            className={`inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-[var(--radius-md)] border ${theme.iconBox}`}
          >
            <Icon className="h-5 w-5" aria-hidden="true" />
          </div>
        </div>

        <div aria-hidden="true" className={`mt-5 h-px w-16 ${theme.divider}`} />

        <h4
          className={`mt-4 text-xl sm:text-2xl font-bold leading-snug ${theme.titleText}`}
          style={{ fontFamily: 'var(--font-display)' }}
        >
          {area.title}
        </h4>

        <p className={`mt-3 max-w-2xl text-sm sm:text-base leading-relaxed ${theme.bodyText}`}>
          {area.description}
        </p>
      </motion.article>
    </div>
  );
};

export const AcademicProgram: React.FC = () => {
  const stackContainerRef = useRef<HTMLDivElement>(null);
  const prefersReducedMotion = useReducedMotion();

  const { scrollYProgress } = useScroll({
    target: stackContainerRef,
    offset: ['start 18%', 'end 88%'],
  });

  const areas = ACADEMIC_PROGRAM.focusAreas;

  return (
    <section
      id="academics"
      aria-labelledby="academics-heading"
      className="bg-white py-[var(--section-padding-y)] border-b border-[var(--color-border-hairline)]"
    >
      <div className="mx-auto max-w-[var(--container-max-width)] px-4 sm:px-6 lg:px-8">
        <Reveal>
          <div className="max-w-3xl">
            <p className="text-xs font-semibold uppercase tracking-widest text-[var(--color-accent-primary)]">
              Undergraduate Program
            </p>
            <h2
              id="academics-heading"
              className="mt-2 text-3xl sm:text-4xl font-bold tracking-tight text-[var(--color-text-primary)]"
              style={{ textWrap: 'balance' }}
            >
              {ACADEMIC_PROGRAM.title}
            </h2>
            <p className="mt-5 text-base leading-relaxed text-[var(--color-text-secondary)]">
              {ACADEMIC_PROGRAM.description}
            </p>
          </div>
        </Reveal>

        <Reveal delay={0.05}>
          <div className="mt-10 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between border-b border-[var(--color-border-hairline)] pb-3">
            <h3 className="text-sm font-semibold uppercase tracking-wider text-[var(--color-text-primary)]">
              Indicative Academic Focus Areas
            </h3>
            <p className="text-xs text-[var(--color-text-muted)]">
              {ACADEMIC_PROGRAM.focusAreasNote}
            </p>
          </div>
        </Reveal>

        {/* Scroll Stack Container (Targeted div:nth-of-type(3)) */}
        <div
          ref={stackContainerRef}
          className="mt-10 relative flex flex-col gap-10 pb-8"
        >
          {areas.map((area, index) => (
            <ScrollStackCard
              key={area.id}
              area={area}
              index={index}
              total={areas.length}
              progress={scrollYProgress}
              prefersReducedMotion={prefersReducedMotion}
            />
          ))}
        </div>
      </div>
    </section>
  );
};
