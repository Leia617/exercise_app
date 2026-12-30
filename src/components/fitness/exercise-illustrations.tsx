import type { ReactNode } from "react";

const INK = "#3F4A42";
const TORSO = "#7D9A82";
const SKIN = "#F1E4D3";
const DUMBBELL = "#875F42";
const DUMBBELL_LIGHT = "#B98462";
const ARROW = "#A0704C";

function Frame({
  variant,
  label,
  children,
}: {
  variant: string;
  label: string;
  children: ReactNode;
}) {
  return (
    <svg
      viewBox="0 0 320 176"
      role="img"
      aria-label={label}
      className="h-auto w-full overflow-visible"
    >
      <defs>
        <marker
          id={`illust-arrow-${variant}`}
          markerWidth="7"
          markerHeight="7"
          refX="5"
          refY="3.5"
          orient="auto"
        >
          <path d="M0,0 L7,3.5 L0,7 Z" fill={ARROW} />
        </marker>
      </defs>
      <text x="76" y="14" textAnchor="middle" fontSize="10" fontWeight="600" fill="#6F776F">
        起始
      </text>
      <text x="244" y="14" textAnchor="middle" fontSize="10" fontWeight="600" fill="#6F776F">
        发力
      </text>
      {children}
    </svg>
  );
}

function Limb({
  points,
  width = 6,
  opacity = 1,
  stroke = INK,
}: {
  points: string;
  width?: number;
  opacity?: number;
  stroke?: string;
}) {
  return (
    <polyline
      points={points}
      fill="none"
      stroke={stroke}
      strokeWidth={width}
      strokeLinecap="round"
      strokeLinejoin="round"
      opacity={opacity}
    />
  );
}

function Torso({
  points,
  opacity = 1,
}: {
  points: string;
  opacity?: number;
}) {
  return (
    <polyline
      points={points}
      fill="none"
      stroke={TORSO}
      strokeWidth={15}
      strokeLinecap="round"
      strokeLinejoin="round"
      opacity={opacity}
    />
  );
}

function Head({
  cx,
  cy,
  r = 9,
  opacity = 1,
}: {
  cx: number;
  cy: number;
  r?: number;
  opacity?: number;
}) {
  return (
    <circle
      cx={cx}
      cy={cy}
      r={r}
      fill={SKIN}
      stroke={INK}
      strokeWidth={2.2}
      opacity={opacity}
    />
  );
}

function Ground({
  x1,
  x2,
  y,
}: {
  x1: number;
  x2: number;
  y: number;
}) {
  return (
    <line
      x1={x1}
      y1={y}
      x2={x2}
      y2={y}
      stroke="#D5CFC2"
      strokeWidth={2.4}
      strokeLinecap="round"
    />
  );
}

function Dumbbell({
  x,
  y,
  rotate = 0,
  scale = 0.8,
}: {
  x: number;
  y: number;
  rotate?: number;
  scale?: number;
}) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${rotate}) scale(${scale})`}>
      <line x1={-11} y1={0} x2={11} y2={0} stroke={INK} strokeWidth={4} strokeLinecap="round" />
      <rect x={-16} y={-6.5} width={6} height={13} rx={2} fill={DUMBBELL} />
      <rect x={10} y={-6.5} width={6} height={13} rx={2} fill={DUMBBELL} />
      <rect x={-12} y={-4.5} width={4} height={9} rx={1.5} fill={DUMBBELL_LIGHT} />
      <rect x={8} y={-4.5} width={4} height={9} rx={1.5} fill={DUMBBELL_LIGHT} />
    </g>
  );
}

function MoveArrow({
  d,
  variant,
}: {
  d: string;
  variant: string;
}) {
  return (
    <path
      d={d}
      fill="none"
      stroke={ARROW}
      strokeWidth={2.2}
      strokeLinecap="round"
      strokeDasharray="4 4"
      markerEnd={`url(#illust-arrow-${variant})`}
    />
  );
}

