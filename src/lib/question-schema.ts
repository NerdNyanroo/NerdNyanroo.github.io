import { z } from "zod";
import type { CorrectIndex, Question } from "@/types";

const imageUrlSchema = z
  .string()
  .trim()
  .refine(
    (val) =>
      val === "" ||
      val.startsWith("/") ||
      val.startsWith("https://") ||
      val.startsWith("http://") ||
      val.startsWith("data:image/"),
    {
      message:
        "Görsel yolu /images/..., http(s)://... veya data:image/... biçiminde olmalıdır.",
    }
  );

export const questionSchema = z.object({
  id: z
    .string()
    .trim()
    .min(3, "Soru ID en az 3 karakter olmalıdır.")
    .regex(/^[a-zA-Z0-9_-]+$/, "Soru ID yalnızca harf, rakam, '_' veya '-' içerebilir."),
  year: z
    .number({ message: "Yıl sayısal bir değer olmalıdır." })
    .int("Yıl tam sayı olmalıdır.")
    .min(2000, "Yıl en az 2000 olmalıdır.")
    .max(2035, "Yıl en fazla 2035 olabilir."),
  academicYear: z
    .string()
    .trim()
    .regex(/^\d{4}-\d{4}$/, "Akademik yıl YYYY-YYYY biçiminde olmalıdır.")
    .optional(),
  questionNumber: z
    .number({ message: "Soru numarası sayısal olmalıdır." })
    .int("Soru numarası tam sayı olmalıdır.")
    .min(1, "Soru numarası en az 1 olmalıdır.")
    .max(500, "Soru numarası en fazla 500 olabilir.")
    .optional(),
  committee: z.string().trim().min(2, "Kurul / komite adı en az 2 karakter olmalıdır."),
  subject: z.string().trim().min(2, "Ders adı en az 2 karakter olmalıdır."),
  topic: z.string().trim().min(2, "Alt konu başlığı en az 2 karakter olmalıdır."),
  stem: z.string().trim().min(10, "Soru metni en az 10 karakter olmalıdır."),
  options: z
    .array(z.string().trim().min(1, "Şık metni boş bırakılamaz."))
    .length(5, "Tam olarak 5 şık (A-E) girilmelidir."),
  correctIndex: z
    .number({ message: "Doğru şık indeksi sayısal olmalıdır." })
    .int("Doğru şık indeksi tam sayı olmalıdır.")
    .min(0, "Doğru şık indeksi 0 (A) ile 4 (E) arasında olmalıdır.")
    .max(4, "Doğru şık indeksi 0 (A) ile 4 (E) arasında olmalıdır."),
  explanation: z.string().trim().min(10, "Detaylı çözüm açıklaması en az 10 karakter olmalıdır."),
  reference: z.string().trim().optional(),
  imageUrl: imageUrlSchema.optional(),
  imageCaption: z.string().trim().optional(),
  tags: z.array(z.string().trim().min(1, "Etiket boş olamaz.")).optional(),
  isCustom: z.boolean().optional(),
  createdAt: z.string().optional(),
});

export const questionListSchema = z
  .array(questionSchema)
  .min(1, "En az 1 soru içeren bir JSON dizisi girilmelidir.")
  .superRefine((items, ctx) => {
    const seen = new Set<string>();
    items.forEach((item, index) => {
      if (seen.has(item.id)) {
        ctx.addIssue({
          code: "custom",
          path: [index, "id"],
          message: `Yinelenen soru ID tespit edildi: "${item.id}".`,
        });
      }
      seen.add(item.id);
    });
  });

export type ParsedQuestionInput = z.infer<typeof questionSchema>;

export function toTypedQuestion(parsed: ParsedQuestionInput): Question {
  const [a, b, c, d, e] = parsed.options;
  return {
    id: parsed.id,
    year: parsed.year,
    ...(parsed.academicYear ? { academicYear: parsed.academicYear } : {}),
    ...(parsed.questionNumber !== undefined ? { questionNumber: parsed.questionNumber } : {}),
    committee: parsed.committee,
    subject: parsed.subject,
    topic: parsed.topic,
    stem: parsed.stem,
    options: [a, b, c, d, e],
    correctIndex: parsed.correctIndex as CorrectIndex,
    explanation: parsed.explanation,
    ...(parsed.reference ? { reference: parsed.reference } : {}),
    ...(parsed.imageUrl ? { imageUrl: parsed.imageUrl } : {}),
    ...(parsed.imageCaption ? { imageCaption: parsed.imageCaption } : {}),
    ...(parsed.tags && parsed.tags.length > 0 ? { tags: parsed.tags } : {}),
    ...(parsed.isCustom !== undefined ? { isCustom: parsed.isCustom } : {}),
    ...(parsed.createdAt ? { createdAt: parsed.createdAt } : {}),
  };
}

export function formatZodErrors(error: z.ZodError): string[] {
  return error.issues.map((issue) => {
    const pathParts = issue.path.map((part, idx) => {
      if (typeof part === "number" && idx === 0) {
        return `Soru #${part + 1}`;
      }
      if (typeof part === "number") {
        return `[${part}]`;
      }
      return String(part);
    });
    const prefix = pathParts.length > 0 ? `${pathParts.join(".")}: ` : "";
    return `${prefix}${issue.message}`;
  });
}
