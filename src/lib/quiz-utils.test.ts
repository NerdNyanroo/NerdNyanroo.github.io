import { describe, expect, it } from "vitest";
import { SEED_QUESTIONS } from "@/data/questions";
import { EMPTY_FILTERS } from "@/data/constants";
import { questionListSchema } from "@/lib/question-schema";
import { resolveAssetUrl } from "@/lib/asset-url";
import {
  calculateExamMetrics,
  computeDashboardStats,
  decodeFilterParams,
  encodeFilterParams,
  extractDynamicFacets,
  filterQuestions,
  formatAcademicYear,
} from "@/lib/quiz-utils";
import type { QuestionProgress } from "@/types";

describe("Gerçek Dönem 2 TEM 2 sınav verisi doğrulaması", () => {
  it("5 sınavdaki 536 sorunun tamamı Zod şemasından geçer ve benzersiz ID'lere sahiptir", () => {
    const result = questionListSchema.safeParse(SEED_QUESTIONS);
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data).toHaveLength(536);
    }
  });

  it("extractDynamicFacets yalnızca PDF'lerde bulunan 5 yılı ve dolu dersleri döndürür", () => {
    const facets = extractDynamicFacets(SEED_QUESTIONS);
    expect(facets.years).toEqual([2026, 2025, 2024, 2023, 2020]);
    expect(facets.years).not.toContain(2021);
    expect(facets.years).not.toContain(2022);
    expect(facets.committees).toEqual(["2. Kurul (TEM 2)"]);
    expect(facets.subjects.length).toBeGreaterThanOrEqual(8);
    for (const s of facets.subjects) {
      expect(SEED_QUESTIONS.some((q) => q.subject === s)).toBe(true);
    }
    expect(facets.subjects[facets.subjects.length - 1]).toBe("Entegre Sorular");
  });

  it("hatalı şık sayısı, geçersiz correctIndex ve yinelenen ID reddedilir", () => {
    const invalid = [
      {
        ...SEED_QUESTIONS[0],
        id: "dup-id",
        options: ["A", "B", "C"],
        correctIndex: 5,
      },
      {
        ...SEED_QUESTIONS[1],
        id: "dup-id",
        year: 1995,
      },
    ];
    const result = questionListSchema.safeParse(invalid);
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues.length).toBeGreaterThanOrEqual(3);
    }
  });
});

describe("filterQuestions ve formatAcademicYear", () => {
  const q1 = SEED_QUESTIONS[0];
  const q2 = SEED_QUESTIONS[1];
  const q3 = SEED_QUESTIONS[2];

  const progress: Record<string, QuestionProgress> = {
    [q1.id]: {
      questionId: q1.id,
      lastSelectedIndex: (q1.correctIndex + 1) % 5,
      lastCorrect: false,
      attempts: 1,
      correctCount: 0,
      wrongCount: 1,
      lastAnsweredAt: "2026-01-01T10:00:00Z",
    },
    [q2.id]: {
      questionId: q2.id,
      lastSelectedIndex: q2.correctIndex,
      lastCorrect: true,
      attempts: 1,
      correctCount: 1,
      wrongCount: 0,
      lastAnsweredAt: "2026-01-01T10:05:00Z",
    },
  };
  const favorites = [q3.id, q1.id];

  it("formatAcademicYear doğru akademik yıl etiketini döndürür", () => {
    expect(formatAcademicYear(2026)).toBe("2025-2026");
    expect(formatAcademicYear(2025)).toBe("2024-2025");
    expect(formatAcademicYear(2024)).toBe("2023-2024");
    expect(formatAcademicYear(2023)).toBe("2022-2023");
    expect(formatAcademicYear(2020)).toBe("2019-2020");
    expect(formatAcademicYear(2020, "2019-2020")).toBe("2019-2020");
  });

  it("yıl ve ders filtrelerini doğru uygular", () => {
    const by20252026 = filterQuestions(
      SEED_QUESTIONS,
      { ...EMPTY_FILTERS, years: [2026] },
      progress,
      favorites
    );
    expect(by20252026).toHaveLength(110);

    const by20192020 = filterQuestions(
      SEED_QUESTIONS,
      { ...EMPTY_FILTERS, years: [2020] },
      progress,
      favorites
    );
    expect(by20192020).toHaveLength(100);

    const byYearAndSubject = filterQuestions(
      SEED_QUESTIONS,
      { ...EMPTY_FILTERS, years: [2026], subjects: ["Anatomi"] },
      progress,
      favorites
    );
    expect(byYearAndSubject).toHaveLength(10);
  });

  it("sadece yanlışlar, favoriler ve çözülmemişler filtrelerini uygular", () => {
    const onlyWrong = filterQuestions(
      SEED_QUESTIONS,
      { ...EMPTY_FILTERS, onlyWrong: true },
      progress,
      favorites
    );
    expect(onlyWrong.map((q) => q.id)).toEqual([q1.id]);

    const onlyFav = filterQuestions(
      SEED_QUESTIONS,
      { ...EMPTY_FILTERS, onlyFavorites: true },
      progress,
      favorites
    );
    expect(onlyFav.map((q) => q.id)).toEqual([q1.id, q3.id]);

    const onlyUnanswered = filterQuestions(
      SEED_QUESTIONS,
      { ...EMPTY_FILTERS, onlyUnanswered: true },
      progress,
      favorites
    );
    expect(onlyUnanswered).toHaveLength(SEED_QUESTIONS.length - 2);
  });

  it("Türkçe büyük/küçük harf duyarsız arama yapar", () => {
    const matched = filterQuestions(
      SEED_QUESTIONS,
      { ...EMPTY_FILTERS, searchQuery: "Davenport" },
      progress,
      favorites
    );
    expect(matched.some((q) => q.id === "q-2025-2026-100")).toBe(true);
  });
});

