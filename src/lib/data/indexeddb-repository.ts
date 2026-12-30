import { openDB, type DBSchema, type IDBPDatabase } from "idb";

import { getDateKey } from "@/lib/date";
import {
  createDefaultChapters,
  createDefaultResumeVersions,
  createInitialProfile,
} from "@/lib/domain/defaults";
import {
  createDefaultFoods,
  createDefaultNutritionTargets,
} from "@/lib/domain/nutrition";
import {
  SCHEMA_VERSION,
  type AppData,
  type DayRecord,
  type ExamRecord,
  type FoodItem,
  type Job,
  type MealEntry,
  type MistakeItem,
  type NutritionTargets,
  type ResumeVersion,
  type StudyChapter,
  type UserProfile,
  type WeightLog,
  type WorkoutLog,
  type WorkoutPlan,
} from "@/lib/domain/types";

import {
  InvalidImportDataError,
  StorageUnavailableError,
  type ProgressRepository,
} from "./repository";

const DB_NAME = "my-progress";
const DB_VERSION = 3;
const PROFILE_KEY = "profile";
const CHAPTERS_SEED_KEY = "study_chapters_seeded_v1";
const RESUMES_SEED_KEY = "resume_versions_seeded_v1";
const FOODS_SEED_KEY = "foods_seeded_v1";
const NUTRITION_TARGETS_KEY = "nutrition_targets";

const DATA_STORES = [
  "days",
  "weights",
  "studyChapters",
  "examRecords",
  "mistakes",
  "jobs",
  "resumeVersions",
  "workoutPlans",
  "workoutLogs",
  "foods",
  "mealEntries",
] as const;

