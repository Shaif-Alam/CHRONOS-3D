import { Injectable, signal, computed, effect } from '@angular/core';

@Injectable({
  providedIn: 'root'
})
export class TimerService {
  // Configurable duration (in seconds), default 60s
  readonly duration = signal(60);

  // Current state (floating point seconds for smoothness)
  readonly remainingTime = signal(60);
  readonly isRunning = signal(false);

  // Computed values for UI
  readonly progress = computed(() => this.remainingTime() / this.duration());
  readonly formattedTime = computed(() => {
    const time = this.remainingTime();
    const mins = Math.floor(time / 60);
    const secs = Math.floor(time % 60);
    const millis = Math.floor((time % 1) * 100);
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}:${millis.toString().padStart(2, '0')}`;
  });

  private timerInterval: any = null;
  private endTime = 0;

  constructor() { }

  setDuration(seconds: number) {
    this.stop();
    this.duration.set(seconds);
    this.remainingTime.set(seconds);
  }

  start() {
    if (this.isRunning()) return;

    if (this.remainingTime() <= 0) {
      this.remainingTime.set(this.duration());
    }

    this.isRunning.set(true);
    // Calculate expected end time based on current remaining time
    this.endTime = Date.now() + (this.remainingTime() * 1000);

    this.timerInterval = setInterval(() => {
      this.tick();
    }, 16); // ~60fps updates for smooth text/visuals
  }

  pause() {
    this.isRunning.set(false);
    if (this.timerInterval) {
      clearInterval(this.timerInterval);
      this.timerInterval = null;
    }
  }

  stop() {
    this.pause();
    this.remainingTime.set(this.duration());
  }

  private tick() {
    const now = Date.now();
    const diff = Math.max(0, (this.endTime - now) / 1000);

    this.remainingTime.set(diff);

    if (diff <= 0) {
      this.pause();
    }
  }
}
