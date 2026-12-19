/**
 * Veri Erişim Katmanı (Repository Pattern)
 *
 * Şu an hızlı prototip ve sıfır kurulum için LocalStorage + JSON adaptörü aktiftir.
 * İleride Supabase'e geçmek için aynı `DataRepository` arayüzünü uygulayan bir
 * `supabaseRepository` modülü (PostgreSQL + Auth + Storage) oluşturup aşağıdaki
 * `repository` export'unu değiştirmeniz yeterlidir; UI bileşenlerinde değişiklik gerekmez.
 */

import type { ExamSessionRecord, Question, UserStoreData } from "@/types";
import {
  bulkImportQuestions,
  deleteQuestion,
  getAllQuestions,
  loadStore,
  recordAnswer,
  recordBatchAnswers,
  resetQuestionsToSeed,
  resetUserProgress,
  saveExamSession,
  toggleFavorite,
  upsertQuestion,
} from "@/lib/storage";

export interface DataRepository {
  loadStore(): UserStoreData;
  getQuestions(store?: UserStoreData): Question[];
  recordAnswer(questionId: string, selectedIndex: number, isCorrect: boolean): UserStoreData;
  recordBatchAnswers(
    entries: Array<{ questionId: string; selectedIndex: number; isCorrect: boolean }>
  ): UserStoreData;
  toggleFavorite(questionId: string): { store: UserStoreData; isFavorite: boolean };
  saveExamSession(session: ExamSessionRecord): UserStoreData;
  upsertQuestion(question: Question): UserStoreData;
  bulkImportQuestions(questions: Question[]): {
    store: UserStoreData;
    addedCount: number;
    updatedCount: number;
  };
  deleteQuestion(questionId: string): UserStoreData;
  resetQuestionsToSeed(): UserStoreData;
  resetUserProgress(): UserStoreData;
}

export const localStorageRepository: DataRepository = {
  loadStore,
  getQuestions: getAllQuestions,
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

export const repository: DataRepository = localStorageRepository;
