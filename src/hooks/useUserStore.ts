"use client";

import { useCallback, useMemo, useSyncExternalStore } from "react";
import { STORAGE_KEY } from "@/data/constants";
import { createEmptyStore, getSeedQuestions } from "@/lib/storage";
import { repository } from "@/lib/repository";
import type { ExamSessionRecord, Question, UserStoreData } from "@/types";

const EMPTY_STORE: UserStoreData = createEmptyStore();

let cachedRaw: string | null = null;
let cachedStore: UserStoreData = EMPTY_STORE;
const listeners = new Set<() => void>();

function notifyListeners(): void {
  cachedRaw = null;
  for (const listener of listeners) {
    listener();
  }
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  const handleStorage = (event: StorageEvent) => {
    if (event.key === STORAGE_KEY || event.key === null) {
      cachedRaw = null;
      listener();
    }
  };
  if (typeof window !== "undefined") {
    window.addEventListener("storage", handleStorage);
  }
  return () => {
    listeners.delete(listener);
    if (typeof window !== "undefined") {
      window.removeEventListener("storage", handleStorage);
    }
  };
}

function getClientSnapshot(): UserStoreData {
  if (typeof window === "undefined") {
    return EMPTY_STORE;
  }
  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(STORAGE_KEY);
  } catch {
    return EMPTY_STORE;
  }
  if (raw === cachedRaw) {
    return cachedStore;
  }
  cachedRaw = raw;
  cachedStore = repository.loadStore();
  return cachedStore;
}

function getServerSnapshot(): UserStoreData {
  return EMPTY_STORE;
}

export function useUserStore() {
  const store = useSyncExternalStore(subscribe, getClientSnapshot, getServerSnapshot);

  const questions = useMemo(() => {
    return repository.getQuestions(store);
  }, [store]);

  const seedQuestions = useMemo(() => getSeedQuestions(), []);

  const recordAnswer = useCallback(
    (questionId: string, selectedIndex: number, isCorrect: boolean) => {
      repository.recordAnswer(questionId, selectedIndex, isCorrect);
      notifyListeners();
    },
    []
  );

  const recordBatchAnswers = useCallback(
    (entries: Array<{ questionId: string; selectedIndex: number; isCorrect: boolean }>) => {
      repository.recordBatchAnswers(entries);
      notifyListeners();
    },
    []
  );

  const toggleFavorite = useCallback((questionId: string) => {
    const result = repository.toggleFavorite(questionId);
    notifyListeners();
    return result.isFavorite;
  }, []);

  const saveExamSession = useCallback((session: ExamSessionRecord) => {
    repository.saveExamSession(session);
    notifyListeners();
  }, []);

  const upsertQuestion = useCallback((question: Question) => {
    repository.upsertQuestion(question);
    notifyListeners();
  }, []);

  const bulkImportQuestions = useCallback((items: Question[]) => {
    const result = repository.bulkImportQuestions(items);
    notifyListeners();
    return { addedCount: result.addedCount, updatedCount: result.updatedCount };
  }, []);

  const deleteQuestion = useCallback((questionId: string) => {
    repository.deleteQuestion(questionId);
    notifyListeners();
  }, []);

  const resetQuestionsToSeed = useCallback(() => {
    repository.resetQuestionsToSeed();
    notifyListeners();
  }, []);

  const resetUserProgress = useCallback(() => {
    repository.resetUserProgress();
    notifyListeners();
  }, []);

  return {
    store,
    questions,
    seedQuestions,
    recordAnswer,
    recordBatchAnswers,
    toggleFavorite,
    saveExamSession,
    upsertQuestion,
    bulkImportQuestions,
    deleteQuestion,
    resetQuestionsToSeed,
    resetUserProgress,
  };
}
