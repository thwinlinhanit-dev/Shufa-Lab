import { validateLessonScript } from '../schemas/lessonSchema.zod';
import type { LabPlugin, LessonScript, MetricMap, ParamMap, RegisteredLab, Subject } from '../types';

import { wolfFifthPlugin } from '../../instruments/music/WolfFifthInstrument';
import { overtonePlugin } from '../../instruments/music/OvertoneInstrument';
import { euclideanRhythmPlugin } from '../../instruments/music/EuclideanRhythmInstrument';
import { heartVentriclesPlugin } from '../../instruments/biology/HeartCutawayInstrument';
import { lotkaVolterraPlugin } from '../../instruments/biology/LotkaVolterraInstrument';
import { enzymeKineticsPlugin } from '../../instruments/biology/EnzymeKineticsInstrument';
import { financeLabPlugin } from '../../instruments/finance/FeeAndVolatilityInstrument';
import { orderBookPlugin } from '../../instruments/finance/OrderBookInstrument';
import { optionsPayoffPlugin } from '../../instruments/finance/OptionsPayoffInstrument';
import { csGatesBigOPlugin } from '../../instruments/cs/CsGatesAndBigOInstrument';
import { tcpCongestionPlugin } from '../../instruments/cs/TcpCongestionInstrument';
import { bloomFilterPlugin } from '../../instruments/cs/BloomFilterInstrument';
import { artColorHierarchyPlugin } from '../../instruments/art/ColorHierarchyInstrument';
import { perspectivePlugin } from '../../instruments/art/PerspectiveInstrument';
import { bezierEasingPlugin } from '../../instruments/art/BezierEasingInstrument';
import { haberProcessPlugin } from '../../instruments/chemistry/HaberProcessInstrument';
import { titrationPlugin } from '../../instruments/chemistry/TitrationInstrument';
import { realGasPlugin } from '../../instruments/chemistry/RealGasInstrument';
import { snellOpticsPlugin } from '../../instruments/physics/SnellFresnelInstrument';
import { standingWavesPlugin } from '../../instruments/physics/StandingWavesInstrument';
import { dampedOscillatorPlugin } from '../../instruments/physics/DampedOscillatorInstrument';
import { mathsGoldenPlugin } from '../../instruments/maths/MathsLabInstrument';
import { epsilonDeltaPlugin } from '../../instruments/maths/EpsilonDeltaInstrument';
import { bayesBaseRatePlugin } from '../../instruments/maths/BayesBaseRateInstrument';
import { justIntonationPlugin } from '../../instruments/music/JustIntonationInstrument';
import { halftoneDitheringPlugin } from '../../instruments/art/DitheringInstrument';
import { hardyWeinbergPlugin } from '../../instruments/biology/HardyWeinbergInstrument';
import { nernstCellPlugin } from '../../instruments/chemistry/NernstCellInstrument';
import { rcFilterPlugin } from '../../instruments/physics/RcFilterInstrument';
import { efficientFrontierPlugin } from '../../instruments/finance/EfficientFrontierInstrument';
import { cacheLocalityPlugin } from '../../instruments/cs/CacheLocalityInstrument';
import { markovPageRankPlugin } from '../../instruments/maths/MarkovPageRankInstrument';
import { carnotEnginePlugin } from '../../instruments/physics/CarnotEngineInstrument';
import { arrheniusPlugin } from '../../instruments/chemistry/ArrheniusInstrument';
import { actionPotentialPlugin } from '../../instruments/biology/ActionPotentialInstrument';
import { cltPlugin } from '../../instruments/maths/CltInstrument';
import { quorumConsensusPlugin } from '../../instruments/cs/QuorumConsensusInstrument';
import { kellyCriterionPlugin } from '../../instruments/finance/KellyCriterionInstrument';
import { nyquistAliasingPlugin } from '../../instruments/music/NyquistAliasingInstrument';
import { wcagContrastPlugin } from '../../instruments/art/ContrastAuditInstrument';

