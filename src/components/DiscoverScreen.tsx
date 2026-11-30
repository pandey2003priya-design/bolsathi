import { Search } from 'lucide-react';
import { useState } from 'react';
import type {
  AppScreen,
  DemoOpportunity,
  MatchClassification,
  MatchResult,
  OpportunityCategory,
  RoadmapGoalTrack,
  StudentProfile,
  UserApplicationRecord,
} from '../shared/types.ts';
import { CareerRoadmapSection } from './CareerRoadmapSection.tsx';
import { OpportunityCard } from './OpportunityCard.tsx';

interface DiscoverScreenProps {
  profile: StudentProfile;
  matchResults: MatchResult[];
  allResultsForRoadmap: MatchResult[];
  selectedCategory: OpportunityCategory | 'all';
  onSelectCategory: (cat: OpportunityCategory | 'all') => void;
  savedApplications: Record<string, UserApplicationRecord>;
  onSelectForApply: (opp: DemoOpportunity) => void;
  onToggleSave: (opp: DemoOpportunity) => void;
  onPracticeInterview: (opp: DemoOpportunity) => void;
  roadmapGoal: RoadmapGoalTrack;
  onSelectRoadmapGoal: (goal: RoadmapGoalTrack) => void;
  roadmapTasks: Record<string, boolean>;
  onToggleRoadmapTask: (taskId: string) => void;
  onNavigate: (screen: AppScreen) => void;
}

const CATEGORY_TABS: { id: OpportunityCategory | 'all'; label: string }[] = [
  { id: 'all', label: 'All Categories' },
  { id: 'internship', label: 'Internships' },
  { id: 'apprenticeship', label: 'Apprenticeships' },
  { id: 'job', label: 'Jobs' },
  { id: 'scholarship', label: 'Scholarships' },
];

export function DiscoverScreen({
  profile,
  matchResults,
  allResultsForRoadmap,
  selectedCategory,
  onSelectCategory,
  savedApplications,
  onSelectForApply,
  onToggleSave,
  onPracticeInterview,
  roadmapGoal,
  onSelectRoadmapGoal,
  roadmapTasks,
  onToggleRoadmapTask,
  onNavigate,
}: DiscoverScreenProps) {
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<
    MatchClassification | 'all'
  >('all');

  const visibleResults = matchResults.filter((m) => {
    if (statusFilter !== 'all' && m.classification !== statusFilter) {
      return false;
    }
    if (query.trim()) {
      const q = query.toLowerCase();
      const hay =
        `${m.opportunity.title} ${m.opportunity.provider} ${m.opportunity.eligibilitySummary} ${m.opportunity.locations.join(' ')}`.toLowerCase();
      return hay.includes(q);
    }
    return true;
  });

  return (
    <div className="space-y-6">
      {/* Personalized Career Progression Roadmap Visual Component */}
      <CareerRoadmapSection
        profile={profile}
        selectedGoal={roadmapGoal}
        onSelectGoal={onSelectRoadmapGoal}
        matchResults={allResultsForRoadmap}
        completedTasks={roadmapTasks}
        onToggleTask={onToggleRoadmapTask}
        onNavigate={onNavigate}
      />

      {/* Deterministic Opportunity Matching Section */}
      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="font-display text-xl font-extrabold text-slate-900">
              Discover Opportunities
            </h1>
            <p className="mt-0.5 text-xs text-slate-600 sm:text-sm">
              Deterministic matching explains exactly what qualifies, what does not match, and what information is still needed.
            </p>
          </div>
          <span className="font-mono text-xs font-bold text-blue-700 tabular-nums">
            Showing {visibleResults.length} of {matchResults.length}
          </span>
        </div>

        {/* Category Tabs (swipeable strip on mobile) */}
        <div className="no-scrollbar mt-4 flex flex-nowrap gap-2 overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible sm:pb-0">
          {CATEGORY_TABS.map((tab) => {
            const active = selectedCategory === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onSelectCategory(tab.id)}
                className={`min-h-[44px] shrink-0 rounded-xl border px-3.5 py-2 text-xs font-bold transition whitespace-nowrap ${
                  active
                    ? 'border-blue-700 bg-blue-700 text-white'
                    : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-blue-300'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Search & Match Status Filter */}
        <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
          <div className="relative sm:col-span-2">
            <Search
              className="pointer-events-none absolute left-3.5 top-3.5 h-4 w-4 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter by role, city, diploma, B.Tech, NATS..."
              aria-label="Filter opportunities"
              className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-white pl-10 pr-3 text-base text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none sm:text-sm"
            />
          </div>

          <select
            aria-label="Filter by match classification"
            value={statusFilter}
            onChange={(e) =>
              setStatusFilter(e.target.value as MatchClassification | 'all')
            }
            className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3 text-base font-bold text-slate-800 focus:border-blue-600 focus:outline-none sm:text-xs"
          >
            <option value="all">All Match Statuses</option>
            <option value="Matched">Matched Only</option>
            <option value="Information Needed">Information Needed</option>
            <option value="Not Matched">Not Matched</option>
          </select>
        </div>

        {/* Cards Grid */}
        {visibleResults.length === 0 ? (
          <div className="mt-5 rounded-2xl border border-slate-200 bg-slate-50 p-6 text-center">
            <p className="text-sm font-bold text-slate-800">
              No opportunities match this filter.
            </p>
            <p className="mt-1 text-xs text-slate-600">
              Switch category to All Categories or clear your search filter.
            </p>
          </div>
        ) : (
          <div className="mt-5 grid grid-cols-1 gap-4 lg:grid-cols-2">
            {visibleResults.map((result) => (
              <OpportunityCard
                key={result.opportunity.id}
                result={result}
                isSaved={Boolean(savedApplications[result.opportunity.id])}
                onSelectForApply={onSelectForApply}
                onToggleSave={onToggleSave}
                onPracticeInterview={onPracticeInterview}
              />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
