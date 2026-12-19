import type {
  CategoryBreakdown,
  DashboardStats,
  ExamMetrics,
  ExamSessionRecord,
  FilterState,
  PenaltyMode,
  Question,
  QuestionProgress,
  QuizMode,
  YearBreakdown,
} from "@/types";

export function normalizeTurkish(text: string): string {
  return text.toLocaleLowerCase("tr-TR").trim();
}

export function formatAcademicYear(year: number, academicYear?: string): string {
  if (academicYear && /^\d{4}-\d{4}$/.test(academicYear)) {
    return academicYear;
  }
  return `${year - 1}-${year}`;
}

export function filterQuestions(
  questions: Question[],
  filters: FilterState,
  progress: Record<string, QuestionProgress>,
  favorites: string[]
): Question[] {
  const favoriteSet = new Set(favorites);
  const query = normalizeTurkish(filters.searchQuery);

  return questions.filter((question) => {
    if (filters.years.length > 0 && !filters.years.includes(question.year)) {
      return false;
    }

    if (filters.committees.length > 0 && !filters.committees.includes(question.committee)) {
      return false;
    }

    if (filters.subjects.length > 0 && !filters.subjects.includes(question.subject)) {
      return false;
    }

    const qProgress = progress[question.id];

    if (filters.onlyWrong && qProgress?.lastCorrect !== false) {
      return false;
    }

    if (filters.onlyFavorites && !favoriteSet.has(question.id)) {
      return false;
    }

    if (filters.onlyUnanswered && qProgress !== undefined) {
      return false;
    }

    if (query.length > 0) {
      const searchable = [
        question.stem,
        question.topic,
        question.subject,
        question.committee,
        question.academicYear ?? "",
        question.reference ?? "",
        ...(question.tags ?? []),
        ...question.options,
      ]
        .join(" ")
        .toLocaleLowerCase("tr-TR");

      if (!searchable.includes(query)) {
        return false;
      }
    }

    return true;
  });
}

export function shuffleArray<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function extractDynamicFacets(questions: Question[]): {
  years: number[];
  committees: string[];
  subjects: string[];
} {
  const yearSet = new Set<number>();
  const committeeSet = new Set<string>();
  const subjectSet = new Set<string>();

  for (const q of questions) {
    yearSet.add(q.year);
    committeeSet.add(q.committee);
    subjectSet.add(q.subject);
  }

  const subjects = Array.from(subjectSet).sort((a, b) => {
    const aInt = a === "Entegre Sorular";
    const bInt = b === "Entegre Sorular";
    if (aInt !== bInt) return aInt ? 1 : -1;
    return a.localeCompare(b, "tr");
  });

  return {
    years: Array.from(yearSet).sort((a, b) => b - a),
    committees: Array.from(committeeSet).sort((a, b) => a.localeCompare(b, "tr")),
    subjects,
  };
}

function roundToTwo(value: number): number {
  return Math.round(value * 100) / 100;
}

export function calculateNetScore(
  correctCount: number,
  wrongCount: number,
  penaltyMode: PenaltyMode
): number {
  if (penaltyMode === "four_to_one") {
    return roundToTwo(correctCount - wrongCount / 4);
  }
  return correctCount;
}

function buildExamCategoryBreakdown(
  questions: Question[],
  answers: Record<string, number | null>,
  keySelector: (q: Question) => string
): CategoryBreakdown[] {
  const groups = new Map<string, { total: number; correct: number; wrong: number; blank: number }>();

  for (const q of questions) {
    const key = keySelector(q);
    const current = groups.get(key) ?? { total: 0, correct: 0, wrong: 0, blank: 0 };
    current.total += 1;
    const selected = answers[q.id];
    if (selected === undefined || selected === null) {
      current.blank += 1;
    } else if (selected === q.correctIndex) {
      current.correct += 1;
    } else {
      current.wrong += 1;
    }
    groups.set(key, current);
  }

  return Array.from(groups.entries())
    .map(([name, stat]) => {
      const answered = stat.correct + stat.wrong;
      const accuracyPercent = answered > 0 ? Math.round((stat.correct / answered) * 100) : 0;
      return {
        name,
        total: stat.total,
        answered,
        correct: stat.correct,
        wrong: stat.wrong,
        blank: stat.blank,
        accuracyPercent,
      };
    })
    .sort((a, b) => a.accuracyPercent - b.accuracyPercent || b.total - a.total);
}

