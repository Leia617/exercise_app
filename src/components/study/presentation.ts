import type { ExamRecordKind, SubjectKey } from "@/lib/domain/types";
import type { StudyPhase } from "@/lib/domain/planner";

export interface PhaseVisual {
  soft: string;
  text: string;
  bar: string;
  dot: string;
  border: string;
}

export const STUDY_PHASE_VISUAL: Record<StudyPhase, PhaseVisual> = {
  1: {
    soft: "bg-study-soft",
    text: "text-study",
    bar: "bg-study",
    dot: "bg-study",
    border: "border-study/25",
  },
  2: {
    soft: "bg-career-soft",
    text: "text-career",
    bar: "bg-career",
    dot: "bg-career",
    border: "border-career/25",
  },
  3: {
    soft: "bg-fitness-soft",
    text: "text-fitness",
    bar: "bg-fitness",
    dot: "bg-fitness",
    border: "border-fitness/25",
  },
};

export const SUBJECT_VISUAL: Record<SubjectKey, PhaseVisual> = {
  subjectOne: STUDY_PHASE_VISUAL[1],
  subjectTwo: STUDY_PHASE_VISUAL[2],
};

export const EXAM_KIND_LABEL: Record<ExamRecordKind, string> = {
  real: "真题练习",
  subjective: "主观题练习",
  mock: "模拟考试",
};

export const EXAM_KIND_ORDER: ExamRecordKind[] = [
  "real",
  "subjective",
  "mock",
];