interface MyProgressDb extends DBSchema {
  meta: {
    key: string;
    value: unknown;
  };
  days: {
    key: string;
    value: DayRecord;
  };
  weights: {
    key: string;
    value: WeightLog;
  };
  studyChapters: {
    key: string;
    value: StudyChapter;
  };
  examRecords: {
    key: string;
    value: ExamRecord;
  };
  mistakes: {
    key: string;
    value: MistakeItem;
  };
  jobs: {
    key: string;
    value: Job;
  };
  resumeVersions: {
    key: string;
    value: ResumeVersion;
  };
  workoutPlans: {
    key: string;
    value: WorkoutPlan;
  };
  workoutLogs: {
    key: string;
    value: WorkoutLog;
  };
  foods: {
    key: string;
    value: FoodItem;
  };
  mealEntries: {
    key: string;
    value: MealEntry;
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function hasBaseAppData(value: Record<string, unknown>): boolean {
  return (
    isRecord(value.profile) &&
    typeof value.profile.heightCm === "number" &&
    Array.isArray(value.days) &&
    value.days.every(
      (day) =>
        isRecord(day) &&
        typeof day.date === "string" &&
        typeof day.mode === "string" &&
        Array.isArray(day.tasks),
    ) &&
    Array.isArray(value.weights) &&
    value.weights.every(
      (weight) =>
        isRecord(weight) &&
        typeof weight.date === "string" &&
        typeof weight.weightKg === "number",
    )
  );
}

function isEntityArray(value: unknown, key: string): boolean {
  return (
    Array.isArray(value) &&
    value.every(
      (item) =>
        isRecord(item) &&
        typeof item[key] === "string" &&
        item[key].length > 0,
    )
  );
}

function hasValidNutritionTargets(value: unknown): boolean {
  if (!isRecord(value)) return false;
  return ["calories", "proteinMin", "proteinMax", "fatMin", "fatMax"].every(
    (key) => typeof value[key] === "number" && Number.isFinite(value[key]),
  );
}

function normalizeImportedData(raw: unknown): AppData {
  if (!isRecord(raw) || !hasBaseAppData(raw)) {
    throw new InvalidImportDataError();
  }

  const timestamp = new Date().toISOString();
  const exportedAt =
    typeof raw.exportedAt === "string" ? raw.exportedAt : timestamp;

  // v1: home dashboard only. v2: study + career. Both upgrade in memory.
  if (raw.schemaVersion === 1 || raw.schemaVersion === 2) {
    const isV1 = raw.schemaVersion === 1;
    if (!isV1) {
      if (
        !isEntityArray(raw.chapters, "id") ||
        !isEntityArray(raw.examRecords, "id") ||
        !isEntityArray(raw.mistakes, "id") ||
        !isEntityArray(raw.jobs, "id") ||
        !isEntityArray(raw.resumeVersions, "id")
      ) {
        throw new InvalidImportDataError();
      }
    }

    return {
      schemaVersion: SCHEMA_VERSION,
      exportedAt,
      profile: raw.profile as unknown as UserProfile,
      days: raw.days as unknown as DayRecord[],
      weights: raw.weights as unknown as WeightLog[],
      chapters: isV1
        ? createDefaultChapters(timestamp)
        : (raw.chapters as unknown as StudyChapter[]),
      examRecords: isV1 ? [] : (raw.examRecords as unknown as ExamRecord[]),
      mistakes: isV1 ? [] : (raw.mistakes as unknown as MistakeItem[]),
      jobs: isV1 ? [] : (raw.jobs as unknown as Job[]),
      resumeVersions: isV1
        ? createDefaultResumeVersions(timestamp)
        : (raw.resumeVersions as unknown as ResumeVersion[]),
      workoutPlans: [],
      workoutLogs: [],
      foods: createDefaultFoods(timestamp),
      mealEntries: [],
      nutritionTargets: createDefaultNutritionTargets(timestamp),
    };
  }

  if (raw.schemaVersion !== SCHEMA_VERSION) {
    throw new InvalidImportDataError("暂不支持这个版本的备份文件。");
  }

  const requiredArrays = [
    "chapters",
    "examRecords",
    "mistakes",
    "jobs",
    "resumeVersions",
    "workoutPlans",
    "workoutLogs",
    "foods",
    "mealEntries",
  ] as const;

  for (const key of requiredArrays) {
    if (!Array.isArray(raw[key])) {
      throw new InvalidImportDataError();
    }
  }

  if (
    !isEntityArray(raw.chapters, "id") ||
    !isEntityArray(raw.examRecords, "id") ||
    !isEntityArray(raw.mistakes, "id") ||
    !isEntityArray(raw.jobs, "id") ||
    !isEntityArray(raw.resumeVersions, "id") ||
    !isEntityArray(raw.workoutPlans, "date") ||
    !isEntityArray(raw.workoutLogs, "date") ||
    !isEntityArray(raw.foods, "id") ||
    !isEntityArray(raw.mealEntries, "id") ||
    !hasValidNutritionTargets(raw.nutritionTargets)
  ) {
    throw new InvalidImportDataError();
  }

  return {
    schemaVersion: SCHEMA_VERSION,
    exportedAt,
    profile: raw.profile as unknown as UserProfile,
    days: raw.days as unknown as DayRecord[],
    weights: raw.weights as unknown as WeightLog[],
    chapters: raw.chapters as unknown as StudyChapter[],
    examRecords: raw.examRecords as unknown as ExamRecord[],
    mistakes: raw.mistakes as unknown as MistakeItem[],
    jobs: raw.jobs as unknown as Job[],
    resumeVersions: raw.resumeVersions as unknown as ResumeVersion[],
    workoutPlans: raw.workoutPlans as unknown as WorkoutPlan[],
    workoutLogs: raw.workoutLogs as unknown as WorkoutLog[],
    foods: raw.foods as unknown as FoodItem[],
    mealEntries: raw.mealEntries as unknown as MealEntry[],
    nutritionTargets: isRecord(raw.nutritionTargets)
      ? (raw.nutritionTargets as unknown as NutritionTargets)
      : createDefaultNutritionTargets(timestamp),
  };
}

/** Validates and migrates raw JSON backup data without writing to the database. */
export function validateImportedData(raw: unknown): AppData {
  return normalizeImportedData(raw);
}

function sortChapters(chapters: StudyChapter[]): StudyChapter[] {
  return chapters.sort((a, b) => {
    if (a.subject !== b.subject) return a.subject === "subjectOne" ? -1 : 1;
    if (a.order !== b.order) return a.order - b.order;
    return a.createdAt.localeCompare(b.createdAt);
  });
}

export class IndexedDbProgressRepository implements ProgressRepository {
  private dbPromise: Promise<IDBPDatabase<MyProgressDb>> | null = null;

  private async getDb(): Promise<IDBPDatabase<MyProgressDb>> {
    if (typeof window === "undefined" || !("indexedDB" in window)) {
      throw new StorageUnavailableError();
    }

    if (!this.dbPromise) {
      this.dbPromise = openDB<MyProgressDb>(DB_NAME, DB_VERSION, {
        upgrade(db) {
          if (!db.objectStoreNames.contains("meta")) {
            db.createObjectStore("meta");
          }
          if (!db.objectStoreNames.contains("days")) {
            db.createObjectStore("days", { keyPath: "date" });
          }
          if (!db.objectStoreNames.contains("weights")) {
            db.createObjectStore("weights", { keyPath: "date" });
          }
          if (!db.objectStoreNames.contains("studyChapters")) {
            db.createObjectStore("studyChapters", { keyPath: "id" });
          }
          if (!db.objectStoreNames.contains("examRecords")) {
            db.createObjectStore("examRecords", { keyPath: "id" });
          }
          if (!db.objectStoreNames.contains("mistakes")) {
            db.createObjectStore("mistakes", { keyPath: "id" });
          }
          if (!db.objectStoreNames.contains("jobs")) {
            db.createObjectStore("jobs", { keyPath: "id" });
          }
          if (!db.objectStoreNames.contains("resumeVersions")) {
            db.createObjectStore("resumeVersions", { keyPath: "id" });
          }
          if (!db.objectStoreNames.contains("workoutPlans")) {
            db.createObjectStore("workoutPlans", { keyPath: "date" });
          }
          if (!db.objectStoreNames.contains("workoutLogs")) {
            db.createObjectStore("workoutLogs", { keyPath: "date" });
          }
          if (!db.objectStoreNames.contains("foods")) {
            db.createObjectStore("foods", { keyPath: "id" });
          }
          if (!db.objectStoreNames.contains("mealEntries")) {
            db.createObjectStore("mealEntries", { keyPath: "id" });
          }
        },
      }).catch((error: unknown) => {
        this.dbPromise = null;
        throw new StorageUnavailableError(
          error instanceof Error
            ? `本地数据库打开失败：${error.message}`
            : undefined,
        );
      });
    }

    return this.dbPromise;
  }

  private createSeedProfile(): UserProfile {
    return createInitialProfile(getDateKey());
  }

  /* ----------------------------- Profile ----------------------------- */

  async getProfile(): Promise<UserProfile> {
    const db = await this.getDb();
    const existing = (await db.get("meta", PROFILE_KEY)) as
      | UserProfile
      | undefined;
    if (existing) return existing;

    const seeded = this.createSeedProfile();
    await db.put("meta", seeded, PROFILE_KEY);
    return seeded;
  }

  async saveProfile(profile: UserProfile): Promise<void> {
    const db = await this.getDb();
    await db.put("meta", profile, PROFILE_KEY);
  }

  /* ----------------------------- Days ----------------------------- */

  async getDay(dateKey: string): Promise<DayRecord | null> {
    const db = await this.getDb();
    return (await db.get("days", dateKey)) ?? null;
  }

  async saveDay(day: DayRecord): Promise<void> {
    const db = await this.getDb();
    await db.put("days", day);
  }

  async saveDays(days: DayRecord[]): Promise<void> {
    if (days.length === 0) return;
    const db = await this.getDb();
    const tx = db.transaction("days", "readwrite");
    await Promise.all([...days.map((day) => tx.store.put(day)), tx.done]);
  }

  async deleteDay(dateKey: string): Promise<void> {
    const db = await this.getDb();
    await db.delete("days", dateKey);
  }

  async getAllDays(): Promise<DayRecord[]> {
    const db = await this.getDb();
    const days = await db.getAll("days");
    return days.sort((a, b) => a.date.localeCompare(b.date));
  }

  /* ----------------------------- Weights ----------------------------- */

  async getWeightLogs(): Promise<WeightLog[]> {
    const db = await this.getDb();
    const logs = await db.getAll("weights");
    return logs.sort((a, b) => a.date.localeCompare(b.date));
  }

  async saveWeightLog(log: WeightLog): Promise<void> {
    const db = await this.getDb();
    await db.put("weights", log);
  }

  async deleteWeightLog(dateKey: string): Promise<void> {
    const db = await this.getDb();
    await db.delete("weights", dateKey);
  }

  /* ----------------------------- 教资备考 ----------------------------- */

  private async ensureChaptersSeeded(
    db: IDBPDatabase<MyProgressDb>,
  ): Promise<void> {
    const seeded = await db.get("meta", CHAPTERS_SEED_KEY);
    if (seeded) return;

    const tx = db.transaction(["meta", "studyChapters"], "readwrite");
    const chaptersStore = tx.objectStore("studyChapters");
    const existing = await chaptersStore.getAll();
    const timestamp = new Date().toISOString();

    if (existing.length === 0) {
      await Promise.all(
        createDefaultChapters(timestamp).map((chapter) =>
          chaptersStore.put(chapter),
        ),
      );
    }
    await tx.objectStore("meta").put(true, CHAPTERS_SEED_KEY);
    await tx.done;
  }

  async getChapters(): Promise<StudyChapter[]> {
    const db = await this.getDb();
    await this.ensureChaptersSeeded(db);
    return sortChapters(await db.getAll("studyChapters"));
  }

  async saveChapter(chapter: StudyChapter): Promise<void> {
    const db = await this.getDb();
    await db.put("studyChapters", chapter);
  }

  async deleteChapter(id: string): Promise<void> {
    const db = await this.getDb();
    await db.delete("studyChapters", id);
  }

  async getExamRecords(): Promise<ExamRecord[]> {
    const db = await this.getDb();
    const records = await db.getAll("examRecords");
    return records.sort(
      (a, b) =>
        b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt),
    );
  }

  async saveExamRecord(record: ExamRecord): Promise<void> {
    const db = await this.getDb();
    await db.put("examRecords", record);
  }

  async deleteExamRecord(id: string): Promise<void> {
    const db = await this.getDb();
    await db.delete("examRecords", id);
  }

  async getMistakes(): Promise<MistakeItem[]> {
    const db = await this.getDb();
    const mistakes = await db.getAll("mistakes");
    return mistakes.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  }

  async saveMistake(mistake: MistakeItem): Promise<void> {
    const db = await this.getDb();
    await db.put("mistakes", mistake);
  }

  async deleteMistake(id: string): Promise<void> {
    const db = await this.getDb();
    await db.delete("mistakes", id);
  }

  /* ----------------------------- 求职 CRM ----------------------------- */

  async getJobs(): Promise<Job[]> {
    const db = await this.getDb();
    const jobs = await db.getAll("jobs");
    return jobs.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  }

  async saveJob(job: Job): Promise<void> {
    const db = await this.getDb();
    await db.put("jobs", job);
  }

  async saveJobs(jobs: Job[]): Promise<void> {
    if (jobs.length === 0) return;
    const db = await this.getDb();
    const tx = db.transaction("jobs", "readwrite");
    await Promise.all([...jobs.map((job) => tx.store.put(job)), tx.done]);
  }

  async deleteJob(id: string): Promise<void> {
    const db = await this.getDb();
    await db.delete("jobs", id);
  }

  private async ensureResumeVersionsSeeded(
    db: IDBPDatabase<MyProgressDb>,
  ): Promise<void> {
    const seeded = await db.get("meta", RESUMES_SEED_KEY);
    if (seeded) return;

    const tx = db.transaction(["meta", "resumeVersions"], "readwrite");
    const versionsStore = tx.objectStore("resumeVersions");
    const existing = await versionsStore.getAll();
    const timestamp = new Date().toISOString();

    if (existing.length === 0) {
      await Promise.all(
        createDefaultResumeVersions(timestamp).map((version) =>
          versionsStore.put(version),
        ),
      );
    }
    await tx.objectStore("meta").put(true, RESUMES_SEED_KEY);
    await tx.done;
  }

  async getResumeVersions(): Promise<ResumeVersion[]> {
    const db = await this.getDb();
    await this.ensureResumeVersionsSeeded(db);
    const versions = await db.getAll("resumeVersions");
    return versions.sort(
      (a, b) => a.order - b.order || a.createdAt.localeCompare(b.createdAt),
    );
  }

  async saveResumeVersion(version: ResumeVersion): Promise<void> {
    const db = await this.getDb();
    await db.put("resumeVersions", version);
  }

  async deleteResumeVersion(id: string): Promise<void> {
    const db = await this.getDb();
    await db.delete("resumeVersions", id);
  }

  /* ----------------------------- 健身与饮食 ----------------------------- */

  async getWorkoutPlan(dateKey: string): Promise<WorkoutPlan | null> {
    const db = await this.getDb();
    return (await db.get("workoutPlans", dateKey)) ?? null;
  }

  async getWorkoutPlans(): Promise<WorkoutPlan[]> {
    const db = await this.getDb();
    const plans = await db.getAll("workoutPlans");
    return plans.sort((a, b) => a.date.localeCompare(b.date));
  }

  async saveWorkoutPlan(plan: WorkoutPlan): Promise<void> {
    const db = await this.getDb();
    await db.put("workoutPlans", plan);
  }

  async deleteWorkoutPlan(dateKey: string): Promise<void> {
    const db = await this.getDb();
    await db.delete("workoutPlans", dateKey);
  }

  async getWorkoutLog(dateKey: string): Promise<WorkoutLog | null> {
    const db = await this.getDb();
    return (await db.get("workoutLogs", dateKey)) ?? null;
  }

  async getWorkoutLogs(): Promise<WorkoutLog[]> {
    const db = await this.getDb();
    const logs = await db.getAll("workoutLogs");
    return logs.sort((a, b) => a.date.localeCompare(b.date));
  }

  async saveWorkoutLog(log: WorkoutLog): Promise<void> {
    const db = await this.getDb();
    await db.put("workoutLogs", log);
  }

  private async ensureFoodsSeeded(
    db: IDBPDatabase<MyProgressDb>,
  ): Promise<void> {
    const seeded = await db.get("meta", FOODS_SEED_KEY);
    if (seeded) return;

    const tx = db.transaction(["meta", "foods"], "readwrite");
    const foodsStore = tx.objectStore("foods");
    const existing = await foodsStore.getAll();
    const timestamp = new Date().toISOString();

    if (existing.length === 0) {
      await Promise.all(
        createDefaultFoods(timestamp).map((food) => foodsStore.put(food)),
      );
    }
    await tx.objectStore("meta").put(true, FOODS_SEED_KEY);
    await tx.done;
  }

  async getFoods(): Promise<FoodItem[]> {
    const db = await this.getDb();
    await this.ensureFoodsSeeded(db);
    return db.getAll("foods");
  }

  async saveFood(food: FoodItem): Promise<void> {
    const db = await this.getDb();
    await db.put("foods", food);
  }

  async deleteFood(id: string): Promise<void> {
    const db = await this.getDb();
    await db.delete("foods", id);
  }

  async getAllMealEntries(): Promise<MealEntry[]> {
    const db = await this.getDb();
    const entries = await db.getAll("mealEntries");
    return entries.sort(
      (a, b) =>
        a.date.localeCompare(b.date) ||
        a.createdAt.localeCompare(b.createdAt),
    );
  }

  async saveMealEntry(entry: MealEntry): Promise<void> {
    const db = await this.getDb();
    await db.put("mealEntries", entry);
  }

  async deleteMealEntry(id: string): Promise<void> {
    const db = await this.getDb();
    await db.delete("mealEntries", id);
  }

  async getNutritionTargets(): Promise<NutritionTargets> {
    const db = await this.getDb();
    const existing = (await db.get("meta", NUTRITION_TARGETS_KEY)) as
      | NutritionTargets
      | undefined;
    if (existing) return existing;

    const seeded = createDefaultNutritionTargets();
    await db.put("meta", seeded, NUTRITION_TARGETS_KEY);
    return seeded;
  }

  async saveNutritionTargets(targets: NutritionTargets): Promise<void> {
    const db = await this.getDb();
    await db.put("meta", targets, NUTRITION_TARGETS_KEY);
  }

  /* ----------------------------- Backup ----------------------------- */

  async exportData(): Promise<AppData> {
    const db = await this.getDb();
    const [
      profile,
      days,
      weights,
      chapters,
      examRecords,
      mistakes,
      jobs,
      resumeVersions,
      workoutPlans,
      workoutLogs,
      foods,
      mealEntries,
      nutritionTargets,
    ] = await Promise.all([
      this.getProfile(),
      db.getAll("days"),
      db.getAll("weights"),
      this.getChapters(),
      db.getAll("examRecords"),
      db.getAll("mistakes"),
      db.getAll("jobs"),
      this.getResumeVersions(),
      db.getAll("workoutPlans"),
      db.getAll("workoutLogs"),
      this.getFoods(),
      db.getAll("mealEntries"),
      this.getNutritionTargets(),
    ]);

    return {
      schemaVersion: SCHEMA_VERSION,
      exportedAt: new Date().toISOString(),
      profile,
      days: days.sort((a, b) => a.date.localeCompare(b.date)),
      weights: weights.sort((a, b) => a.date.localeCompare(b.date)),
      chapters: sortChapters(chapters),
      examRecords: examRecords.sort((a, b) =>
        b.date.localeCompare(a.date),
      ),
      mistakes,
      jobs,
      resumeVersions,
      workoutPlans: workoutPlans.sort((a, b) => a.date.localeCompare(b.date)),
      workoutLogs: workoutLogs.sort((a, b) => a.date.localeCompare(b.date)),
      foods,
      mealEntries: mealEntries.sort((a, b) =>
        a.date.localeCompare(b.date),
      ),
      nutritionTargets,
    };
  }

  async importData(data: AppData): Promise<void> {
    const normalized = normalizeImportedData(data as unknown);

    const db = await this.getDb();
    const tx = db.transaction(
      ["meta", ...DATA_STORES],
      "readwrite",
    );

    await Promise.all([
      tx.objectStore("meta").clear(),
      ...DATA_STORES.map((storeName) => tx.objectStore(storeName).clear()),
      tx.objectStore("meta").put(normalized.profile, PROFILE_KEY),
      tx.objectStore("meta").put(true, CHAPTERS_SEED_KEY),
      tx.objectStore("meta").put(true, RESUMES_SEED_KEY),
      tx.objectStore("meta").put(true, FOODS_SEED_KEY),
      tx.objectStore("meta").put(
        normalized.nutritionTargets,
        NUTRITION_TARGETS_KEY,
      ),
      ...normalized.days.map((day) => tx.objectStore("days").put(day)),
      ...normalized.weights.map((weight) =>
        tx.objectStore("weights").put(weight),
      ),
      ...normalized.chapters.map((chapter) =>
        tx.objectStore("studyChapters").put(chapter),
      ),
      ...normalized.examRecords.map((record) =>
        tx.objectStore("examRecords").put(record),
      ),
      ...normalized.mistakes.map((mistake) =>
        tx.objectStore("mistakes").put(mistake),
      ),
      ...normalized.jobs.map((job) => tx.objectStore("jobs").put(job)),
      ...normalized.resumeVersions.map((version) =>
        tx.objectStore("resumeVersions").put(version),
      ),
      ...normalized.workoutPlans.map((plan) =>
        tx.objectStore("workoutPlans").put(plan),
      ),
      ...normalized.workoutLogs.map((log) =>
        tx.objectStore("workoutLogs").put(log),
      ),
      ...normalized.foods.map((food) => tx.objectStore("foods").put(food)),
      ...normalized.mealEntries.map((entry) =>
        tx.objectStore("mealEntries").put(entry),
      ),
      tx.done,
    ]);
  }

  async resetData(): Promise<void> {
    const db = await this.getDb();
    const tx = db.transaction(["meta", ...DATA_STORES], "readwrite");
    await Promise.all([
      tx.objectStore("meta").clear(),
      ...DATA_STORES.map((storeName) => tx.objectStore(storeName).clear()),
      tx.done,
    ]);
  }
}
