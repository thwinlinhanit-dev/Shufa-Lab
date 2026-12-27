import { z } from 'zod';
import type { LessonScript } from '../types';

export const BeatIdSchema = z.enum([
  'what',
  'how',
  'why',
  'why-not',
  'second-order',
  'real',
  'solve',
]);

export const DepthLevelSchema = z.enum(['spark', 'first', 'engineer']);

export const SubjectSchema = z.enum([
  'physics',
  'chemistry',
  'biology',
  'maths',
  'music',
  'art',
  'cs',
  'finance',
]);

export const ParamValueSchema = z.union([z.number(), z.string(), z.boolean()]);
export const ParamMapSchema = z.record(z.string(), ParamValueSchema);

export const BeatActionSchema = z.object({
  label: z.string().min(1),
  variant: z.enum(['default', 'primary', 'warn', 'good']).optional(),
  setParams: ParamMapSchema.optional(),
  trigger: z.string().min(1).optional(),
});

export const BeatCameraTargetSchema = z.object({
  position: z.tuple([z.number(), z.number(), z.number()]),
  target: z.tuple([z.number(), z.number(), z.number()]),
  durationMs: z.number().min(0),
});

export const BeatDefinitionSchema = z.object({
  id: BeatIdSchema,
  shortLabel: z.string().min(1),
  badge: z.string().min(1),
  depths: z.array(DepthLevelSchema).min(1),
  narration: z.string().min(10),
  audioUrl: z.string().optional(),
  prompt: z.string().min(4),
  targetParams: ParamMapSchema.optional(),
  targetLayers: z.record(z.string(), z.boolean()).optional(),
  targetCamera: BeatCameraTargetSchema.optional(),
  dominoSteps: z.array(z.string().min(1)).optional(),
  actions: z.array(BeatActionSchema).optional(),
});

export const LessonReferenceSchema = z.object({
  title: z.string().min(1),
  url: z.string().url().optional(),
});

export const LessonScriptSchema = z
  .object({
    id: z.string().min(3).regex(/^[a-z]+\/[a-z0-9-]+$/),
    subject: SubjectSchema,
    instrumentId: z.string().min(1),
    title: z.string().min(3),
    subtitle: z.string().optional(),
    estimatedMinutes: z.number().positive().optional(),
    mentalModels: z.array(z.string().min(1)).min(1),
    references: z.array(LessonReferenceSchema).min(1),
    honestyNote: z.string().trim().min(15, 'honestyNote ("Where this model lies") is required and must be substantive'),
    licenseNote: z.string().optional(),
    initialParams: ParamMapSchema,
    beats: z.array(BeatDefinitionSchema).min(3).max(7),
  })
  .superRefine((lesson, ctx) => {
    const seen = new Set<string>();
    for (const beat of lesson.beats) {
      if (seen.has(beat.id)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `Duplicate beat id "${beat.id}" in lesson "${lesson.id}"`,
          path: ['beats'],
        });
      }
      seen.add(beat.id);
    }
  });

export function validateLessonScript(raw: unknown): LessonScript {
  return LessonScriptSchema.parse(raw) as LessonScript;
}
