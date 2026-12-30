import {
  COMPANY_TYPES,
  EXAM_RECORD_KINDS,
  JOB_STATUSES,
  SUBJECT_KEYS,
  type ChapterDraft,
  type CompanyType,
  type ExamRecordDraft,
  type ExamRecordKind,
  type JobDraft,
  type JobStatus,
  type MistakeDraft,
  type ResumeVersionDraft,
  type SubjectKey,
} from "./types";

export function isValidDateKey(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(year, month - 1, day, 12, 0, 0, 0);
  return (
    date.getFullYear() === year &&
    date.getMonth() === month - 1 &&
    date.getDate() === day
  );
}

export function isValidHttpUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return (
      (url.protocol === "http:" || url.protocol === "https:") &&
      Boolean(url.hostname)
    );
  } catch {
    return false;
  }
}

function cleanNullableText(value: string | null): string | null {
  if (value === null) return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

/* ----------------------------- 教资备考 ----------------------------- */

export function validateExamDate(
  dateKey: string,
  todayKey: string,
): string | null {
  if (!isValidDateKey(dateKey)) return "请选择有效的考试日期。";
  if (dateKey < todayKey) return "考试日期不能早于今天。";
  return null;
}

export function validateChapterDraft(draft: ChapterDraft): {
  ok: boolean;
  errors: Partial<Record<"subject" | "title", string>>;
  value: ChapterDraft;
} {
  const value: ChapterDraft = {
    subject: draft.subject,
    title: draft.title.trim(),
  };
  const errors: Partial<Record<"subject" | "title", string>> = {};

  if (!SUBJECT_KEYS.includes(value.subject as SubjectKey)) {
    errors.subject = "请选择所属科目。";
  }
  if (!value.title) {
    errors.title = "请输入章节名称。";
  } else if (value.title.length > 40) {
    errors.title = "章节名称请控制在 40 个字以内。";
  }

  return { ok: Object.keys(errors).length === 0, errors, value };
}

export interface ExamRecordFormValues {
  date: string;
  subject: SubjectKey;
  kind: ExamRecordKind;
  title: string;
  questionCount: string;
  correctCount: string;
  score: string;
  durationMinutes: string;
  notes: string;
}

export type ExamRecordField =
  | "date"
  | "subject"
  | "kind"
  | "title"
  | "questionCount"
  | "correctCount"
  | "score"
  | "durationMinutes"
  | "notes";

export interface ExamRecordValidationResult {
  ok: boolean;
  errors: Partial<Record<ExamRecordField, string>>;
  hints: string[];
  value: ExamRecordDraft;
}

function parseIntegerInput(raw: string): number | null {
  const trimmed = raw.trim();
  if (!/^\d+$/.test(trimmed)) return null;
  const parsed = Number(trimmed);
  return Number.isSafeInteger(parsed) ? parsed : null;
}

export function validateExamRecordForm(
  values: ExamRecordFormValues,
  todayKey: string,
): ExamRecordValidationResult {
  const errors: Partial<Record<ExamRecordField, string>> = {};
  const hints: string[] = [];

  const title = values.title.trim();
  const notes = values.notes.trim();
  const date = values.date.trim();

  if (!isValidDateKey(date)) {
    errors.date = "请选择练习日期。";
  } else if (date > todayKey) {
    errors.date = "练习日期不能晚于今天。";
  }

  if (!SUBJECT_KEYS.includes(values.subject as SubjectKey)) {
    errors.subject = "请选择科目。";
  }
  if (!EXAM_RECORD_KINDS.includes(values.kind as ExamRecordKind)) {
    errors.kind = "请选择练习类型。";
  }

  if (!title) {
    errors.title = "给这次练习起个名字吧。";
  } else if (title.length > 60) {
    errors.title = "名称请控制在 60 个字以内。";
  }

  if (notes.length > 300) {
    errors.notes = "备注请控制在 300 个字以内。";
  }

  const questionCount = parseIntegerInput(values.questionCount);
  if (questionCount === null || questionCount < 1 || questionCount > 200) {
    errors.questionCount = "请填写 1–200 之间的整数。";
  }

  let correctCount = 0;
  if (values.kind !== "subjective") {
    const parsedCorrect = parseIntegerInput(values.correctCount);
    if (parsedCorrect === null || parsedCorrect < 0) {
      errors.correctCount = "请填写正确题数。";
    } else if (questionCount !== null && parsedCorrect > questionCount) {
      errors.correctCount = "正确题数不能超过总题数。";
    } else {
      correctCount = parsedCorrect;
    }
  }

  const scoreRaw = values.score.trim().replace(",", ".");
  let score: number | null = null;
  if (scoreRaw) {
    if (!/^\d{1,3}(\.\d)?$/.test(scoreRaw)) {
      errors.score = "得分请填写 0–150 之间的数字，最多一位小数。";
    } else {
      const parsedScore = Number(scoreRaw);
      if (parsedScore < 0 || parsedScore > 150) {
        errors.score = "得分请填写 0–150 之间的数字。";
      } else {
        score = Math.round(parsedScore * 10) / 10;
      }
    }
  }

  const durationRaw = values.durationMinutes.trim();
  let durationMinutes: number | null = null;
  if (durationRaw) {
    const parsedDuration = parseIntegerInput(durationRaw);
    if (parsedDuration === null || parsedDuration < 1 || parsedDuration > 600) {
      errors.durationMinutes = "用时请填写 1–600 分钟。";
    } else {
      durationMinutes = parsedDuration;
    }
  }

  if (values.kind === "mock" && score === null) {
    hints.push("模拟考试可以顺手记一下得分，之后更容易看趋势。");
  }

  return {
    ok: Object.keys(errors).length === 0,
    errors,
    hints,
    value: {
      date,
      subject: values.subject,
      kind: values.kind,
      title,
      questionCount: questionCount ?? 0,
      correctCount,
      score,
      durationMinutes,
      notes,
    },
  };
}

export interface MistakeValidationResult {
  ok: boolean;
  errors: Partial<
    Record<"subject" | "source" | "question" | "wrongReason" | "correctIdea", string>
  >;
  value: MistakeDraft;
}

export function validateMistakeDraft(draft: MistakeDraft): MistakeValidationResult {
  const value: MistakeDraft = {
    subject: draft.subject,
    chapterId: draft.chapterId || null,
    source: draft.source.trim(),
    question: draft.question.trim(),
    wrongReason: draft.wrongReason.trim(),
    correctIdea: draft.correctIdea.trim(),
  };
  const errors: MistakeValidationResult["errors"] = {};

  if (!SUBJECT_KEYS.includes(value.subject as SubjectKey)) {
    errors.subject = "请选择所属科目。";
  }
  if (!value.question) {
    errors.question = "请写下题目或它考查的知识点。";
  } else if (value.question.length > 300) {
    errors.question = "题干请控制在 300 个字以内。";
  }
  if (value.source.length > 60) {
    errors.source = "来源请控制在 60 个字以内。";
  }
  if (value.wrongReason.length > 300) {
    errors.wrongReason = "错误原因请控制在 300 个字以内。";
  }
  if (value.correctIdea.length > 300) {
    errors.correctIdea = "正确思路请控制在 300 个字以内。";
  }

  return { ok: Object.keys(errors).length === 0, errors, value };
}

/* ----------------------------- 求职 CRM ----------------------------- */

export type JobField = keyof JobDraft;

export interface JobValidationResult {
  ok: boolean;
  errors: Partial<Record<JobField, string>>;
  hints: string[];
  value: JobDraft;
}

export function validateJobDraft(
  draft: JobDraft,
  todayKey: string,
): JobValidationResult {
  const value: JobDraft = {
    companyName: draft.companyName.trim(),
    companyType: draft.companyType,
    jobTitle: draft.jobTitle.trim(),
    location: draft.location.trim(),
    salaryRange: draft.salaryRange.trim(),
    jobLink: draft.jobLink.trim(),
    deadline: cleanNullableText(draft.deadline),
    requirements: draft.requirements.trim(),
    resumeVersionId: draft.resumeVersionId || null,
    appliedDate: cleanNullableText(draft.appliedDate),
    status: draft.status,
    notes: draft.notes.trim(),
  };

  const errors: JobValidationResult["errors"] = {};
  const hints: string[] = [];

  if (!value.companyName) {
    errors.companyName = "请输入企业名称。";
  } else if (value.companyName.length > 50) {
    errors.companyName = "企业名称请控制在 50 个字以内。";
  }

  if (!COMPANY_TYPES.includes(value.companyType as CompanyType)) {
    errors.companyType = "请选择企业性质。";
  }

  if (!value.jobTitle) {
    errors.jobTitle = "请输入岗位名称。";
  } else if (value.jobTitle.length > 50) {
    errors.jobTitle = "岗位名称请控制在 50 个字以内。";
  }

  if (!value.location) {
    errors.location = "请输入工作地点。";
  } else if (value.location.length > 30) {
    errors.location = "工作地点请控制在 30 个字以内。";
  }

  if (value.salaryRange.length > 30) {
    errors.salaryRange = "薪资范围请控制在 30 个字以内。";
  }

  if (value.jobLink) {
    if (value.jobLink.length > 500) {
      errors.jobLink = "招聘链接太长了，请检查一下。";
    } else if (!isValidHttpUrl(value.jobLink)) {
      errors.jobLink = "请填写以 http:// 或 https:// 开头的完整链接。";
    }
  }

  if (value.deadline && !isValidDateKey(value.deadline)) {
    errors.deadline = "请选择有效的截止日期。";
  }

  if (value.appliedDate && !isValidDateKey(value.appliedDate)) {
    errors.appliedDate = "请选择有效的投递日期。";
  }

  if (value.requirements.length > 600) {
    errors.requirements = "岗位要求请控制在 600 个字以内。";
  }
  if (value.notes.length > 500) {
    errors.notes = "备注请控制在 500 个字以内。";
  }

  if (!JOB_STATUSES.includes(value.status as JobStatus)) {
    errors.status = "请选择投递状态。";
  }

  if (
    value.deadline &&
    isValidDateKey(value.deadline) &&
    value.deadline < todayKey &&
    value.status !== "closed" &&
    value.status !== "offered"
  ) {
    hints.push(
      "这个岗位的截止日期已经过去，仍然可以保存；如果不再跟进，可以把状态改为「已结束」。",
    );
  }

  return { ok: Object.keys(errors).length === 0, errors, hints, value };
}

export interface ResumeVersionValidationResult {
  ok: boolean;
  errors: Partial<Record<keyof ResumeVersionDraft, string>>;
  value: ResumeVersionDraft;
}

export function validateResumeVersionDraft(
  draft: ResumeVersionDraft,
): ResumeVersionValidationResult {
  const value: ResumeVersionDraft = {
    name: draft.name.trim(),
    fileUrl: draft.fileUrl.trim(),
    suitableFor: draft.suitableFor.trim(),
    notes: draft.notes.trim(),
  };
  const errors: ResumeVersionValidationResult["errors"] = {};

  if (!value.name) {
    errors.name = "请输入简历版本名称。";
  } else if (value.name.length > 30) {
    errors.name = "版本名称请控制在 30 个字以内。";
  }

  if (value.fileUrl) {
    if (value.fileUrl.length > 500) {
      errors.fileUrl = "文件链接太长了，请检查一下。";
    } else if (!isValidHttpUrl(value.fileUrl)) {
      errors.fileUrl = "请填写以 http:// 或 https:// 开头的完整链接。";
    }
  }

  if (value.suitableFor.length > 100) {
    errors.suitableFor = "适用岗位请控制在 100 个字以内。";
  }
  if (value.notes.length > 300) {
    errors.notes = "备注请控制在 300 个字以内。";
  }

  return { ok: Object.keys(errors).length === 0, errors, value };
}