function FloorPress() {
  const variant = "floor_press";
  return (
    <Frame
      variant={variant}
      label="哑铃地板卧推示意：仰卧屈膝，哑铃从胸部两侧向上推起"
    >
      <Ground x1={14} x2={140} y={140} />
      <Ground x1={182} x2={308} y={140} />

      {/* start */}
      <Limb points="90,130 108,112 126,136" />
      <Torso points="46,128 90,130" />
      <Limb points="46,130 36,131" width={4} opacity={0.5} />
      <Limb points="52,126 66,135 67,110" />
      <Dumbbell x={66} y={103} scale={0.72} />
      <Head cx={35} cy={122} />

      {/* finish */}
      <Limb points="258,130 276,112 294,136" />
      <Torso points="214,128 258,130" />
      <Limb points="214,130 204,131" width={4} opacity={0.5} />
      <Limb points="220,126 232,100 236,76" opacity={0.4} />
      <Limb points="222,124 234,98 238,72" />
      <Dumbbell x={238} y={64} scale={0.72} />
      <Head cx={203} cy={122} />
      <MoveArrow d="M288 106 V 72" variant={variant} />
    </Frame>
  );
}

function OneArmRow() {
  const variant = "one_arm_row";
  return (
    <Frame
      variant={variant}
      label="单臂哑铃划船示意：俯身扶稳，哑铃从手臂下垂拉向髋部"
    >
      <Ground x1={14} x2={140} y={148} />
      <Ground x1={182} x2={308} y={148} />

      {/* start */}
      <Limb points="56,94 50,120 48,146" opacity={0.45} />
      <Limb points="56,94 62,120 66,146" />
      <Torso points="58,92 90,66" />
      <Limb points="90,66 86,90 82,112" opacity={0.7} />
      <Limb points="92,66 96,92 96,118" />
      <Dumbbell x={96} y={126} rotate={90} scale={0.72} />
      <Head cx={104} cy={58} />

      {/* finish */}
      <Limb points="224,94 218,120 216,146" opacity={0.45} />
      <Limb points="224,94 230,120 234,146" />
      <Torso points="226,92 258,66" />
      <Limb points="258,66 254,90 250,112" opacity={0.7} />
      <Limb points="260,66 248,86 240,100" />
      <Dumbbell x={236} y={104} rotate={90} scale={0.72} />
      <Head cx={272} cy={58} />
      <MoveArrow d="M286 112 Q 282 88 268 72" variant={variant} />
    </Frame>
  );
}

function ShoulderPress() {
  const variant = "shoulder_press";
  return (
    <Frame
      variant={variant}
      label="哑铃肩推示意：哑铃从肩部两侧向上推至头顶"
    >
      <Ground x1={14} x2={140} y={148} />
      <Ground x1={182} x2={308} y={148} />

      {/* start */}
      <Limb points="68,96 60,120 58,146" opacity={0.45} />
      <Limb points="80,96 86,120 90,146" />
      <Torso points="74,60 74,96" />
      <Limb points="68,64 52,82 52,62" />
      <Limb points="80,64 96,82 96,62" />
      <Dumbbell x={46} y={54} rotate={90} scale={0.68} />
      <Dumbbell x={102} y={54} rotate={90} scale={0.68} />
      <Head cx={74} cy={44} />

      {/* finish */}
      <Limb points="236,96 228,120 226,146" opacity={0.45} />
      <Limb points="248,96 254,120 258,146" />
      <Torso points="242,60 242,96" />
      <Limb points="236,64 226,44 234,26" />
      <Limb points="248,64 258,44 250,26" />
      <Dumbbell x={222} y={22} scale={0.64} />
      <Dumbbell x={262} y={22} scale={0.64} />
      <Head cx={242} cy={44} />
      <MoveArrow d="M280 78 V 40" variant={variant} />
    </Frame>
  );
}

