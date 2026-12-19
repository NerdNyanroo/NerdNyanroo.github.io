"use client";

import { useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Copy,
  Database,
  Download,
  FileJson,
  Image as ImageIcon,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Trash2,
  Upload,
} from "lucide-react";
import {
  DEFAULT_COMMITTEE_NAME,
  getSubjectBadgeClass,
  OPTION_LETTERS,
} from "@/data/constants";
import { useUserStore } from "@/hooks/useUserStore";
import { resolveAssetUrl } from "@/lib/asset-url";
import {
  formatZodErrors,
  questionListSchema,
  questionSchema,
  toTypedQuestion,
} from "@/lib/question-schema";
import { extractDynamicFacets, formatAcademicYear } from "@/lib/quiz-utils";
import type { CorrectIndex, Question } from "@/types";

type AdminTab = "bank" | "import" | "schema";

const PAGE_SIZE = 30;

interface FormState {
  id: string;
  year: string;
  academicYear: string;
  questionNumber: string;
  committee: string;
  subject: string;
  topic: string;
  stem: string;
  options: [string, string, string, string, string];
  correctIndex: CorrectIndex;
  explanation: string;
  reference: string;
  imageUrl: string;
  imageCaption: string;
  tags: string;
}

const INITIAL_FORM: FormState = {
  id: "",
  year: "2026",
  academicYear: "2025-2026",
  questionNumber: "",
  committee: DEFAULT_COMMITTEE_NAME,
  subject: "Anatomi",
  topic: "",
  stem: "",
  options: ["", "", "", "", ""],
  correctIndex: 0,
  explanation: "",
  reference: "",
  imageUrl: "",
  imageCaption: "",
  tags: "",
};

function createEmptyForm(defaultSubject: string, defaultCommittee: string): FormState {
  const year = new Date().getFullYear();
  return {
    ...INITIAL_FORM,
    id: `q-${year}-yeni-${String(Date.now()).slice(-4)}`,
    year: String(year),
    academicYear: `${year - 1}-${year}`,
    committee: defaultCommittee,
    subject: defaultSubject,
    options: ["", "", "", "", ""],
  };
}

function questionToForm(q: Question): FormState {
  return {
    id: q.id,
    year: String(q.year),
    academicYear: formatAcademicYear(q.year, q.academicYear),
    questionNumber: q.questionNumber !== undefined ? String(q.questionNumber) : "",
    committee: q.committee,
    subject: q.subject,
    topic: q.topic,
    stem: q.stem,
    options: [...q.options] as [string, string, string, string, string],
    correctIndex: q.correctIndex,
    explanation: q.explanation,
    reference: q.reference ?? "",
    imageUrl: q.imageUrl ?? "",
    imageCaption: q.imageCaption ?? "",
    tags: (q.tags ?? []).join(", "),
  };
}

const SAMPLE_TEMPLATE = JSON.stringify(
  [
    {
      id: "q-2025-2026-111",
      year: 2026,
      academicYear: "2025-2026",
      questionNumber: 111,
      committee: DEFAULT_COMMITTEE_NAME,
      subject: "Anatomi",
      topic: "Örnek Alt Konu",
      stem: "Buraya en az 10 karakter uzunluğunda soru kökünü yazın?",
      options: [
        "A şıkkı metni",
        "B şıkkı metni",
        "C şıkkı metni",
        "D şıkkı metni",
        "E şıkkı metni",
      ],
      correctIndex: 2,
      explanation:
        "Buraya doğru cevabın neden doğru olduğunu açıklayan kısa ve net tıbbi açıklama yazın.",
      reference: "Dönem 2 · 2. Kurul (TEM 2) · 2025-2026 Sınavı, Soru 111",
      tags: ["etiket1", "etiket2"],
    },
  ],
  null,
  2
);

