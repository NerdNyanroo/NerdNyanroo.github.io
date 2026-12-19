export type OptionLetter = "A" | "B" | "C" | "D" | "E";

export type CorrectIndex = 0 | 1 | 2 | 3 | 4;

export interface Question {
  id: string;
  year: number;
  academicYear?: string;
  questionNumber?: number;
  committee: string;
  subject: string;
  topic: string;
  stem: string;
  options: [string, string, string, string, string];
  correctIndex: CorrectIndex;
  explanation: string;
  reference?: string;
  imageUrl?: string;
  imageCaption?: string;
  tags?: string[];
  isCustom?: boolean;
  createdAt?: string;
}

export type QuizMode = "study" | "exam";

export type PenaltyMode = "none" | "four_to_one";

export interface QuestionProgress {
  questionId: string;
  lastSelectedIndex: number;
  lastCorrect: boolean;
  attempts: number;
  correctCount: number;
  wrongCount: number;
  lastAnsweredAt: string;
}

export interface ExamSessionRecord {
  id: string;
  mode: QuizMode;
  completedAt: string;
  totalQuestions: number;
  correctCount: number;
  wrongCount: number;
  blankCount: number;
  netScore: number;
  penaltyMode: PenaltyMode;
  accuracyPercent: number;
  durationSeconds: number;
  filterSummary: string;
  questionIds: string[];
  answers: Record<string, number | null>;
}

export interface FilterState {
  years: number[];
  committees: string[];
  subjects: string[];
  onlyWrong: boolean;
  onlyFavorites: boolean;
  onlyUnanswered: boolean;
  searchQuery: string;
  shuffleQuestions: boolean;
}

export interface UserStoreData {
  version: number;
  customQuestions: Question[];
  deletedSeedIds: string[];
  progress: Record<string, QuestionProgress>;
  favorites: string[];
  sessions: ExamSessionRecord[];
}

export interface CategoryBreakdown {
  name: string;
  total: number;
  answered: number;
  correct: number;
  wrong: number;
  blank: number;
  accuracyPercent: number;
}

export interface ExamMetrics {
  totalQuestions: number;
  correctCount: number;
  wrongCount: number;
  blankCount: number;
  netScore: number;
  penaltyMode: PenaltyMode;
  accuracyOfAnswered: number;
  accuracyOfTotal: number;
  bySubject: CategoryBreakdown[];
  byCommittee: CategoryBreakdown[];
}

export interface YearBreakdown {
  year: number;
  total: number;
  answered: number;
  correct: number;
  wrong: number;
  accuracyPercent: number;
}

export interface DashboardStats {
  totalQuestions: number;
  answeredUnique: number;
  correctUnique: number;
  wrongPoolCount: number;
  favoritesCount: number;
  unansweredCount: number;
  overallAccuracyPercent: number;
  completionPercent: number;
  completedSessionsCount: number;
  byCommittee: CategoryBreakdown[];
  bySubject: CategoryBreakdown[];
  byYear: YearBreakdown[];
}
