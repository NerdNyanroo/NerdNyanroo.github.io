"use client";

import { useState } from "react";
import {
  Bookmark,
  BookOpen,
  CheckCircle2,
  Flag,
  Maximize2,
  Strikethrough,
  X,
  XCircle,
} from "lucide-react";
import {
  getCommitteeBadgeClass,
  getSubjectBadgeClass,
  OPTION_LETTERS,
} from "@/data/constants";
import { resolveAssetUrl } from "@/lib/asset-url";
import { formatAcademicYear } from "@/lib/quiz-utils";
import type { Question } from "@/types";

interface QuestionCardProps {
  question: Question;
  questionNumber: number;
  totalQuestions: number;
  selectedIndex: number | null;
  eliminatedIndices: number[];
  isFlagged: boolean;
  isFavorite: boolean;
  revealAnswer: boolean;
  disabled?: boolean;
  onSelectOption: (index: number) => void;
  onToggleEliminate: (index: number) => void;
  onToggleFlag: () => void;
  onToggleFavorite: () => void;
}

export function QuestionCard({
  question,
  questionNumber,
  totalQuestions,
  selectedIndex,
  eliminatedIndices,
  isFlagged,
  isFavorite,
  revealAnswer,
  disabled = false,
  onSelectOption,
  onToggleEliminate,
  onToggleFlag,
  onToggleFavorite,
}: QuestionCardProps) {
  const [lightboxOpen, setLightboxOpen] = useState(false);

  const isCorrectSelected =
    selectedIndex !== null && selectedIndex === question.correctIndex;

  return (
    <>
      <article className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm sm:p-7 dark:border-slate-800 dark:bg-slate-900/90">
        {/* Top Metadata + Actions */}
        <div className="mb-5 flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4 dark:border-slate-800">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-lg bg-slate-900 px-2.5 py-1 text-xs font-bold tabular-nums text-white dark:bg-slate-100 dark:text-slate-900">
              {questionNumber} / {totalQuestions}
            </span>
            <span className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-semibold tabular-nums text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
              {formatAcademicYear(question.year, question.academicYear)}
            </span>
            {question.questionNumber !== undefined && (
              <span className="rounded-lg bg-slate-100 px-2 py-1 text-xs font-medium tabular-nums text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                Soru #{question.questionNumber}
              </span>
            )}
            <span
              className={`rounded-lg border px-2.5 py-1 text-xs font-medium ${getCommitteeBadgeClass()}`}
            >
              {question.committee}
            </span>
            <span
              className={`rounded-lg border px-2.5 py-1 text-xs font-medium ${getSubjectBadgeClass(
                question.subject
              )}`}
            >
              {question.subject}
            </span>
            <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600 dark:bg-slate-800/80 dark:text-slate-300">
              {question.topic}
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onToggleFlag}
              title="Soruyu bayrakla (Kısayol: F)"
              aria-pressed={isFlagged}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors ${
                isFlagged
                  ? "border-orange-400 bg-orange-50 text-orange-700 dark:border-orange-600 dark:bg-orange-950/50 dark:text-orange-300"
                  : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-300 dark:hover:bg-slate-800"
              }`}
            >
              <Flag className={`h-3.5 w-3.5 ${isFlagged ? "fill-current" : ""}`} />
              <span className="hidden sm:inline">{isFlagged ? "Bayraklı" : "Bayrakla"}</span>
            </button>

            <button
              type="button"
              onClick={onToggleFavorite}
              title="Favoriye / tekrara ekle (Kısayol: B)"
              aria-pressed={isFavorite}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors ${
                isFavorite
                  ? "border-amber-400 bg-amber-50 text-amber-700 dark:border-amber-600 dark:bg-amber-950/50 dark:text-amber-300"
                  : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-300 dark:hover:bg-slate-800"
              }`}
            >
              <Bookmark className={`h-3.5 w-3.5 ${isFavorite ? "fill-current" : ""}`} />
              <span className="hidden sm:inline">
                {isFavorite ? "Favoride" : "Favorile"}
              </span>
            </button>
          </div>
        </div>

        {/* Question Stem */}
        <div className="mb-5 space-y-4">
          <p className="whitespace-pre-line text-base leading-relaxed font-medium text-slate-900 sm:text-[17px] sm:leading-7 dark:text-slate-100">
            {question.stem}
          </p>

          {question.imageUrl && (
            <figure className="overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-700">
              <div className="group relative bg-white">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={resolveAssetUrl(question.imageUrl)}
                  alt={question.imageCaption ?? `${question.topic} görseli`}
                  className="mx-auto max-h-80 w-full cursor-zoom-in object-contain p-3 transition-transform group-hover:scale-[1.01]"
                  onClick={() => setLightboxOpen(true)}
                />
                <button
                  type="button"
                  onClick={() => setLightboxOpen(true)}
                  aria-label="Görseli büyüt"
                  className="absolute right-3 bottom-3 inline-flex items-center gap-1 rounded-lg bg-slate-900/80 px-2.5 py-1.5 text-xs font-medium text-white backdrop-blur-sm transition-colors hover:bg-slate-900"
                >
                  <Maximize2 className="h-3.5 w-3.5" />
                  Büyüt
                </button>
              </div>
              {question.imageCaption && (
                <figcaption className="border-t border-slate-200 bg-slate-50 px-3.5 py-2 text-xs text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
                  {question.imageCaption}
                </figcaption>
              )}
            </figure>
          )}
        </div>

        {/* Options List */}
        <div className="space-y-2.5" role="radiogroup" aria-label="Soru şıkları">
          {question.options.map((optionText, index) => {
            const letter = OPTION_LETTERS[index];
            const isSelected = selectedIndex === index;
            const isCorrect = index === question.correctIndex;
            const isEliminated = eliminatedIndices.includes(index);

            let rowClass =
              "border-slate-200 bg-white hover:border-teal-400 hover:bg-teal-50/40 dark:border-slate-700/80 dark:bg-slate-800/40 dark:hover:border-teal-500/70 dark:hover:bg-slate-800/80";
            let badgeClass =
              "border-slate-200 bg-slate-100 text-slate-700 dark:border-slate-600 dark:bg-slate-700 dark:text-slate-200";
            let textClass = "text-slate-800 dark:text-slate-100";

            if (revealAnswer) {
              if (isCorrect) {
                rowClass =
                  "border-emerald-500 bg-emerald-50/90 ring-1 ring-emerald-500/30 dark:border-emerald-500/80 dark:bg-emerald-950/40";
                badgeClass = "border-emerald-600 bg-emerald-600 text-white";
                textClass = "font-medium text-emerald-950 dark:text-emerald-100";
              } else if (isSelected && !isCorrect) {
                rowClass =
                  "border-rose-500 bg-rose-50/90 ring-1 ring-rose-500/30 dark:border-rose-500/80 dark:bg-rose-950/40";
                badgeClass = "border-rose-600 bg-rose-600 text-white";
                textClass = "font-medium text-rose-950 dark:text-rose-100";
              } else {
                rowClass =
                  "border-slate-200/80 bg-slate-50/60 opacity-75 dark:border-slate-800 dark:bg-slate-900/50";
              }
            } else if (isSelected) {
              rowClass =
                "border-teal-600 bg-teal-50/80 ring-1 ring-teal-600/30 dark:border-teal-400 dark:bg-teal-950/50";
              badgeClass =
                "border-teal-600 bg-teal-600 text-white dark:border-teal-400 dark:bg-teal-400 dark:text-slate-950";
              textClass = "font-medium text-teal-950 dark:text-teal-50";
            }

            if (isEliminated && !isSelected && !(revealAnswer && isCorrect)) {
              textClass += " line-through decoration-slate-400 decoration-2 opacity-50";
            }

            return (
              <div
                key={letter}
                onContextMenu={(e) => {
                  if (disabled || revealAnswer) return;
                  e.preventDefault();
                  onToggleEliminate(index);
                }}
                className={`group flex items-stretch gap-2 rounded-xl border p-2 transition-all sm:p-2.5 ${rowClass}`}
              >
                <button
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  disabled={disabled}
                  onClick={() => onSelectOption(index)}
                  className="flex flex-1 items-center gap-3 px-1 py-1 text-left focus:outline-none disabled:cursor-default"
                >
                  <span
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border text-sm font-bold transition-colors ${badgeClass}`}
                  >
                    {letter}
                  </span>
                  <span className={`text-sm leading-relaxed sm:text-[15px] ${textClass}`}>
                    {optionText}
                  </span>
                </button>

                <div className="flex shrink-0 items-center gap-1 pr-1">
                  {revealAnswer && isCorrect && (
                    <CheckCircle2 className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
                  )}
                  {revealAnswer && isSelected && !isCorrect && (
                    <XCircle className="h-5 w-5 text-rose-600 dark:text-rose-400" />
                  )}
                  {!revealAnswer && !disabled && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onToggleEliminate(index);
                      }}
                      title={
                        isEliminated
                          ? "Şık elemeyi geri al"
                          : "Şıkkı ele (üstü çizili yap / sağ tık)"
                      }
                      aria-label={
                        isEliminated
                          ? `${letter} şıkkının elemesini geri al`
                          : `${letter} şıkkını ele`
                      }
                      aria-pressed={isEliminated}
                      className={`flex h-8 w-8 items-center justify-center rounded-lg transition-colors ${
                        isEliminated
                          ? "bg-slate-200 text-slate-900 dark:bg-slate-700 dark:text-slate-100"
                          : "text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-700/70 dark:hover:text-slate-200"
                      }`}
                    >
                      <Strikethrough className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {!revealAnswer && !disabled && (
          <p className="mt-3 text-[11px] text-slate-400 dark:text-slate-500">
            İpucu: Şık elemek için üstü çizili simgesine tıklayın veya masaüstünde şıkka sağ
            tıklayın. Kısayollar: 1–5 veya A/C/D/E (seç), ←/→ (geçiş), F (bayrakla), B (favorile).
          </p>
        )}

        {/* Explanation Box */}
        {revealAnswer && (
          <div
            className={`mt-6 rounded-xl border p-4 sm:p-5 ${
              selectedIndex === null
                ? "border-slate-200 bg-slate-50 dark:border-slate-700 dark:bg-slate-800/50"
                : isCorrectSelected
                  ? "border-emerald-200 bg-emerald-50/70 dark:border-emerald-900/60 dark:bg-emerald-950/30"
                  : "border-rose-200 bg-rose-50/70 dark:border-rose-900/60 dark:bg-rose-950/30"
            }`}
          >
            <div className="mb-2 flex flex-wrap items-center gap-2">
              {selectedIndex === null ? (
                <span className="inline-flex items-center gap-1.5 text-sm font-bold text-slate-700 dark:text-slate-200">
                  Boş Bırakıldı · Doğru Cevap: {OPTION_LETTERS[question.correctIndex]}
                </span>
              ) : isCorrectSelected ? (
                <span className="inline-flex items-center gap-1.5 text-sm font-bold text-emerald-800 dark:text-emerald-300">
                  <CheckCircle2 className="h-4 w-4" />
                  Doğru Cevap! ({OPTION_LETTERS[question.correctIndex]})
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 text-sm font-bold text-rose-800 dark:text-rose-300">
                  <XCircle className="h-4 w-4" />
                  Yanlış · İşaretlediğiniz: {OPTION_LETTERS[selectedIndex]} · Doğru Cevap:{" "}
                  {OPTION_LETTERS[question.correctIndex]}
                </span>
              )}
            </div>

            <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-200">
              {question.explanation}
            </p>

            {question.reference && (
              <div className="mt-3 flex items-center gap-1.5 border-t border-slate-200/70 pt-2.5 text-xs font-medium text-slate-600 dark:border-slate-700/70 dark:text-slate-400">
                <BookOpen className="h-3.5 w-3.5 shrink-0 text-teal-600 dark:text-teal-400" />
                <span>Kaynak: {question.reference}</span>
              </div>
            )}
          </div>
        )}
      </article>

      {/* Lightbox Modal for Image Zoom */}
      {lightboxOpen && question.imageUrl && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Soru görseli büyük görünüm"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 p-4 backdrop-blur-sm"
          onClick={() => setLightboxOpen(false)}
        >
          <div
            className="relative max-h-[90vh] max-w-4xl overflow-auto rounded-2xl border border-slate-700 bg-slate-900 p-3 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setLightboxOpen(false)}
              aria-label="Kapat"
              className="absolute top-3 right-3 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-slate-800 text-slate-100 hover:bg-slate-700"
            >
              <X className="h-5 w-5" />
            </button>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={resolveAssetUrl(question.imageUrl)}
              alt={question.imageCaption ?? `${question.topic} görseli`}
              className="max-h-[80vh] w-auto rounded-xl object-contain"
            />
            {question.imageCaption && (
              <p className="mt-2 px-2 text-center text-xs text-slate-300">
                {question.imageCaption}
              </p>
            )}
          </div>
        </div>
      )}
    </>
  );
}
