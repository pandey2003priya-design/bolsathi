import {
  BookmarkCheck,
  Compass,
  FileCheck2,
  Home,
  Mic,
  ShieldAlert,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import { LANGUAGE_LABELS } from '../services/voiceService.ts';
import type { AppScreen, SupportedLanguage } from '../shared/types.ts';
import { OfflineIndicator, PWAInstallControl } from './PWAControls.tsx';

interface HeaderProps {
  activeScreen: AppScreen;
  onSelectScreen: (screen: AppScreen) => void;
  language: SupportedLanguage;
  savedCount: number;
  unconfirmedCount: number;
  demoMode: boolean;
}

const NAV_ITEMS: {
  id: AppScreen;
  label: string;
  mobileLabel: string;
  icon: typeof Home;
}[] = [
  { id: 'home', label: 'Home', mobileLabel: 'Home', icon: Home },
  { id: 'profile', label: 'Profile', mobileLabel: 'Profile', icon: UserCheck },
  { id: 'discover', label: 'Discover', mobileLabel: 'Discover', icon: Compass },
  { id: 'apply', label: 'Apply', mobileLabel: 'Apply', icon: FileCheck2 },
  {
    id: 'applications',
    label: 'My Applications',
    mobileLabel: 'Saved',
    icon: BookmarkCheck,
  },
  {
    id: 'interview',
    label: 'Interview & Privacy',
    mobileLabel: 'Privacy',
    icon: ShieldCheck,
  },
];

export function Header({
  activeScreen,
  onSelectScreen,
  language,
  savedCount,
  unconfirmedCount,
  demoMode,
}: HeaderProps) {
  return (
    <>
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-2.5 sm:px-6">
          {/* Zone 1: Brand Wordmark */}
          <button
            type="button"
            onClick={() => onSelectScreen('home')}
            className="flex items-center gap-2.5 text-left whitespace-nowrap shrink-0"
          >
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-700 text-white shadow-sm">
              <Mic className="h-5 w-5" aria-hidden="true" />
            </span>
            <span className="flex flex-col">
              <span className="font-display text-lg font-extrabold tracking-tight text-slate-900">
                Bol<span className="text-orange-600">Saathi</span>
              </span>
              <span className="hidden text-[11px] font-medium text-slate-500 sm:block">
                Voice Career Assistant
              </span>
            </span>
          </button>

          {/* Zone 2: Desktop Single-Line Navigation */}
          <nav
            aria-label="Primary navigation"
            className="hidden items-center gap-1 lg:flex"
          >
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeScreen === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectScreen(item.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold transition whitespace-nowrap shrink-0 ${
                    isActive
                      ? 'bg-blue-700 text-white shadow-sm'
                      : 'text-slate-700 hover:bg-blue-50 hover:text-blue-800'
                  }`}
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                  <span>{item.label}</span>
                  {item.id === 'applications' && savedCount > 0 && (
                    <span
                      className={`font-mono text-[11px] tabular-nums ${
                        isActive ? 'text-orange-200' : 'text-blue-700'
                      }`}
                    >
                      ({savedCount})
                    </span>
                  )}
                  {item.id === 'profile' && unconfirmedCount > 0 && (
                    <span
                      className={`font-mono text-[11px] tabular-nums ${
                        isActive ? 'text-orange-200' : 'text-orange-600'
                      }`}
                    >
                      · {unconfirmedCount}!
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Status & Install */}
          <div className="flex items-center gap-2 whitespace-nowrap shrink-0">
            <OfflineIndicator />
            <PWAInstallControl />
            <span className="rounded-xl border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] font-bold uppercase text-slate-700 sm:hidden">
              {language}
              {demoMode ? ' · Demo' : ''}
            </span>
            <span className="hidden rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-700 sm:inline-block">
              {LANGUAGE_LABELS[language]}
              {demoMode ? ' · Demo' : ''}
            </span>
          </div>
        </div>

        {/* Always-Visible Anti-Fraud Safety Banner */}
        <div className="border-t border-orange-200 bg-orange-50 px-4 py-1.5 text-center">
          <p className="mx-auto flex max-w-4xl items-center justify-center gap-2 text-xs font-semibold text-orange-900 sm:text-sm">
            <ShieldAlert
              className="h-4 w-4 shrink-0 text-orange-600"
              aria-hidden="true"
            />
            <span>Real jobs and scholarships never ask you to pay.</span>
          </p>
        </div>
      </header>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Mobile screen navigation"
        className="pb-safe fixed inset-x-0 bottom-0 z-40 grid grid-cols-6 border-t border-slate-200 bg-white/95 px-1 pt-1 backdrop-blur-sm lg:hidden"
      >
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeScreen === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectScreen(item.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`relative flex min-h-[48px] flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1 text-[11px] font-semibold transition ${
                isActive
                  ? 'bg-blue-50 text-blue-700'
                  : 'text-slate-600 hover:bg-slate-50'
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="truncate max-w-full">{item.mobileLabel}</span>
              {item.id === 'profile' && unconfirmedCount > 0 && (
                <span className="absolute right-2 top-1 h-2 w-2 rounded-full bg-orange-500" />
              )}
              {item.id === 'applications' && savedCount > 0 && (
                <span className="absolute right-1.5 top-0.5 font-mono text-[10px] font-bold text-blue-700 tabular-nums">
                  {savedCount}
                </span>
              )}
            </button>
          );
        })}
      </nav>
    </>
  );
}
