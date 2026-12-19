#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";

const args = process.argv.slice(2);
let targetFiles = [];

if (args.length > 0) {
  targetFiles = args.map((p) => path.resolve(process.cwd(), p));
} else {
  const examsDir = path.resolve(process.cwd(), "src/data/exams");
  if (!fs.existsSync(examsDir)) {
    console.error(`HATA: Varsayılan sınav klasörü bulunamadı -> ${examsDir}`);
    process.exit(1);
  }
  targetFiles = fs
    .readdirSync(examsDir)
    .filter((f) => f.endsWith(".json"))
    .sort()
    .reverse()
    .map((f) => path.join(examsDir, f));
}

if (targetFiles.length === 0) {
  console.error("HATA: Doğrulanacak JSON dosyası bulunamadı.");
  process.exit(1);
}

const errors = [];
const seenIds = new Set();
const byYear = new Map();
const byCommittee = new Map();
const bySubject = new Map();
let totalQuestions = 0;

const isNonEmptyString = (val, min = 1) => typeof val === "string" && val.trim().length >= min;
const isValidImageUrl = (val) => {
  if (val === undefined || val === "") return true;
  if (typeof val !== "string") return false;
  return (
    val.startsWith("/") ||
    val.startsWith("https://") ||
    val.startsWith("http://") ||
    val.startsWith("data:image/")
  );
};

for (const resolvedPath of targetFiles) {
  const relName = path.relative(process.cwd(), resolvedPath);
  if (!fs.existsSync(resolvedPath)) {
    errors.push(`${relName}: Dosya bulunamadı.`);
    continue;
  }

  let raw;
  try {
    raw = JSON.parse(fs.readFileSync(resolvedPath, "utf8"));
  } catch (error) {
    errors.push(
      `${relName}: JSON ayrıştırılamadı -> ${error instanceof Error ? error.message : String(error)}`
    );
    continue;
  }

  if (!Array.isArray(raw) || raw.length === 0) {
    errors.push(`${relName}: Kök yapı boş olmayan bir JSON dizisi (array) olmalıdır.`);
    continue;
  }

  totalQuestions += raw.length;

  raw.forEach((item, index) => {
    const prefix = `${relName} #${index + 1}`;
    if (!item || typeof item !== "object" || Array.isArray(item)) {
      errors.push(`${prefix}: Nesne (object) bekleniyordu.`);
      return;
    }

    const label = isNonEmptyString(item.id) ? `${prefix} (${item.id})` : prefix;

    if (!isNonEmptyString(item.id, 3) || !/^[a-zA-Z0-9_-]+$/.test(item.id)) {
      errors.push(`${label} [id]: En az 3 karakterli ve sadece harf, rakam, '_' veya '-' içermelidir.`);
    } else if (seenIds.has(item.id)) {
      errors.push(`${label} [id]: Dosyalar arasında yinelenen id tespit edildi.`);
    } else {
      seenIds.add(item.id);
    }

    if (!Number.isInteger(item.year) || item.year < 2000 || item.year > 2035) {
      errors.push(`${label} [year]: 2000 ile 2035 arasında bir tam sayı olmalıdır.`);
    }

    if (item.academicYear !== undefined) {
      if (typeof item.academicYear !== "string" || !/^\d{4}-\d{4}$/.test(item.academicYear)) {
        errors.push(`${label} [academicYear]: YYYY-YYYY biçiminde olmalıdır.`);
      }
    }

    if (item.questionNumber !== undefined) {
      if (!Number.isInteger(item.questionNumber) || item.questionNumber < 1 || item.questionNumber > 500) {
        errors.push(`${label} [questionNumber]: 1 ile 500 arasında bir tam sayı olmalıdır.`);
      }
    }

    if (!isNonEmptyString(item.committee, 2)) {
      errors.push(`${label} [committee]: Boş olmayan bir kurul/komite adı gereklidir.`);
    }

    if (!isNonEmptyString(item.subject, 2)) {
      errors.push(`${label} [subject]: Boş olmayan bir ders adı gereklidir.`);
    }

    if (!isNonEmptyString(item.topic, 2)) {
      errors.push(`${label} [topic]: Boş olmayan bir alt konu başlığı gereklidir.`);
    }

    if (!isNonEmptyString(item.stem, 10)) {
      errors.push(`${label} [stem]: En az 10 karakterli soru metni gereklidir.`);
    }

    if (!Array.isArray(item.options) || item.options.length !== 5) {
      errors.push(`${label} [options]: Tam olarak 5 şık (A-E) bulunmalıdır.`);
    } else {
      item.options.forEach((opt, optIdx) => {
        if (!isNonEmptyString(opt, 1)) {
          errors.push(`${label} [options[${optIdx}]]: Şık metni boş olamaz.`);
        }
      });
    }

    if (!Number.isInteger(item.correctIndex) || item.correctIndex < 0 || item.correctIndex > 4) {
      errors.push(`${label} [correctIndex]: 0 ile 4 arasında bir tam sayı (0=A..4=E) olmalıdır.`);
    }

    if (!isNonEmptyString(item.explanation, 10)) {
      errors.push(`${label} [explanation]: En az 10 karakterli çözüm açıklaması gereklidir.`);
    }

    if (!isValidImageUrl(item.imageUrl)) {
      errors.push(
        `${label} [imageUrl]: Geçerli bir yerel yol (/images/...), URL (http/https) veya DataURL (data:image/...) olmalıdır.`
      );
    }

    if (item.reference !== undefined && typeof item.reference !== "string") {
      errors.push(`${label} [reference]: Metin (string) olmalıdır.`);
    }

    if (item.imageCaption !== undefined && typeof item.imageCaption !== "string") {
      errors.push(`${label} [imageCaption]: Metin (string) olmalıdır.`);
    }

    if (item.tags !== undefined) {
      if (!Array.isArray(item.tags) || item.tags.some((t) => !isNonEmptyString(t, 1))) {
        errors.push(`${label} [tags]: Boş olmayan metinlerden oluşan bir dizi olmalıdır.`);
      }
    }

    const yearKey = item.academicYear ?? String(item.year);
    byYear.set(yearKey, (byYear.get(yearKey) ?? 0) + 1);
    if (isNonEmptyString(item.committee)) {
      byCommittee.set(item.committee, (byCommittee.get(item.committee) ?? 0) + 1);
    }
    if (isNonEmptyString(item.subject)) {
      bySubject.set(item.subject, (bySubject.get(item.subject) ?? 0) + 1);
    }
  });
}

if (errors.length > 0) {
  console.error(`DOĞRULAMA BAŞARISIZ (${errors.length} hata)\n`);
  for (const err of errors) {
    console.error(`  - ${err}`);
  }
  process.exit(1);
}

const formatMap = (map, sortDesc = false) =>
  [...map.entries()]
    .sort((a, b) =>
      sortDesc
        ? String(b[0]).localeCompare(String(a[0]), "tr")
        : String(a[0]).localeCompare(String(b[0]), "tr")
    )
    .map(([k, v]) => `${k}: ${v}`)
    .join(" | ");

console.log(`DOĞRULAMA BAŞARILI (${targetFiles.length} dosya)`);
console.log(`Toplam geçerli soru: ${totalQuestions}`);
console.log(`Yıl dağılımı      : ${formatMap(byYear, true)}`);
console.log(`Kurul dağılımı    : ${formatMap(byCommittee)}`);
console.log(`Ders dağılımı     : ${formatMap(bySubject)}`);
