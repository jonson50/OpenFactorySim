export interface Scheduled {
  id: symbol;
  time: number;
  priority: number;
  sequence: number;
  action: () => void;
}

function before(a: Scheduled, b: Scheduled) {
  return a.time !== b.time
    ? a.time < b.time
    : a.priority !== b.priority
      ? a.priority < b.priority
      : a.sequence < b.sequence;
}

export class Calendar {
  private heap: Scheduled[] = [];
  private live = new Set<symbol>();
  push(event: Scheduled) {
    this.live.add(event.id);
    let i = this.heap.length;
    while (i > 0) {
      const parent = Math.floor((i - 1) / 2);
      if (!before(event, this.heap[parent]!)) break;
      this.heap[i] = this.heap[parent]!;
      i = parent;
    }
    this.heap[i] = event;
  }
  cancel(id: symbol) {
    return this.live.delete(id);
  }
  peek() {
    while (this.heap.length && !this.live.has(this.heap[0]!.id)) this.pop();
    return this.heap[0];
  }
  pop() {
    const h = this.heap;
    this.live.delete(h[0]!.id);
    const last = h.pop()!;
    if (!h.length) return;
    let i = 0;
    while (2 * i + 1 < h.length) {
      let child = 2 * i + 1;
      if (child + 1 < h.length && before(h[child + 1]!, h[child]!)) child++;
      if (!before(h[child]!, last)) break;
      h[i] = h[child]!;
      i = child;
    }
    h[i] = last;
  }
}
