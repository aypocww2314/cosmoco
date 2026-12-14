import React from 'react';
import { ArrowRight, Home, Play, RotateCcw, Trophy, Wrench } from 'lucide-react';
import { GameState, LevelRunSummary } from '../types/game';

interface ResultModalProps {
  mode: Extract<GameState, 'PAUSED' | 'LEVEL_COMPLETE' | 'GAME_OVER' | 'VICTORY'>;
  summary: LevelRunSummary | null;
  hasNextLevel: boolean;
  onResume: () => void;
  onRetry: () => void;
  onNextLevel: () => void;
  onOpenHangar: () => void;
  onReturnTitle: () => void;
}

export const ResultModal: React.FC<ResultModalProps> = ({
  mode,
  summary,
  hasNextLevel,
  onResume,
  onRetry,
  onNextLevel,
  onOpenHangar,
  onReturnTitle,
}) => {
  if (mode === 'PAUSED') {
    return (
      <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#03060f]/82 p-4">
        <div className="w-full max-w-md rounded-2xl border border-white/15 bg-[#0a1020]/96 p-6 sm:p-8 shadow-2xl">
          <h2 className="font-display text-xl font-semibold text-white">Полёт приостановлен</h2>
          <p className="mt-2 text-sm text-slate-400">
            Переведите дух под космический эмбиент, продолжите бой или вернитесь в меню.
          </p>

          <div className="mt-6 flex flex-col gap-3">
            <button
              type="button"
              onClick={onResume}
              className="flex items-center justify-center gap-2 rounded-xl bg-sky-500 px-5 py-3 text-sm font-semibold text-slate-950 transition-colors hover:bg-sky-400"
            >
              <Play className="h-4 w-4 fill-current" />
              <span>Продолжить полёт</span>
            </button>
            <button
              type="button"
              onClick={onRetry}
              className="flex items-center justify-center gap-2 rounded-xl border border-white/10 bg-slate-900/80 px-5 py-3 text-sm font-medium text-slate-200 transition-colors hover:border-white/25"
            >
              <RotateCcw className="h-4 w-4" />
              <span>Начать сектор заново</span>
            </button>
            <button
              type="button"
              onClick={onReturnTitle}
              className="flex items-center justify-center gap-2 rounded-xl border border-white/10 bg-slate-900/50 px-5 py-3 text-sm font-medium text-slate-400 transition-colors hover:text-white"
            >
              <Home className="h-4 w-4" />
              <span>В главное меню</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  const isWin = mode === 'LEVEL_COMPLETE' || mode === 'VICTORY';

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#03060f]/85 p-3 sm:p-4">
      <div className="max-h-[92dvh] w-full max-w-xl overflow-y-auto rounded-2xl border border-white/15 bg-[#0a1020]/96 p-5 sm:p-8 shadow-2xl">
        <div className="flex items-center gap-3 text-xs font-medium">
          {mode === 'VICTORY' && <Trophy className="h-5 w-5 text-amber-300" />}
          <span className={isWin ? 'text-emerald-300' : 'text-rose-400'}>
            {mode === 'VICTORY'
              ? 'Одиссея пройдена'
              : mode === 'LEVEL_COMPLETE'
                ? 'Сектор зачищен'
                : 'Корпус разрушен'}
          </span>
          {summary && (
            <>
              <span className="text-slate-600" aria-hidden="true">·</span>
              <span className="text-slate-400">{summary.levelName}</span>
            </>
          )}
        </div>

        <h2 className="mt-3 font-display text-xl sm:text-2xl font-bold text-white text-balance">
          {mode === 'VICTORY'
            ? 'Поздравляем! Галактика освобождена!'
            : mode === 'LEVEL_COMPLETE'
              ? 'Врата гиперпространства пройдены'
              : 'Корабль повреждён в бою'}
        </h2>

        <p className="mt-2 text-sm leading-relaxed text-slate-300">
          {mode === 'VICTORY'
            ? 'Вы прошли все пять 3D-секторов на максимальной скорости, одолели флот злых роботов и космических существ!'
            : mode === 'LEVEL_COMPLETE'
              ? 'В следующем секторе скорость полёта возрастёт! Усильте оружие и корабль в ангаре перед вылетом.'
              : 'Собранная звёздная пыль сохранена. Купите новое оружие или усильте броню в ангаре и атакуйте снова.'}
        </p>

        {summary && (
          <div className="mt-5 sm:mt-6 grid grid-cols-2 sm:grid-cols-5 gap-2.5">
            <div className="rounded-xl border border-white/10 bg-slate-900/75 p-3">
              <div className="text-[11px] text-slate-400">Пыль</div>
              <div className="mt-1 font-mono-tabular text-base font-semibold text-amber-300">
                +{summary.starlightEarned}
              </div>
            </div>
            <div className="rounded-xl border border-white/10 bg-slate-900/75 p-3">
              <div className="text-[11px] text-slate-400">Счёт</div>
              <div className="mt-1 font-mono-tabular text-base font-semibold text-white">
                {summary.scoreEarned}
              </div>
            </div>
            <div className="rounded-xl border border-white/10 bg-slate-900/75 p-3">
              <div className="text-[11px] text-slate-400">Враги</div>
              <div className="mt-1 font-mono-tabular text-base font-semibold text-rose-300">
                {summary.enemiesDestroyed}
              </div>
            </div>
            <div className="rounded-xl border border-white/10 bg-slate-900/75 p-3">
              <div className="text-[11px] text-slate-400">Викторина</div>
              <div className="mt-1 font-mono-tabular text-base font-semibold text-sky-300">
                {summary.triviaCorrect}/{summary.triviaTotal}
              </div>
            </div>
            <div className="rounded-xl border border-white/10 bg-slate-900/75 p-3 col-span-2 sm:col-span-1">
              <div className="text-[11px] text-slate-400">Корпус</div>
              <div className="mt-1 font-mono-tabular text-base font-semibold text-emerald-300">
                {summary.hullRemainingPct}%
              </div>
            </div>
          </div>
        )}

        <div className="mt-6 sm:mt-7 flex flex-wrap items-center gap-3">
          {isWin && hasNextLevel && (
            <button
              type="button"
              onClick={onNextLevel}
              className="flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-xl bg-sky-500 px-5 py-3 text-sm font-semibold text-slate-950 transition-colors hover:bg-sky-400 whitespace-nowrap"
            >
              <span>Следующий сектор</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          )}

          {!isWin && (
            <button
              type="button"
              onClick={onRetry}
              className="flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-xl bg-sky-500 px-5 py-3 text-sm font-semibold text-slate-950 transition-colors hover:bg-sky-400 whitespace-nowrap"
            >
              <RotateCcw className="h-4 w-4" />
              <span>Повторить полёт</span>
            </button>
          )}

          <button
            type="button"
            onClick={onOpenHangar}
            className="flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-white/15 bg-slate-900/85 px-5 py-3 text-sm font-medium text-white transition-colors hover:border-amber-400/50 whitespace-nowrap"
          >
            <Wrench className="h-4 w-4 text-amber-300" />
            <span>Ангар и арсенал</span>
          </button>

          <button
            type="button"
            onClick={onReturnTitle}
            className="flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-white/10 bg-slate-900/55 px-4 py-3 text-sm font-medium text-slate-300 transition-colors hover:text-white whitespace-nowrap"
          >
            <Home className="h-4 w-4" />
            <span>Меню</span>
          </button>
        </div>
      </div>
    </div>
  );
};
