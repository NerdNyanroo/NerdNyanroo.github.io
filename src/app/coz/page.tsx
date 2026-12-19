import { Suspense } from "react";
import { QuizRunner } from "@/components/quiz/QuizRunner";

export default function QuizPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-4xl rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500 shadow-sm dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
          Soru oturumu hazırlanıyor...
        </div>
      }
    >
      <QuizRunner />
    </Suspense>
  );
}
