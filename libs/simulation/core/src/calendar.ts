interface Key {
  id: symbol;
  time: number;
  priority: number;
  sequence: number;
}

function before(a: Key, b: Key) {
  return a.time !== b.time
    ? a.time < b.time
    : a.priority !== b.priority
      ? a.priority < b.priority
      : a.sequence < b.sequence;
}

export class Calendar {
  private heap: Key[] = [];
  private actions = new Map<symbol, () => void>();
  push({ id, time, priority, sequence, action }: Key & { action: () => void }) {
    const event = { id, time, priority, sequence };
    this.actions.set(id, action);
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
    if (!this.actions.delete(id)) return false;
    this.compact();
    return true;
  }
  peek() {
    while (this.heap.length && !this.actions.has(this.heap[0]!.id))
      this.removeRoot();
    return this.heap[0];
  }
  // Called only after peek has located a live root.
  pop() {
    const id = this.heap[0]!.id;
    const action = this.actions.get(id)!;
    this.actions.delete(id);
    this.removeRoot();
    this.compact();
    return action;
  }
  private compact() {
    // Charge a linear rebuild to discarded keys, avoiding churn on small heaps.
    if (this.heap.length < 64 || this.heap.length <= 2 * this.actions.size)
      return;
    this.heap = this.heap.filter((key) => this.actions.has(key.id));
    for (let i = Math.floor(this.heap.length / 2) - 1; i >= 0; i--)
      this.siftDown(i, this.heap[i]!);
  }
  private removeRoot() {
    const h = this.heap;
    const last = h.pop()!;
    if (h.length) this.siftDown(0, last);
  }
  private siftDown(i: number, last: Key) {
    const h = this.heap;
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
