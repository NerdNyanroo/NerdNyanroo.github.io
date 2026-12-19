import { SEED_QUESTIONS } from "@/data/questions";
import { STORAGE_KEY, STORE_VERSION } from "@/data/constants";
import type { ExamSessionRecord, Question, UserStoreData } from "@/types";

export function getSeedQuestions(): Question[] {
  return SEED_QUESTIONS;
}

export function createEmptyStore(): UserStoreData {
  return {
    version: STORE_VERSION,
    customQuestions: [],
    deletedSeedIds: [],
    progress: {},
    favorites: [],
    sessions: [],
  };
}

function isBrowser(): boolean {
  return typeof window !== "undefined" && typeof window.localStorage !== "undefined";
}

export function loadStore(): UserStoreData {
  if (!isBrowser()) {
    return createEmptyStore();
  }

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return createEmptyStore();
    }
    const parsed = JSON.parse(raw) as Partial<UserStoreData>;
    return {
      version: STORE_VERSION,
      customQuestions: Array.isArray(parsed.customQuestions) ? parsed.customQuestions : [],
      deletedSeedIds: Array.isArray(parsed.deletedSeedIds) ? parsed.deletedSeedIds : [],
      progress: parsed.progress && typeof parsed.progress === "object" ? parsed.progress : {},
      favorites: Array.isArray(parsed.favorites) ? parsed.favorites : [],
      sessions: Array.isArray(parsed.sessions) ? parsed.sessions : [],
    };
  } catch {
    return createEmptyStore();
  }
}

export function saveStore(data: UserStoreData): boolean {
  if (!isBrowser()) {
    return false;
  }

  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    return true;
  } catch {
    return false;
  }
}

export function getAllQuestions(store?: UserStoreData): Question[] {
  const activeStore = store ?? loadStore();
  const deletedSet = new Set(activeStore.deletedSeedIds);
  const questionMap = new Map<string, Question>();

  for (const q of SEED_QUESTIONS) {
    if (!deletedSet.has(q.id)) {
      questionMap.set(q.id, q);
    }
  }

  for (const q of activeStore.customQuestions) {
    questionMap.set(q.id, q);
  }

  return Array.from(questionMap.values());
}

export function recordAnswer(
  questionId: string,
  selectedIndex: number,
  isCorrect: boolean
): UserStoreData {
  const store = loadStore();
  const existing = store.progress[questionId];
  const now = new Date().toISOString();

  store.progress[questionId] = {
    questionId,
    lastSelectedIndex: selectedIndex,
    lastCorrect: isCorrect,
    attempts: (existing?.attempts ?? 0) + 1,
    correctCount: (existing?.correctCount ?? 0) + (isCorrect ? 1 : 0),
    wrongCount: (existing?.wrongCount ?? 0) + (isCorrect ? 0 : 1),
    lastAnsweredAt: now,
  };

  saveStore(store);
  return store;
}

export function recordBatchAnswers(
  entries: Array<{ questionId: string; selectedIndex: number; isCorrect: boolean }>
): UserStoreData {
  const store = loadStore();
  const now = new Date().toISOString();

  for (const entry of entries) {
    const existing = store.progress[entry.questionId];
    store.progress[entry.questionId] = {
      questionId: entry.questionId,
      lastSelectedIndex: entry.selectedIndex,
      lastCorrect: entry.isCorrect,
      attempts: (existing?.attempts ?? 0) + 1,
      correctCount: (existing?.correctCount ?? 0) + (entry.isCorrect ? 1 : 0),
      wrongCount: (existing?.wrongCount ?? 0) + (entry.isCorrect ? 0 : 1),
      lastAnsweredAt: now,
    };
  }

  saveStore(store);
  return store;
}

export function toggleFavorite(questionId: string): { store: UserStoreData; isFavorite: boolean } {
  const store = loadStore();
  const exists = store.favorites.includes(questionId);
  if (exists) {
    store.favorites = store.favorites.filter((id) => id !== questionId);
  } else {
    store.favorites = [...store.favorites, questionId];
  }
  saveStore(store);
  return { store, isFavorite: !exists };
}

export function saveExamSession(session: ExamSessionRecord): UserStoreData {
  const store = loadStore();
  store.sessions = [session, ...store.sessions].slice(0, 50);
  saveStore(store);
  return store;
}

export function upsertQuestion(question: Question): UserStoreData {
  const store = loadStore();
  const normalized: Question = {
    ...question,
    isCustom: true,
    createdAt: question.createdAt ?? new Date().toISOString(),
  };

  store.deletedSeedIds = store.deletedSeedIds.filter((id) => id !== normalized.id);
  const existingIndex = store.customQuestions.findIndex((q) => q.id === normalized.id);
  if (existingIndex >= 0) {
    store.customQuestions[existingIndex] = normalized;
  } else {
    store.customQuestions = [normalized, ...store.customQuestions];
  }

  saveStore(store);
  return store;
}

export function bulkImportQuestions(questions: Question[]): {
  store: UserStoreData;
  addedCount: number;
  updatedCount: number;
} {
  const store = loadStore();
  const existingAllIds = new Set(getAllQuestions(store).map((q) => q.id));
  const customMap = new Map<string, Question>();
  for (const q of store.customQuestions) {
    customMap.set(q.id, q);
  }

  let addedCount = 0;
  let updatedCount = 0;
  const now = new Date().toISOString();

  for (const q of questions) {
    if (existingAllIds.has(q.id)) {
      updatedCount += 1;
    } else {
      addedCount += 1;
      existingAllIds.add(q.id);
    }

    store.deletedSeedIds = store.deletedSeedIds.filter((id) => id !== q.id);
    customMap.set(q.id, {
      ...q,
      isCustom: true,
      createdAt: q.createdAt ?? now,
    });
  }

  store.customQuestions = Array.from(customMap.values());
  saveStore(store);
  return { store, addedCount, updatedCount };
}

export function deleteQuestion(questionId: string): UserStoreData {
  const store = loadStore();
  store.customQuestions = store.customQuestions.filter((q) => q.id !== questionId);

  const isSeed = SEED_QUESTIONS.some((q) => q.id === questionId);
  if (isSeed && !store.deletedSeedIds.includes(questionId)) {
    store.deletedSeedIds = [...store.deletedSeedIds, questionId];
  }

  store.favorites = store.favorites.filter((id) => id !== questionId);
  delete store.progress[questionId];

  saveStore(store);
  return store;
}

export function resetQuestionsToSeed(): UserStoreData {
  const store = loadStore();
  store.customQuestions = [];
  store.deletedSeedIds = [];
  saveStore(store);
  return store;
}

export function resetUserProgress(): UserStoreData {
  const store = loadStore();
  store.progress = {};
  store.favorites = [];
  store.sessions = [];
  saveStore(store);
  return store;
}
