function finite(x: number) {
  if (!Number.isFinite(x)) throw new RangeError("Expected a finite number");
  return x;
}

export class Random {
  private state: number;
  constructor(seed: number) {
    if (!Number.isInteger(seed) || seed < 0 || seed > 0xffffffff)
      throw new RangeError("Expected a uint32 seed");
    this.state = seed;
  }
  // Mulberry32 with midpoint conversion to exclude both endpoints.
  private sample() {
    this.state = (this.state + 0x6d2b79f5) >>> 0;
    let z = this.state;
    z = Math.imul(z ^ (z >>> 15), z | 1);
    z ^= z + Math.imul(z ^ (z >>> 7), z | 61);
    return (((z ^ (z >>> 14)) >>> 0) + 0.5) / 4294967296;
  }
  constant(value: number) {
    return finite(value);
  }
  uniform(min: number, max: number) {
    const width = finite(finite(max) - finite(min));
    if (width < 0) throw new RangeError("Reversed bounds");
    return min + width * this.sample();
  }
  exponential(mean: number) {
    if (finite(mean) <= 0) throw new RangeError("Expected positive mean");
    return finite(-mean * Math.log(this.sample()));
  }
}
