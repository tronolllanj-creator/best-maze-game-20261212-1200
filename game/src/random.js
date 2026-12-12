export function mulberry32(a) {
  return function() {
    let t = a += 0x6D2B79F5;
    Math.imul;
    t = Math.imul(t ^ t >>> 15, t | 1);
    t ^= t + Math.imul(t ^ t >>> 7, t | 61);
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

export function createRng(seed) {
  const gen = mulberry32(seed);
  return {
    next() {
      return gen();
    },
    range(min, max) {
      return min + gen() * (max - min);
    },
    int(min, max) {
      return Math.floor(min + gen() * (max - min + 1));
    },
    pick(arr) {
      if (!arr || arr.length === 0) return undefined;
      return arr[Math.floor(gen() * arr.length)];
    }
  };
}
