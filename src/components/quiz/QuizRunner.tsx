"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Clock,
  Flag,
  Grid3X3,
  Timer,
} from "lucide-react";
import { useUserStore } from "@/hooks/useUserStore";
import { QuestionCard } from "@/components/quiz/QuestionCard";
import { QuestionPalette } from "@/components/quiz/QuestionPalette";
import { ExamResultView } from "@/components/quiz/ExamResultView";
import {
  buildFilterSummary,
  calculateExamMetrics,
  decodeFilterParams,
  filterQuestions,
  formatDuration,
  shuffleArray,
} from "@/lib/quiz-utils";
import type { ExamSessionRecord, Question } from "@/types";

export function QuizRunner() {
  const searchParams = useSearchParams();
  const paramsKey = searchParams.toString();

  const {
    store,
    questions: allQuestions,
    recordAnswer,
    recordBatchAnswers,
    toggleFavorite,
    saveExamSession,
  } = useUserStore();

  const routeConfig = useMemo(
    () => decodeFilterParams(new URLSearchParams(paramsKey)),
    [paramsKey]
  );

  // Snapshot the initial question set so answering a question in "onlyWrong" mode
  // doesn't immediately vanish from the active quiz session.
  const [snapshotState, setSnapshotState] = useState<{
    key: string;
    attempt: number;
    questions: Question[];
  } | null>(null);
  const [attempt, setAttempt] = useState(0);

  const sessionQuestions = useMemo(() => {
    if (snapshotState && snapshotState.key === paramsKey && snapshotState.attempt === attempt) {
      return snapshotState.questions;
    }

    // If explicit questionIds were passed (e.g. "Yanlış Yaptıklarımı Çalış" after an exam)
    let matched: Question[];
    if (routeConfig.questionIds.length > 0) {
      const idSet = new Set(routeConfig.questionIds);
      const map = new Map(allQuestions.map((q) => [q.id, q]));
      matched = routeConfig.questionIds
        .map((id) => map.get(id))
        .filter((q): q is Question => Boolean(q));
      if (matched.length === 0) {
        matched = allQuestions.filter((q) => idSet.has(q.id));
      }
    } else {
      matched = filterQuestions(
        allQuestions,
        routeConfig.filters,
        store.progress,
        store.favorites
      );
    }

    const ordered = routeConfig.filters.shuffleQuestions ? shuffleArray(matched) : matched;
    return routeConfig.limit > 0 ? ordered.slice(0, routeConfig.limit) : ordered;
  }, [
    snapshotState,
    paramsKey,
    attempt,
    routeConfig,
    allQuestions,
    store.progress,
    store.favorites,
  ]);

  const lockSnapshotIfNeeded = useCallback(() => {
    if (
      !snapshotState ||
      snapshotState.key !== paramsKey ||
      snapshotState.attempt !== attempt
    ) {
      setSnapshotState({ key: paramsKey, attempt, questions: sessionQuestions });
    }
  }, [snapshotState, paramsKey, attempt, sessionQuestions]);

  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number | null>>({});
  const [eliminated, setEliminated] = useState<Record<string, number[]>>({});
  const [flaggedIds, setFlaggedIds] = useState<Set<string>>(() => new Set());
  const [isFinished, setIsFinished] = useState(false);
  const [showFinishConfirm, setShowFinishConfirm] = useState(false);
  const [isPaletteOpen, setIsPaletteOpen] = useState(false);

  const initialExamSeconds = useMemo(() => {
    const fallbackMinutes = Math.max(2, Math.ceil(sessionQuestions.length * 1.5));
    const minutes = routeConfig.durationMinutes > 0 ? routeConfig.durationMinutes : fallbackMinutes;
    return minutes * 60;
  }, [routeConfig.durationMinutes, sessionQuestions.length]);

  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [finalDurationSeconds, setFinalDurationSeconds] = useState(0);

  const savedSessionRef = useRef(false);
  const answersRef = useRef(answers);
  const questionsRef = useRef(sessionQuestions);
  const elapsedRef = useRef(elapsedSeconds);

  useEffect(() => {
    answersRef.current = answers;
  }, [answers]);

  useEffect(() => {
    questionsRef.current = sessionQuestions;
  }, [sessionQuestions]);

  useEffect(() => {
    elapsedRef.current = elapsedSeconds;
  }, [elapsedSeconds]);

  const finishSession = useCallback(
    (overrideDuration?: number) => {
      if (savedSessionRef.current) {
        setIsFinished(true);
        setShowFinishConfirm(false);
        return;
      }

      const activeQuestions = questionsRef.current;
      const activeAnswers = answersRef.current;
      const duration = overrideDuration ?? elapsedRef.current;

      savedSessionRef.current = true;
      setFinalDurationSeconds(duration);
      setIsFinished(true);
      setShowFinishConfirm(false);

      if (routeConfig.mode === "exam") {
        const batch = activeQuestions
          .filter((q) => activeAnswers[q.id] !== undefined && activeAnswers[q.id] !== null)
          .map((q) => {
            const selected = activeAnswers[q.id] as number;
            return {
              questionId: q.id,
              selectedIndex: selected,
              isCorrect: selected === q.correctIndex,
            };
          });
        if (batch.length > 0) {
          recordBatchAnswers(batch);
        }
      }

      const metrics = calculateExamMetrics(
        activeQuestions,
        activeAnswers,
        routeConfig.penaltyMode
      );

      const sessionRecord: ExamSessionRecord = {
        id: `session-${Date.now()}`,
        mode: routeConfig.mode,
        completedAt: new Date().toISOString(),
        totalQuestions: metrics.totalQuestions,
        correctCount: metrics.correctCount,
        wrongCount: metrics.wrongCount,
        blankCount: metrics.blankCount,
        netScore: metrics.netScore,
        penaltyMode: routeConfig.penaltyMode,
        accuracyPercent: metrics.accuracyOfTotal,
        durationSeconds: duration,
        filterSummary: buildFilterSummary(routeConfig.filters),
        questionIds: activeQuestions.map((q) => q.id),
        answers: activeAnswers,
      };
      saveExamSession(sessionRecord);
    },
    [recordBatchAnswers, routeConfig, saveExamSession]
  );

  // Timer tick (counts up for both modes; in exam mode secondsLeft = initialExamSeconds - elapsedSeconds)
  useEffect(() => {
    if (isFinished || sessionQuestions.length === 0) return;

    const interval = window.setInterval(() => {
      setElapsedSeconds((prev) => {
        const next = prev + 1;
        if (routeConfig.mode === "exam" && next >= initialExamSeconds) {
          window.clearInterval(interval);
          finishSession(initialExamSeconds);
          return initialExamSeconds;
        }
        return next;
      });
    }, 1000);

    return () => window.clearInterval(interval);
  }, [isFinished, sessionQuestions.length, routeConfig.mode, initialExamSeconds, finishSession]);

  const secondsLeft = Math.max(0, initialExamSeconds - elapsedSeconds);
  const isUrgentTime = routeConfig.mode === "exam" && secondsLeft <= 60;

  const safeIndex = Math.min(currentIndex, Math.max(0, sessionQuestions.length - 1));
  const activeQuestion = sessionQuestions[safeIndex];
  const favoriteSet = useMemo(() => new Set(store.favorites), [store.favorites]);

  const handleSelectOption = useCallback(
    (optionIndex: number) => {
      if (!activeQuestion || isFinished) return;
      lockSnapshotIfNeeded();

      const existing = answers[activeQuestion.id];
      if (routeConfig.mode === "study") {
        // In study mode, once answered, reveal answer immediately and keep locked
        if (existing !== undefined && existing !== null) return;
        setAnswers((prev) => ({ ...prev, [activeQuestion.id]: optionIndex }));
        recordAnswer(activeQuestion.id, optionIndex, optionIndex === activeQuestion.correctIndex);
      } else {
        // In exam mode, clicking the already selected option clears it (blank)
        const nextValue = existing === optionIndex ? null : optionIndex;
        setAnswers((prev) => ({ ...prev, [activeQuestion.id]: nextValue }));
      }
    },
    [activeQuestion, answers, isFinished, lockSnapshotIfNeeded, recordAnswer, routeConfig.mode]
  );

  const handleToggleEliminate = useCallback(
    (optionIndex: number) => {
      if (!activeQuestion || isFinished) return;
      setEliminated((prev) => {
        const list = prev[activeQuestion.id] ?? [];
        const next = list.includes(optionIndex)
          ? list.filter((i) => i !== optionIndex)
          : [...list, optionIndex];
        return { ...prev, [activeQuestion.id]: next };
      });
    },
    [activeQuestion, isFinished]
  );

  const handleToggleFlag = useCallback(
    (questionId: string) => {
      setFlaggedIds((prev) => {
        const next = new Set(prev);
        if (next.has(questionId)) next.delete(questionId);
        else next.add(questionId);
        return next;
      });
    },
    []
  );

  const handleToggleFavorite = useCallback(
    (questionId: string) => {
      lockSnapshotIfNeeded();
      toggleFavorite(questionId);
    },
    [lockSnapshotIfNeeded, toggleFavorite]
  );

  const handleRetryAll = () => {
    savedSessionRef.current = false;
    setAttempt((prev) => prev + 1);
    setSnapshotState(null);
    setCurrentIndex(0);
    setAnswers({});
    setEliminated({});
    setFlaggedIds(new Set());
    setElapsedSeconds(0);
    setFinalDurationSeconds(0);
    setIsFinished(false);
    setShowFinishConfirm(false);
  };

  // Keyboard shortcuts
  useEffect(() => {
    if (isFinished || !activeQuestion || showFinishConfirm) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable)
      ) {
        return;
      }

      const key = event.key.toLowerCase();
      if (key === "arrowright") {
        event.preventDefault();
        setCurrentIndex((prev) => Math.min(sessionQuestions.length - 1, prev + 1));
      } else if (key === "arrowleft") {
        event.preventDefault();
        setCurrentIndex((prev) => Math.max(0, prev - 1));
      } else if (key === "f") {
        event.preventDefault();
        handleToggleFlag(activeQuestion.id);
      } else if (key === "b") {
        event.preventDefault();
        handleToggleFavorite(activeQuestion.id);
      } else {
        const optionMap: Record<string, number> = {
          a: 0,
          b: 1,
          c: 2,
          d: 3,
          e: 4,
          "1": 0,
          "2": 1,
          "3": 2,
          "4": 3,
          "5": 4,
        };
        if (key in optionMap && key !== "b") {
          event.preventDefault();
          handleSelectOption(optionMap[key]);
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [
    isFinished,
    activeQuestion,
    showFinishConfirm,
    sessionQuestions.length,
    handleToggleFlag,
    handleToggleFavorite,
    handleSelectOption,
  ]);

  if (sessionQuestions.length === 0) {
    return (
      <div className="mx-auto max-w-xl rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300">
          <AlertTriangle className="h-6 w-6" />
        </div>
        <h1 className="text-xl font-bold text-slate-900 dark:text-slate-50">
          Bu filtrelerle eşleşen soru bulunamadı
        </h1>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
          Filtre seçimlerinizi genişletebilir veya Yönetim Paneli üzerinden yeni sorular
          ekleyebilirsiniz.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-xl bg-teal-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-teal-700 dark:bg-teal-500 dark:text-slate-950"
          >
            <ArrowLeft className="h-4 w-4" />
            Filtrelere Dön
          </Link>
          <Link
            href="/yonetim"
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            Soru Yönetimine Git
          </Link>
        </div>
      </div>
    );
  }

  if (isFinished) {
    return (
      <ExamResultView
        questions={sessionQuestions}
        answers={answers}
        flaggedIds={flaggedIds}
        favoriteIds={favoriteSet}
        mode={routeConfig.mode}
        initialPenaltyMode={routeConfig.penaltyMode}
        durationSeconds={finalDurationSeconds}
        onToggleFavorite={handleToggleFavorite}
        onToggleFlag={handleToggleFlag}
        onRetryAll={handleRetryAll}
      />
    );
  }

  const answeredCount = sessionQuestions.filter((q) => {
    const val = answers[q.id];
    return val !== undefined && val !== null;
  }).length;
  const blankCount = sessionQuestions.length - answeredCount;
  const flaggedCount = sessionQuestions.filter((q) => flaggedIds.has(q.id)).length;
  const progressPercent = Math.round(((safeIndex + 1) / sessionQuestions.length) * 100);
  const currentSelected = answers[activeQuestion.id] ?? null;
  const revealCurrent = routeConfig.mode === "study" && currentSelected !== null;

  return (
    <div className="space-y-5">
      {/* Top Session Control Bar */}
      <div className="sticky top-[65px] z-30 rounded-2xl border border-slate-200/90 bg-white/95 p-3 shadow-sm backdrop-blur-md sm:px-5 sm:py-3.5 dark:border-slate-800 dark:bg-slate-900/95">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
              title="Filtre ekranına dön"
            >
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <div>
              <p className="text-sm font-bold text-slate-900 dark:text-slate-50">
                {routeConfig.mode === "exam" ? "Deneme Sınavı" : "Çalışma (Test) Modu"}
              </p>
              <p className="max-w-[220px] truncate text-xs text-slate-500 sm:max-w-md dark:text-slate-400">
                {buildFilterSummary(routeConfig.filters)}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Timer */}
            <div
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-sm font-bold tabular-nums ${
                isUrgentTime
                  ? "animate-pulse border-rose-400 bg-rose-50 text-rose-700 dark:border-rose-700 dark:bg-rose-950/60 dark:text-rose-300"
                  : "border-slate-200 bg-slate-50 text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              }`}
            >
              {routeConfig.mode === "exam" ? (
                <>
                  <Timer className="h-4 w-4" />
                  <span>{formatDuration(secondsLeft)}</span>
                </>
              ) : (
                <>
                  <Clock className="h-4 w-4 text-teal-600 dark:text-teal-400" />
                  <span>{formatDuration(elapsedSeconds)}</span>
                </>
              )}
            </div>

            {/* Mobile Palette Trigger */}
            <button
              type="button"
              onClick={() => setIsPaletteOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 lg:hidden dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <Grid3X3 className="h-4 w-4" />
              <span>
                {answeredCount}/{sessionQuestions.length}
              </span>
            </button>

            {/* Finish Button */}
            <button
              type="button"
              onClick={() => setShowFinishConfirm(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-teal-600 px-3.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-teal-700 sm:text-sm dark:bg-teal-500 dark:text-slate-950 dark:hover:bg-teal-400"
            >
              {routeConfig.mode === "exam" ? "Sınavı Bitir" : "Özeti Gör"}
            </button>
          </div>
        </div>

        {/* Thin Progress Line */}
        <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
          <div
            className="h-full rounded-full bg-teal-600 transition-all duration-300 dark:bg-teal-400"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      </div>

      {/* Main Layout: Question Card + Desktop Palette */}
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_280px] lg:items-start">
        <div className="space-y-4">
          <QuestionCard
            question={activeQuestion}
            questionNumber={safeIndex + 1}
            totalQuestions={sessionQuestions.length}
            selectedIndex={currentSelected}
            eliminatedIndices={eliminated[activeQuestion.id] ?? []}
            isFlagged={flaggedIds.has(activeQuestion.id)}
            isFavorite={favoriteSet.has(activeQuestion.id)}
            revealAnswer={revealCurrent}
            onSelectOption={handleSelectOption}
            onToggleEliminate={handleToggleEliminate}
            onToggleFlag={() => handleToggleFlag(activeQuestion.id)}
            onToggleFavorite={() => handleToggleFavorite(activeQuestion.id)}
          />

          {/* Prev / Next Navigation */}
          <div className="flex items-center justify-between gap-3">
            <button
              type="button"
              disabled={safeIndex === 0}
              onClick={() => setCurrentIndex((prev) => Math.max(0, prev - 1))}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-45 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <ChevronLeft className="h-4 w-4" />
              Önceki Soru
            </button>

            {safeIndex < sessionQuestions.length - 1 ? (
              <button
                type="button"
                onClick={() =>
                  setCurrentIndex((prev) =>
                    Math.min(sessionQuestions.length - 1, prev + 1)
                  )
                }
                className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-white"
              >
                Sonraki Soru
                <ChevronRight className="h-4 w-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setShowFinishConfirm(true)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-teal-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-teal-700 dark:bg-teal-500 dark:text-slate-950"
              >
                {routeConfig.mode === "exam" ? "Sınavı Bitir" : "Sonuçları Gör"}
                <ChevronRight className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>

        {/* Desktop Sidebar Palette */}
        <aside className="hidden lg:sticky lg:top-[175px] lg:block">
          <QuestionPalette
            questions={sessionQuestions}
            currentIndex={safeIndex}
            answers={answers}
            flaggedIds={flaggedIds}
            favoriteIds={favoriteSet}
            mode={routeConfig.mode}
            onJumpTo={(idx) => setCurrentIndex(idx)}
          />
        </aside>
      </div>

      {/* Mobile Palette Bottom Sheet */}
      {isPaletteOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end bg-slate-950/60 backdrop-blur-xs lg:hidden"
          onClick={() => setIsPaletteOpen(false)}
        >
          <div className="w-full" onClick={(e) => e.stopPropagation()}>
            <QuestionPalette
              questions={sessionQuestions}
              currentIndex={safeIndex}
              answers={answers}
              flaggedIds={flaggedIds}
              favoriteIds={favoriteSet}
              mode={routeConfig.mode}
              onJumpTo={(idx) => setCurrentIndex(idx)}
              onCloseMobile={() => setIsPaletteOpen(false)}
              isMobileSheet
            />
          </div>
        </div>
      )}

      {/* Finish Confirmation Modal */}
      {showFinishConfirm && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
          onClick={() => setShowFinishConfirm(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-700 dark:bg-slate-900"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="text-lg font-bold text-slate-900 dark:text-slate-50">
              {routeConfig.mode === "exam"
                ? "Deneme sınavını bitirmek istiyor musunuz?"
                : "Çalışma oturumu özetini görmek istiyor musunuz?"}
            </h2>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
              Toplam <strong>{sessionQuestions.length}</strong> sorudan{" "}
              <strong>{answeredCount}</strong> tanesini işaretlediniz.
            </p>

            {(blankCount > 0 || flaggedCount > 0) && (
              <div className="mt-4 space-y-1.5 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200">
                {blankCount > 0 && (
                  <p className="flex items-center gap-1.5">
                    <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                    <span>
                      <strong>{blankCount}</strong> soru henüz boş bırakılmış durumda.
                    </span>
                  </p>
                )}
                {flaggedCount > 0 && (
                  <p className="flex items-center gap-1.5">
                    <Flag className="h-3.5 w-3.5 shrink-0" />
                    <span>
                      <strong>{flaggedCount}</strong> soru kontrol etmek için bayraklanmış.
                    </span>
                  </p>
                )}
              </div>
            )}

            <div className="mt-6 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setShowFinishConfirm(false)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                Geri Dön
              </button>
              <button
                type="button"
                onClick={() => finishSession()}
                className="rounded-xl bg-teal-600 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-700 dark:bg-teal-500 dark:text-slate-950"
              >
                Bitir ve Sonuçları Göster
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