function BicepCurl() {
  const variant = "bicep_curl";
  return (
    <Frame
      variant={variant}
      label="哑铃弯举示意：手臂自然下垂，屈肘将哑铃举向肩部"
    >
      <Ground x1={14} x2={140} y={148} />
      <Ground x1={182} x2={308} y={148} />

      {/* start */}
      <Limb points="68,96 62,120 60,146" opacity={0.45} />
      <Limb points="80,96 86,120 90,146" />
      <Torso points="74,60 74,96" />
      <Limb points="80,64 84,86 86,108" />
      <Dumbbell x={86} y={116} rotate={90} scale={0.7} />
      <Head cx={74} cy={44} />

      {/* finish */}
      <Limb points="236,96 230,120 228,146" opacity={0.45} />
      <Limb points="248,96 254,120 258,146" />
      <Torso points="242,60 242,96" />
      <Limb points="248,66 246,88 258,68" />
      <Dumbbell x={262} y={62} rotate={-18} scale={0.7} />
      <Head cx={242} cy={44} />
      <MoveArrow d="M280 108 Q 286 84 272 66" variant={variant} />
    </Frame>
  );
}

function OverheadTriceps() {
  const variant = "overhead_triceps";
  return (
    <Frame
      variant={variant}
      label="哑铃颈后臂屈伸示意：双手托铃于脑后，伸直手臂把哑铃举过头顶"
    >
      <Ground x1={14} x2={140} y={148} />
      <Ground x1={182} x2={308} y={148} />

      {/* start: lowered behind head */}
      <Limb points="68,96 62,120 60,146" opacity={0.45} />
      <Limb points="80,96 86,120 90,146" />
      <Torso points="74,62 74,96" />
      <Limb points="68,66 54,38 68,58" />
      <Limb points="80,66 94,38 80,58" />
      <Dumbbell x={74} y={62} scale={0.68} />
      <Head cx={74} cy={46} />

      {/* finish: overhead */}
      <Limb points="236,96 230,120 228,146" opacity={0.45} />
      <Limb points="248,96 254,120 258,146" />
      <Torso points="242,62 242,96" />
      <Limb points="236,66 224,38 234,22" />
      <Limb points="248,66 260,38 250,22" />
      <Dumbbell x={242} y={18} scale={0.68} />
      <Head cx={242} cy={46} />
      <MoveArrow d="M282 86 V 46" variant={variant} />
    </Frame>
  );
}

function BodyweightSquat() {
  const variant = "bodyweight_squat";
  return (
    <Frame
      variant={variant}
      label="徒手深蹲示意：从站立下蹲至大腿接近水平，再站起"
    >
      <Ground x1={14} x2={140} y={148} />
      <Ground x1={182} x2={308} y={148} />

      {/* start */}
      <Limb points="68,96 62,119 58,146" opacity={0.45} />
      <Limb points="68,96 76,120 78,146" />
      <Torso points="68,58 68,96" />
      <Limb points="68,62 84,72 94,68" />
      <Head cx={68} cy={43} />

      {/* finish */}
      <Limb points="222,108 240,116 242,146" opacity={0.4} />
      <Limb points="222,108 252,114 256,146" />
      <Torso points="222,108 246,72" />
      <Limb points="246,76 262,82 278,78" />
      <Head cx={256} cy={60} />
      <MoveArrow d="M294 74 Q 298 98 284 116" variant={variant} />
    </Frame>
  );
}

