import {
  ArrowRight,
  CheckSquare,
  Compass,
  ExternalLink,
  Info,
  Lightbulb,
  Square,
  X,
} from 'lucide-react';
import { useState } from 'react';
import { buildPersonalizedRoadmap } from '../services/roadmapService.ts';
import type {
  AppScreen,
  MatchResult,
  RoadmapGoalTrack,
  StudentProfile,
} from '../shared/types.ts';

interface CareerRoadmapSectionProps {
  profile: StudentProfile;
  selectedGoal: RoadmapGoalTrack;
  onSelectGoal: (goal: RoadmapGoalTrack) => void;
  matchResults: MatchResult[];
  completedTasks: Record<string, boolean>;
  onToggleTask: (taskId: string) => void;
  onNavigate: (screen: AppScreen) => void;
}

const GOAL_OPTIONS: { id: RoadmapGoalTrack; label: string }[] = [
  { id: 'auto', label: 'Auto (From Voice)' },
  { id: 'internship', label: 'Internship' },
  { id: 'apprenticeship', label: 'Apprenticeship' },
  { id: 'job', label: 'Entry Job' },
  { id: 'scholarship', label: 'Scholarship' },
];

export function CareerRoadmapSection({
  profile,
  selectedGoal,
  onSelectGoal,
  matchResults,
  completedTasks,
  onToggleTask,
  onNavigate,
}: CareerRoadmapSectionProps) {
  const [openTipId, setOpenTipId] = useState<string | null>(null);
  const roadmap = buildPersonalizedRoadmap(profile, selectedGoal, matchResults);

  const allTaskIds = roadmap.milestones.flatMap((m) =>
    m.tasks.map((_, idx) => `${m.id}::${idx}`),
  );
  const doneCount = allTaskIds.filter((id) => completedTasks[id]).length;
  const pct =
    allTaskIds.length > 0 ? Math.round((doneCount / allTaskIds.length) * 100) : 0;

  return (
    <section
      aria-labelledby="roadmap-heading"
      className="rounded-2xl border border-blue-200 bg-white p-4 shadow-sm sm:p-6"
    >
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-blue-700">
            <Compass className="h-4 w-4 text-orange-600" aria-hidden="true" />
            <span>Personalized Career Progression Roadmap</span>
          </div>
          <h2
            id="roadmap-heading"
            className="mt-1 font-display text-lg font-extrabold text-slate-900 sm:text-xl"
          >
            {roadmap.headline}
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            {roadmap.profileSummaryLine}
          </p>
        </div>

        {/* Completion Progress Meter */}
        <div className="min-w-[200px] rounded-xl border border-slate-200 bg-slate-50 p-3">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-700">
            <span>Roadmap Readiness</span>
            <span className="font-mono text-blue-700 tabular-nums">
              {doneCount}/{allTaskIds.length} ({pct}%)
            </span>
          </div>
          <div
            className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-slate-200"
            role="progressbar"
            aria-valuenow={pct}
            aria-valuemin={0}
            aria-valuemax={100}
          >
            <div
              className="h-full rounded-full bg-gradient-to-r from-blue-600 to-orange-500 transition-all duration-300"
              style={{ width: `${pct}%` }}
            />
          </div>
        </div>
      </div>

      {/* Goal Selector Bar (swipeable strip on mobile) */}
      <div
        role="group"
        aria-label="Select roadmap goal track"
        className="no-scrollbar mt-4 flex flex-nowrap gap-2 overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible sm:pb-0"
      >
        {GOAL_OPTIONS.map((opt) => {
          const active = selectedGoal === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              onClick={() => onSelectGoal(opt.id)}
              className={`min-h-[44px] shrink-0 rounded-xl border px-3.5 py-2 text-xs font-semibold transition whitespace-nowrap ${
                active
                  ? 'border-blue-700 bg-blue-700 text-white shadow-sm'
                  : 'border-slate-200 bg-white text-slate-700 hover:border-blue-300 hover:bg-blue-50'
              }`}
            >
              {opt.label}
            </button>
          );
        })}
      </div>

      {/* 4-Stage Visual Progression Timeline */}
      <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
        {roadmap.milestones.map((milestone, mIdx) => {
          const stageDoneCount = milestone.tasks.filter(
            (_, idx) => completedTasks[`${milestone.id}::${idx}`],
          ).length;
          const stageComplete = stageDoneCount === milestone.tasks.length;

          return (
            <article
              key={milestone.id}
              className={`relative flex flex-col justify-between rounded-2xl border p-4 transition ${
                stageComplete
                  ? 'border-blue-300 bg-blue-50/40'
                  : 'border-slate-200 bg-slate-50/60'
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`inline-flex h-8 w-8 items-center justify-center rounded-xl font-mono text-xs font-bold tabular-nums ${
                      stageComplete
                        ? 'bg-blue-700 text-white'
                        : mIdx === 0
                          ? 'bg-orange-600 text-white'
                          : 'bg-blue-100 text-blue-800'
                    }`}
                  >
                    {milestone.stepNumber}
                  </span>
                  <span className="font-mono text-xs font-medium text-slate-500 tabular-nums">
                    {milestone.timeframe}
                  </span>
                </div>

                <h3 className="mt-3 font-display text-base font-bold text-slate-900">
                  {milestone.title}
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">
                  {milestone.description}
                </p>

                <ul className="mt-3 space-y-2">
                  {milestone.tasks.map((task, tIdx) => {
                    const taskId = `${milestone.id}::${tIdx}`;
                    const checked = Boolean(completedTasks[taskId]);
                    const tipOpen = openTipId === taskId;

                    return (
                      <li key={taskId} className="space-y-1.5">
                        <div className="flex items-stretch gap-1 rounded-xl bg-white p-1.5 ring-1 ring-slate-200/80 transition hover:ring-blue-300">
                          <button
                            type="button"
                            onClick={() => onToggleTask(taskId)}
                            className="flex flex-1 items-start gap-2 rounded-lg p-1 text-left text-xs text-slate-800"
                          >
                            {checked ? (
                              <CheckSquare
                                className="mt-0.5 h-4 w-4 shrink-0 text-blue-700"
                                aria-hidden="true"
                              />
                            ) : (
                              <Square
                                className="mt-0.5 h-4 w-4 shrink-0 text-slate-400"
                                aria-hidden="true"
                              />
                            )}
                            <span
                              className={
                                checked
                                  ? 'line-through text-slate-400'
                                  : 'text-slate-700'
                              }
                            >
                              {task.label}
                            </span>
                          </button>

                          <button
                            type="button"
                            onClick={() =>
                              setOpenTipId((prev) =>
                                prev === taskId ? null : taskId,
                              )
                            }
                            aria-expanded={tipOpen}
                            aria-controls={`tip-${taskId}`}
                            aria-label={`Pro-tip for ${task.label}`}
                            title="View Pro-Tip & quick resource"
                            className={`flex h-10 w-10 shrink-0 items-center justify-center self-start rounded-lg transition ${
                              tipOpen
                                ? 'bg-orange-600 text-white'
                                : 'text-blue-700 hover:bg-blue-50'
                            }`}
                          >
                            <Info className="h-4 w-4" aria-hidden="true" />
                          </button>
                        </div>

                        {tipOpen && (
                          <div
                            id={`tip-${taskId}`}
                            role="region"
                            aria-label="Task pro-tip and quick resource"
                            className="rounded-xl border border-orange-200 bg-orange-50/90 p-2.5 text-[11px] leading-relaxed text-slate-800 shadow-sm"
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div className="flex items-start gap-1.5">
                                <Lightbulb
                                  className="mt-0.5 h-3.5 w-3.5 shrink-0 text-orange-600"
                                  aria-hidden="true"
                                />
                                <p className="font-medium text-slate-800">
                                  {task.proTip}
                                </p>
                              </div>
                              <button
                                type="button"
                                onClick={() => setOpenTipId(null)}
                                aria-label="Close pro-tip"
                                className="rounded p-0.5 text-slate-500 hover:bg-orange-100 hover:text-slate-800"
                              >
                                <X className="h-3.5 w-3.5" aria-hidden="true" />
                              </button>
                            </div>

                            {task.resourceUrl && task.resourceLabel && (
                              <a
                                href={task.resourceUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="mt-2 inline-flex items-center gap-1 font-bold text-blue-700 hover:underline"
                              >
                                <span>{task.resourceLabel}</span>
                                <ExternalLink
                                  className="h-3 w-3"
                                  aria-hidden="true"
                                />
                              </a>
                            )}

                            {!task.resourceUrl &&
                              task.resourceScreen &&
                              task.resourceLabel && (
                                <button
                                  type="button"
                                  onClick={() => onNavigate(task.resourceScreen!)}
                                  className="mt-2 inline-flex items-center gap-1 font-bold text-blue-700 hover:underline"
                                >
                                  <span>{task.resourceLabel}</span>
                                  <ArrowRight
                                    className="h-3 w-3"
                                    aria-hidden="true"
                                  />
                                </button>
                              )}
                          </div>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </div>

              {milestone.targetScreen && milestone.actionLabel && (
                <button
                  type="button"
                  onClick={() => onNavigate(milestone.targetScreen!)}
                  className="mt-4 inline-flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-xl border border-blue-200 bg-white px-3 py-2 text-xs font-bold text-blue-700 transition hover:bg-blue-50"
                >
                  <span>{milestone.actionLabel}</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              )}
            </article>
          );
        })}
      </div>
    </section>
  );
}
