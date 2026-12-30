import type {
  AppData,
  DayRecord,
  ExamRecord,
  FoodItem,
  Job,
  MealEntry,
  MistakeItem,
  NutritionTargets,
  ResumeVersion,
  StudyChapter,
  UserProfile,
  WeightLog,
  WorkoutLog,
  WorkoutPlan,
} from "@/lib/domain/types";

/**
 * Persistence contract for My Progress.
 *
 * The MVP uses IndexedDB. A future Supabase adapter can implement this same
 * interface without touching domain logic or UI components.
 */
export interface ProgressRepository {
  getProfile(): Promise<UserProfile>;
  saveProfile(profile: UserProfile): Promise<void>;

  getDay(dateKey: string): Promise<DayRecord | null>;
  saveDay(day: DayRecord): Promise<void>;
  /** Atomically saves multiple days — used when rescheduling across dates. */
  saveDays(days: DayRecord[]): Promise<void>;
  deleteDay(dateKey: string): Promise<void>;
  getAllDays(): Promise<DayRecord[]>;

  getWeightLogs(): Promise<WeightLog[]>;
  saveWeightLog(log: WeightLog): Promise<void>;
  deleteWeightLog(dateKey: string): Promise<void>;

  /* 教资备考 */
  getChapters(): Promise<StudyChapter[]>;
  saveChapter(chapter: StudyChapter): Promise<void>;
  deleteChapter(id: string): Promise<void>;

  getExamRecords(): Promise<ExamRecord[]>;
  saveExamRecord(record: ExamRecord): Promise<void>;
  deleteExamRecord(id: string): Promise<void>;

  getMistakes(): Promise<MistakeItem[]>;
  saveMistake(mistake: MistakeItem): Promise<void>;
  deleteMistake(id: string): Promise<void>;

  /* 求职 CRM */
  getJobs(): Promise<Job[]>;
  saveJob(job: Job): Promise<void>;
  saveJobs(jobs: Job[]): Promise<void>;
  deleteJob(id: string): Promise<void>;

  getResumeVersions(): Promise<ResumeVersion[]>;
  saveResumeVersion(version: ResumeVersion): Promise<void>;
  deleteResumeVersion(id: string): Promise<void>;

  /* 健身与饮食 */
  getWorkoutPlan(dateKey: string): Promise<WorkoutPlan | null>;
  getWorkoutPlans(): Promise<WorkoutPlan[]>;
  saveWorkoutPlan(plan: WorkoutPlan): Promise<void>;
  deleteWorkoutPlan(dateKey: string): Promise<void>;

  getWorkoutLog(dateKey: string): Promise<WorkoutLog | null>;
  getWorkoutLogs(): Promise<WorkoutLog[]>;
  saveWorkoutLog(log: WorkoutLog): Promise<void>;

  getFoods(): Promise<FoodItem[]>;
  saveFood(food: FoodItem): Promise<void>;
  deleteFood(id: string): Promise<void>;

  getAllMealEntries(): Promise<MealEntry[]>;
  saveMealEntry(entry: MealEntry): Promise<void>;
  deleteMealEntry(id: string): Promise<void>;

  getNutritionTargets(): Promise<NutritionTargets>;
  saveNutritionTargets(targets: NutritionTargets): Promise<void>;

  exportData(): Promise<AppData>;
  importData(data: AppData): Promise<void>;
  resetData(): Promise<void>;
}

export class StorageUnavailableError extends Error {
  constructor(message = "当前浏览器无法使用本地存储。") {
    super(message);
    this.name = "StorageUnavailableError";
  }
}

export class InvalidImportDataError extends Error {
  constructor(message = "导入文件的内容格式不正确。") {
    super(message);
    this.name = "InvalidImportDataError";
  }
}
