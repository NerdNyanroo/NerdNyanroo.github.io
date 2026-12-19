"use client";

import { useState } from "react";
import { Bookmark, Grid3X3, X } from "lucide-react";
import type { Question, QuizMode } from "@/types";

interface QuestionPaletteProps {
  questions: Question[];
  currentIndex: number;
  answers: Record<string, number | null>;
  flaggedIds: Set<string>;
  favoriteIds: Set<string>;
  mode: QuizMode;
  onJumpTo: (index: number) => void;
  onCloseMobile?: () => void;
  isMobileSheet?: boolean;
}

type PaletteFilter = "all" | "blank" | "flagged";

export function QuestionPalette({
  questions,
  currentIndex,
  answers,
  flaggedIds,
  favoriteIds,
  mode,
  onJumpTo,
  onCloseMobile,
  isMobileSheet = false,
}: QuestionPaletteProps) {
  const [filter, setFilter] = useState<PaletteFilter>("all");

  const answeredCount = questions.filter((q) => {
    const val = answers[q.id];
    return val !== undefined && val !== null;
  }).length;
  const blankCount = questions.length - answeredCount;
  const flaggedCount = questions.filter((q) => flaggedIds.has(q.id)).length;

  const visibleItems = questions
    .map((question, index) => ({ question, index }))
    .filter(({ question }) => {
      if (filter === "blank") {
        const val = answers[question.id];
        return val === undefined || val === null;
      }
      if (filter === "flagged") {
        return flaggedIds.has(question.id);
      }
      return true;
    });

  return (
    <div
      className={`rounded-2xl border border-slate-200/90 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900/90 ${
        isMobileSheet ? "max-h-[80vh] overflow-y-auto rounded-b-none border-b-0" : ""
      }`}
    >
      <div className="mb-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Grid3X3 className="h-4 w-4 text-teal-600 dark:text-teal-400" />
          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-50">
            Soru Paleti
          </h3>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs font-medium tabular-nums text-slate-500 dark:text-slate-400">
            {answeredCount}/{questions.length} dolu
          </span>
          {onCloseMobile && (
            <button
              type="button"
              onClick={onCloseMobile}
              aria-label="Paleti kapat"
              className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="mb-3 grid grid-cols-3 gap-1 rounded-xl bg-slate-100 p-1 text-xs font-medium dark:bg-slate-800/80">
        <button
          type="button"
          onClick={() => setFilter("all")}
          className={`rounded-lg py-1.5 transition-colors ${
            filter === "all"
              ? "bg-white text-slate-900 shadow-xs dark:bg-slate-700 dark:text-slate-50"
              : "text-slate-500 hover:text-slate-800 dark:text-slate-400"
          }`}
        >
          Tümü ({questions.length})
        </button>
        <button
          type="button"
          onClick={() => setFilter("blank")}
          className={`rounded-lg py-1.5 transition-colors ${
            filter === "blank"
              ? "bg-white text-slate-900 shadow-xs dark:bg-slate-700 dark:text-slate-50"
              : "text-slate-500 hover:text-slate-800 dark:text-slate-400"
          }`}
        >
          Boş ({blankCount})
        </button>
        <button
          type="button"
          onClick={() => setFilter("flagged")}
          className={`rounded-lg py-1.5 transition-colors ${
            filter === "flagged"
              ? "bg-white text-slate-900 shadow-xs dark:bg-slate-700 dark:text-slate-50"
              : "text-slate-500 hover:text-slate-800 dark:text-slate-400"
          }`}
        >
          Bayrak ({flaggedCount})
        </button>
      </div>

      {/* Grid */}
      {visibleItems.length === 0 ? (
        <p className="py-6 text-center text-xs text-slate-500 dark:text-slate-400">
          Bu filtrede soru bulunmuyor.
        </p>
      ) : (
        <div className="grid grid-cols-5 gap-2 sm:grid-cols-6 lg:grid-cols-5">
          {visibleItems.map(({ question, index }) => {
            const selected = answers[question.id];
            const isAnswered = selected !== undefined && selected !== null;
            const isCurrent = index === currentIndex;
            const isFlagged = flaggedIds.has(question.id);
            const isFav = favoriteIds.has(question.id);

            let btnClass =
              "border-slate-200 bg-slate-50 text-slate-700 hover:border-teal-400 dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-200";

            if (isAnswered) {
              if (mode === "study") {
                if (selected === question.correctIndex) {
                  btnClass =
                    "border-emerald-500 bg-emerald-500/15 text-emerald-800 dark:border-emerald-500/60 dark:bg-emerald-950/60 dark:text-emerald-300";
                } else {
                  btnClass =
                    "border-rose-500 bg-rose-500/15 text-rose-800 dark:border-rose-500/60 dark:bg-rose-950/60 dark:text-rose-300";
                }
              } else {
                btnClass =
                  "border-teal-600 bg-teal-600 text-white dark:border-teal-500 dark:bg-teal-500 dark:text-slate-950";
              }
            }

            if (isCurrent) {
              btnClass += " ring-2 ring-teal-500 ring-offset-2 dark:ring-offset-slate-900";
            }

            return (
              <button
                key={question.id}
                type="button"
                onClick={() => {
                  onJumpTo(index);
                  onCloseMobile?.();
                }}
                aria-label={`${index + 1}. soruya git`}
                aria-current={isCurrent ? "step" : undefined}
                className={`relative flex h-10 items-center justify-center rounded-xl border text-xs font-bold tabular-nums transition-all ${btnClass}`}
              >
                {index + 1}
                {isFlagged && (
                  <span
                    className="absolute -top-1 -right-1 h-2.5 w-2.5 rounded-full bg-orange-500 ring-2 ring-white dark:ring-slate-900"
                    title="Bayraklı"
                  />
                )}
                {isFav && (
                  <Bookmark className="absolute -bottom-1 -left-1 h-3 w-3 fill-amber-400 text-amber-500 drop-shadow-xs" />
                )}
              </button>
            );
          })}
        </div>
      )}

      {/* Legend */}
      <div className="mt-4 grid grid-cols-2 gap-x-2 gap-y-1.5 border-t border-slate-100 pt-3 text-[11px] text-slate-500 dark:border-slate-800 dark:text-slate-400">
        <div className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm bg-slate-200 dark:bg-slate-700" />
          <span>Boş</span>
        </div>
        {mode === "study" ? (
          <>
            <div className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-emerald-500" />
              <span>Doğru</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-rose-500" />
              <span>Yanlış</span>
            </div>
          </>
        ) : (
          <div className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-teal-600 dark:bg-teal-500" />
            <span>İşaretli</span>
          </div>
        )}
        <div className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-orange-500" />
          <span>Bayraklı</span>
        </div>
      </div>
    </div>
  );
}
