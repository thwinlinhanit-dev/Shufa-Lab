import type { MentalModel } from '../types';

export const MENTAL_MODELS: readonly MentalModel[] = [
  {
    id: 'trade-off',
    tag: '#TradeOff',
    title: 'Irreducible Trade-Off',
    summary:
      'Optimizing one variable forces a cost on another coupled property. Engineering means choosing where the compromise sits rather than pretending it disappears.',
  },
  {
    id: 'feedback-loop',
    tag: '#FeedbackLoop',
    title: 'Reinforcing & Balancing Feedback',
    summary:
      'Outputs feed back into inputs. Reinforcing loops amplify small errors into runaway cascades; balancing loops stabilize systems unless delayed.',
  },
  {
    id: 'pressure-flow',
    tag: '#PressureFlow',
    title: 'Gradient-Driven Flow',
    summary:
      'Flow rate scales with pressure or potential difference divided by resistance. Raising resistance forces upstream pressure up or flow down.',
  },
  {
    id: 'boundary-condition',
    tag: '#BoundaryCondition',
    title: 'Boundary & Phase Transitions',
    summary:
      'Linear intuition breaks sharply at critical thresholds—total internal reflection, drawdown ruin, cache saturation, or laminar-to-turbulent shifts.',
  },
  {
    id: 'log-scale',
    tag: '#LogScale',
    title: 'Exponential & Logarithmic Scaling',
    summary:
      'Human ears (cents, decibels), chemical pH, compounding fees, and asymptotic O(log n) search all compress vast multiplicative ratios into linear steps.',
  },
  {
    id: 'harmonics',
    tag: '#Harmonics',
    title: 'Integer Ratios & Resonance',
    summary:
      'Physical standing waves and pleasant musical intervals emerge from simple integer ratios. When ratios diverge slightly, beating interference reveals the mismatch.',
  },
  {
    id: 'conservation',
    tag: '#Conservation',
    title: 'Conservation & Invariants',
    summary:
      'Energy, mass, blood volume, and probability mass cannot be conjured from nothing. Pushing fluid or wealth out of one compartment shifts it elsewhere.',
  },
  {
    id: 'closure-error',
    tag: '#ClosureError',
    title: 'Closure & Incommensurability',
    summary:
      'Discrete steps rarely close cleanly back onto their origin—12 fifths miss 7 octaves by the Pythagorean comma, and rational angles fail to pack seeds evenly.',
  },
];

export const MENTAL_MODEL_MAP: Record<string, MentalModel> = Object.fromEntries(
  MENTAL_MODELS.map((m) => [m.id, m])
);
