import { create } from 'zustand';
import { VoiceController, type PlaybackSpeed } from '../engine/VoiceController';
import type { BeatId, DepthLevel } from '../types';
import { DEPTH_BEATS } from '../types';

export const voiceController = new VoiceController();

interface PlayerState {
  activeLabId: string | null;
  activeBeatId: BeatId;
  depth: DepthLevel;
  completedBeats: Record<string, BeatId[]>;
  isNarrating: boolean;
  isPaused: boolean;
  voiceEnabled: boolean;
  captionsEnabled: boolean;
  speed: PlaybackSpeed;

  setActiveLab: (labId: string | null, initialBeat?: BeatId) => void;
  setBeat: (beatId: BeatId, autoUpgradeDepth?: boolean) => void;
  setDepth: (depth: DepthLevel) => void;
  markBeatCompleted: (labId: string, beatId: BeatId) => void;
  startNarration: (text: string, audioUrl?: string, onEnd?: () => void) => void;
  pauseNarration: () => void;
  resumeNarration: () => void;
  stopNarration: () => void;
  toggleVoice: () => void;
  toggleCaptions: () => void;
  setSpeed: (speed: PlaybackSpeed) => void;
}

export const usePlayerStore = create<PlayerState>((set, get) => ({
  activeLabId: null,
  activeBeatId: 'what',
  depth: 'first',
  completedBeats: {},
  isNarrating: false,
  isPaused: false,
  voiceEnabled: true,
  captionsEnabled: true,
  speed: 1,

  setActiveLab: (labId, initialBeat = 'what') => {
    voiceController.cancel();
    set({
      activeLabId: labId,
      activeBeatId: initialBeat,
      isNarrating: false,
      isPaused: false,
    });
  },

  setBeat: (beatId, autoUpgradeDepth = true) => {
    const state = get();
    voiceController.cancel();

    let nextDepth = state.depth;
    if (autoUpgradeDepth) {
      if (!DEPTH_BEATS[nextDepth].includes(beatId)) {
        if (DEPTH_BEATS.first.includes(beatId)) {
          nextDepth = 'first';
        } else {
          nextDepth = 'engineer';
        }
      }
    }

    set({
      activeBeatId: beatId,
      depth: nextDepth,
      isNarrating: false,
      isPaused: false,
    });
  },

  setDepth: (depth) => {
    const state = get();
    const allowed = DEPTH_BEATS[depth];
    const nextBeat = allowed.includes(state.activeBeatId)
      ? state.activeBeatId
      : allowed[0];
    if (nextBeat !== state.activeBeatId) {
      voiceController.cancel();
    }
    set({
      depth,
      activeBeatId: nextBeat,
      isNarrating: nextBeat === state.activeBeatId ? state.isNarrating : false,
      isPaused: false,
    });
  },

  markBeatCompleted: (labId, beatId) => {
    set((state) => {
      const existing = state.completedBeats[labId] ?? [];
      if (existing.includes(beatId)) return state;
      return {
        completedBeats: {
          ...state.completedBeats,
          [labId]: [...existing, beatId],
        },
      };
    });
  },

  startNarration: (text, audioUrl, onEnd) => {
    const { voiceEnabled, speed } = get();
    voiceController.setSpeed(speed);
    if (!voiceEnabled) {
      set({ isNarrating: false, isPaused: false });
      return;
    }
    set({ isNarrating: true, isPaused: false });
    voiceController.speak(text, audioUrl, true, {
      onEnd: () => {
        set({ isNarrating: false, isPaused: false });
        onEnd?.();
      },
      onError: () => {
        set({ isNarrating: false, isPaused: false });
      },
    });
  },

  pauseNarration: () => {
    voiceController.pause();
    set({ isPaused: true });
  },

  resumeNarration: () => {
    voiceController.resume();
    set({ isPaused: false });
  },

  stopNarration: () => {
    voiceController.cancel();
    set({ isNarrating: false, isPaused: false });
  },

  toggleVoice: () => {
    const next = !get().voiceEnabled;
    if (!next) {
      voiceController.cancel();
      set({ voiceEnabled: false, isNarrating: false, isPaused: false });
    } else {
      set({ voiceEnabled: true });
    }
  },

  toggleCaptions: () => set((s) => ({ captionsEnabled: !s.captionsEnabled })),

  setSpeed: (speed) => {
    voiceController.setSpeed(speed);
    set({ speed });
  },
}));
