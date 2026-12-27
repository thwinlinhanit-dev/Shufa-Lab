import type React from 'react';

export type BeatId =
  | 'what'
  | 'how'
  | 'why'
  | 'why-not'
  | 'second-order'
  | 'real'
  | 'solve';

export type DepthLevel = 'spark' | 'first' | 'engineer';

export type Subject =
  | 'physics'
  | 'chemistry'
  | 'biology'
  | 'maths'
  | 'music'
  | 'art'
  | 'cs'
  | 'finance';

export type ParamValue = number | string | boolean;
export type ParamMap = Record<string, ParamValue>;
export type MetricStatus = 'nominal' | 'warning' | 'critical' | 'neutral';

export interface TelemetryMetric {
  id: string;
  label: string;
  value: string;
  unit?: string;
  status?: MetricStatus;
  statusLabel?: string;
}

export type MetricMap = Record<string, number | string | boolean>;

export interface MentalModel {
  id: string;
  tag: string;
  title: string;
  summary: string;
}

export interface BeatAction {
  label: string;
  variant?: 'default' | 'primary' | 'warn' | 'good';
  setParams?: ParamMap;
  trigger?: string;
}

export interface BeatCameraTarget {
  position: [number, number, number];
  target: [number, number, number];
  durationMs: number;
}

export interface BeatDefinition {
  id: BeatId;
  shortLabel: string;
  badge: string;
  depths: DepthLevel[];
  narration: string;
  audioUrl?: string;
  prompt: string;
  targetParams?: ParamMap;
  targetLayers?: Record<string, boolean>;
  targetCamera?: BeatCameraTarget;
  dominoSteps?: string[];
  actions?: BeatAction[];
}

export interface ChallengeResult {
  passed: boolean;
  summary: string;
  misses: string[];
  reflectionPrompt: string;
  expertReasoning: string;
}

export interface LessonReference {
  title: string;
  url?: string;
}

export interface LessonScript {
  id: string;
  subject: Subject;
  instrumentId: string;
  title: string;
  subtitle?: string;
  estimatedMinutes?: number;
  mentalModels: string[];
  references: LessonReference[];
  honestyNote: string;
  licenseNote?: string;
  initialParams: ParamMap;
  beats: BeatDefinition[];
}

export interface InstrumentViewProps<P extends ParamMap = ParamMap, M extends MetricMap = MetricMap> {
  params: P;
  metrics: M;
  onChangeParams: (patch: Partial<P>) => void;
  activeBeat: BeatDefinition;
  registerTrigger: (name: string, fn: () => void) => void;
}

export interface InstrumentControlsProps<P extends ParamMap = ParamMap, M extends MetricMap = MetricMap> {
  params: P;
  metrics: M;
  onChangeParams: (patch: Partial<P>) => void;
}

export interface LabPlugin<P extends ParamMap = ParamMap, M extends MetricMap = MetricMap> {
  id: string;
  subject: Subject;
  name: string;
  defaultParams: P;
  computeMetrics: (params: P) => M;
  formatTelemetry: (params: P, metrics: M) => TelemetryMetric[];
  evaluateChallenge?: (lessonId: string, params: P, metrics: M) => ChallengeResult;
  Component: React.FC<InstrumentViewProps<P, M>>;
  ControlsComponent?: React.FC<InstrumentControlsProps<P, M>>;
}

export interface RegisteredLab {
  lesson: LessonScript;
  plugin: LabPlugin<ParamMap, MetricMap>;
}

export const BEAT_ORDER: readonly BeatId[] = [
  'what',
  'how',
  'why',
  'why-not',
  'second-order',
  'real',
  'solve',
] as const;

export const DEPTH_BEATS: Record<DepthLevel, readonly BeatId[]> = {
  spark: ['what', 'how', 'real'],
  first: ['what', 'how', 'why', 'why-not', 'real'],
  engineer: ['what', 'how', 'why', 'why-not', 'second-order', 'real', 'solve'],
};

export const SUBJECT_LABELS: Record<Subject, string> = {
  biology: 'Biology',
  music: 'Music',
  finance: 'Finance',
  cs: 'Computer Science',
  art: 'Art & Design',
  chemistry: 'Chemistry',
  physics: 'Physics',
  maths: 'Mathematics',
};
