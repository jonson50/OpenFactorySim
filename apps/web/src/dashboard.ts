import { Component, ElementRef, effect, input, viewChild } from "@angular/core";
import { DecimalPipe, KeyValuePipe } from "@angular/common";
import {
  Chart,
  LineController,
  LineElement,
  PointElement,
  LinearScale,
  Filler,
  Tooltip,
} from "chart.js";
import { Player } from "./player";
Chart.register(
  LineController,
  LineElement,
  PointElement,
  LinearScale,
  Filler,
  Tooltip,
);
@Component({
  selector: "ofs-dashboard",
  imports: [DecimalPipe, KeyValuePipe],
  template: ` @let r = player().result();
    <section class="metrics grid grid-cols-2 md:grid-cols-4">
      <div>
        Created<strong>{{ r?.created ?? 0 | number }}</strong>
      </div>
      <div>
        Completed<strong>{{ r?.completed ?? 0 | number }}</strong>
      </div>
      <div>
        Work in progress<strong>{{ r?.wip ?? 0 | number }}</strong>
      </div>
      <div>
        Mean cycle time<strong
          >{{ r?.completed ? (r?.cycle | number: "1.0-2") : "—" }}
          <small>s</small></strong
        >
      </div>
    </section>
    <section class="grid md:grid-cols-2 gap-6">
      <div>
        <h3>Completed items <small> / simulated seconds</small></h3>
        <div class="relative h-40">
          <canvas
            #plot
            aria-label="Cumulative completed items over simulated time"
          ></canvas>
        </div>
      </div>
      <div>
        <h3>Station performance</h3>
        @if (r) {
          @for (entry of r.components | keyvalue; track entry.key) {
            @let s = entry.value;
            <div class="stat">
              <b>{{ entry.key }}</b>
              @switch (s.type) {
                @case ("processor") {
                  <span
                    >{{ s.utilization * 100 | number: "1.0-1" }}% utilized ·
                    {{ s.blockedTime | number: "1.0-1" }} s blocked ·
                    {{ s.starvedTime | number: "1.0-1" }} s starved</span
                  >
                }
                @case ("source") {
                  <span
                    >{{ s.created }} created ·
                    {{ s.blockedTime | number: "1.0-1" }} s blocked</span
                  >
                }
                @case ("queue") {
                  <span
                    >{{ s.length }} waiting ·
                    {{ s.meanLength | number: "1.0-2" }} mean length</span
                  >
                }
                @case ("sink") {
                  <span>{{ s.completed }} completed</span>
                }
              }
            </div>
          }
        } @else {
          <p class="empty">
            Run or step through the model to view station statistics.
          </p>
        }
      </div>
    </section>`,
})
export class Dashboard {
  player = input.required<Player>();
  plot = viewChild.required<ElementRef<HTMLCanvasElement>>("plot");
  private chart?: Chart<"line", { x: number; y: number }[]>;
  constructor() {
    effect(() => {
      const data = this.player().history();
      const chart = (this.chart ??= new Chart(this.plot().nativeElement, {
        type: "line",
        data: {
          datasets: [
            {
              label: "Completed",
              data,
              borderColor: "#087f70",
              backgroundColor: "#13ae901c",
              fill: true,
              pointRadius: 1,
              borderWidth: 2,
            },
          ],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          animation: false,
          scales: {
            x: { type: "linear", ticks: { maxTicksLimit: 6 } },
            y: { beginAtZero: true, ticks: { precision: 0, maxTicksLimit: 5 } },
          },
        },
      }));
      chart.data.datasets[0].data = data;
      chart.update();
    });
  }
  ngOnDestroy() {
    this.chart?.destroy();
  }
}
