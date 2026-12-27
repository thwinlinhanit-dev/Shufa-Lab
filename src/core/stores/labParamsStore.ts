import { create } from 'zustand';
import { ParamTweener } from '../engine/ParamTweener';
import type { ParamMap } from '../types';

const tweener = new ParamTweener();

interface LabParamsState {
  params: ParamMap;
  layers: Record<string, boolean>;
  isTweening: boolean;

  initParams: (initial: ParamMap) => void;
  setParamsImmediate: (patch: ParamMap) => void;
  tweenParamsTo: (target: ParamMap, durationMs?: number) => void;
  setLayers: (layers: Record<string, boolean>) => void;
  toggleLayer: (layerId: string) => void;
  cancelTween: () => void;
}

export const useLabParamsStore = create<LabParamsState>((set, get) => ({
  params: {},
  layers: {},
  isTweening: false,

  initParams: (initial) => {
    tweener.cancel();
    set({ params: { ...initial }, isTweening: false });
  },

  setParamsImmediate: (patch) => {
    tweener.cancel();
    set((state) => ({
      params: { ...state.params, ...patch },
      isTweening: false,
    }));
  },

  tweenParamsTo: (target, durationMs = 550) => {
    const from = get().params;
    set({ isTweening: true });
    tweener.tween(
      from,
      target,
      durationMs,
      (partial) => {
        set((state) => ({
          params: { ...state.params, ...partial },
        }));
      },
      () => {
        set({ isTweening: false });
      }
    );
  },

  setLayers: (layers) => {
    set({ layers: { ...layers } });
  },

  toggleLayer: (layerId) => {
    set((state) => ({
      layers: {
        ...state.layers,
        [layerId]: !(state.layers[layerId] ?? true),
      },
    }));
  },

  cancelTween: () => {
    tweener.cancel();
    set({ isTweening: false });
  },
}));
