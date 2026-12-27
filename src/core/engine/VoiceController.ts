export type PlaybackSpeed = 0.75 | 1 | 1.25 | 1.5;

export interface VoiceStateCallbacks {
  onEnd?: () => void;
  onError?: () => void;
}

/**
 * Plays optional pre-rendered audioUrl (.opus/.mp3) with automatic fallback
 * to Web Speech API (window.speechSynthesis). Never autoplays without user trigger.
 */
export class VoiceController {
  private audioEl: HTMLAudioElement | null = null;
  private isPlaying = false;
  private isPaused = false;
  private speed: PlaybackSpeed = 1;
  private activeToken = 0;

  public setSpeed(speed: PlaybackSpeed): void {
    this.speed = speed;
    if (this.audioEl) {
      this.audioEl.playbackRate = speed;
    }
  }

  public speak(
    text: string,
    audioUrl: string | undefined,
    enabled: boolean,
    callbacks?: VoiceStateCallbacks
  ): void {
    this.cancel();
    if (!enabled || !text.trim()) {
      return;
    }

    const token = ++this.activeToken;

    if (audioUrl) {
      this.playAudioFile(audioUrl, text, token, callbacks);
      return;
    }

    this.playSpeechSynthesis(text, token, callbacks);
  }

  private playAudioFile(
    audioUrl: string,
    fallbackText: string,
    token: number,
    callbacks?: VoiceStateCallbacks
  ): void {
    if (typeof Audio === 'undefined') {
      this.playSpeechSynthesis(fallbackText, token, callbacks);
      return;
    }

    const audio = new Audio(audioUrl);
    audio.playbackRate = this.speed;
    this.audioEl = audio;
    this.isPlaying = true;
    this.isPaused = false;

    audio.onended = () => {
      if (this.activeToken !== token) return;
      this.isPlaying = false;
      this.audioEl = null;
      callbacks?.onEnd?.();
    };

    audio.onerror = () => {
      if (this.activeToken !== token) return;
      this.audioEl = null;
      this.playSpeechSynthesis(fallbackText, token, callbacks);
    };

    audio.play().catch(() => {
      if (this.activeToken !== token) return;
      this.audioEl = null;
      this.playSpeechSynthesis(fallbackText, token, callbacks);
    });
  }

  private playSpeechSynthesis(
    text: string,
    token: number,
    callbacks?: VoiceStateCallbacks
  ): void {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      callbacks?.onError?.();
      return;
    }

    try {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = this.speed;
      utterance.pitch = 1.0;

      utterance.onend = () => {
        if (this.activeToken !== token) return;
        this.isPlaying = false;
        this.isPaused = false;
        callbacks?.onEnd?.();
      };

      utterance.onerror = () => {
        if (this.activeToken !== token) return;
        this.isPlaying = false;
        this.isPaused = false;
      };

      this.isPlaying = true;
      this.isPaused = false;
      window.speechSynthesis.speak(utterance);
    } catch {
      this.isPlaying = false;
      callbacks?.onError?.();
    }
  }

  public pause(): void {
    if (!this.isPlaying || this.isPaused) return;
    this.isPaused = true;
    if (this.audioEl) {
      this.audioEl.pause();
    } else if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.pause();
    }
  }

  public resume(): void {
    if (!this.isPaused) return;
    this.isPaused = false;
    if (this.audioEl) {
      void this.audioEl.play().catch(() => {});
    } else if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.resume();
    }
  }

  public cancel(): void {
    this.activeToken++;
    this.isPlaying = false;
    this.isPaused = false;
    if (this.audioEl) {
      this.audioEl.pause();
      this.audioEl.src = '';
      this.audioEl = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore browser quirks on cancel
      }
    }
  }
}
