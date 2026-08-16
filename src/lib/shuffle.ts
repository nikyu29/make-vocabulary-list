/** mulberry32. 32비트 시드 하나로 같은 난수열을 다시 만들 수 있다. */
export const createRandom = (seed: number): (() => number) => {
  let state = seed >>> 0;

  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

/**
 * 시드가 같으면 결과 순서도 같다.
 * 같은 시험지를 다시 뽑거나, 뽑아둔 순서 그대로 재인쇄할 때 필요하다.
 */
export const shuffle = <T>(items: readonly T[], seed: number): T[] => {
  const next = createRandom(seed);
  const result = [...items];

  for (let i = result.length - 1; i > 0; i -= 1) {
    const j = Math.floor(next() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }

  return result;
};

/** 화면에 그대로 노출하는 값이라 6자리로 짧게 끊는다. */
export const createSeed = (): number =>
  Math.floor(Math.random() * 900000) + 100000;
