import type { FilterState, OptionLetter } from "@/types";

export const OPTION_LETTERS: OptionLetter[] = ["A", "B", "C", "D", "E"];

export const DEFAULT_COMMITTEE_NAME = "2. Kurul (TEM 2)";

export const EMPTY_FILTERS: FilterState = {
  years: [],
  committees: [],
  subjects: [],
  onlyWrong: false,
  onlyFavorites: false,
  onlyUnanswered: false,
  searchQuery: "",
  shuffleQuestions: false,
};

export const STORE_VERSION = 2;
export const STORAGE_KEY = "tip2cikmis_store_v2";
export const THEME_STORAGE_KEY = "tip2cikmis_theme";

const SUBJECT_BADGE_MAP: Record<string, string> = {
  Anatomi:
    "bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/50 dark:text-rose-300 dark:border-rose-800/60",
  Fizyoloji:
    "bg-teal-50 text-teal-700 border-teal-200 dark:bg-teal-950/50 dark:text-teal-300 dark:border-teal-800/60",
  Histoloji:
    "bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-950/50 dark:text-indigo-300 dark:border-indigo-800/60",
  Biyofizik:
    "bg-violet-50 text-violet-700 border-violet-200 dark:bg-violet-950/50 dark:text-violet-300 dark:border-violet-800/60",
  Biyokimya:
    "bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800/60",
  Mikrobiyoloji:
    "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800/60",
  Parazitoloji:
    "bg-lime-50 text-lime-800 border-lime-200 dark:bg-lime-950/50 dark:text-lime-300 dark:border-lime-800/60",
  Embriyoloji:
    "bg-purple-50 text-purple-700 border-purple-200 dark:bg-purple-950/50 dark:text-purple-300 dark:border-purple-800/60",
  "Entegre Sorular":
    "bg-cyan-50 text-cyan-800 border-cyan-200 dark:bg-cyan-950/50 dark:text-cyan-300 dark:border-cyan-800/60",
  Patoloji:
    "bg-pink-50 text-pink-700 border-pink-200 dark:bg-pink-950/50 dark:text-pink-300 dark:border-pink-800/60",
  Farmakoloji:
    "bg-orange-50 text-orange-800 border-orange-200 dark:bg-orange-950/50 dark:text-orange-300 dark:border-orange-800/60",
  İmmünoloji:
    "bg-green-50 text-green-700 border-green-200 dark:bg-green-950/50 dark:text-green-300 dark:border-green-800/60",
  "Halk Sağlığı":
    "bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/50 dark:text-blue-300 dark:border-blue-800/60",
  "Tıbbi Genetik":
    "bg-fuchsia-50 text-fuchsia-700 border-fuchsia-200 dark:bg-fuchsia-950/50 dark:text-fuchsia-300 dark:border-fuchsia-800/60",
  Biyoistatistik:
    "bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700",
  "Tıbbi Biyoloji":
    "bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-950/50 dark:text-sky-300 dark:border-sky-800/60",
};

export function getSubjectBadgeClass(subject: string): string {
  return (
    SUBJECT_BADGE_MAP[subject] ??
    "bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700"
  );
}

export function getCommitteeBadgeClass(): string {
  return "bg-cyan-50 text-cyan-800 border-cyan-200 dark:bg-cyan-950/40 dark:text-cyan-300 dark:border-cyan-800/60";
}

export function getAccuracyColorClass(percent: number): {
  text: string;
  bar: string;
  label: string;
} {
  if (percent >= 75) {
    return {
      text: "text-emerald-600 dark:text-emerald-400",
      bar: "bg-emerald-500",
      label: "Güçlü",
    };
  }
  if (percent >= 50) {
    return {
      text: "text-amber-600 dark:text-amber-400",
      bar: "bg-amber-500",
      label: "Orta",
    };
  }
  return {
    text: "text-rose-600 dark:text-rose-400",
    bar: "bg-rose-500",
    label: "Tekrar Gerekli",
  };
}
