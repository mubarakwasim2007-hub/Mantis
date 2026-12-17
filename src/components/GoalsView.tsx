import React, { useState, useMemo } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/db';
import {
  Plus,
  Target,
  CheckCircle2,
  Circle,
  Calendar,
  Trash2,
  Flag,
  TrendingUp,
  X,
} from 'lucide-react';

type GoalHorizon = 'Current' | 'Short-term' | 'Long-term';
type GoalPriority = 'High' | 'Medium' | 'Low';

interface Milestone {
  id: string;
  title: string;
  done: boolean;
}

export const GoalsView: React.FC = () => {
  const goals = useLiveQuery(() => db.goals.toArray(), []) || [];

  const [horizonFilter, setHorizonFilter] = useState<'All' | GoalHorizon>('All');
  const [isModalOpen, setIsModalOpen] = useState(false);

  // New Goal Form State
  const [title, setTitle] = useState('');
  const [horizon, setHorizon] = useState<GoalHorizon>('Current');
  const [priority, setPriority] = useState<GoalPriority>('High');
  const [targetDate, setTargetDate] = useState('');
  const [initialMilestones, setInitialMilestones] = useState<string>('');

  // Inline milestone draft state per goal ID
  const [milestoneDrafts, setMilestoneDrafts] = useState<Record<number, string>>(
    {}
  );

  const filteredGoals = useMemo(() => {
    if (horizonFilter === 'All') return goals;
    return goals.filter(
      (g: any) => (g.category || g.horizon || 'Current') === horizonFilter
    );
  }, [goals, horizonFilter]);

  const computeProgress = (milestones: Milestone[] = []) => {
    if (!milestones || milestones.length === 0) return 0;
    let done = 0;
    for (const milestone of milestones) {
      if (milestone.done) done++;
    }
    return Math.round((done / milestones.length) * 100);
  };

  const goalProgress = useMemo(
    () =>
      new Map(
        goals.map((goal: any) => [
          goal.id,
          computeProgress(goal.milestones),
        ])
      ),
    [goals]
  );

  // Global KPIs
  const goalSummary = useMemo(() => {
    let completedGoals = 0;
    let progressTotal = 0;
    goals.forEach((goal: any) => {
      const progress = goalProgress.get(goal.id) || 0;
      if ((goal.milestones?.length || 0) > 0 && progress === 100) {
        completedGoals++;
      }
      progressTotal += progress;
    });
    return {
      totalGoals: goals.length,
      completedGoals,
      avgProgress:
        goals.length > 0 ? Math.round(progressTotal / goals.length) : 0,
    };
  }, [goals, goalProgress]);
  const { totalGoals, completedGoals, avgProgress } = goalSummary;

  const handleCreateGoal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    const parsedMilestones: Milestone[] = initialMilestones
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line, idx) => ({
        id: `${Date.now()}-${idx}`,
        title: line,
        done: false,
      }));

    await db.goals.add({
      title: title.trim(),
      category: horizon,
      horizon,
      priority,
      targetDate,
      milestones: parsedMilestones,
      progress: 0,
    } as any);

    setTitle('');
    setTargetDate('');
    setInitialMilestones('');
    setIsModalOpen(false);
  };

  const handleToggleMilestone = async (goal: any, milestoneId: string) => {
    const updatedMilestones = (goal.milestones || []).map((m: Milestone) =>
      m.id === milestoneId ? { ...m, done: !m.done } : m
    );
    const nextProgress = computeProgress(updatedMilestones);

    await db.goals.update(goal.id, {
      milestones: updatedMilestones,
      progress: nextProgress,
    });
  };

  const handleAddInlineMilestone = async (goal: any) => {
    const draft = (milestoneDrafts[goal.id] || '').trim();
    if (!draft) return;

    const updatedMilestones: Milestone[] = [
      ...(goal.milestones || []),
      { id: `${Date.now()}`, title: draft, done: false },
    ];
    const nextProgress = computeProgress(updatedMilestones);

    await db.goals.update(goal.id, {
      milestones: updatedMilestones,
      progress: nextProgress,
    });

    setMilestoneDrafts((prev) => ({ ...prev, [goal.id]: '' }));
  };

  const handleDeleteGoal = async (id: number) => {
    await db.goals.delete(id);
  };

  const getPriorityBadge = (p: string) => {
    switch (p) {
      case 'High':
        return 'bg-rose-500/15 text-rose-300 border-rose-500/25';
      case 'Medium':
        return 'bg-amber-500/15 text-amber-300 border-amber-500/25';
      default:
        return 'bg-cyan-500/15 text-cyan-300 border-cyan-500/25';
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
            Goals &amp; Milestones
          </h1>
          <p className="text-sm text-slate-400 mt-0.5">
            Break semester targets and technical builds into actionable checkpoints.
          </p>
        </div>

        <button
          onClick={() => setIsModalOpen(true)}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-cyan-400 to-indigo-500 text-slate-950 font-semibold text-sm shadow-lg shadow-cyan-500/20 hover:opacity-95 transition-all"
        >
          <Plus className="w-4 h-4 stroke-[2.5]" />
          <span>New Goal</span>
        </button>
      </div>

      {/* Overview Bar */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
        <div className="p-4 rounded-2xl bg-[#0e1525]/80 border border-white/[0.07] flex items-center justify-between">
          <div>
            <p className="text-xs text-slate-400">Active Goals</p>
            <p className="text-2xl font-bold text-white mt-0.5">{totalGoals}</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-cyan-500/15 border border-cyan-400/25 flex items-center justify-center text-cyan-300">
            <Target className="w-5 h-5" />
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-[#0e1525]/80 border border-white/[0.07] flex items-center justify-between">
          <div>
            <p className="text-xs text-slate-400">Overall Completion</p>
            <p className="text-2xl font-bold text-white mt-0.5">
              {avgProgress}%
            </p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-indigo-500/15 border border-indigo-400/25 flex items-center justify-center text-indigo-300">
            <TrendingUp className="w-5 h-5" />
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-[#0e1525]/80 border border-white/[0.07] flex items-center justify-between">
          <div>
            <p className="text-xs text-slate-400">Goals Achieved</p>
            <p className="text-2xl font-bold text-white mt-0.5">
              {completedGoals}
            </p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-emerald-500/15 border border-emerald-400/25 flex items-center justify-center text-emerald-300">
            <CheckCircle2 className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Horizon Filter Pills */}
      <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#0e1525]/90 border border-white/[0.07]">
        {(['All', 'Current', 'Short-term', 'Long-term'] as const).map((h) => (
          <button
            key={h}
            onClick={() => setHorizonFilter(h)}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition-all ${
              horizonFilter === h
                ? 'bg-cyan-400/20 text-cyan-300 border border-cyan-400/30'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            {h}
          </button>
        ))}
      </div>

      {/* Goals Grid */}
      {filteredGoals.length === 0 ? (
        <div className="p-12 rounded-2xl bg-[#0e1525]/60 border border-dashed border-white/[0.1] text-center space-y-2.5">
          <Target className="w-9 h-9 text-slate-500 mx-auto" />
          <h3 className="text-base font-semibold text-white">No goals found</h3>
          <p className="text-xs text-slate-400 max-w-sm mx-auto">
            Create a goal with concrete milestones to track semester CGPA targets, research projects, or skill certifications.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {filteredGoals.map((goal: any) => {
            const pct = goalProgress.get(goal.id) || 0;
            const goalHorizon = goal.category || goal.horizon || 'Current';

            return (
              <div
                key={goal.id}
                className="p-5 rounded-2xl bg-[#0e1525]/85 border border-white/[0.08] backdrop-blur-xl flex flex-col justify-between space-y-4 hover:border-cyan-400/30 transition-all"
              >
                {/* Top Meta + Title */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="px-2.5 py-0.5 rounded-md bg-indigo-500/15 border border-indigo-400/25 text-[11px] font-semibold text-indigo-300">
                        {goalHorizon}
                      </span>
                      <span
                        className={`px-2.5 py-0.5 rounded-md border text-[11px] font-medium ${getPriorityBadge(
                          goal.priority
                        )}`}
                      >
                        {goal.priority}
                      </span>
                    </div>

                    <button
                      onClick={() => handleDeleteGoal(goal.id)}
                      className="p-1.5 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 transition-colors"
                      title="Delete Goal"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  <div>
                    <h3 className="text-lg font-bold text-white leading-snug">
                      {goal.title}
                    </h3>
                    {goal.targetDate && (
                      <p className="text-xs text-slate-400 mt-1 inline-flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5 text-slate-500" />
                        Target: {goal.targetDate}
                      </p>
                    )}
                  </div>

                  {/* Progress Bar */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-400">Milestone Progress</span>
                      <span className="font-bold text-cyan-300">{pct}%</span>
                    </div>
                    <div className="w-full h-2 rounded-full bg-white/[0.06] overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-cyan-400 to-indigo-500 rounded-full transition-all duration-300"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>

                  {/* Checklist */}
                  <div className="space-y-1.5 pt-1">
                    {(goal.milestones || []).map((m: Milestone) => (
                      <button
                        key={m.id}
                        onClick={() => handleToggleMilestone(goal, m.id)}
                        className="w-full flex items-center gap-2.5 p-2 rounded-xl bg-black/25 hover:bg-white/[0.04] border border-white/[0.04] text-left transition-colors"
                      >
                        {m.done ? (
                          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                        ) : (
                          <Circle className="w-4 h-4 text-slate-500 shrink-0" />
                        )}
                        <span
                          className={`text-xs ${
                            m.done
                              ? 'line-through text-slate-500'
                              : 'text-slate-200'
                          }`}
                        >
                          {m.title}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Inline Add Milestone Input */}
                <div className="pt-2 border-t border-white/[0.06] flex items-center gap-2">
                  <input
                    type="text"
                    value={milestoneDrafts[goal.id] || ''}
                    onChange={(e) =>
                      setMilestoneDrafts((prev) => ({
                        ...prev,
                        [goal.id]: e.target.value,
                      }))
                    }
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddInlineMilestone(goal);
                      }
                    }}
                    placeholder="Add a milestone..."
                    className="flex-1 px-3 py-1.5 rounded-xl bg-black/35 border border-white/[0.08] text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-400/40"
                  />
                  <button
                    onClick={() => handleAddInlineMilestone(goal)}
                    className="px-3 py-1.5 rounded-xl bg-white/[0.07] hover:bg-cyan-400/20 hover:text-cyan-300 text-xs font-medium text-slate-300 transition-colors"
                  >
                    Add
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* New Goal Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl bg-[#0e1525] border border-white/[0.1] p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-white">Create New Goal</h2>
              <button
                onClick={() => setIsModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateGoal} className="space-y-3.5">
              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1">
                  Goal Title
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g., Achieve 9.6+ SGPA in Semester 4"
                  className="w-full px-3.5 py-2 rounded-xl bg-black/40 border border-white/[0.1] text-sm text-white focus:outline-none focus:border-cyan-400"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-400 mb-1">
                    Horizon
                  </label>
                  <select
                    value={horizon}
                    onChange={(e) => setHorizon(e.target.value as GoalHorizon)}
                    className="w-full px-2.5 py-2 rounded-xl bg-black/40 border border-white/[0.1] text-xs text-white focus:outline-none focus:border-cyan-400"
                  >
                    <option value="Current">Current</option>
                    <option value="Short-term">Short-term</option>
                    <option value="Long-term">Long-term</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-400 mb-1">
                    Priority
                  </label>
                  <select
                    value={priority}
                    onChange={(e) =>
                      setPriority(e.target.value as GoalPriority)
                    }
                    className="w-full px-2.5 py-2 rounded-xl bg-black/40 border border-white/[0.1] text-xs text-white focus:outline-none focus:border-cyan-400"
                  >
                    <option value="High">High</option>
                    <option value="Medium">Medium</option>
                    <option value="Low">Low</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-400 mb-1">
                    Target Date
                  </label>
                  <input
                    type="date"
                    value={targetDate}
                    onChange={(e) => setTargetDate(e.target.value)}
                    className="w-full px-2 py-2 rounded-xl bg-black/40 border border-white/[0.1] text-xs text-white focus:outline-none focus:border-cyan-400"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1">
                  Initial Milestones (one per line)
                </label>
                <textarea
                  rows={3}
                  value={initialMilestones}
                  onChange={(e) => setInitialMilestones(e.target.value)}
                  placeholder={`Finish Unit 1 & 2 notes\nSolve 5 years of past papers\nComplete lab record sign-off`}
                  className="w-full px-3.5 py-2 rounded-xl bg-black/40 border border-white/[0.1] text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-400"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs font-medium text-slate-400 hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-gradient-to-r from-cyan-400 to-indigo-500 text-slate-950 font-semibold text-xs"
                >
                  Create Goal
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default GoalsView;