function GobletSquat() {
  const variant = "goblet_squat";
  return (
    <Frame
      variant={variant}
      label="高脚杯深蹲示意：双手托住哑铃贴近胸前，下蹲后站起"
    >
      <Ground x1={14} x2={140} y={148} />
      <Ground x1={182} x2={308} y={148} />

      {/* start */}
      <Limb points="66,96 60,119 56,146" opacity={0.45} />
      <Limb points="66,96 74,120 76,146" />
      <Torso points="66,58 66,96" />
      <Limb points="66,62 80,74 90,62" />
      <Dumbbell x={94} y={60} rotate={90} scale={0.74} />
      <Head cx={66} cy={43} />

      {/* finish */}
      <Limb points="220,108 238,116 240,146" opacity={0.4} />
      <Limb points="220,108 250,114 254,146" />
      <Torso points="220,108 244,72" />
      <Limb points="244,76 258,88 266,76" />
      <Dumbbell x={270} y={74} rotate={90} scale={0.74} />
      <Head cx={254} cy={60} />
      <MoveArrow d="M294 76 Q 298 98 284 116" variant={variant} />
    </Frame>
  );
}

function DumbbellRdl() {
  const variant = "dumbbell_rdl";
  return (
    <Frame
      variant={variant}
      label="哑铃罗马尼亚硬拉示意：背部挺直，髋部向后推，哑铃贴腿下放"
    >
      <Ground x1={14} x2={140} y={148} />
      <Ground x1={182} x2={308} y={148} />

      {/* start */}
      <Limb points="68,96 62,120 60,146" opacity={0.45} />
      <Limb points="68,96 76,120 78,146" />
      <Torso points="68,58 68,96" />
      <Limb points="68,62 82,84 84,106" />
      <Dumbbell x={84} y={114} rotate={90} scale={0.7} />
      <Head cx={68} cy={43} />

      {/* finish */}
      <Limb points="222,96 226,120 226,146" opacity={0.45} />
      <Limb points="222,96 234,121 236,146" />
      <Torso points="222,96 256,74" />
      <Limb points="256,78 260,102 262,124" />
      <Dumbbell x={262} y={132} rotate={90} scale={0.7} />
      <Head cx={268} cy={67} />
      <MoveArrow d="M214 74 Q 198 82 200 100" variant={variant} />
    </Frame>
  );
}

function GluteBridge() {
  const variant = "glute_bridge";
  return (
    <Frame
      variant={variant}
      label="臀桥示意：仰卧屈膝，收紧臀部把髋部抬至肩髋膝成直线"
    >
      <Ground x1={14} x2={140} y={140} />
      <Ground x1={182} x2={308} y={140} />

      {/* start */}
      <Limb points="90,130 110,112 126,136" />
      <Torso points="46,130 90,132" />
      <Limb points="52,130 64,137 78,138" />
      <Head cx={35} cy={124} />

      {/* finish */}
      <Limb points="254,112 278,108 294,136" />
      <Torso points="218,132 254,112" />
      <Limb points="220,132 232,138 246,138" />
      <Head cx={203} cy={124} />
      <MoveArrow d="M268 130 Q 272 112 264 102" variant={variant} />
    </Frame>
  );
}

function ReverseLunge() {
  const variant = "reverse_lunge";
  return (
    <Frame
      variant={variant}
      label="反向弓步示意：一腿向后迈步下蹲，前脚发力回到站姿"
    >
      <Ground x1={14} x2={140} y={148} />
      <Ground x1={182} x2={308} y={148} />

      {/* start */}
      <Limb points="68,96 62,119 58,146" opacity={0.45} />
      <Limb points="68,96 76,120 78,146" />
      <Torso points="68,58 68,96" />
      <Limb points="68,62 60,82 64,102" />
      <Head cx={68} cy={43} />

      {/* finish: front leg right, back leg left */}
      <Limb points="238,102 220,128 204,142" opacity={0.85} />
      <Limb points="238,102 264,112 272,146" />
      <Limb points="236,142 204,142" width={4} opacity={0.55} />
      <Torso points="238,102 246,68" />
      <Limb points="246,72 236,90 240,106" />
      <Head cx={248} cy={54} />
    </Frame>
  );
}

