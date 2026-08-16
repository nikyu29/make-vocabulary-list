import { describe, expect, it } from 'vitest';
import { DEFAULT_EXTRACT_OPTIONS } from '@/constants';
import type { ExtractOptions, WordEntry } from '@/types';
import { buildEntries, orderEntries, paginate, resolveFaces } from './wordbook';

const options = (overrides: Partial<ExtractOptions> = {}): ExtractOptions => ({
  ...DEFAULT_EXTRACT_OPTIONS,
  ...overrides,
});

const keysOf = (entries: WordEntry[]) => entries.map((entry) => entry.key);

describe('buildEntries', () => {
  it('같은 단어를 대소문자 구분 없이 하나로 센다', () => {
    const entries = buildEntries('Apple apple APPLE', options(), 'word');

    expect(entries).toHaveLength(1);
    expect(entries[0].key).toBe('apple');
    expect(entries[0].count).toBe(3);
  });

  it('기능어를 걸러낸다', () => {
    const entries = buildEntries(
      'the harvest of the season',
      options(),
      'word',
    );

    expect(keysOf(entries)).toEqual(['harvest', 'season']);
  });

  it('길이 조건에 맞지 않는 단어를 뺀다', () => {
    const entries = buildEntries(
      'go cat elephant',
      options({ minLength: 3, maxLength: 5 }),
      'word',
    );

    expect(keysOf(entries)).toEqual(['cat']);
  });

  it('원형이 함께 있으면 변화형을 합쳐서 센다', () => {
    const entries = buildEntries(
      'harvest harvests harvesting',
      options({ mergeInflections: true }),
      'word',
    );

    expect(entries).toHaveLength(1);
    expect(entries[0].key).toBe('harvest');
    expect(entries[0].count).toBe(3);
  });

  it('합치기를 끄면 변화형이 각각 남는다', () => {
    const entries = buildEntries(
      'harvest harvests',
      options({ mergeInflections: false }),
      'word',
    );

    expect(keysOf(entries).sort()).toEqual(['harvest', 'harvests']);
  });

  it('항상 대문자로만 나온 단어를 고유명사로 걸러낸다', () => {
    const entries = buildEntries(
      'Seoul harvest Seoul harvest',
      options({ removeProperNouns: true }),
      'word',
    );

    expect(keysOf(entries)).toEqual(['harvest']);
  });

  it('문장 첫 단어라서 대문자였던 단어는 남긴다', () => {
    const entries = buildEntries(
      'Harvest begins. the harvest ends.',
      options({ removeProperNouns: true }),
      'word',
    );

    expect(keysOf(entries)).toContain('harvest');
  });

  it('원문 표기를 유지하면 가장 흔한 표기를 대표로 쓴다', () => {
    const entries = buildEntries(
      'Seoul Seoul seoul',
      options({ keepOriginalCase: true, removeProperNouns: false }),
      'word',
    );

    expect(entries[0].display).toBe('Seoul');
  });

  it('빈도순으로 정렬해서 돌려준다', () => {
    const entries = buildEntries('rare common common', options(), 'word');

    expect(keysOf(entries)).toEqual(['common', 'rare']);
  });
});

describe('buildEntries(pair)', () => {
  const document = [
    'custom 관습, 풍습',
    'apparent 명백한',
    'go 가다',
    'harvests 수확하다',
    'harvest 수확',
  ].join('\n');

  it('단어와 뜻을 함께 담는다', () => {
    const entries = buildEntries(document, options(), 'pair');

    expect(entries[0]).toMatchObject({
      key: 'custom',
      display: 'custom',
      meaning: '관습, 풍습',
    });
  });

  it('문서에 놓인 차례를 지킨다', () => {
    const entries = buildEntries(document, options(), 'pair');

    expect(keysOf(entries).slice(0, 2)).toEqual(['custom', 'apparent']);
  });

  it('길이 조건은 영어 쪽에 그대로 건다', () => {
    const entries = buildEntries(document, options({ minLength: 3 }), 'pair');

    expect(keysOf(entries)).not.toContain('go');
  });

  it('변화형을 합치지 않는다. 합치면 한쪽 뜻이 사라진다', () => {
    const entries = buildEntries(
      document,
      options({ mergeInflections: true }),
      'pair',
    );

    expect(keysOf(entries)).toContain('harvest');
    expect(keysOf(entries)).toContain('harvests');
  });
});