export function AdminPanel() {
  const {
    questions,
    upsertQuestion,
    bulkImportQuestions,
    deleteQuestion,
    resetQuestionsToSeed,
  } = useUserStore();

  const [activeTab, setActiveTab] = useState<AdminTab>("bank");
  const [searchQuery, setSearchQuery] = useState("");
  const [subjectFilter, setSubjectFilter] = useState("ALL");
  const [yearFilter, setYearFilter] = useState("ALL");
  const [page, setPage] = useState(1);

  // Form state
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<FormState>(INITIAL_FORM);
  const [formErrors, setFormErrors] = useState<string[]>([]);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  // Import state
  const [jsonInput, setJsonInput] = useState("");
  const [importErrors, setImportErrors] = useState<string[]>([]);
  const [importResult, setImportResult] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const [copiedTemplate, setCopiedTemplate] = useState(false);

  const facets = useMemo(() => extractDynamicFacets(questions), [questions]);

  const filteredQuestions = useMemo(() => {
    const qLower = searchQuery.toLocaleLowerCase("tr-TR").trim();
    return questions.filter((q) => {
      if (subjectFilter !== "ALL" && q.subject !== subjectFilter) return false;
      if (yearFilter !== "ALL" && String(q.year) !== yearFilter) return false;
      if (!qLower) return true;
      const haystack = `${q.id} ${q.stem} ${q.topic} ${q.committee} ${q.subject} ${q.academicYear ?? ""} ${(q.tags ?? []).join(" ")}`.toLocaleLowerCase(
        "tr-TR"
      );
      return haystack.includes(qLower);
    });
  }, [questions, searchQuery, subjectFilter, yearFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredQuestions.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginatedQuestions = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return filteredQuestions.slice(start, start + PAGE_SIZE);
  }, [filteredQuestions, safePage]);

  const openNewForm = () => {
    setEditingId(null);
    setForm(
      createEmptyForm(
        facets.subjects[0] ?? "Anatomi",
        facets.committees[0] ?? DEFAULT_COMMITTEE_NAME
      )
    );
    setFormErrors([]);
    setShowForm(true);
    setFeedback(null);
  };

  const openEditForm = (q: Question) => {
    setEditingId(q.id);
    setForm(questionToForm(q));
    setFormErrors([]);
    setShowForm(true);
    setFeedback(null);
  };

  const handleImageFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setFormErrors(["Lütfen geçerli bir görsel dosyası (PNG, JPG, SVG, WebP) seçin."]);
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setForm((prev) => ({ ...prev, imageUrl: reader.result as string }));
      }
    };
    reader.readAsDataURL(file);
  };

  const handleFormSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    setFormErrors([]);
    setFeedback(null);

    const parsedYear = Number(form.year);
    const parsedQNum = form.questionNumber.trim() ? Number(form.questionNumber.trim()) : undefined;
    const candidate = {
      id: form.id.trim(),
      year: parsedYear,
      academicYear: form.academicYear.trim() || undefined,
      questionNumber: parsedQNum,
      committee: form.committee.trim(),
      subject: form.subject.trim(),
      topic: form.topic.trim(),
      stem: form.stem.trim(),
      options: form.options.map((opt) => opt.trim()),
      correctIndex: form.correctIndex,
      explanation: form.explanation.trim(),
      reference: form.reference.trim() || undefined,
      imageUrl: form.imageUrl.trim() || undefined,
      imageCaption: form.imageCaption.trim() || undefined,
      tags: form.tags
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean),
    };

    const result = questionSchema.safeParse(candidate);
    if (!result.success) {
      setFormErrors(formatZodErrors(result.error));
      return;
    }

    const typed = toTypedQuestion(result.data);
    upsertQuestion(typed);
    setShowForm(false);
    setEditingId(null);
    setFeedback({
      type: "success",
      message: editingId
        ? `"${typed.id}" sorusu güncellendi.`
        : `"${typed.id}" sorusu soru bankasına eklendi.`,
    });
  };

  const handleDelete = (q: Question) => {
    deleteQuestion(q.id);
    setFeedback({
      type: "success",
      message: `"${q.id}" sorusu kaldırıldı.`,
    });
  };

  const handleValidateAndImport = () => {
    setImportErrors([]);
    setImportResult(null);

    if (!jsonInput.trim()) {
      setImportErrors(["İçe aktarmak için önce JSON metni yapıştırın veya dosya seçin."]);
      return;
    }

    let raw: unknown;
    try {
      raw = JSON.parse(jsonInput);
    } catch (error) {
      setImportErrors([
        `JSON sözdizimi hatası: ${error instanceof Error ? error.message : String(error)}`,
      ]);
      return;
    }

    const result = questionListSchema.safeParse(raw);
    if (!result.success) {
      setImportErrors(formatZodErrors(result.error));
      return;
    }

    const typedQuestions = result.data.map(toTypedQuestion);
    const { addedCount, updatedCount } = bulkImportQuestions(typedQuestions);
    setImportResult(
      `Başarılı! ${typedQuestions.length} soru doğrulandı (${addedCount} yeni eklendi, ${updatedCount} güncellendi).`
    );
    setJsonInput("");
  };

  const handleJsonFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setJsonInput(reader.result);
        setImportErrors([]);
        setImportResult(null);
      }
    };
    reader.readAsText(file, "utf-8");
    event.target.value = "";
  };

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(questions, null, 2)], {
      type: "application/json;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `tip2cikmis-sorular-${new Date().toISOString().slice(0, 10)}.json`;
    anchor.click();
    URL.revokeObjectURL(url);
  };

  const handleCopyTemplate = async () => {
    try {
      await navigator.clipboard.writeText(SAMPLE_TEMPLATE);
      setCopiedTemplate(true);
      window.setTimeout(() => setCopiedTemplate(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <section className="flex flex-col gap-4 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm sm:flex-row sm:items-center sm:justify-between sm:p-6 dark:border-slate-800 dark:bg-slate-900/80">
        <div className="flex items-start gap-3.5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-teal-600 text-white dark:bg-teal-500 dark:text-slate-950">
            <Database className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
              Soru Yönetimi ve JSON Merkezi
            </h1>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              Mevcut çıkmış soruları düzenleyin, yeni soru ekleyin veya PDF&apos;lerden
              hazırlanan JSON dosyalarını şema doğrulamasıyla toplu içe aktarın.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleExportJson}
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
        >
          <Download className="h-4 w-4 text-teal-600 dark:text-teal-400" />
          Tümünü Dışa Aktar ({questions.length})
        </button>
      </section>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2">
        {(
          [
            { id: "bank", label: `Soru Bankası (${questions.length})`, icon: Database },
            { id: "import", label: "Toplu JSON İçe Aktar", icon: Upload },
            { id: "schema", label: "JSON Şema & Dışa Aktar", icon: FileJson },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold transition-all ${
                active
                  ? "border-teal-600 bg-teal-600 text-white shadow-sm dark:border-teal-500 dark:bg-teal-500 dark:text-slate-950"
                  : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
              }`}
            >
              <Icon className="h-4 w-4" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Feedback Banner */}
      {feedback && (
        <div
          className={`flex items-center gap-2 rounded-xl border px-4 py-3 text-sm font-medium ${
            feedback.type === "success"
              ? "border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-200"
              : "border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-200"
          }`}
        >
          {feedback.type === "success" ? (
            <CheckCircle2 className="h-4 w-4 shrink-0" />
          ) : (
            <AlertCircle className="h-4 w-4 shrink-0" />
          )}
          <span>{feedback.message}</span>
        </div>
      )}

      {/* TAB 1: QUESTION BANK */}
      {activeTab === "bank" && (
        <div className="space-y-5">
          {showForm ? (
            <form
              onSubmit={handleFormSubmit}
              className="space-y-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6 dark:border-slate-800 dark:bg-slate-900/90"
            >
              <div className="flex items-center justify-between border-b border-slate-100 pb-3 dark:border-slate-800">
                <h2 className="text-lg font-bold text-slate-900 dark:text-slate-50">
                  {editingId ? `Soruyu Düzenle (${editingId})` : "Yeni Soru Ekle"}
                </h2>
                <button
                  type="button"
                  onClick={() => setShowForm(false)}
                  className="text-sm font-medium text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-100"
                >
                  İptal
                </button>
              </div>

              {formErrors.length > 0 && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-xs text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-200">
                  <p className="mb-1.5 font-bold">Lütfen aşağıdaki alanları düzeltin:</p>
                  <ul className="list-inside list-disc space-y-1">
                    {formErrors.map((err) => (
                      <li key={err}>{err}</li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
                <div className="lg:col-span-2">
                  <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                    Soru ID *
                  </label>
                  <input
                    type="text"
                    value={form.id}
                    onChange={(e) => setForm((p) => ({ ...p, id: e.target.value }))}
                    disabled={editingId !== null}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                    Yıl (Bitiş) *
                  </label>
                  <input
                    type="number"
                    min={2000}
                    max={2035}
                    value={form.year}
                    onChange={(e) => setForm((p) => ({ ...p, year: e.target.value }))}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                    Akademik Yıl
                  </label>
                  <input
                    type="text"
                    placeholder="2025-2026"
                    value={form.academicYear}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, academicYear: e.target.value }))
                    }
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                    Soru No
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={500}
                    placeholder="1"
                    value={form.questionNumber}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, questionNumber: e.target.value }))
                    }
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                    Kurul / Komite *
                  </label>
                  <input
                    list="committee-list"
                    value={form.committee}
                    onChange={(e) => setForm((p) => ({ ...p, committee: e.target.value }))}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  />
                  <datalist id="committee-list">
                    {facets.committees.map((c) => (
                      <option key={c} value={c} />
                    ))}
                  </datalist>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                    Ders *
                  </label>
                  <input
                    list="subject-list"
                    value={form.subject}
                    onChange={(e) => setForm((p) => ({ ...p, subject: e.target.value }))}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  />
                  <datalist id="subject-list">
                    {facets.subjects.map((s) => (
                      <option key={s} value={s} />
                    ))}
                  </datalist>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                    Alt Konu *
                  </label>
                  <input
                    type="text"
                    value={form.topic}
                    onChange={(e) => setForm((p) => ({ ...p, topic: e.target.value }))}
                    placeholder="Örn: Koch Üçgeni, Sürfaktan..."
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                    Etiketler (virgülle)
                  </label>
                  <input
                    type="text"
                    value={form.tags}
                    onChange={(e) => setForm((p) => ({ ...p, tags: e.target.value }))}
                    placeholder="alveol, KOAH"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                  Soru Metni *
                </label>
                <textarea
                  rows={4}
                  value={form.stem}
                  onChange={(e) => setForm((p) => ({ ...p, stem: e.target.value }))}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                />
              </div>

              <div className="space-y-2.5">
                <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                  Şıklar ve Doğru Cevap * (Doğru şıkkın radyo düğmesini işaretleyin)
                </p>
                {OPTION_LETTERS.map((letter, idx) => (
                  <div key={letter} className="flex items-center gap-2.5">
                    <input
                      type="radio"
                      name="correctIndex"
                      aria-label={`${letter} şıkkı doğru cevap`}
                      checked={form.correctIndex === idx}
                      onChange={() =>
                        setForm((p) => ({ ...p, correctIndex: idx as CorrectIndex }))
                      }
                      className="h-4 w-4 accent-teal-600"
                    />
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-xs font-bold text-slate-700 dark:bg-slate-800 dark:text-slate-200">
                      {letter}
                    </span>
                    <input
                      type="text"
                      value={form.options[idx]}
                      onChange={(e) => {
                        const next = [...form.options] as [
                          string,
                          string,
                          string,
                          string,
                          string,
                        ];
                        next[idx] = e.target.value;
                        setForm((p) => ({ ...p, options: next }));
                      }}
                      placeholder={`${letter} şıkkı metni`}
                      className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                    />
                  </div>
                ))}
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                  Detaylı Çözüm Açıklaması *
                </label>
                <textarea
                  rows={3}
                  value={form.explanation}
                  onChange={(e) => setForm((p) => ({ ...p, explanation: e.target.value }))}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                    Kaynak Referansı
                  </label>
                  <input
                    type="text"
                    value={form.reference}
                    onChange={(e) => setForm((p) => ({ ...p, reference: e.target.value }))}
                    placeholder="Dönem 2 · 2. Kurul (TEM 2) · 2025-2026 Sınavı"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                    Görsel Açıklaması (Altyazı)
                  </label>
                  <input
                    type="text"
                    value={form.imageCaption}
                    onChange={(e) => setForm((p) => ({ ...p, imageCaption: e.target.value }))}
                    placeholder="Örn: EKG / grafik açıklaması"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                  Görsel URL veya Yerel Dosya Yükle (isteğe bağlı)
                </label>
                <div className="flex flex-wrap gap-2">
                  <input
                    type="text"
                    value={form.imageUrl}
                    onChange={(e) => setForm((p) => ({ ...p, imageUrl: e.target.value }))}
                    placeholder="/images/exams/... veya https://..."
                    className="min-w-[220px] flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  />
                  <input
                    ref={imageInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleImageFileUpload}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => imageInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                  >
                    <ImageIcon className="h-4 w-4" />
                    Görsel Yükle
                  </button>
                </div>
                {form.imageUrl && (
                  <div className="mt-2 overflow-hidden rounded-xl border border-slate-200 bg-slate-950/5 p-2 dark:border-slate-700">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={resolveAssetUrl(form.imageUrl)}
                      alt="Önizleme"
                      className="mx-auto max-h-48 rounded-lg object-contain"
                    />
                  </div>
                )}
              </div>

              <div className="flex justify-end gap-2 border-t border-slate-100 pt-4 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowForm(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200"
                >
                  Vazgeç
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-teal-600 px-5 py-2 text-sm font-semibold text-white hover:bg-teal-700 dark:bg-teal-500 dark:text-slate-950"
                >
                  {editingId ? "Değişiklikleri Kaydet" : "Soruyu Kaydet"}
                </button>
              </div>
            </form>
          ) : (
            <div className="space-y-4 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900/80">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-1 flex-wrap items-center gap-2">
                  <div className="relative min-w-[220px] flex-1">
                    <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => {
                        setSearchQuery(e.target.value);
                        setPage(1);
                      }}
                      placeholder="ID, soru metni, konu veya etiket ara..."
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pr-3 pl-9 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950/60 dark:text-slate-100"
                    />
                  </div>
                  <select
                    value={yearFilter}
                    onChange={(e) => {
                      setYearFilter(e.target.value);
                      setPage(1);
                    }}
                    aria-label="Yıla göre filtrele"
                    className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-800 dark:border-slate-700 dark:bg-slate-950/60 dark:text-slate-100"
                  >
                    <option value="ALL">Tüm Yıllar</option>
                    {facets.years.map((y) => (
                      <option key={y} value={String(y)}>
                        {formatAcademicYear(y)}
                      </option>
                    ))}
                  </select>
                  <select
                    value={subjectFilter}
                    onChange={(e) => {
                      setSubjectFilter(e.target.value);
                      setPage(1);
                    }}
                    aria-label="Derse göre filtrele"
                    className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-800 dark:border-slate-700 dark:bg-slate-950/60 dark:text-slate-100"
                  >
                    <option value="ALL">Tüm Dersler</option>
                    {facets.subjects.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      resetQuestionsToSeed();
                      setPage(1);
                      setFeedback({
                        type: "success",
                        message: "Soru bankası varsayılan sınav sorularına sıfırlandı.",
                      });
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Varsayılan Soru Bankasına Sıfırla
                  </button>
                  <button
                    type="button"
                    onClick={openNewForm}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-teal-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-teal-700 sm:text-sm dark:bg-teal-500 dark:text-slate-950"
                  >
                    <Plus className="h-4 w-4" />
                    Yeni Soru
                  </button>
                </div>
              </div>

              <p className="text-xs text-slate-500 dark:text-slate-400">
                Toplam <strong className="text-slate-700 dark:text-slate-200">{filteredQuestions.length}</strong>{" "}
                soru gösteriliyor (Sayfa {safePage} / {totalPages})
              </p>

              {paginatedQuestions.length === 0 ? (
                <p className="py-8 text-center text-sm text-slate-500 dark:text-slate-400">
                  Arama kriterine uygun soru bulunamadı.
                </p>
              ) : (
                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  {paginatedQuestions.map((q) => (
                    <div
                      key={q.id}
                      className="flex flex-col gap-3 py-4 sm:flex-row sm:items-start sm:justify-between"
                    >
                      <div className="min-w-0 space-y-1.5">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-[11px] font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                            {q.id}
                          </span>
                          <span className="rounded-md border border-slate-200 px-2 py-0.5 text-[11px] font-semibold tabular-nums text-slate-600 dark:border-slate-700 dark:text-slate-300">
                            {formatAcademicYear(q.year, q.academicYear)}
                          </span>
                          <span
                            className={`rounded-md border px-2 py-0.5 text-[11px] font-medium ${getSubjectBadgeClass(
                              q.subject
                            )}`}
                          >
                            {q.subject}
                          </span>
                          <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                            {q.topic}
                          </span>
                          {q.imageUrl && (
                            <span className="inline-flex items-center gap-1 rounded-md bg-sky-50 px-1.5 py-0.5 text-[10px] font-semibold text-sky-700 dark:bg-sky-950/60 dark:text-sky-300">
                              <ImageIcon className="h-3 w-3" />
                              Görselli
                            </span>
                          )}
                          {q.isCustom && (
                            <span className="rounded-md bg-teal-50 px-1.5 py-0.5 text-[10px] font-semibold text-teal-700 dark:bg-teal-950/60 dark:text-teal-300">
                              Özel
                            </span>
                          )}
                        </div>
                        <p className="line-clamp-2 text-sm text-slate-800 dark:text-slate-100">
                          {q.stem}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          Doğru cevap:{" "}
                          <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                            {OPTION_LETTERS[q.correctIndex]}
                          </span>{" "}
                          — {q.options[q.correctIndex]}
                        </p>
                      </div>

                      <div className="flex shrink-0 items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEditForm(q)}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                          Düzenle
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(q)}
                          className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-100 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Sil
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {totalPages > 1 && (
                <div className="flex items-center justify-between border-t border-slate-100 pt-4 dark:border-slate-800">
                  <button
                    type="button"
                    disabled={safePage <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-45 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                  >
                    <ChevronLeft className="h-4 w-4" />
                    Önceki
                  </button>
                  <span className="text-xs font-medium tabular-nums text-slate-500 dark:text-slate-400">
                    Sayfa {safePage} / {totalPages}
                  </span>
                  <button
                    type="button"
                    disabled={safePage >= totalPages}
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-45 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                  >
                    Sonraki
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: BULK JSON IMPORT */}
      {activeTab === "import" && (
        <section className="space-y-4 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-6 dark:border-slate-800 dark:bg-slate-900/80">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-slate-50">
                Toplu JSON İçe Aktarma
              </h2>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Aynı <code className="font-mono">id</code> değerine sahip sorular güncellenir,
                yeni ID&apos;ler havuza eklenir. Tüm alanlar Zod şemasıyla doğrulanır.
              </p>
            </div>
            <div>
              <input
                ref={fileInputRef}
                type="file"
                accept="application/json,.json"
                onChange={handleJsonFileUpload}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                <Upload className="h-4 w-4 text-teal-600 dark:text-teal-400" />
                .json Dosyası Yükle
              </button>
            </div>
          </div>

          <textarea
            rows={12}
            value={jsonInput}
            onChange={(e) => setJsonInput(e.target.value)}
            placeholder={SAMPLE_TEMPLATE}
            className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3.5 font-mono text-xs leading-relaxed text-slate-900 focus:border-teal-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
          />

          {importErrors.length > 0 && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-xs text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-200">
              <p className="mb-1.5 flex items-center gap-1.5 font-bold">
                <AlertCircle className="h-4 w-4" />
                Doğrulama Hatası ({importErrors.length})
              </p>
              <ul className="list-inside list-disc space-y-1">
                {importErrors.map((err) => (
                  <li key={err}>{err}</li>
                ))}
              </ul>
            </div>
          )}

          {importResult && (
            <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-sm font-medium text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-200">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>{importResult}</span>
            </div>
          )}

          <div className="flex flex-wrap justify-end gap-2">
            <button
              type="button"
              onClick={() => setJsonInput(SAMPLE_TEMPLATE)}
              className="rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200"
            >
              Örnek Şablonu Yerleştir
            </button>
            <button
              type="button"
              onClick={handleValidateAndImport}
              className="inline-flex items-center gap-2 rounded-xl bg-teal-600 px-5 py-2 text-sm font-semibold text-white hover:bg-teal-700 dark:bg-teal-500 dark:text-slate-950"
            >
              <CheckCircle2 className="h-4 w-4" />
              Doğrula ve İçe Aktar
            </button>
          </div>
        </section>
      )}

      {/* TAB 3: SCHEMA & EXPORT */}
      {activeTab === "schema" && (
        <div className="space-y-5">
          <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-6 dark:border-slate-800 dark:bg-slate-900/80">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base font-bold text-slate-900 dark:text-slate-50">
                Örnek JSON Şablonu
              </h2>
              <button
                type="button"
                onClick={handleCopyTemplate}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              >
                <Copy className="h-3.5 w-3.5" />
                {copiedTemplate ? "Kopyalandı!" : "Şablonu Kopyala"}
              </button>
            </div>
            <pre className="overflow-x-auto rounded-xl bg-slate-950 p-4 font-mono text-xs leading-relaxed text-slate-100">
              {SAMPLE_TEMPLATE}
            </pre>
            <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
              Tam JSON Schema dosyası depoda{" "}
              <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono dark:bg-slate-800">
                docs/question-schema.json
              </code>{" "}
              konumundadır. Terminalden tüm sınav dosyalarını doğrulamak için:{" "}
              <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono dark:bg-slate-800">
                npm run validate:questions
              </code>
            </p>
          </section>

          <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-6 dark:border-slate-800 dark:bg-slate-900/80">
            <h2 className="mb-3 text-base font-bold text-slate-900 dark:text-slate-50">
              Alan Referans Tablosu
            </h2>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 font-semibold uppercase text-slate-500 dark:border-slate-800 dark:text-slate-400">
                    <th className="py-2 pr-3">Alan</th>
                    <th className="px-3 py-2">Tip</th>
                    <th className="px-3 py-2">Zorunlu</th>
                    <th className="py-2 pl-3">Açıklama</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700 dark:divide-slate-800 dark:text-slate-200">
                  {[
                    ["id", "string", "Evet", "Benzersiz kimlik (ör. q-2025-2026-001)."],
                    ["year", "integer", "Evet", "2000-2035 arası sınav bitiş yılı."],
                    ["academicYear", "string", "Hayır", "Akademik yıl etiketi (ör. 2025-2026)."],
                    ["questionNumber", "integer", "Hayır", "Kitapçıktaki orijinal soru numarası."],
                    ["committee", "string", "Evet", "Kurul / komite adı."],
                    ["subject", "string", "Evet", "Ders adı (Anatomi, Fizyoloji vb.)."],
                    ["topic", "string", "Evet", "Alt konu başlığı."],
                    ["stem", "string", "Evet", "Soru kökü / metni (en az 10 karakter)."],
                    ["options", "string[5]", "Evet", "A-E sırasıyla tam 5 şık."],
                    ["correctIndex", "0..4", "Evet", "Doğru şıkkın indeksi (0=A, 4=E)."],
                    ["explanation", "string", "Evet", "Detaylı çözüm ve çeldirici açıklaması."],
                    ["reference", "string", "Hayır", "Kaynak kitap / sınav bilgisi."],
                    ["imageUrl", "string", "Hayır", "Yerel /images/..., URL veya DataURL."],
                    ["imageCaption", "string", "Hayır", "Görsel alt yazısı."],
                    ["tags", "string[]", "Hayır", "Arama ve konu etiketleri."],
                  ].map(([field, type, req, desc]) => (
                    <tr key={field}>
                      <td className="py-2 pr-3 font-mono font-semibold text-teal-700 dark:text-teal-400">
                        {field}
                      </td>
                      <td className="px-3 py-2 font-mono text-slate-500 dark:text-slate-400">
                        {type}
                      </td>
                      <td className="px-3 py-2">{req}</td>
                      <td className="py-2 pl-3">{desc}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
