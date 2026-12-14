import React, { useState } from 'react';
import { CheckCircle2, Compass, XCircle } from 'lucide-react';
import { TriviaQuestion } from '../types/game';

interface TriviaModalProps {
  question: TriviaQuestion;
  source: 'probe' | 'gate';
  onComplete: (correct: boolean) => void;
}

const OPTION_LETTERS = ['A', 'B', 'C', 'D'];

export const TriviaModal: React.FC<TriviaModalProps> = ({
  question,
  source,
  onComplete,
}) => {
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const isAnswered = selectedIndex !== null;
  const isCorrect = selectedIndex === question.correctIndex;

  const handleSelect = (idx: number) => {
    if (isAnswered) return;
    setSelectedIndex(idx);
  };

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#03060e]/86 p-3 sm:p-4">
      <div className="max-h-[92dvh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-white/15 bg-[#0b1121]/96 p-5 sm:p-8 shadow-2xl">
        {/* Clean text metadata header (Zero-Pill Rule) */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
          <div className="flex items-center gap-2">
            <Compass className="h-4 w-4 text-sky-400 shrink-0" />
            <span className="text-sky-300 font-medium">
              {source === 'gate' ? 'Врата сектора · Проверка знаний' : 'Научный зонд · Бонусный вопрос'}
            </span>
            <span aria-hidden="true">·</span>
            <span>{question.topic}</span>
          </div>
          <span className="font-mono-tabular text-amber-300">+45 пыли за верный ответ</span>
        </div>

        <h2 className="mt-4 font-display text-base sm:text-xl font-semibold leading-snug text-white text-balance">
          {question.question}
        </h2>

        <div className="mt-5 sm:mt-6 grid grid-cols-1 gap-2.5 sm:gap-3">
          {question.options.map((option, idx) => {
            let stateClasses =
              'border-white/10 bg-slate-900/70 text-slate-200 hover:border-sky-400/50 hover:bg-slate-800/80';

            if (isAnswered) {
              if (idx === question.correctIndex) {
                stateClasses = 'border-emerald-400/60 bg-emerald-500/15 text-emerald-100';
              } else if (idx === selectedIndex) {
                stateClasses = 'border-rose-400/60 bg-rose-500/15 text-rose-100';
              } else {
                stateClasses = 'border-white/5 bg-slate-900/40 text-slate-500';
              }
            }

            return (
              <button
                key={idx}
                type="button"
                disabled={isAnswered}
                onClick={() => handleSelect(idx)}
                className={`flex min-h-[48px] items-center justify-between gap-3.5 rounded-xl border px-4 py-3 text-left text-sm sm:text-base transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 ${stateClasses}`}
              >
                <div className="flex items-center gap-3.5">
                  <span className="font-mono-tabular text-xs font-semibold text-slate-400 w-5 shrink-0">
                    {OPTION_LETTERS[idx]}
                  </span>
                  <span>{option}</span>
                </div>
                {isAnswered && idx === question.correctIndex && (
                  <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-400" />
                )}
                {isAnswered && idx === selectedIndex && idx !== question.correctIndex && (
                  <XCircle className="h-5 w-5 shrink-0 text-rose-400" />
                )}
              </button>
            );
          })}
        </div>

        {isAnswered && (
          <div className="mt-5 sm:mt-6 rounded-xl border border-white/10 bg-slate-900/80 p-4">
            <div className="flex items-center justify-between gap-4 text-sm font-semibold">
              <span className={isCorrect ? 'text-emerald-400' : 'text-amber-300'}>
                {isCorrect
                  ? 'Верно! Начислено +45 звёздной пыли'
                  : 'Не совсем так — вот научный факт:'}
              </span>
            </div>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-300">
              {question.explanation}
            </p>
            <div className="mt-4 flex justify-end">
              <button
                type="button"
                onClick={() => onComplete(isCorrect)}
                className="min-h-[44px] rounded-xl bg-sky-500 px-6 py-2.5 text-sm font-semibold text-slate-950 transition-colors hover:bg-sky-400 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-300"
              >
                {source === 'gate' ? 'Завершить сектор' : 'Продолжить полёт'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