describe("calculateExamMetrics ve dashboard istatistikleri", () => {
  it("4 yanlış 1 doğru ve yanlış götürmez kurallarına göre net hesaplar", () => {
    const subset = SEED_QUESTIONS.slice(0, 5);
    const answers: Record<string, number | null> = {
      [subset[0].id]: subset[0].correctIndex,
      [subset[1].id]: subset[1].correctIndex,
      [subset[2].id]: (subset[2].correctIndex + 1) % 5,
      [subset[3].id]: (subset[3].correctIndex + 1) % 5,
      [subset[4].id]: null,
    };

    const withPenalty = calculateExamMetrics(subset, answers, "four_to_one");
    expect(withPenalty.correctCount).toBe(2);
    expect(withPenalty.wrongCount).toBe(2);
    expect(withPenalty.blankCount).toBe(1);
    expect(withPenalty.netScore).toBe(1.5);
    expect(withPenalty.accuracyOfAnswered).toBe(50);
    expect(withPenalty.accuracyOfTotal).toBe(40);

    const noPenalty = calculateExamMetrics(subset, answers, "none");
    expect(noPenalty.netScore).toBe(2);
  });

  it("computeDashboardStats benzersiz çözüm ve başarı yüzdelerini üretir", () => {
    const progress: Record<string, QuestionProgress> = {
      [SEED_QUESTIONS[0].id]: {
        questionId: SEED_QUESTIONS[0].id,
        lastSelectedIndex: SEED_QUESTIONS[0].correctIndex,
        lastCorrect: true,
        attempts: 2,
        correctCount: 1,
        wrongCount: 1,
        lastAnsweredAt: "2026-02-01T12:00:00Z",
      },
      [SEED_QUESTIONS[1].id]: {
        questionId: SEED_QUESTIONS[1].id,
        lastSelectedIndex: (SEED_QUESTIONS[1].correctIndex + 1) % 5,
        lastCorrect: false,
        attempts: 1,
        correctCount: 0,
        wrongCount: 1,
        lastAnsweredAt: "2026-02-01T12:05:00Z",
      },
    };
    const stats = computeDashboardStats(
      SEED_QUESTIONS,
      progress,
      [SEED_QUESTIONS[0].id],
      []
    );
    expect(stats.totalQuestions).toBe(536);
    expect(stats.answeredUnique).toBe(2);
    expect(stats.correctUnique).toBe(1);
    expect(stats.wrongPoolCount).toBe(1);
    expect(stats.favoritesCount).toBe(1);
    expect(stats.overallAccuracyPercent).toBe(50);
    expect(stats.byYear.map((y) => y.year)).toEqual([2026, 2025, 2024, 2023, 2020]);
  });
});

describe("URL filtre kodlama/çözme", () => {
  it("encodeFilterParams ve decodeFilterParams limit dahil kayıpsız dönüş yapar", () => {
    const encoded = encodeFilterParams({
      mode: "exam",
      durationMinutes: 60,
      penaltyMode: "none",
      limit: 50,
      filters: {
        years: [2025, 2026],
        committees: ["2. Kurul (TEM 2)"],
        subjects: ["Fizyoloji"],
        onlyWrong: true,
        onlyFavorites: true,
        onlyUnanswered: false,
        shuffleQuestions: true,
        searchQuery: "KOAH",
      },
    });

    const decoded = decodeFilterParams(new URLSearchParams(encoded));
    expect(decoded.mode).toBe("exam");
    expect(decoded.durationMinutes).toBe(60);
    expect(decoded.penaltyMode).toBe("none");
    expect(decoded.limit).toBe(50);
    expect(decoded.filters).toEqual({
      years: [2025, 2026],
      committees: ["2. Kurul (TEM 2)"],
      subjects: ["Fizyoloji"],
      onlyWrong: true,
      onlyFavorites: true,
      onlyUnanswered: false,
      shuffleQuestions: true,
      searchQuery: "KOAH",
    });
  });
});

describe("resolveAssetUrl", () => {
  it("dış URL, data URL ve boş basePath değerlerini doğru işler", () => {
    const prev = process.env.NEXT_PUBLIC_BASE_PATH;
    try {
      delete process.env.NEXT_PUBLIC_BASE_PATH;
      expect(resolveAssetUrl("/images/exams/2025-2026-q100.png")).toBe(
        "/images/exams/2025-2026-q100.png"
      );
      expect(resolveAssetUrl("https://example.com/a.png")).toBe("https://example.com/a.png");
      expect(resolveAssetUrl("data:image/png;base64,abc")).toBe("data:image/png;base64,abc");

      process.env.NEXT_PUBLIC_BASE_PATH = "/tip2cikmis/";
      expect(resolveAssetUrl("/images/exams/2025-2026-q100.png")).toBe(
        "/tip2cikmis/images/exams/2025-2026-q100.png"
      );
      expect(resolveAssetUrl("/tip2cikmis/images/exams/2025-2026-q100.png")).toBe(
        "/tip2cikmis/images/exams/2025-2026-q100.png"
      );
      expect(resolveAssetUrl("https://example.com/a.png")).toBe("https://example.com/a.png");
      expect(resolveAssetUrl("data:image/png;base64,abc")).toBe("data:image/png;base64,abc");
    } finally {
      if (prev === undefined) delete process.env.NEXT_PUBLIC_BASE_PATH;
      else process.env.NEXT_PUBLIC_BASE_PATH = prev;
    }
  });
});
