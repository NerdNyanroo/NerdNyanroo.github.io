import exam20252026 from "@/data/exams/2025-2026.json";
import exam20242025 from "@/data/exams/2024-2025.json";
import exam20232024 from "@/data/exams/2023-2024.json";
import exam20222023 from "@/data/exams/2022-2023.json";
import exam20192020 from "@/data/exams/2019-2020.json";
import type { Question } from "@/types";

export const SEED_QUESTIONS: Question[] = [
  ...(exam20252026 as Question[]),
  ...(exam20242025 as Question[]),
  ...(exam20232024 as Question[]),
  ...(exam20222023 as Question[]),
  ...(exam20192020 as Question[]),
];