export function calculateExamMetrics(
  questions: Question[],
  answers: Record<string, number | null>,
  penaltyMode: PenaltyMode
): ExamMetrics {
  let correctCount = 0;
  let wrongCount = 0;
  let blankCount = 0;

  for (const q of questions) {
    const selected = answers[q.id];
    if (selected === undefined || selected === null) {
      blankCount += 1;
    } else if (selected === q.correctIndex) {
      correctCount += 1;
    } else {
      wrongCount += 1;
    }
  }

  const totalQuestions = questions.length;
  const answered = correctCount + wrongCount;
  const netScore = calculateNetScore(correctCount, wrongCount, penaltyMode);
  const accuracyOfAnswered = answered > 0 ? Math.round((correctCount / answered) * 100) : 0;
  const accuracyOfTotal = totalQuestions > 0 ? Math.round((correctCount / totalQuestions) * 100) : 0;

  return {
    totalQuestions,
    correctCount,
    wrongCount,
    blankCount,
    netScore,
    penaltyMode,
    accuracyOfAnswered,
    accuracyOfTotal,
    bySubject: buildExamCategoryBreakdown(questions, answers, (q) => q.subject),
    byCommittee: buildExamCategoryBreakdown(questions, answers, (q) => q.committee),
  };
}

function buildProgressBreakdown(
  questions: Question[],
  progress: Record<string, QuestionProgress>,
  keySelector: (q: Question) => string
): CategoryBreakdown[] {
  const groups = new Map<string, { total: number; answered: number; correct: number; wrong: number }>();

  for (const q of questions) {
    const key = keySelector(q);
    const current = groups.get(key) ?? { total: 0, answered: 0, correct: 0, wrong: 0 };
    current.total += 1;
    const p = progress[q.id];
    if (p) {
      current.answered += 1;
      if (p.lastCorrect) {
        current.correct += 1;
      } else {
        current.wrong += 1;
      }
    }
    groups.set(key, current);
  }

  return Array.from(groups.entries())
    .map(([name, stat]) => ({
      name,
      total: stat.total,
      answered: stat.answered,
      correct: stat.correct,
      wrong: stat.wrong,
      blank: stat.total - stat.answered,
      accuracyPercent: stat.answered > 0 ? Math.round((stat.correct / stat.answered) * 100) : 0,
    }))
    .sort((a, b) => b.total - a.total || a.name.localeCompare(b.name, "tr"));
}

export function computeDashboardStats(
  questions: Question[],
  progress: Record<string, QuestionProgress>,
  favorites: string[],
  sessions: ExamSessionRecord[]
): DashboardStats {
  const questionIdSet = new Set(questions.map((q) => q.id));
  const favoriteCount = favorites.filter((id) => questionIdSet.has(id)).length;

  let answeredUnique = 0;
  let correctUnique = 0;
  let wrongPoolCount = 0;

  for (const q of questions) {
    const p = progress[q.id];
    if (!p) continue;
    answeredUnique += 1;
    if (p.lastCorrect) {
      correctUnique += 1;
    } else {
      wrongPoolCount += 1;
    }
  }

  const totalQuestions = questions.length;
  const unansweredCount = totalQuestions - answeredUnique;
  const overallAccuracyPercent =
    answeredUnique > 0 ? Math.round((correctUnique / answeredUnique) * 100) : 0;
  const completionPercent =
    totalQuestions > 0 ? Math.round((answeredUnique / totalQuestions) * 100) : 0;

  const yearMap = new Map<number, { total: number; answered: number; correct: number; wrong: number }>();
  for (const q of questions) {
    const current = yearMap.get(q.year) ?? { total: 0, answered: 0, correct: 0, wrong: 0 };
    current.total += 1;
    const p = progress[q.id];
    if (p) {
      current.answered += 1;
      if (p.lastCorrect) current.correct += 1;
      else current.wrong += 1;
    }
    yearMap.set(q.year, current);
  }

  const byYear: YearBreakdown[] = Array.from(yearMap.entries())
    .map(([year, stat]) => ({
      year,
      total: stat.total,
      answered: stat.answered,
      correct: stat.correct,
      wrong: stat.wrong,
      accuracyPercent: stat.answered > 0 ? Math.round((stat.correct / stat.answered) * 100) : 0,
    }))
    .sort((a, b) => b.year - a.year);

  return {
    totalQuestions,
    answeredUnique,
    correctUnique,
    wrongPoolCount,
    favoritesCount: favoriteCount,
    unansweredCount,
    overallAccuracyPercent,
    completionPercent,
    completedSessionsCount: sessions.length,
    byCommittee: buildProgressBreakdown(questions, progress, (q) => q.committee),
    bySubject: buildProgressBreakdown(questions, progress, (q) => q.subject),
    byYear,
  };
}

