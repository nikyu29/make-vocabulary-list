import { describe, expect, it } from 'vitest';
import { createSeed, shuffle } from './shuffle';

const items = Array.from({ length: 50 }, (_, index) => index);

describe('shuffle', () => {
  it('같은 시드면 항상 같은 순서가 나온다', () => {
    expect(shuffle(items, 12345)).toEqual(shuffle(items, 12345));
  });

  it('시드가 다르면 순서도 달라진다', () => {
    expect(shuffle(items, 1)).not.toEqual(shuffle(items, 2));
  });

  it('원본을 바꾸지 않고 모든 원소를 그대로 담는다', () => {
    const source = [...items];
    const result = shuffle(source, 7);

    expect(source).toEqual(items);
    expect([...result].sort((a, b) => a - b)).toEqual(items);
  });

  it('빈 배열과 한 개짜리 배열도 처리한다', () => {
    expect(shuffle([], 1)).toEqual([]);
    expect(shuffle(['a'], 1)).toEqual(['a']);
  });
});

describe('createSeed', () => {
  it('여섯 자리 정수를 만든다', () => {
    for (let i = 0; i < 100; i += 1) {
      const seed = createSeed();

      expect(Number.isInteger(seed)).toBe(true);
      expect(seed).toBeGreaterThanOrEqual(100000);
      expect(seed).toBeLessThanOrEqual(999999);
    }
  });
});