import wolfFifthJson from '../../lessons/music/wolf-fifth.json';
import overtoneJson from '../../lessons/music/overtone-series-timbre.json';
import euclideanJson from '../../lessons/music/polyrhythm-euclidean.json';
import justIntonationJson from '../../lessons/music/just-intonation-chords.json';
import nyquistJson from '../../lessons/music/nyquist-aliasing-sampling.json';
import heartVentriclesJson from '../../lessons/biology/heart-ventricles.json';
import lotkaVolterraJson from '../../lessons/biology/lotka-volterra.json';
import enzymeJson from '../../lessons/biology/enzyme-kinetics.json';
import hardyWeinbergJson from '../../lessons/biology/hardy-weinberg-selection.json';
import actionPotentialJson from '../../lessons/biology/hodgkin-huxley-action-potential.json';
import financeJson from '../../lessons/finance/fee-and-volatility-drag.json';
import orderBookJson from '../../lessons/finance/order-book-liquidity.json';
import optionsJson from '../../lessons/finance/options-payoff-greeks.json';
import frontierJson from '../../lessons/finance/capm-efficient-frontier.json';
import kellyJson from '../../lessons/finance/kelly-criterion-ruin.json';
import csJson from '../../lessons/cs/gates-and-complexity.json';
import tcpJson from '../../lessons/cs/tcp-congestion-control.json';
import bloomJson from '../../lessons/cs/bloom-filter-hashing.json';
import cacheJson from '../../lessons/cs/cache-locality-hierarchy.json';
import quorumJson from '../../lessons/cs/raft-quorum-consensus.json';
import artJson from '../../lessons/art/color-and-hierarchy.json';
import perspectiveJson from '../../lessons/art/perspective-vanishing-points.json';
import bezierJson from '../../lessons/art/bezier-easing-motion.json';
import ditheringJson from '../../lessons/art/halftone-dithering.json';
import contrastJson from '../../lessons/art/wcag-apca-contrast.json';
import haberJson from '../../lessons/chemistry/haber-process.json';
import titrationJson from '../../lessons/chemistry/acid-base-titration.json';
import realGasJson from '../../lessons/chemistry/ideal-vs-real-gas.json';
import nernstJson from '../../lessons/chemistry/nernst-electrochemistry.json';
import arrheniusJson from '../../lessons/chemistry/arrhenius-catalysis.json';
import opticsJson from '../../lessons/physics/snell-tir-fresnel.json';
import standingWavesJson from '../../lessons/physics/standing-waves-harmonics.json';
import oscillatorJson from '../../lessons/physics/damped-oscillator.json';
import rcFilterJson from '../../lessons/physics/rc-filter-bode.json';
import carnotJson from '../../lessons/physics/carnot-heat-engine.json';
import mathsJson from '../../lessons/maths/golden-angle-and-grapher.json';
import epsilonDeltaJson from '../../lessons/maths/epsilon-delta-limits.json';
import bayesJson from '../../lessons/maths/bayes-base-rate.json';
import markovJson from '../../lessons/maths/markov-pagerank.json';
import cltJson from '../../lessons/maths/central-limit-theorem.json';

