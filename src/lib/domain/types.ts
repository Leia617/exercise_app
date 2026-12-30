export const SCHEMA_VERSION = 3 as const;

export const CATEGORIES = ["study", "career", "fitness"] as const;
export type Category = (typeof CATEGORIES)[number];

export const DAY_MODES = ["standard", "light", "rest"] as const;
export type DayMode = (typeof DAY_MODES)[number];

export const TASK_STATUSES = ["pending", "completed", "skipped"] as const;
export type TaskStatus = (typeof TASK_STATUSES)[number];

export type TaskSource = "template" | "custom" | "rescheduled";

export type FixedBlockKind = "routine" | "protected" | "flex" | "free" | "sleep";

export interface Task {
  id: string;
  title: string;
  category: Category;
  date: string;
  startTime: string;
  endTime: string;
  notes: string;
  status: TaskStatus;
  source: TaskSource;
  templateKey?: string;
  movedFromDate?: string;
  completedAt?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface FixedBlock {
  id: string;
  title: string;
  detail: string;
  startTime: string;
  endTime: string;
  kind: FixedBlockKind;
}

export interface DayRecord {
  date: string;
  mode: DayMode;
  tasks: Task[];
  reflection: string;
  reflectionUpdatedAt?: string | null;
  generatedAt: string;
  updatedAt: string;
}

export interface WeightLog {
  date: string;
  weightKg: number;
  updatedAt: string;
}

export interface UserProfile {
  heightCm: number;
  startingWeightKg: number;
  targetWeightMinKg: number;
  targetWeightMaxKg: number;
  trainingExperience: string;
  gymEquipment: string[];
  dietNotes: string;
  examStage: string;
  examSubjects: {
    subjectOne: string;
    subjectTwo: string;
  };
  examDate: string | null;
  expectedExamWindow: string;
  career: {
    directions: string[];
    locations: string[];
    preferredLocations: string[];
    salaryRange: string;
  };
  chronotype: {
    sleepStart: string;
    sleepEnd: string;
    wakeStart: string;
    wakeEnd: string;
  };
  dailyRhythm: {
    protectedLunch: {
      startTime: string;
      endTime: string;
    };
    freeTimeStart: string;
  };
  fixedBlocks: FixedBlock[];
  programStartDate: string;
}

export interface TaskDraft {
  title: string;
  category: Category;
  startTime: string;
  endTime: string;
  notes: string;
}

/* ----------------------------- 教资备考 ----------------------------- */

export const SUBJECT_KEYS = ["subjectOne", "subjectTwo"] as const;
export type SubjectKey = (typeof SUBJECT_KEYS)[number];

export interface StudyChapter {
  id: string;
  subject: SubjectKey;
  title: string;
  completed: boolean;
  order: number;
  completedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ChapterDraft {
  subject: SubjectKey;
  title: string;
}

export const EXAM_RECORD_KINDS = ["real", "subjective", "mock"] as const;
export type ExamRecordKind = (typeof EXAM_RECORD_KINDS)[number];

export interface ExamRecord {
  id: string;
  date: string;
  subject: SubjectKey;
  kind: ExamRecordKind;
  title: string;
  questionCount: number;
  correctCount: number;
  score: number | null;
  durationMinutes: number | null;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export interface ExamRecordDraft {
  date: string;
  subject: SubjectKey;
  kind: ExamRecordKind;
  title: string;
  questionCount: number;
  correctCount: number;
  score: number | null;
  durationMinutes: number | null;
  notes: string;
}

export interface MistakeItem {
  id: string;
  subject: SubjectKey;
  chapterId: string | null;
  chapterTitle: string;
  source: string;
  question: string;
  wrongReason: string;
  correctIdea: string;
  mastered: boolean;
  masteredAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface MistakeDraft {
  subject: SubjectKey;
  chapterId: string | null;
  source: string;
  question: string;
  wrongReason: string;
  correctIdea: string;
}

/* ----------------------------- 求职 CRM ----------------------------- */

export const JOB_STATUSES = [
  "screening",
  "preparing",
  "applied",
  "written",
  "interview",
  "offer_pending",
  "offered",
  "closed",
] as const;
export type JobStatus = (typeof JOB_STATUSES)[number];

/** Statuses that mean the application has already been submitted. */
export const APPLIED_JOB_STATUSES: readonly JobStatus[] = [
  "applied",
  "written",
  "interview",
  "offer_pending",
  "offered",
];

export const COMPANY_TYPES = [
  "国有企业",
  "中央企业",
  "高校及事业单位",
  "外贸与国际商务",
  "互联网及 AI 产品",
  "其他",
] as const;
export type CompanyType = (typeof COMPANY_TYPES)[number];

export interface Job {
  id: string;
  companyName: string;
  companyType: CompanyType;
  jobTitle: string;
  location: string;
  salaryRange: string;
  jobLink: string;
  deadline: string | null;
  requirements: string;
  resumeVersionId: string | null;
  appliedDate: string | null;
  status: JobStatus;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export interface JobDraft {
  companyName: string;
  companyType: CompanyType;
  jobTitle: string;
  location: string;
  salaryRange: string;
  jobLink: string;
  deadline: string | null;
  requirements: string;
  resumeVersionId: string | null;
  appliedDate: string | null;
  status: JobStatus;
  notes: string;
}

export interface ResumeVersion {
  id: string;
  name: string;
  fileUrl: string;
  suitableFor: string;
  notes: string;
  order: number;
  createdAt: string;
  updatedAt: string;
}

export interface ResumeVersionDraft {
  name: string;
  fileUrl: string;
  suitableFor: string;
  notes: string;
}

/* ----------------------------- 健身与训练 ----------------------------- */

export const EXERCISE_CATEGORIES = ["upper", "lower", "core"] as const;
export type ExerciseCategory = (typeof EXERCISE_CATEGORIES)[number];

export type ExerciseMetric = "reps" | "seconds";

export const WORKOUT_DAY_TYPES = ["training", "recovery", "rest"] as const;
export type WorkoutDayType = (typeof WORKOUT_DAY_TYPES)[number];

export const WORKOUT_FOCUSES = ["fullBody", "upper", "lower"] as const;
export type WorkoutFocus = (typeof WORKOUT_FOCUSES)[number];

export interface PlanExercise {
  exerciseId: string;
  targetSets: number;
  targetReps: string;
}

/** Stored only when the user overrides a date's default plan. */
export interface WorkoutPlan {
  date: string;
  dayType: WorkoutDayType;
  focus: WorkoutFocus | null;
  title: string;
  exercises: PlanExercise[];
  recoveryItems: string[];
  updatedAt: string;
}

export interface WorkoutPlanDraft {
  dayType: WorkoutDayType;
  focus: WorkoutFocus | null;
  title: string;
  exercises: PlanExercise[];
  recoveryItems: string[];
}

export interface WorkoutSetLog {
  id: string;
  reps: number | null;
  weightKg: number | null;
  completed: boolean;
}

export interface WorkoutExerciseLog {
  exerciseId: string;
  sets: WorkoutSetLog[];
}

export interface RecoveryCheck {
  label: string;
  done: boolean;
}

/** One training or recovery log per calendar day. */
export interface WorkoutLog {
  date: string;
  dayType: WorkoutDayType;
  focus: WorkoutFocus | null;
  title: string;
  exercises: WorkoutExerciseLog[];
  recoveryChecks: RecoveryCheck[];
  notes: string;
  completed: boolean;
  createdAt: string;
  updatedAt: string;
}

/* ----------------------------- 饮食管理 ----------------------------- */

export const MEAL_SLOTS = [
  "breakfast",
  "lunch",
  "snack",
  "dinner",
  "bedtime",
] as const;
export type MealSlot = (typeof MEAL_SLOTS)[number];

export interface FoodItem {
  id: string;
  name: string;
  servingLabel: string;
  calories: number;
  protein: number;
  fat: number;
  carbs: number;
  isFavorite: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface FoodDraft {
  name: string;
  servingLabel: string;
  calories: number;
  protein: number;
  fat: number;
  carbs: number;
  isFavorite: boolean;
}

/** Meal entries snapshot per-serving macros so history stays accurate. */
export interface MealEntry {
  id: string;
  date: string;
  meal: MealSlot;
  foodId: string | null;
  name: string;
  servingLabel: string;
  servings: number;
  caloriesPerServing: number;
  proteinPerServing: number;
  fatPerServing: number;
  carbsPerServing: number;
  createdAt: string;
  updatedAt: string;
}

export interface MealEntryDraft {
  date: string;
  meal: MealSlot;
  foodId: string | null;
  name: string;
  servingLabel: string;
  servings: number;
  caloriesPerServing: number;
  proteinPerServing: number;
  fatPerServing: number;
  carbsPerServing: number;
}

export interface NutritionTargets {
  calories: number;
  proteinMin: number;
  proteinMax: number;
  fatMin: number;
  fatMax: number;
  updatedAt: string;
}

export interface MacroTotals {
  calories: number;
  protein: number;
  fat: number;
  carbs: number;
}

/* ----------------------------- 持久化 ----------------------------- */

export interface AppData {
  schemaVersion: typeof SCHEMA_VERSION;
  exportedAt: string;
  profile: UserProfile;
  days: DayRecord[];
  weights: WeightLog[];
  chapters: StudyChapter[];
  examRecords: ExamRecord[];
  mistakes: MistakeItem[];
  jobs: Job[];
  resumeVersions: ResumeVersion[];
  workoutPlans: WorkoutPlan[];
  workoutLogs: WorkoutLog[];
  foods: FoodItem[];
  mealEntries: MealEntry[];
  nutritionTargets: NutritionTargets;
}