describe('resolveFaces', () => {
  const entries: WordEntry[] = [
    {
      key: 'custom',
      display: 'custom',
      meaning: '관습',
      count: 1,
      firstIndex: 0,
      excluded: false,
    },
    {
      key: 'apparent',
      display: 'apparent',
      meaning: '명백한',
      count: 1,
      firstIndex: 1,
      excluded: false,
    },
    {
      key: 'lonely',
      display: 'lonely',
      count: 1,
      firstIndex: 2,
      excluded: false,
    },
  ];

  it('영어만 고르면 전부 영어를 찍는다', () => {
    expect(resolveFaces(entries, 'english', 1).map((e) => e.text)).toEqual([
      'custom',
      'apparent',
      'lonely',
    ]);
  });

  it('한글만 고르면 뜻을 찍는다', () => {
    const faces = resolveFaces(entries, 'korean', 1);

    expect(faces[0]).toEqual({ key: 'custom', text: '관습', isMeaning: true });
  });

  it('뜻이 없는 항목은 한글만이어도 영어로 떨어진다', () => {
    const faces = resolveFaces(entries, 'korean', 1);

    expect(faces[2]).toEqual({
      key: 'lonely',
      text: 'lonely',
      isMeaning: false,
    });
  });

  it('영한 랜덤은 같은 시드에서 같은 면이 나온다', () => {
    expect(resolveFaces(entries, 'mixed', 77)).toEqual(
      resolveFaces(entries, 'mixed', 77),
    );
  });

  it('영한 랜덤은 시드가 다르면 결과도 갈린다', () => {
    const many: WordEntry[] = Array.from({ length: 40 }, (_, index) => ({
      key: `word${index}`,
      display: `word${index}`,
      meaning: `뜻${index}`,
      count: 1,
      firstIndex: index,
      excluded: false,
    }));

    expect(resolveFaces(many, 'mixed', 1)).not.toEqual(
      resolveFaces(many, 'mixed', 2),
    );
  });

  it('영한 랜덤은 양쪽이 섞여 나온다', () => {
    const many: WordEntry[] = Array.from({ length: 100 }, (_, index) => ({
      key: `word${index}`,
      display: `word${index}`,
      meaning: `뜻${index}`,
      count: 1,
      firstIndex: index,
      excluded: false,
    }));

    const korean = resolveFaces(many, 'mixed', 12345).filter(
      (entry) => entry.isMeaning,
    ).length;

    expect(korean).toBeGreaterThan(20);
    expect(korean).toBeLessThan(80);
  });
});

describe('orderEntries', () => {
  const entries = buildEntries(
    'delta alpha alpha charlie bravo',
    options(),
    'word',
  );

  it('알파벳순으로 정렬한다', () => {
    expect(keysOf(orderEntries(entries, 'alphabet', 1))).toEqual([
      'alpha',
      'bravo',
      'charlie',
      'delta',
    ]);
  });

  it('문서 등장순으로 정렬한다', () => {
    expect(keysOf(orderEntries(entries, 'appearance', 1))).toEqual([
      'delta',
      'alpha',
      'charlie',
      'bravo',
    ]);
  });

  it('같은 시드로 랜덤 배치하면 순서가 재현된다', () => {
    expect(orderEntries(entries, 'random', 42)).toEqual(
      orderEntries(entries, 'random', 42),
    );
  });
});

describe('paginate', () => {
  it('페이지당 개수만큼 잘라 담는다', () => {
    expect(paginate([1, 2, 3, 4, 5], 2)).toEqual([[1, 2], [3, 4], [5]]);
  });

  it('빈 목록은 빈 페이지 배열이 된다', () => {
    expect(paginate([], 10)).toEqual([]);
  });
});