const PLUGINS: Record<string, LabPlugin<ParamMap, MetricMap>> = {
  [wolfFifthPlugin.id]: wolfFifthPlugin,
  [overtonePlugin.id]: overtonePlugin,
  [euclideanRhythmPlugin.id]: euclideanRhythmPlugin,
  [heartVentriclesPlugin.id]: heartVentriclesPlugin,
  [lotkaVolterraPlugin.id]: lotkaVolterraPlugin,
  [enzymeKineticsPlugin.id]: enzymeKineticsPlugin,
  [financeLabPlugin.id]: financeLabPlugin,
  [orderBookPlugin.id]: orderBookPlugin,
  [optionsPayoffPlugin.id]: optionsPayoffPlugin,
  [csGatesBigOPlugin.id]: csGatesBigOPlugin,
  [tcpCongestionPlugin.id]: tcpCongestionPlugin,
  [bloomFilterPlugin.id]: bloomFilterPlugin,
  [artColorHierarchyPlugin.id]: artColorHierarchyPlugin,
  [perspectivePlugin.id]: perspectivePlugin,
  [bezierEasingPlugin.id]: bezierEasingPlugin,
  [haberProcessPlugin.id]: haberProcessPlugin,
  [titrationPlugin.id]: titrationPlugin,
  [realGasPlugin.id]: realGasPlugin,
  [snellOpticsPlugin.id]: snellOpticsPlugin,
  [standingWavesPlugin.id]: standingWavesPlugin,
  [dampedOscillatorPlugin.id]: dampedOscillatorPlugin,
  [mathsGoldenPlugin.id]: mathsGoldenPlugin,
  [epsilonDeltaPlugin.id]: epsilonDeltaPlugin,
  [bayesBaseRatePlugin.id]: bayesBaseRatePlugin,
  [justIntonationPlugin.id]: justIntonationPlugin,
  [halftoneDitheringPlugin.id]: halftoneDitheringPlugin,
  [hardyWeinbergPlugin.id]: hardyWeinbergPlugin,
  [nernstCellPlugin.id]: nernstCellPlugin,
  [rcFilterPlugin.id]: rcFilterPlugin,
  [efficientFrontierPlugin.id]: efficientFrontierPlugin,
  [cacheLocalityPlugin.id]: cacheLocalityPlugin,
  [markovPageRankPlugin.id]: markovPageRankPlugin,
  [carnotEnginePlugin.id]: carnotEnginePlugin,
  [arrheniusPlugin.id]: arrheniusPlugin,
  [actionPotentialPlugin.id]: actionPotentialPlugin,
  [cltPlugin.id]: cltPlugin,
  [quorumConsensusPlugin.id]: quorumConsensusPlugin,
  [kellyCriterionPlugin.id]: kellyCriterionPlugin,
  [nyquistAliasingPlugin.id]: nyquistAliasingPlugin,
  [wcagContrastPlugin.id]: wcagContrastPlugin,
};

const RAW_LESSONS: unknown[] = [
  wolfFifthJson,
  heartVentriclesJson,
  financeJson,
  csJson,
  artJson,
  haberJson,
  opticsJson,
  mathsJson,
  lotkaVolterraJson,
  titrationJson,
  standingWavesJson,
  orderBookJson,
  tcpJson,
  epsilonDeltaJson,
  overtoneJson,
  euclideanJson,
  perspectiveJson,
  bezierJson,
  enzymeJson,
  realGasJson,
  oscillatorJson,
  optionsJson,
  bloomJson,
  bayesJson,
  justIntonationJson,
  ditheringJson,
  hardyWeinbergJson,
  nernstJson,
  rcFilterJson,
  frontierJson,
  cacheJson,
  markovJson,
  carnotJson,
  arrheniusJson,
  actionPotentialJson,
  cltJson,
  quorumJson,
  kellyJson,
  nyquistJson,
  contrastJson,
];

const REGISTERED_LABS: RegisteredLab[] = RAW_LESSONS.map((raw) => {
  const lesson: LessonScript = validateLessonScript(raw);
  const plugin = PLUGINS[lesson.instrumentId];
  if (!plugin) {
    throw new Error(
      `Lesson "${lesson.id}" references unregistered instrumentId "${lesson.instrumentId}"`
    );
  }
  return { lesson, plugin };
});

export function getAllLabs(): readonly RegisteredLab[] {
  return REGISTERED_LABS;
}

export function getLabById(id: string): RegisteredLab | undefined {
  return REGISTERED_LABS.find((l) => l.lesson.id === id);
}

export function getLabsBySubject(subject: Subject): RegisteredLab[] {
  return REGISTERED_LABS.filter((l) => l.lesson.subject === subject);
}

export function getLabsForMentalModel(modelId: string): RegisteredLab[] {
  return REGISTERED_LABS.filter((l) => l.lesson.mentalModels.includes(modelId));
}

export function getSubjectCounts(): Partial<Record<Subject, number>> {
  const counts: Partial<Record<Subject, number>> = {};
  for (const item of REGISTERED_LABS) {
    counts[item.lesson.subject] = (counts[item.lesson.subject] ?? 0) + 1;
  }
  return counts;
}
