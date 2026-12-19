"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Award,
  BarChart3,
  CheckCircle2,
  Clock,
  Home,
  MinusCircle,
  RotateCcw,
  XCircle,
} from "lucide-react";
import { EMPTY_FILTERS, getAccuracyColorClass } from "@/data/constants";
import { QuestionCard } from "@/components/quiz/QuestionCard";
import {
  calculateExamMetrics,
  encodeFilterParams,
  formatDuration,
} from "@/lib/quiz-utils";
import type { PenaltyMode, Question, QuizMode } from "@/types";

interface ExamResultViewProps {
  questions: Question[];
  answers: Record<string, number | null>;
  flaggedIds: Set<string>;
  favoriteIds: Set<string>;
  mode: QuizMode;
  initialPenaltyMode: PenaltyMode;
  durationSeconds: number;
  onToggleFavorite: (questionId: string) => void;
  onToggleFlag: (questionId: string) => void;
  onRetryAll: () => void;
}

type ReviewTab = "all" | "wrong" | "blank" | "flagged";

export function ExamResultView({
  questions,
  answers,
  flaggedIds,
  favoriteIds,
  mode,
  initialPenaltyMode,
  durationSeconds,
  onToggleFavorite,
  onToggleFlag,
  onRetryAll,
}: ExamResultViewProps) {
  const router = useRouter();
  const [penaltyMode, setPenaltyMode] = useState<PenaltyMode>(initialPenaltyMode);
  const [reviewTab, setReviewTab] = useState<ReviewTab>("all");

  const metrics = useMemo(
    () => calculateExamMetrics(questions, answers, penaltyMode),
    [questions, answers, penaltyMode]
  );

  const wrongIds = useMemo(
    () =>
      questions
        .filter((q) => {
          const sel = answers[q.id];
          return sel !== undefined && sel !== null && sel !== q.correctIndex;
        })
        .map((q) => q.id),
    [questions, answers]
  );

  const blankCount = metrics.blankCount;
  const flaggedCount = questions.filter((q) => flaggedIds.has(q.id)).length;

  const filteredReview = useMemo(() => {
    return questions
      .map((q, index) => ({ q, index }))
      .filter(({ q }) => {
        const sel = answers[q.id];
        if (reviewTab === "wrong") {
          return sel !== undefined && sel !== null && sel !== q.correctIndex;
        }
        if (reviewTab === "blank") {
          return sel === undefined || sel === null;
        }
        if (reviewTab === "flagged") {
          return flaggedIds.has(q.id);
        }
        return true;
      });
  }, [questions, answers, flaggedIds, reviewTab]);

  const handleStudyWrong = () => {
    if (wrongIds.length === 0) return;
    const query = encodeFilterParams({
      mode: "study",
      penaltyMode,
      filters: EMPTY_FILTERS,
      questionIds: wrongIds,
    });
    router.push(`/coz?${query}`);
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <section className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900/90">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-start gap-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-teal-600 text-white shadow-sm dark:bg-teal-500 dark:text-slate-950">
              <Award className="h-6 w-6" />
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-teal-700 dark:text-teal-400">
                {mode === "exam" ? "Deneme Sınavı Tamamlandı" : "Çalışma Oturumu Özeti"}
              </p>
              <h1 className="mt-1 text-2xl font-bold text-slate-900 dark:text-slate-50">
                Performans &amp; Çözüm Analizi
              </h1>
              <p className="mt-1 flex items-center gap-1.5 text-sm text-slate-500 dark:text-slate-400">
                <Clock className="h-4 w-4" />
                <span>Geçen süre: {formatDuration(durationSeconds)}</span>
                <span className="mx-1">·</span>
                <span>{metrics.totalQuestions} soru</span>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Net kuralı:
            </span>
            <button
              type="button"
              onClick={() => setPenaltyMode("four_to_one")}
              className={`rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors ${
                penaltyMode === "four_to_one"
                  ? "border-teal-600 bg-teal-600 text-white dark:border-teal-500 dark:bg-teal-500 dark:text-slate-950"
                  : "border-slate-200 bg-slate-50 text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              }`}
            >
              4Y = 1D
            </button>
            <button
              type="button"
              onClick={() => setPenaltyMode("none")}
              className={`rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors ${
                penaltyMode === "none"
                  ? "border-teal-600 bg-teal-600 text-white dark:border-teal-500 dark:bg-teal-500 dark:text-slate-950"
                  : "border-slate-200 bg-slate-50 text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              }`}
            >
              Yanlış Götürmez
            </button>
          </div>
        </div>

        {/* Summary KPI Cards */}
        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          <div className="rounded-xl border border-teal-200/80 bg-teal-50/70 p-4 dark:border-teal-900/60 dark:bg-teal-950/30">
            <p className="text-xs font-medium text-teal-800 dark:text-teal-300">Net</p>
            <p className="mt-1 text-3xl font-bold tabular-nums text-teal-900 dark:text-teal-100">
              {metrics.netScore}
            </p>
            <p className="mt-0.5 text-[11px] text-teal-700/80 dark:text-teal-300/80">
              {penaltyMode === "four_to_one" ? "4 yanlış 1 doğru" : "Ceza yok"}
            </p>
          </div>

          <div className="rounded-xl border border-emerald-200/80 bg-emerald-50/70 p-4 dark:border-emerald-900/60 dark:bg-emerald-950/30">
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-emerald-800 dark:text-emerald-300">
                Doğru
              </p>
              <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
            </div>
            <p className="mt-1 text-3xl font-bold tabular-nums text-emerald-900 dark:text-emerald-100">
              {metrics.correctCount}
            </p>
          </div>

          <div className="rounded-xl border border-rose-200/80 bg-rose-50/70 p-4 dark:border-rose-900/60 dark:bg-rose-950/30">
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-rose-800 dark:text-rose-300">
                Yanlış
              </p>
              <XCircle className="h-4 w-4 text-rose-600 dark:text-rose-400" />
            </div>
            <p className="mt-1 text-3xl font-bold tabular-nums text-rose-900 dark:text-rose-100">
              {metrics.wrongCount}
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-700 dark:bg-slate-800/60">
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-slate-600 dark:text-slate-300">Boş</p>
              <MinusCircle className="h-4 w-4 text-slate-400" />
            </div>
            <p className="mt-1 text-3xl font-bold tabular-nums text-slate-900 dark:text-slate-100">
              {metrics.blankCount}
            </p>
          </div>

          <div className="col-span-2 rounded-xl border border-indigo-200/80 bg-indigo-50/70 p-4 sm:col-span-1 dark:border-indigo-900/60 dark:bg-indigo-950/30">
            <p className="text-xs font-medium text-indigo-800 dark:text-indigo-300">
              Başarı Oranı
            </p>
            <p className="mt-1 text-3xl font-bold tabular-nums text-indigo-900 dark:text-indigo-100">
              %{metrics.accuracyOfTotal}
            </p>
            <p className="mt-0.5 text-[11px] text-indigo-700/80 dark:text-indigo-300/80">
              Çözülenlerde: %{metrics.accuracyOfAnswered}
            </p>
          </div>
        </div>

        {/* Actions */}
        <div className="mt-6 flex flex-wrap gap-2.5">
          {wrongIds.length > 0 && (
            <button
              type="button"
              onClick={handleStudyWrong}
              className="inline-flex items-center gap-2 rounded-xl bg-rose-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-rose-700"
            >
              <XCircle className="h-4 w-4" />
              Yanlış Yaptıklarımı Çalış ({wrongIds.length})
            </button>
          )}
          <button
            type="button"
            onClick={onRetryAll}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-800 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
          >
            <RotateCcw className="h-4 w-4" />
            Aynı Seti Tekrar Çöz
          </button>
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-xl bg-teal-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-teal-700 dark:bg-teal-500 dark:text-slate-950 dark:hover:bg-teal-400"
          >
            <Home className="h-4 w-4" />
            Yeni Filtreye Dön
          </Link>
          <Link
            href="/istatistik"
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-800 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
          >
            <BarChart3 className="h-4 w-4" />
            Genel İstatistikler
          </Link>
        </div>
      </section>

      {/* Topic / Subject & Committee Analysis */}
      <div className={`grid gap-6 ${metrics.byCommittee.length > 1 ? "md:grid-cols-2" : ""}`}>
        <section className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900/90">
          <h2 className="mb-4 text-base font-semibold text-slate-900 dark:text-slate-50">
            Ders Bazlı Başarı Analizi
          </h2>
          <div className="space-y-4">
            {metrics.bySubject.map((item) => {
              const color = getAccuracyColorClass(item.accuracyPercent);
              return (
                <div key={item.name} className="space-y-1.5">
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-medium text-slate-800 dark:text-slate-100">
                      {item.name}
                    </span>
                    <span className={`font-bold tabular-nums ${color.text}`}>
                      %{item.accuracyPercent}{" "}
                      <span className="text-xs font-normal text-slate-500 dark:text-slate-400">
                        ({item.correct}D / {item.wrong}Y / {item.blank}B)
                      </span>
                    </span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                    <div
                      className={`h-full rounded-full transition-all ${color.bar}`}
                      style={{ width: `${item.accuracyPercent}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {metrics.byCommittee.length > 1 && (
          <section className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900/90">
            <h2 className="mb-4 text-base font-semibold text-slate-900 dark:text-slate-50">
              Kurul / Komite Bazlı Analiz
            </h2>
            <div className="space-y-4">
              {metrics.byCommittee.map((item) => {
                const color = getAccuracyColorClass(item.accuracyPercent);
                return (
                  <div key={item.name} className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2 text-sm">
                      <span className="truncate font-medium text-slate-800 dark:text-slate-100">
                        {item.name}
                      </span>
                      <span className={`shrink-0 font-bold tabular-nums ${color.text}`}>
                        %{item.accuracyPercent}{" "}
                        <span className="text-xs font-normal text-slate-500 dark:text-slate-400">
                          ({item.correct}D / {item.wrong}Y / {item.blank}B)
                        </span>
                      </span>
                    </div>
                    <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                      <div
                        className={`h-full rounded-full transition-all ${color.bar}`}
                        style={{ width: `${item.accuracyPercent}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}
      </div>

      {/* Detailed Solution Review */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-bold text-slate-900 dark:text-slate-50">
            Detaylı Çözüm İnceleme
          </h2>
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                { id: "all", label: `Tümü (${questions.length})` },
                { id: "wrong", label: `Yanlışlar (${wrongIds.length})` },
                { id: "blank", label: `Boşlar (${blankCount})` },
                { id: "flagged", label: `Bayraklılar (${flaggedCount})` },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setReviewTab(tab.id)}
                className={`rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors ${
                  reviewTab === tab.id
                    ? "border-teal-600 bg-teal-600 text-white dark:border-teal-500 dark:bg-teal-500 dark:text-slate-950"
                    : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {filteredReview.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900/70 dark:text-slate-400">
            Bu sekmede gösterilecek soru bulunmuyor.
          </div>
        ) : (
          <div className="space-y-5">
            {filteredReview.map(({ q, index }) => (
              <QuestionCard
                key={q.id}
                question={q}
                questionNumber={index + 1}
                totalQuestions={questions.length}
                selectedIndex={answers[q.id] ?? null}
                eliminatedIndices={[]}
                isFlagged={flaggedIds.has(q.id)}
                isFavorite={favoriteIds.has(q.id)}
                revealAnswer
                disabled
                onSelectOption={() => {}}
                onToggleEliminate={() => {}}
                onToggleFlag={() => onToggleFlag(q.id)}
                onToggleFavorite={() => onToggleFavorite(q.id)}
              />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
