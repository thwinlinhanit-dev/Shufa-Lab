import type { ChallengeResult, LabPlugin, MetricMap, ParamMap } from '../types';

export function gradePluginChallenge(
  plugin: LabPlugin<ParamMap, MetricMap>,
  lessonId: string,
  params: ParamMap,
  metrics: MetricMap
): ChallengeResult {
  if (!plugin.evaluateChallenge) {
    return {
      passed: false,
      summary: 'No challenge evaluator configured for this lab.',
      misses: [],
      reflectionPrompt: 'Explore the controls to observe how parameters alter system metrics.',
      expertReasoning: 'This instrument currently runs in open-ended exploration mode.',
    };
  }
  return plugin.evaluateChallenge(lessonId, params, metrics);
}