function BirdDog() {
  const variant = "bird_dog";
  return (
    <Frame
      variant={variant}
      label="Bird Dog 示意：四点跪姿，同时伸直对侧手臂和腿并保持躯干稳定"
    >
      <Ground x1={14} x2={140} y={136} />
      <Ground x1={182} x2={308} y={136} />

      {/* start: tabletop */}
      <Limb points="96,90 96,112 96,134" />
      <Limb points="58,90 58,114 44,132" />
      <Torso points="58,90 96,90" />
      <Head cx={108} cy={79} />

      {/* finish: opposite arm and leg extended */}
      <Limb points="262,88 260,112 260,134" />
      <Limb points="226,90 226,114 212,132" />
      <Limb points="224,88 206,78 190,70" />
      <Torso points="224,88 262,86" />
      <Limb points="262,86 280,74 298,66" />
      <Head cx={274} cy={75} />
      <MoveArrow d="M276 56 Q 290 52 302 56" variant={variant} />
    </Frame>
  );
}

function DeadBug() {
  const variant = "dead_bug";
  return (
    <Frame
      variant={variant}
      label="Dead Bug 示意：仰卧腰背贴地，对侧手臂和腿缓慢伸展"
    >
      <Ground x1={14} x2={140} y={138} />
      <Ground x1={182} x2={308} y={138} />

      {/* start: arms up, legs tabletop */}
      <Limb points="88,130 100,104 120,108" opacity={0.45} />
      <Limb points="88,130 98,102 118,106" />
      <Torso points="46,128 88,130" />
      <Limb points="52,126 52,104 52,84" />
      <Head cx={35} cy={122} />

      {/* finish: opposite arm and leg extended, others stay */}
      <Limb points="258,130 270,104 290,108" opacity={0.3} />
      <Limb points="258,130 280,126 304,122" />
      <Torso points="216,128 258,130" />
      <Limb points="222,126 222,104 222,84" opacity={0.3} />
      <Limb points="222,126 208,119 194,113" />
      <Head cx={205} cy={122} />
      <MoveArrow d="M264 112 Q 286 112 300 112" variant={variant} />
    </Frame>
  );
}

function Plank() {
  const variant = "plank";
  return (
    <Frame
      variant={variant}
      label="平板支撑示意：从跪姿前臂撑地开始，抬起膝盖让头肩髋踝成一直线"
    >
      <Ground x1={14} x2={140} y={136} />
      <Ground x1={182} x2={308} y={136} />

      {/* start: knees down */}
      <Limb points="96,98 100,118 116,132" />
      <Limb points="58,102 52,130 34,132" />
      <Torso points="58,102 96,100" />
      <Head cx={108} cy={91} />

      {/* finish: full plank */}
      <Limb points="226,108 210,118 196,132" />
      <Limb points="196,132 206,134" width={4} opacity={0.5} />
      <Torso points="226,108 258,108" />
      <Limb points="258,108 266,126 282,132" />
      <Head cx={270} cy={99} />
      <MoveArrow d="M234 90 L 206 104" variant={variant} />
    </Frame>
  );
}

const ILLUSTRATIONS: Record<string, () => ReactNode> = {
  floor_press: FloorPress,
  one_arm_row: OneArmRow,
  shoulder_press: ShoulderPress,
  bicep_curl: BicepCurl,
  overhead_triceps: OverheadTriceps,
  bodyweight_squat: BodyweightSquat,
  goblet_squat: GobletSquat,
  dumbbell_rdl: DumbbellRdl,
  glute_bridge: GluteBridge,
  reverse_lunge: ReverseLunge,
  bird_dog: BirdDog,
  dead_bug: DeadBug,
  plank: Plank,
};

export function ExerciseIllustration({
  exerciseId,
  className,
}: {
  exerciseId: string;
  className?: string;
}) {
  const Illustration = ILLUSTRATIONS[exerciseId];
  if (!Illustration) return null;
  return (
    <div className={className}>
      <Illustration />
    </div>
  );
}
