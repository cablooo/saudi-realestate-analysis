import { CodeXml, Monitor, Moon, Sun } from 'lucide-react';
import { setThemePref, useTheme, type ThemePref } from '../lib/theme';

const LINKS = [
  ['overview', 'Overview'],
  ['cities', 'Cities'],
  ['trends', 'Trends'],
  ['budget', 'Budget'],
  ['drivers', 'Drivers'],
  ['estimator', 'Estimator'],
  ['method', 'Method'],
] as const;

const NEXT: Record<ThemePref, ThemePref> = { system: 'light', light: 'dark', dark: 'system' };
const ICON = { system: Monitor, light: Sun, dark: Moon };

export function Logo() {
  return (
    <svg viewBox="0 0 32 32" className="size-7" aria-hidden>
      <rect width="32" height="32" rx="7" fill="var(--ink)" />
      <rect x="8" y="8" width="16" height="16" rx="2" fill="none" stroke="var(--page)" strokeWidth="2.4" />
      <rect x="16" y="16" width="8" height="8" rx="1" fill="var(--series-1)" />
    </svg>
  );
}

export function Header() {
  const { pref } = useTheme();
  const Icon = ICON[pref];
  return (
    <header className="sticky top-0 z-30 border-b border-line bg-page/90 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-[1120px] items-center gap-6 px-5">
        <a href="#overview" className="flex items-center gap-2.5">
          <Logo />
          <span className="text-[17px] font-semibold tracking-tight text-ink">Murabba</span>
          <span lang="ar" className="text-sm font-semibold text-ink-2">
            مربّع
          </span>
        </a>
        <nav aria-label="Sections" className="hidden flex-1 items-center gap-1 lg:flex">
          {LINKS.map(([id, label]) => (
            <a key={id} href={`#${id}`} className="rounded-md px-2.5 py-1.5 text-sm text-ink-2 transition hover:bg-surface hover:text-ink">
              {label}
            </a>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-1">
          <button
            type="button"
            onClick={() => setThemePref(NEXT[pref])}
            className="flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm text-ink-2 transition hover:bg-surface hover:text-ink"
            aria-label={`Theme: ${pref}. Switch to ${NEXT[pref]}`}
            title={`Theme: ${pref}`}
          >
            <Icon className="size-4" />
          </button>
          <a href="https://github.com/cablooo/saudi-realestate-analysis" className="flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm text-ink-2 transition hover:bg-surface hover:text-ink">
            <CodeXml className="size-4" /> <span className="hidden sm:inline">Source</span>
          </a>
        </div>
      </div>
    </header>
  );
}
