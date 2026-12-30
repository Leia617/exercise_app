import type {
  Category,
  DayMode,
  ResumeVersion,
  StudyChapter,
  SubjectKey,
  UserProfile,
} from "./types";

export interface CategoryMeta {
  label: string;
  chipLabel: string;
  caption: string;
  ariaLabel: string;
}

export const CATEGORY_META: Record<Category, CategoryMeta> = {
  study: {
    label: "教资学习",
    chipLabel: "教资",
    caption: "科目一 · 科目二",
    ariaLabel: "教资学习目标",
  },
  career: {
    label: "求职",
    chipLabel: "求职",
    caption: "筛选与投递",
    ariaLabel: "求职目标",
  },
  fitness: {
    label: "健身",
    chipLabel: "健身",
    caption: "力量与恢复",
    ariaLabel: "健身目标",
  },
};

export interface DayModeMeta {
  label: string;
  title: string;
  description: string;
}

export const DAY_MODE_META: Record<DayMode, DayModeMeta> = {
  standard: {
    label: "标准日",
    title: "标准节奏",
    description: "按平时的安排推进，给每件事留出呼吸的空隙。",
  },
  light: {
    label: "轻量日",
    title: "轻量节奏",
    description: "每个方向只留一件小事，状态一般也能继续。",
  },
  rest: {
    label: "休息日",
    title: "休息节奏",
    description: "不安排任务，好好吃饭、睡觉、生活。",
  },
};

export const DAY_MODE_ORDER: DayMode[] = ["standard", "light", "rest"];

export interface SubjectMeta {
  shortLabel: string;
  chipLabel: string;
}

export const SUBJECT_META: Record<SubjectKey, SubjectMeta> = {
  subjectOne: {
    shortLabel: "科目一",
    chipLabel: "科一",
  },
  subjectTwo: {
    shortLabel: "科目二",
    chipLabel: "科二",
  },
};

const SUBJECT_ONE_CHAPTERS = [
  "职业理念",
  "教育法律法规",
  "教师职业道德规范",
  "文化素养",
  "基本能力",
];

/** High-school level modules are starting points and fully editable in the UI. */
const SUBJECT_TWO_CHAPTERS = [
  "教育基础知识和基本原理",
  "中学课程",
  "中学教学",
  "中学生学习心理",
  "中学生发展心理",
  "中学生心理辅导",
  "中学德育",
  "中学班级管理与教师心理",
];

function createSeedChapters(
  subject: SubjectKey,
  titles: string[],
  prefix: string,
  timestamp: string,
): StudyChapter[] {
  return titles.map((title, index) => ({
    id: `chapter_seed_${prefix}_${String(index + 1).padStart(2, "0")}`,
    subject,
    title,
    completed: false,
    order: index + 1,
    completedAt: null,
    createdAt: timestamp,
    updatedAt: timestamp,
  }));
}

export function createDefaultChapters(timestamp: string): StudyChapter[] {
  return [
    ...createSeedChapters("subjectOne", SUBJECT_ONE_CHAPTERS, "s1", timestamp),
    ...createSeedChapters("subjectTwo", SUBJECT_TWO_CHAPTERS, "s2", timestamp),
  ];
}

export function createDefaultResumeVersions(timestamp: string): ResumeVersion[] {
  const seeds = [
    {
      name: "国企综合管理",
      suitableFor: "国企、央企综合管理、行政、党建与人力类岗位",
      notes: "突出组织协调、公文写作与稳定性。",
    },
    {
      name: "外贸国际商务",
      suitableFor: "外贸业务、国际商务、跨境电商与涉外沟通岗位",
      notes: "突出外语能力、客户沟通与业务跟进。",
    },
    {
      name: "高校事业单位",
      suitableFor: "高校行政、辅导员、事业单位综合管理岗位",
      notes: "突出学生工作、活动组织与服务意识。",
    },
    {
      name: "互联网 AI 产品",
      suitableFor: "互联网产品助理、AI 产品运营与项目协作岗位",
      notes: "突出用户视角、逻辑分析与快速学习。",
    },
  ];

  return seeds.map((seed, index) => ({
    id: `resume_seed_${String(index + 1).padStart(2, "0")}`,
    name: seed.name,
    fileUrl: "",
    suitableFor: seed.suitableFor,
    notes: seed.notes,
    order: index + 1,
    createdAt: timestamp,
    updatedAt: timestamp,
  }));
}

/**
 * Initial personal data lives here — never inside UI components.
 * This is the single source of truth for first-run seed data.
 */
export function createInitialProfile(programStartDate: string): UserProfile {
  return {
    heightCm: 172,
    startingWeightKg: 52,
    targetWeightMinKg: 54,
    targetWeightMaxKg: 55,
    trainingExperience: "零基础",
    gymEquipment: ["跑步机", "少量哑铃"],
    dietNotes: "食量较小，容易吃不下",
    examStage: "高中",
    examSubjects: {
      subjectOne: "综合素质",
      subjectTwo: "教育知识与能力",
    },
    examDate: null,
    expectedExamWindow: "预计 3 个月内参加",
    career: {
      directions: [
        "国有企业",
        "中央企业",
        "高校及事业单位",
        "外贸与国际商务",
        "互联网及 AI 产品",
      ],
      locations: ["全国范围"],
      preferredLocations: ["西南地区"],
      salaryRange: "参考税前月薪 5000–7000 元",
    },
    chronotype: {
      sleepStart: "01:30",
      sleepEnd: "02:00",
      wakeStart: "09:30",
      wakeEnd: "10:00",
    },
    dailyRhythm: {
      protectedLunch: {
        startTime: "12:00",
        endTime: "13:00",
      },
      freeTimeStart: "18:00",
    },
    fixedBlocks: [
      {
        id: "fixed_wake",
        title: "起床与早餐",
        detail: "不赶时间，慢慢醒来",
        startTime: "09:30",
        endTime: "10:00",
        kind: "routine",
      },
      {
        id: "fixed_lunch",
        title: "午餐与休息",
        detail: "不安排任务，好好吃饭",
        startTime: "12:00",
        endTime: "13:00",
        kind: "protected",
      },
      {
        id: "fixed_afternoon",
        title: "洗澡、加餐与自由活动",
        detail: "补充能量，随便走走",
        startTime: "16:30",
        endTime: "18:00",
        kind: "flex",
      },
      {
        id: "fixed_evening",
        title: "晚餐与自由时间",
        detail: "游戏、阅读，或什么也不做",
        startTime: "18:00",
        endTime: "01:30",
        kind: "free",
      },
      {
        id: "fixed_sleep",
        title: "准备睡觉",
        detail: "夜猫子的固定收尾",
        startTime: "01:30",
        endTime: "02:00",
        kind: "sleep",
      },
    ],
    programStartDate,
  };
}
