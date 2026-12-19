"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Bookmark,
  BookOpen,
  CheckCircle2,
  Clock,
  Filter,
  Flame,
  Minus,
  Plus,
  RotateCcw,
  Search,
  Shuffle,
  Sparkles,
  Target,
  Timer,
  XCircle,
} from "lucide-react";
import { EMPTY_FILTERS } from "@/data/constants";
import { useUserStore } from "@/hooks/useUserStore";
import {
  computeDashboardStats,
  encodeFilterParams,
  extractDynamicFacets,
  filterQuestions,
  formatAcademicYear,
} from "@/lib/quiz-utils";
import type { FilterState, PenaltyMode, QuizMode } from "@/types";

const LIMIT_OPTIONS = [
  { value: 0, label: "Tümü" },
  { value: 20, label: "20" },
  { value: 50, label: "50" },
  { value: 100, label: "100" },
];

export function FilterWorkspace() {
  const router = useRouter();
  const { store, questions } = useUserStore();

  const [filters, setFilters] = useState<FilterState>(EMPTY_FILTERS);
  const [mode, setMode] = useState<QuizMode>("study");
  const [penaltyMode, setPenaltyMode] = useState<PenaltyMode>("four_to_one");
  const [questionLimit, setQuestionLimit] = useState<number>(0);
  const [customDurationMinutes, setCustomDurationMinutes] = useState<number | null>(null);

  const facets = useMemo(() => extractDynamicFacets(questions), [questions]);
  const stats = useMemo(
    () => computeDashboardStats(questions, store.progress, store.favorites, store.sessions),
    [questions, store.progress, store.favorites, store.sessions]
  );

  const matchedQuestions = useMemo(
    () => filterQuestions(questions, filters, store.progress, store.favorites),
    [questions, filters, store.progress, store.favorites]
  );

  const effectiveCount =
    questionLimit > 0 ? Math.min(questionLimit, matchedQuestions.length) : matchedQuestions.length;

  const recommendedMinutes = Math.max(2, Math.ceil(effectiveCount * 1.2));
  const durationMinutes = customDurationMinutes ?? recommendedMinutes;

  const quickExamCount = Math.min(50, questions.length);
  const quickExamMinutes = Math.max(2, Math.ceil(quickExamCount * 1.2));

  const toggleYear = (year: number) => {
    setFilters((prev) => ({
      ...prev,
      years: prev.years.includes(year)
        ? prev.years.filter((y) => y !== year)
        : [...prev.years, year],
    }));
  };

  const toggleCommittee = (committee: string) => {
    setFilters((prev) => ({
      ...prev,
      committees: prev.committees.includes(committee)
        ? prev.committees.filter((c) => c !== committee)
        : [...prev.committees, committee],
    }));
  };

  const toggleSubject = (subject: string) => {
    setFilters((prev) => ({
      ...prev,
      subjects: prev.subjects.includes(subject)
        ? prev.subjects.filter((s) => s !== subject)
        : [...prev.subjects, subject],
    }));
  };

  const clearAllFilters = () => {
    setFilters(EMPTY_FILTERS);
    setQuestionLimit(0);
    setCustomDurationMinutes(null);
  };

  const hasActiveFilters =
    filters.years.length > 0 ||
    filters.committees.length > 0 ||
    filters.subjects.length > 0 ||
    filters.onlyWrong ||
    filters.onlyFavorites ||
    filters.onlyUnanswered ||
    filters.searchQuery.trim().length > 0;

  const countByYear = (year: number) => questions.filter((q) => q.year === year).length;
  const countByCommittee = (committee: string) =>
    questions.filter((q) => q.committee === committee).length;
  const countBySubject = (subject: string) =>
    questions.filter((q) => q.subject === subject).length;

  const handleStartSession = () => {
    if (matchedQuestions.length === 0) return;
    const query = encodeFilterParams({
      mode,
      durationMinutes: mode === "exam" ? durationMinutes : undefined,
      penaltyMode,
      limit: questionLimit > 0 ? questionLimit : undefined,
      filters,
    });
    router.push(`/coz?${query}`);
  };

  const startQuickWrong = () => {
    const query = encodeFilterParams({
      mode: "study",
      penaltyMode,
      filters: { ...EMPTY_FILTERS, onlyWrong: true },
    });
    router.push(`/coz?${query}`);
  };

  const startQuickFavorites = () => {
    const query = encodeFilterParams({
      mode: "study",
      penaltyMode,
      filters: { ...EMPTY_FILTERS, onlyFavorites: true },
    });
    router.push(`/coz?${query}`);
  };

  const startQuickExam = () => {
    const query = encodeFilterParams({
      mode: "exam",
      durationMinutes: quickExamMinutes,
      penaltyMode,
      limit: quickExamCount < questions.length ? quickExamCount : undefined,
      filters: { ...EMPTY_FILTERS, shuffleQuestions: true },
    });
    router.push(`/coz?${query}`);
  };

  const showCommitteeFilter = facets.committees.length > 1;

  return (
    <div className="space-y-6">
      {/* Compact Hero + Summary Strip */}
      <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-6 dark:border-slate-800 dark:bg-slate-900/80">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-teal-50 px-2.5 py-1 text-xs font-medium text-teal-700 dark:bg-teal-950/60 dark:text-teal-300">
              <Sparkles className="h-3.5 w-3.5" />
              <span>Tıp Fakültesi Dönem 2 · 2. Kurul (TEM 2)</span>
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-slate-50">
              Kurul ve Çıkmış Sınav Soruları
            </h1>
            <p className="max-w-2xl text-sm leading-relaxed text-slate-600 dark:text-slate-400">
              Sınav yılı ve ders filtreleriyle hedefe yönelik çalışın; anında çözümlü test
              modunu veya geri sayımlı gerçek sınav simülasyonunu başlatın.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:shrink-0">
            <div className="rounded-xl border border-slate-200/80 bg-slate-50 px-3.5 py-2.5 dark:border-slate-800 dark:bg-slate-800/50">
              <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                Toplam Soru
              </p>
              <p className="mt-0.5 text-xl font-bold tabular-nums text-slate-900 dark:text-slate-50">
                {stats.totalQuestions}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200/80 bg-slate-50 px-3.5 py-2.5 dark:border-slate-800 dark:bg-slate-800/50">
              <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                Çözülen
              </p>
              <p className="mt-0.5 text-xl font-bold tabular-nums text-teal-700 dark:text-teal-400">
                {stats.answeredUnique}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200/80 bg-slate-50 px-3.5 py-2.5 dark:border-slate-800 dark:bg-slate-800/50">
              <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                Başarı
              </p>
              <p className="mt-0.5 text-xl font-bold tabular-nums text-emerald-700 dark:text-emerald-400">
                %{stats.overallAccuracyPercent}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200/80 bg-slate-50 px-3.5 py-2.5 dark:border-slate-800 dark:bg-slate-800/50">
              <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                Yanlış / Favori
              </p>
              <p className="mt-0.5 text-xl font-bold tabular-nums text-slate-900 dark:text-slate-50">
                <span className="text-rose-600 dark:text-rose-400">{stats.wrongPoolCount}</span>
                <span className="mx-1 text-sm font-normal text-slate-400">/</span>
                <span className="text-amber-600 dark:text-amber-400">{stats.favoritesCount}</span>
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Quick Start Cards */}
      <section className="grid gap-3 sm:grid-cols-3">
        <button
          type="button"
          onClick={startQuickWrong}
          disabled={stats.wrongPoolCount === 0}
          className="group flex items-center justify-between rounded-2xl border border-rose-200/80 bg-rose-50/70 p-4 text-left transition-all hover:border-rose-300 hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-55 dark:border-rose-900/50 dark:bg-rose-950/25 dark:hover:border-rose-800 dark:hover:bg-rose-950/40"
        >
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-100 text-rose-600 dark:bg-rose-900/50 dark:text-rose-300">
              <XCircle className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-semibold text-slate-900 dark:text-slate-50">
                Yanlışlarımı Tekrarla
              </p>
              <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
                {stats.wrongPoolCount > 0
                  ? `${stats.wrongPoolCount} soru tekrar bekliyor`
                  : "Henüz yanlış işaretlenen soru yok"}
              </p>
            </div>
          </div>
          <ArrowRight className="h-4 w-4 shrink-0 text-rose-500 transition-transform group-hover:translate-x-0.5" />
        </button>

        <button
          type="button"
          onClick={startQuickFavorites}
          disabled={stats.favoritesCount === 0}
          className="group flex items-center justify-between rounded-2xl border border-amber-200/80 bg-amber-50/70 p-4 text-left transition-all hover:border-amber-300 hover:bg-amber-50 disabled:cursor-not-allowed disabled:opacity-55 dark:border-amber-900/50 dark:bg-amber-950/25 dark:hover:border-amber-800 dark:hover:bg-amber-950/40"
        >
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-600 dark:bg-amber-900/50 dark:text-amber-300">
              <Bookmark className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-semibold text-slate-900 dark:text-slate-50">
                Favori Sorularım
              </p>
              <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
                {stats.favoritesCount > 0
                  ? `${stats.favoritesCount} soru tekrara alındı`
                  : "Henüz favoriye eklenen soru yok"}
              </p>
            </div>
          </div>
          <ArrowRight className="h-4 w-4 shrink-0 text-amber-500 transition-transform group-hover:translate-x-0.5" />
        </button>

        <button
          type="button"
          onClick={startQuickExam}
          disabled={questions.length === 0}
          className="group flex items-center justify-between rounded-2xl border border-teal-200/80 bg-teal-50/70 p-4 text-left transition-all hover:border-teal-300 hover:bg-teal-50 disabled:cursor-not-allowed disabled:opacity-55 dark:border-teal-900/50 dark:bg-teal-950/25 dark:hover:border-teal-800 dark:hover:bg-teal-950/40"
        >
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-teal-100 text-teal-700 dark:bg-teal-900/50 dark:text-teal-300">
              <Flame className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-semibold text-slate-900 dark:text-slate-50">
                Hızlı Karma Deneme
              </p>
              <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
                {quickExamCount} karışık soru · {quickExamMinutes} dk
              </p>
            </div>
          </div>
          <ArrowRight className="h-4 w-4 shrink-0 text-teal-600 transition-transform group-hover:translate-x-0.5 dark:text-teal-400" />
        </button>
      </section>

      {/* Main Split: Filters + Sticky Session Launcher */}
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start">
        {/* Filter Panel */}
        <section className="space-y-6 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-6 dark:border-slate-800 dark:bg-slate-900/80">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-4 dark:border-slate-800">
            <div className="flex items-center gap-2">
              <Filter className="h-4 w-4 text-teal-600 dark:text-teal-400" />
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-50">
                Kategorilendirme ve Filtreleme
              </h2>
            </div>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={clearAllFilters}
                className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Tüm Filtreleri Temizle
              </button>
            )}
          </div>

          {/* Search */}
          <div>
            <label
              htmlFor="question-search"
              className="mb-2 block text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400"
            >
              Anahtar Kelime / Konu Ara
            </label>
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                id="question-search"
                type="text"
                value={filters.searchQuery}
                onChange={(e) =>
                  setFilters((prev) => ({ ...prev, searchQuery: e.target.value }))
                }
                placeholder="Örn: Koch üçgeni, KOAH, sürfaktan, troponin..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pr-4 pl-10 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-500/20 dark:border-slate-700 dark:bg-slate-950/60 dark:text-slate-100 dark:focus:border-teal-400 dark:focus:bg-slate-900"
              />
            </div>
          </div>

          {/* Special Toggle Filters */}
          <div>
            <p className="mb-2.5 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              Özel Filtreler
            </p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() =>
                  setFilters((prev) => ({ ...prev, onlyWrong: !prev.onlyWrong }))
                }
                className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-medium transition-all ${
                  filters.onlyWrong
                    ? "border-rose-500 bg-rose-600 text-white shadow-sm dark:border-rose-500 dark:bg-rose-600"
                    : "border-slate-200 bg-slate-50 text-slate-700 hover:border-rose-300 hover:text-rose-700 dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-200 dark:hover:border-rose-700"
                }`}
              >
                <XCircle className="h-3.5 w-3.5" />
                <span>Sadece Yanlış Yaptıklarım</span>
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[10px] tabular-nums ${
                    filters.onlyWrong
                      ? "bg-white/20 text-white"
                      : "bg-slate-200/80 text-slate-700 dark:bg-slate-700 dark:text-slate-200"
                  }`}
                >
                  {stats.wrongPoolCount}
                </span>
              </button>

              <button
                type="button"
                onClick={() =>
                  setFilters((prev) => ({ ...prev, onlyFavorites: !prev.onlyFavorites }))
                }
                className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-medium transition-all ${
                  filters.onlyFavorites
                    ? "border-amber-500 bg-amber-500 text-white shadow-sm dark:border-amber-500 dark:bg-amber-500 dark:text-slate-950"
                    : "border-slate-200 bg-slate-50 text-slate-700 hover:border-amber-300 hover:text-amber-700 dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-200 dark:hover:border-amber-700"
                }`}
              >
                <Bookmark className="h-3.5 w-3.5" />
                <span>Favoriye/Tekrara Aldıklarım</span>
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[10px] tabular-nums ${
                    filters.onlyFavorites
                      ? "bg-white/25 text-white dark:bg-slate-950/20 dark:text-slate-950"
                      : "bg-slate-200/80 text-slate-700 dark:bg-slate-700 dark:text-slate-200"
                  }`}
                >
                  {stats.favoritesCount}
                </span>
              </button>

              <button
                type="button"
                onClick={() =>
                  setFilters((prev) => ({ ...prev, onlyUnanswered: !prev.onlyUnanswered }))
                }
                className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-medium transition-all ${
                  filters.onlyUnanswered
                    ? "border-sky-600 bg-sky-600 text-white shadow-sm"
                    : "border-slate-200 bg-slate-50 text-slate-700 hover:border-sky-300 hover:text-sky-700 dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-200 dark:hover:border-sky-700"
                }`}
              >
                <Target className="h-3.5 w-3.5" />
                <span>Sadece Çözülmemişler</span>
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[10px] tabular-nums ${
                    filters.onlyUnanswered
                      ? "bg-white/20 text-white"
                      : "bg-slate-200/80 text-slate-700 dark:bg-slate-700 dark:text-slate-200"
                  }`}
                >
                  {stats.unansweredCount}
                </span>
              </button>

              <button
                type="button"
                onClick={() =>
                  setFilters((prev) => ({
                    ...prev,
                    shuffleQuestions: !prev.shuffleQuestions,
                  }))
                }
                className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-medium transition-all ${
                  filters.shuffleQuestions
                    ? "border-teal-600 bg-teal-600 text-white shadow-sm dark:border-teal-500 dark:bg-teal-500 dark:text-slate-950"
                    : "border-slate-200 bg-slate-50 text-slate-700 hover:border-teal-300 hover:text-teal-700 dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-200 dark:hover:border-teal-700"
                }`}
              >
                <Shuffle className="h-3.5 w-3.5" />
                <span>Soruları Karıştır</span>
              </button>
            </div>
          </div>

          {/* Academic Year Chips — strictly derived from actual questions */}
          <div>
            <div className="mb-2.5 flex items-center justify-between">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                Sınav Yılı
              </p>
              {filters.years.length > 0 && (
                <button
                  type="button"
                  onClick={() => setFilters((prev) => ({ ...prev, years: [] }))}
                  className="text-xs font-medium text-teal-700 hover:underline dark:text-teal-400"
                >
                  Temizle
                </button>
              )}
            </div>
            <div className="flex flex-wrap gap-2">
              {facets.years.map((year) => {
                const active = filters.years.includes(year);
                const count = countByYear(year);
                return (
                  <button
                    key={year}
                    type="button"
                    onClick={() => toggleYear(year)}
                    className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-1.5 text-sm font-medium transition-all ${
                      active
                        ? "border-teal-600 bg-teal-600 text-white shadow-sm dark:border-teal-500 dark:bg-teal-500 dark:text-slate-950"
                        : "border-slate-200 bg-white text-slate-700 hover:border-teal-400 hover:bg-teal-50/40 dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-200 dark:hover:border-teal-600"
                    }`}
                  >
                    <span className="tabular-nums">{formatAcademicYear(year)}</span>
                    <span
                      className={`text-[11px] tabular-nums ${
                        active
                          ? "text-white/80 dark:text-slate-950/75"
                          : "text-slate-400 dark:text-slate-400"
                      }`}
                    >
                      ({count})
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Committee Chips — shown only when multiple committees exist */}
          {showCommitteeFilter && (
            <div>
              <div className="mb-2.5 flex items-center justify-between">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                  Kurul / Komite
                </p>
                {filters.committees.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setFilters((prev) => ({ ...prev, committees: [] }))}
                    className="text-xs font-medium text-teal-700 hover:underline dark:text-teal-400"
                  >
                    Temizle
                  </button>
                )}
              </div>
              <div className="flex flex-wrap gap-2">
                {facets.committees.map((committee) => {
                  const active = filters.committees.includes(committee);
                  const count = countByCommittee(committee);
                  return (
                    <button
                      key={committee}
                      type="button"
                      onClick={() => toggleCommittee(committee)}
                      className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-sm font-medium transition-all ${
                        active
                          ? "border-teal-600 bg-teal-600 text-white shadow-sm dark:border-teal-500 dark:bg-teal-500 dark:text-slate-950"
                          : "border-slate-200 bg-white text-slate-700 hover:border-teal-400 hover:bg-teal-50/40 dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-200 dark:hover:border-teal-600"
                      }`}
                    >
                      <span>{committee}</span>
                      <span
                        className={`text-[11px] tabular-nums ${
                          active
                            ? "text-white/80 dark:text-slate-950/75"
                            : "text-slate-400 dark:text-slate-400"
                        }`}
                      >
                        ({count})
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Subject Chips — strictly derived from actual questions */}
          <div>
            <div className="mb-2.5 flex items-center justify-between">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                Ders
              </p>
              {filters.subjects.length > 0 && (
                <button
                  type="button"
                  onClick={() => setFilters((prev) => ({ ...prev, subjects: [] }))}
                  className="text-xs font-medium text-teal-700 hover:underline dark:text-teal-400"
                >
                  Temizle
                </button>
              )}
            </div>
            <div className="flex flex-wrap gap-2">
              {facets.subjects.map((subject) => {
                const active = filters.subjects.includes(subject);
                const count = countBySubject(subject);
                return (
                  <button
                    key={subject}
                    type="button"
                    onClick={() => toggleSubject(subject)}
                    className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-sm font-medium transition-all ${
                      active
                        ? "border-teal-600 bg-teal-600 text-white shadow-sm dark:border-teal-500 dark:bg-teal-500 dark:text-slate-950"
                        : "border-slate-200 bg-white text-slate-700 hover:border-teal-400 hover:bg-teal-50/40 dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-200 dark:hover:border-teal-600"
                    }`}
                  >
                    <span>{subject}</span>
                    <span
                      className={`text-[11px] tabular-nums ${
                        active
                          ? "text-white/80 dark:text-slate-950/75"
                          : "text-slate-400 dark:text-slate-400"
                      }`}
                    >
                      ({count})
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* Session Launcher Card */}
        <aside className="space-y-5 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm lg:sticky lg:top-24 sm:p-6 dark:border-slate-800 dark:bg-slate-900/90">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                Seçilen Havuz
              </p>
              <p className="mt-1 text-3xl font-bold tabular-nums text-slate-900 dark:text-slate-50">
                {effectiveCount}{" "}
                <span className="text-base font-medium text-slate-500 dark:text-slate-400">
                  soru
                </span>
              </p>
              {questionLimit > 0 && matchedQuestions.length > questionLimit && (
                <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                  Toplam {matchedQuestions.length} eşleşmeden ilk {effectiveCount} soru
                </p>
              )}
            </div>
            <div
              className={`flex h-12 w-12 items-center justify-center rounded-2xl ${
                matchedQuestions.length > 0
                  ? "bg-teal-50 text-teal-600 dark:bg-teal-950/60 dark:text-teal-300"
                  : "bg-slate-100 text-slate-400 dark:bg-slate-800 dark:text-slate-500"
              }`}
            >
              <CheckCircle2 className="h-6 w-6" />
            </div>
          </div>

          {/* Question Limit Selector */}
          <div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              Soru Sayısı Limiti
            </p>
            <div className="grid grid-cols-4 gap-1.5">
              {LIMIT_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => {
                    setQuestionLimit(opt.value);
                    setCustomDurationMinutes(null);
                  }}
                  className={`rounded-lg border py-1.5 text-xs font-semibold transition-colors ${
                    questionLimit === opt.value
                      ? "border-teal-600 bg-teal-600 text-white dark:border-teal-500 dark:bg-teal-500 dark:text-slate-950"
                      : "border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2.5">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              Çözüm Modu
            </p>
            <button
              type="button"
              onClick={() => setMode("study")}
              className={`w-full rounded-xl border p-3.5 text-left transition-all ${
                mode === "study"
                  ? "border-teal-600 bg-teal-50/70 ring-1 ring-teal-600/30 dark:border-teal-500 dark:bg-teal-950/40"
                  : "border-slate-200 bg-slate-50/50 hover:border-slate-300 dark:border-slate-700 dark:bg-slate-800/40 dark:hover:border-slate-600"
              }`}
            >
              <div className="flex items-center gap-2.5">
                <BookOpen
                  className={`h-4 w-4 ${
                    mode === "study"
                      ? "text-teal-700 dark:text-teal-300"
                      : "text-slate-500 dark:text-slate-400"
                  }`}
                />
                <span className="text-sm font-semibold text-slate-900 dark:text-slate-50">
                  Çalışma (Test) Modu
                </span>
              </div>
              <p className="mt-1 pl-6 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                Her şık işaretlendiğinde doğru cevap ve detaylı çözüm anında açılır.
              </p>
            </button>

            <button
              type="button"
              onClick={() => setMode("exam")}
              className={`w-full rounded-xl border p-3.5 text-left transition-all ${
                mode === "exam"
                  ? "border-teal-600 bg-teal-50/70 ring-1 ring-teal-600/30 dark:border-teal-500 dark:bg-teal-950/40"
                  : "border-slate-200 bg-slate-50/50 hover:border-slate-300 dark:border-slate-700 dark:bg-slate-800/40 dark:hover:border-slate-600"
              }`}
            >
              <div className="flex items-center gap-2.5">
                <Timer
                  className={`h-4 w-4 ${
                    mode === "exam"
                      ? "text-teal-700 dark:text-teal-300"
                      : "text-slate-500 dark:text-slate-400"
                  }`}
                />
                <span className="text-sm font-semibold text-slate-900 dark:text-slate-50">
                  Deneme (Sınav) Modu
                </span>
              </div>
              <p className="mt-1 pl-6 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                Geri sayımlı sınav simülasyonu; net, başarı yüzdesi ve konu analizi sonda
                sunulur.
              </p>
            </button>
          </div>

          {mode === "exam" && (
            <div className="space-y-4 rounded-xl border border-slate-200/80 bg-slate-50/80 p-3.5 dark:border-slate-800 dark:bg-slate-950/50">
              <div>
                <div className="mb-1.5 flex items-center justify-between text-xs font-medium text-slate-600 dark:text-slate-300">
                  <span className="inline-flex items-center gap-1.5">
                    <Clock className="h-3.5 w-3.5 text-teal-600 dark:text-teal-400" />
                    Sınav Süresi
                  </span>
                  <span className="text-[11px] text-slate-400">
                    Önerilen: {recommendedMinutes} dk
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    aria-label="Süreyi azalt"
                    onClick={() =>
                      setCustomDurationMinutes(Math.max(1, durationMinutes - 1))
                    }
                    className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                  >
                    <Minus className="h-4 w-4" />
                  </button>
                  <div className="flex-1 text-center text-base font-bold tabular-nums text-slate-900 dark:text-slate-50">
                    {durationMinutes} dk
                  </div>
                  <button
                    type="button"
                    aria-label="Süreyi artır"
                    onClick={() =>
                      setCustomDurationMinutes(Math.min(360, durationMinutes + 1))
                    }
                    className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div>
                <p className="mb-1.5 text-xs font-medium text-slate-600 dark:text-slate-300">
                  Net Hesaplama Kuralı
                </p>
                <div className="grid grid-cols-1 gap-1.5">
                  <button
                    type="button"
                    onClick={() => setPenaltyMode("four_to_one")}
                    className={`rounded-lg border px-2.5 py-2 text-xs font-medium transition-colors ${
                      penaltyMode === "four_to_one"
                        ? "border-teal-600 bg-teal-600 text-white dark:border-teal-500 dark:bg-teal-500 dark:text-slate-950"
                        : "border-slate-200 bg-white text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                    }`}
                  >
                    4 Yanlış 1 Doğruyu Götürsün
                  </button>
                  <button
                    type="button"
                    onClick={() => setPenaltyMode("none")}
                    className={`rounded-lg border px-2.5 py-2 text-xs font-medium transition-colors ${
                      penaltyMode === "none"
                        ? "border-teal-600 bg-teal-600 text-white dark:border-teal-500 dark:bg-teal-500 dark:text-slate-950"
                        : "border-slate-200 bg-white text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                    }`}
                  >
                    Yanlış Doğruyu Götürmez
                  </button>
                </div>
              </div>
            </div>
          )}

          {matchedQuestions.length === 0 && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200">
              Seçili filtrelerle eşleşen soru bulunamadı.{" "}
              <button
                type="button"
                onClick={clearAllFilters}
                className="font-semibold underline"
              >
                Filtreleri sıfırlayın
              </button>{" "}
              veya{" "}
              <Link href="/yonetim" className="font-semibold underline">
                yeni soru ekleyin
              </Link>
              .
            </div>
          )}

          <button
            type="button"
            disabled={matchedQuestions.length === 0}
            onClick={handleStartSession}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-teal-600 px-5 py-3.5 text-sm font-semibold text-white shadow-sm shadow-teal-600/25 transition-all hover:bg-teal-700 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-teal-500 dark:text-slate-950 dark:hover:bg-teal-400"
          >
            <span>
              {mode === "exam" ? "Deneme Sınavını Başlat" : "Çalışmaya Başla"}
            </span>
            <ArrowRight className="h-4 w-4" />
          </button>

          <p className="text-center text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
            İlerlemeniz, favorileriniz ve deneme geçmişiniz tarayıcınızda yerel olarak
            saklanır.
          </p>
        </aside>
      </div>
    </div>
  );
}
