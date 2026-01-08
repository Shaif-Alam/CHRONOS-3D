import { Component, inject } from '@angular/core';
import { TimerVisualizerComponent } from './components/timer-visualizer/timer-visualizer.component';
import { TimerService } from './services/timer.service';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, TimerVisualizerComponent],
  templateUrl: './app.html',
  styleUrl: './app.css'
})
export class App {
  timer = inject(TimerService);

  presets = [60, 300, 900, 1800]; // 1m, 5m, 15m, 30m

  toggleTimer() {
    if (this.timer.isRunning()) {
      this.timer.pause();
    } else {
      this.timer.start();
    }
  }

  reset() {
    this.timer.stop();
  }

  setDuration(seconds: number) {
    this.timer.setDuration(seconds);
  }
}