export function buildFilterSummary(filters: FilterState): string {
  const parts: string[] = [];
  if (filters.years.length > 0) {
    parts.push(`Yıl: ${filters.years.map((y) => formatAcademicYear(y)).join(", ")}`);
  }
  if (filters.committees.length > 0) parts.push(filters.committees.join(", "));
  if (filters.subjects.length > 0) parts.push(filters.subjects.join(", "));
  if (filters.onlyWrong) parts.push("Sadece Yanlışlar");
  if (filters.onlyFavorites) parts.push("Favoriler");
  if (filters.onlyUnanswered) parts.push("Çözülmemişler");
  if (filters.searchQuery.trim().length > 0) parts.push(`Arama: "${filters.searchQuery.trim()}"`);
  return parts.length > 0 ? parts.join(" • ") : "Tüm Sorular";
}

export interface QuizRouteConfig {
  mode: QuizMode;
  durationMinutes: number;
  penaltyMode: PenaltyMode;
  limit: number;
  questionIds: string[];
  filters: FilterState;
}

export function encodeFilterParams(config: {
  mode: QuizMode;
  durationMinutes?: number;
  penaltyMode?: PenaltyMode;
  limit?: number;
  filters: FilterState;
  questionIds?: string[];
}): string {
  const params = new URLSearchParams();
  params.set("mode", config.mode);
  if (config.durationMinutes && config.durationMinutes > 0) {
    params.set("duration", String(Math.round(config.durationMinutes)));
  }
  if (config.penaltyMode) {
    params.set("penalty", config.penaltyMode);
  }
  if (config.limit && config.limit > 0) {
    params.set("limit", String(Math.round(config.limit)));
  }
  if (config.questionIds && config.questionIds.length > 0) {
    params.set("ids", config.questionIds.join(","));
  }
  if (config.filters.years.length > 0) {
    params.set("years", config.filters.years.join(","));
  }
  if (config.filters.committees.length > 0) {
    params.set("committees", config.filters.committees.join("||"));
  }
  if (config.filters.subjects.length > 0) {
    params.set("subjects", config.filters.subjects.join("||"));
  }
  if (config.filters.onlyWrong) params.set("wrong", "1");
  if (config.filters.onlyFavorites) params.set("fav", "1");
  if (config.filters.onlyUnanswered) params.set("unanswered", "1");
  if (config.filters.shuffleQuestions) params.set("shuffle", "1");
  if (config.filters.searchQuery.trim().length > 0) {
    params.set("q", config.filters.searchQuery.trim());
  }
  return params.toString();
}

export function decodeFilterParams(searchParams: URLSearchParams): QuizRouteConfig {
  const modeParam = searchParams.get("mode");
  const mode: QuizMode = modeParam === "exam" ? "exam" : "study";

  const penaltyParam = searchParams.get("penalty");
  const penaltyMode: PenaltyMode = penaltyParam === "none" ? "none" : "four_to_one";

  const durationRaw = Number(searchParams.get("duration"));
  const durationMinutes =
    Number.isFinite(durationRaw) && durationRaw > 0 ? Math.min(360, Math.round(durationRaw)) : 0;

  const limitRaw = Number(searchParams.get("limit"));
  const limit = Number.isFinite(limitRaw) && limitRaw > 0 ? Math.min(1000, Math.round(limitRaw)) : 0;

  const idsParam = searchParams.get("ids");
  const questionIds = idsParam
    ? idsParam
        .split(",")
        .map((id) => id.trim())
        .filter(Boolean)
    : [];

  const yearsParam = searchParams.get("years");
  const years = yearsParam
    ? yearsParam
        .split(",")
        .map((y) => Number(y.trim()))
        .filter((y) => Number.isInteger(y))
    : [];

  const committeesParam = searchParams.get("committees");
  const committees = committeesParam
    ? committeesParam
        .split("||")
        .map((c) => c.trim())
        .filter(Boolean)
    : [];

  const subjectsParam = searchParams.get("subjects");
  const subjects = subjectsParam
    ? subjectsParam
        .split("||")
        .map((s) => s.trim())
        .filter(Boolean)
    : [];

  return {
    mode,
    durationMinutes,
    penaltyMode,
    limit,
    questionIds,
    filters: {
      years,
      committees,
      subjects,
      onlyWrong: searchParams.get("wrong") === "1",
      onlyFavorites: searchParams.get("fav") === "1",
      onlyUnanswered: searchParams.get("unanswered") === "1",
      shuffleQuestions: searchParams.get("shuffle") === "1",
      searchQuery: searchParams.get("q") ?? "",
    },
  };
}

export function formatDuration(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(safe / 3600);
  const minutes = Math.floor((safe % 3600) / 60);
  const seconds = safe % 60;
  const pad = (n: number) => String(n).padStart(2, "0");

  if (hours > 0) {
    return `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`;
  }
  return `${pad(minutes)}:${pad(seconds)}`;
}
