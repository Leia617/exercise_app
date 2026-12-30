import {
  EXERCISE_CATEGORIES,
  type ExerciseCategory,
  type ExerciseMetric,
} from "./types";
import type { FitnessPhase } from "./program";

export interface ExerciseDefinition {
  id: string;
  name: string;
  category: ExerciseCategory;
  categoryLabel: string;
  muscleGroups: string[];
  equipment: string;
  equipmentType: "dumbbell" | "bodyweight";
  metric: ExerciseMetric;
  metricLabel: string;
  defaultSetsByPhase: Record<FitnessPhase, number>;
  defaultRepsByPhase: Record<FitnessPhase, string>;
  steps: string[];
  mistakes: string[];
}

export const EXERCISE_CATEGORY_LABEL: Record<ExerciseCategory, string> = {
  upper: "上肢",
  lower: "下肢",
  core: "核心",
};

export const EXERCISES: ExerciseDefinition[] = [
  {
    id: "floor_press",
    name: "哑铃地板卧推",
    category: "upper",
    categoryLabel: "上肢",
    muscleGroups: ["胸大肌", "肱三头肌", "三角肌前束"],
    equipment: "一对哑铃 · 瑜伽垫或地面",
    equipmentType: "dumbbell",
    metric: "reps",
    metricLabel: "次数",
    defaultSetsByPhase: { 1: 2, 2: 3, 3: 4 },
    defaultRepsByPhase: { 1: "8–10 次", 2: "8–10 次", 3: "8–12 次" },
    steps: [
      "仰卧在地面，双膝弯曲、双脚踩稳，哑铃放在胸部两侧，掌心朝前。",
      "手肘与身体约成 45°，呼气将哑铃向上推起，手臂接近伸直即可。",
      "吸气，有控制地下放，直到上臂轻轻接触地面，再推起下一次。",
    ],
    mistakes: [
      "手肘完全向两侧打开成 90°，肩部压力会变大。",
      "腰部过度拱起、离开地面。",
      "下放过快，借反弹推起；或一开始就选太重的哑铃。",
    ],
  },
  {
    id: "one_arm_row",
    name: "单臂哑铃划船",
    category: "upper",
    categoryLabel: "上肢",
    muscleGroups: ["背阔肌", "斜方肌中下部", "肱二头肌"],
    equipment: "一只哑铃 · 可扶稳的大腿或椅面",
    equipmentType: "dumbbell",
    metric: "reps",
    metricLabel: "次数",
    defaultSetsByPhase: { 1: 2, 2: 3, 3: 4 },
    defaultRepsByPhase: { 1: "8–10 次/侧", 2: "8–10 次/侧", 3: "8–12 次/侧" },
    steps: [
      "双脚前后站稳，髋部向后折叠，背部保持平直；一手扶住大腿或稳固椅面。",
      "另一只手持哑铃自然下垂，肩胛先向后下方收紧。",
      "将哑铃沿着身体拉向髋部，肘部贴近身体，停顿一下，再缓慢下放。",
    ],
    mistakes: [
      "耸肩，用脖子和上斜方肌发力。",
      "用腰部上下甩动身体来带动哑铃。",
      "肘部抬得过高，变成向后拉而不是向后上方划。",
    ],
  },
  {
    id: "shoulder_press",
    name: "哑铃肩推",
    category: "upper",
    categoryLabel: "上肢",
    muscleGroups: ["三角肌", "肱三头肌", "上胸"],
    equipment: "一对哑铃",
    equipmentType: "dumbbell",
    metric: "reps",
    metricLabel: "次数",
    defaultSetsByPhase: { 1: 2, 2: 3, 3: 3 },
    defaultRepsByPhase: { 1: "8–10 次", 2: "8–10 次", 3: "8–12 次" },
    steps: [
      "站姿或坐姿，双脚踩稳，收紧腹部，哑铃举到肩膀两侧，掌心朝前或相对。",
      "呼气将哑铃向上推起，手臂接近伸直，不要耸肩。",
      "吸气，有控制地下放到耳朵两侧高度，再推起下一次。",
    ],
    mistakes: [
      "腰部过度后仰，用挺腰代替肩部发力。",
      "推起时耸肩、低头。",
      "手肘完全锁死或下落过快。",
    ],
  },
  {
    id: "bicep_curl",
    name: "哑铃弯举",
    category: "upper",
    categoryLabel: "上肢",
    muscleGroups: ["肱二头肌", "前臂屈肌"],
    equipment: "一对哑铃",
    equipmentType: "dumbbell",
    metric: "reps",
    metricLabel: "次数",
    defaultSetsByPhase: { 1: 2, 2: 2, 3: 3 },
    defaultRepsByPhase: { 1: "10–12 次", 2: "10–12 次", 3: "10–15 次" },
    steps: [
      "站立，双脚与髋同宽，双手持哑铃自然垂在身体两侧，掌心朝前。",
      "保持大臂贴近身体，屈肘将哑铃举向肩膀。",
      "在顶端停一下，再缓慢下放到手臂接近伸直。",
    ],
    mistakes: [
      "身体前后晃动，借惯性甩起哑铃。",
      "肘部不停向前移动，肩膀跟着代偿。",
      "下放太快，没有控制。",
    ],
  },
  {
    id: "overhead_triceps",
    name: "哑铃臂屈伸",
    category: "upper",
    categoryLabel: "上肢",
    muscleGroups: ["肱三头肌", "肩部稳定肌群"],
    equipment: "一只哑铃 · 双手托握",
    equipmentType: "dumbbell",
    metric: "reps",
    metricLabel: "次数",
    defaultSetsByPhase: { 1: 2, 2: 2, 3: 3 },
    defaultRepsByPhase: { 1: "10–12 次", 2: "10–12 次", 3: "10–15 次" },
    steps: [
      "站姿或坐姿，双手托住一只哑铃举过头顶，手臂伸直，大臂贴近耳朵。",
      "保持大臂基本不动，屈肘将哑铃缓慢下放到脑后。",
      "呼气，用肱三头肌发力把哑铃举回头顶。",
    ],
    mistakes: [
      "手肘大幅向外打开，动作变形。",
      "腰部后仰借力。",
      "重量过大，下放时失去控制。",
    ],
  },
  {
    id: "bodyweight_squat",
    name: "徒手深蹲",
    category: "lower",
    categoryLabel: "下肢",
    muscleGroups: ["股四头肌", "臀大肌", "核心"],
    equipment: "徒手",
    equipmentType: "bodyweight",
    metric: "reps",
    metricLabel: "次数",
    defaultSetsByPhase: { 1: 2, 2: 2, 3: 3 },
    defaultRepsByPhase: { 1: "10–12 次", 2: "12–15 次", 3: "12–15 次" },
    steps: [
      "双脚约与肩同宽，脚尖微微外展，双手自然放在身前。",
      "髋部和膝盖同时弯曲，像向后坐椅子一样下蹲，膝盖朝脚尖方向。",
      "下蹲到舒适深度（大腿接近平行即可），脚跟踩稳，呼气站起。",
    ],
    mistakes: [
      "膝盖向内扣。",
      "脚跟离地或身体过度前倾。",
      "塌腰、低头；零基础可以扶椅背或先减小幅度。",
    ],
  },
  {
    id: "goblet_squat",
    name: "高脚杯深蹲",
    category: "lower",
    categoryLabel: "下肢",
    muscleGroups: ["股四头肌", "臀大肌", "核心"],
    equipment: "一只哑铃",
    equipmentType: "dumbbell",
    metric: "reps",
    metricLabel: "次数",
    defaultSetsByPhase: { 1: 2, 2: 3, 3: 4 },
    defaultRepsByPhase: { 1: "8–10 次", 2: "8–10 次", 3: "8–12 次" },
    steps: [
      "双手托住一只哑铃贴近胸前，手肘自然向下。",
      "双脚与肩同宽，髋膝同时弯曲下蹲，保持胸口打开、背部挺直。",
      "下蹲到舒适深度，膝盖随脚尖方向，呼气站起。",
    ],
    mistakes: [
      "哑铃离身体太远，腰部被迫前倾。",
      "含胸弓背或膝盖内扣。",
      "为了蹲得更低而让脚跟离地。",
    ],
  },
  {
    id: "dumbbell_rdl",
    name: "哑铃罗马尼亚硬拉",
    category: "lower",
    categoryLabel: "下肢",
    muscleGroups: ["腘绳肌", "臀大肌", "下背稳定肌群"],
    equipment: "一对哑铃",
    equipmentType: "dumbbell",
    metric: "reps",
    metricLabel: "次数",
    defaultSetsByPhase: { 1: 2, 2: 3, 3: 4 },
    defaultRepsByPhase: { 1: "8–10 次", 2: "8–10 次", 3: "8–12 次" },
    steps: [
      "双脚与髋同宽，双膝微屈，双手持哑铃贴在大腿前侧，背部挺直。",
      "髋部向后推，哑铃贴着腿向下滑动，到小腿中上段或有明显大腿后侧牵拉感即可。",
      "收紧臀部，髋部向前推回站姿，哑铃始终贴近身体。",
    ],
    mistakes: [
      "弓背或低头，让腰部承担重量。",
      "屈膝太多，把硬拉做成深蹲。",
      "哑铃离腿太远，或下放过深超出活动度。",
    ],
  },
  {
    id: "glute_bridge",
    name: "臀桥",
    category: "lower",
    categoryLabel: "下肢",
    muscleGroups: ["臀大肌", "腘绳肌", "核心"],
    equipment: "徒手 · 瑜伽垫或地面",
    equipmentType: "bodyweight",
    metric: "reps",
    metricLabel: "次数",
    defaultSetsByPhase: { 1: 2, 2: 3, 3: 3 },
    defaultRepsByPhase: { 1: "10–12 次", 2: "12–15 次", 3: "12–15 次" },
    steps: [
      "仰卧屈膝，双脚踩地与肩同宽，脚跟离臀部约一掌到一掌半距离。",
      "呼气收紧臀部，将髋部抬起，直到肩、髋、膝大致成一条直线。",
      "在顶端停 1 秒，吸气缓慢下放，臀部轻触地面再重复。",
    ],
    mistakes: [
      "腰部过度反弓，用腰代替臀部发力。",
      "双脚离身体太远或太近，大腿前侧或腰部代偿。",
      "顶端没有收紧臀部，动作过快。",
    ],
  },
  {
    id: "reverse_lunge",
    name: "反向弓步",
    category: "lower",
    categoryLabel: "下肢",
    muscleGroups: ["股四头肌", "臀大肌", "腘绳肌"],
    equipment: "徒手 · 可扶墙保持平衡",
    equipmentType: "bodyweight",
    metric: "reps",
    metricLabel: "次数",
    defaultSetsByPhase: { 1: 2, 2: 3, 3: 3 },
    defaultRepsByPhase: { 1: "6–8 次/侧", 2: "8–10 次/侧", 3: "8–12 次/侧" },
    steps: [
      "站立，双脚与髋同宽，需要时扶住墙面或椅背。",
      "一只脚向后迈一步，前脚踩稳，身体垂直向下，后膝接近地面。",
      "前脚发力回到站姿，站稳后换另一侧。",
    ],
    mistakes: [
      "前膝向内扣，或前脚跟离地。",
      "步幅太小，前膝过度前冲。",
      "身体左右晃动；先减小幅度、扶稳再进阶。",
    ],
  },
  {
    id: "bird_dog",
    name: "Bird Dog",
    category: "core",
    categoryLabel: "核心",
    muscleGroups: ["腹部深层肌群", "臀部", "下背稳定肌群"],
    equipment: "徒手 · 瑜伽垫或地面",
    equipmentType: "bodyweight",
    metric: "reps",
    metricLabel: "次数",
    defaultSetsByPhase: { 1: 2, 2: 2, 3: 2 },
    defaultRepsByPhase: { 1: "6–8 次/侧", 2: "8–10 次/侧", 3: "8–10 次/侧" },
    steps: [
      "四点跪姿，双手在肩膀正下方，双膝在髋部正下方，背部平直。",
      "呼气，同时伸直对侧手臂和腿，直到与躯干大致同高。",
      "停顿 1–2 秒，保持骨盆不歪，吸气缓慢收回，再换另一侧。",
    ],
    mistakes: [
      "腰部塌陷或臀部翘得太高。",
      "骨盆向一侧扭转。",
      "腿抬得过高或动作太快。",
    ],
  },
  {
    id: "dead_bug",
    name: "Dead Bug",
    category: "core",
    categoryLabel: "核心",
    muscleGroups: ["腹直肌", "腹横肌", "髋屈肌"],
    equipment: "徒手 · 瑜伽垫或地面",
    equipmentType: "bodyweight",
    metric: "reps",
    metricLabel: "次数",
    defaultSetsByPhase: { 1: 2, 2: 2, 3: 3 },
    defaultRepsByPhase: { 1: "6–8 次/侧", 2: "8–10 次/侧", 3: "8–10 次/侧" },
    steps: [
      "仰卧，双臂向上伸直，双腿抬起使髋、膝各弯曲约 90°。",
      "呼气，缓慢伸直对侧手臂和腿，腰背始终贴住地面。",
      "吸气收回起始姿势，换另一侧；动作越慢越有效。",
    ],
    mistakes: [
      "腰部拱起离开地面。",
      "动作太快或憋气。",
      "腿放得过低，超出核心能控制的范围。",
    ],
  },
  {
    id: "plank",
    name: "平板支撑",
    category: "core",
    categoryLabel: "核心",
    muscleGroups: ["腹横肌", "腹直肌", "肩部稳定肌群"],
    equipment: "徒手 · 瑜伽垫或地面",
    equipmentType: "bodyweight",
    metric: "seconds",
    metricLabel: "秒数",
    defaultSetsByPhase: { 1: 2, 2: 2, 3: 2 },
    defaultRepsByPhase: { 1: "20–30 秒", 2: "30–40 秒", 3: "30–45 秒" },
    steps: [
      "前臂撑地，手肘在肩膀正下方，双脚并拢或稍微分开。",
      "收紧腹部和臀部，让头、肩、髋、踝大致成一条直线。",
      "保持自然呼吸，坚持到目标时间；姿势开始变形就结束这一组。",
    ],
    mistakes: [
      "塌腰或臀部撅得太高。",
      "耸肩、低头，或全程憋气。",
      "为了凑时间硬撑到动作变形。",
    ],
  },
];

const EXERCISE_MAP = new Map(EXERCISES.map((exercise) => [exercise.id, exercise]));

export function getExerciseById(id: string): ExerciseDefinition | null {
  return EXERCISE_MAP.get(id) ?? null;
}

export function getExercisesByCategory(
  category: ExerciseCategory | "all",
): ExerciseDefinition[] {
  if (category === "all") return EXERCISES;
  return EXERCISES.filter((exercise) => exercise.category === category);
}

export function getDefaultSetsForPhase(
  exercise: ExerciseDefinition,
  phase: FitnessPhase,
): number {
  return exercise.defaultSetsByPhase[phase];
}

export function getDefaultRepsForPhase(
  exercise: ExerciseDefinition,
  phase: FitnessPhase,
): string {
  return exercise.defaultRepsByPhase[phase];
}

export const EXERCISE_CATEGORY_ORDER: ExerciseCategory[] = [...EXERCISE_CATEGORIES];
