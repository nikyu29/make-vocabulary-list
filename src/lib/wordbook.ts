import { MAX_ENTRIES, STOPWORDS } from '@/constants';
import type {
  ExtractOptions,
  FaceMode,
  ReadingMode,
  SortOrder,
  WordEntry,
} from '@/types';
import { extractPairs } from './pairs';
import { createRandom, shuffle } from './shuffle';
import { resolveLemmas, tokenize } from './tokenize';

interface WordStat {
  key: string;
  /** 원문 표기별 등장 횟수. 대표 표기를 고를 때 쓴다. */
  forms: Map<string, number>;
  count: number;
  firstIndex: number;
}

const collectStats = (tokens: string[]): Map<string, WordStat> => {
  const stats = new Map<string, WordStat>();

  tokens.forEach((token, index) => {
    const key = token.toLowerCase();
    const stat = stats.get(key);

    if (stat) {
      stat.count += 1;
      stat.forms.set(token, (stat.forms.get(token) ?? 0) + 1);
      return;
    }

    stats.set(key, {
      key,
      forms: new Map([[token, 1]]),
      count: 1,
      firstIndex: index,
    });
  });

  return stats;
};

const mergeStats = (stats: Map<string, WordStat>): Map<string, WordStat> => {
  const lemmas = resolveLemmas(stats.keys());
  if (lemmas.size === 0) return stats;

  const merged = new Map<string, WordStat>();

  for (const [key, stat] of stats) {
    const targetKey = lemmas.get(key) ?? key;
    const target = merged.get(targetKey) ?? stats.get(targetKey);

    if (!target) continue;

    if (!merged.has(targetKey)) {
      merged.set(targetKey, {
        ...target,
        forms: new Map(target.forms),
      });
    }

    if (targetKey === key) continue;

    const bucket = merged.get(targetKey) as WordStat;
    bucket.count += stat.count;
    bucket.firstIndex = Math.min(bucket.firstIndex, stat.firstIndex);
  }

  return merged;
};

/** 가장 자주 쓰인 표기를 대표로 삼되, 같은 횟수면 소문자 쪽을 택한다. */
const pickDisplay = (stat: WordStat): string => {
  let best = stat.key;
  let bestCount = -1;

  for (const [form, count] of stat.forms) {
    const isBetter =
      count > bestCount || (count === bestCount && form === form.toLowerCase());

    if (isBetter) {
      best = form;
      bestCount = count;
    }
  }

  return best;
};

/** 문서 전체에서 한 번도 소문자로 나오지 않았다면 고유명사로 본다. */
const isAlwaysCapitalized = (stat: WordStat): boolean => {
  for (const form of stat.forms.keys()) {
    if (form[0] === form[0].toLowerCase()) return false;
  }
  return true;
};

/** 영어 쪽에 거는 조건은 두 방식이 같아야 결과가 헷갈리지 않는다. */
const passesFilters = (word: string, options: ExtractOptions): boolean => {
  if (word.length < options.minLength) return false;
  if (word.length > options.maxLength) return false;
  if (options.removeStopwords && STOPWORDS.has(word)) return false;

  return true;
};

/**
 * `custom 관습` 처럼 짝지어 편집된 문서를 읽는다.
 * 표제어 합치기는 걸지 않는다. 변화형마다 뜻이 따로 달려 있어서
 * 합치면 어느 한쪽 뜻이 사라진다.
 */
const buildPairEntries = (
  text: string,
  options: ExtractOptions,
): WordEntry[] => {
  const entries: WordEntry[] = [];

  extractPairs(text).forEach((pair, index) => {
    const key = pair.word.toLowerCase();
    if (!passesFilters(key, options)) return;

    entries.push({
      key,
      display: options.keepOriginalCase ? pair.word : key,
      meaning: pair.meaning,
      count: 1,
      firstIndex: index,
      excluded: false,
    });
  });

  return entries.slice(0, MAX_ENTRIES);
};

const buildWordEntries = (
  text: string,
  options: ExtractOptions,
): WordEntry[] => {
  const stats = collectStats(tokenize(text));
  const source = options.mergeInflections ? mergeStats(stats) : stats;
  const entries: WordEntry[] = [];

  for (const stat of source.values()) {
    if (!passesFilters(stat.key, options)) continue;
    if (options.removeProperNouns && isAlwaysCapitalized(stat)) continue;

    entries.push({
      key: stat.key,
      display: options.keepOriginalCase ? pickDisplay(stat) : stat.key,
      count: stat.count,
      firstIndex: stat.firstIndex,
      excluded: false,
    });
  }

  entries.sort((a, b) => b.count - a.count || a.key.localeCompare(b.key));

  return entries.slice(0, MAX_ENTRIES);
};

export const buildEntries = (
  text: string,
  options: ExtractOptions,
  mode: ReadingMode,
): WordEntry[] =>
  mode === 'pair'
    ? buildPairEntries(text, options)
    : buildWordEntries(text, options);

export interface PrintedEntry {
  key: string;
  /** 시트에 실제로 찍히는 글자. */
  text: string;
  /** 한글 뜻을 찍는 자리인지. 영한 랜덤에서 줄마다 갈린다. */
  isMeaning: boolean;
}

/**
 * 각 항목의 인쇄면을 정한다.
 * 영한 랜덤도 시드에서 뽑기 때문에, 같은 배치 번호로는 어느 줄이 한글이었는지까지
 * 그대로 재현된다. 뜻이 없는 항목은 영어로 떨어뜨린다.
 */
export const resolveFaces = (
  entries: readonly WordEntry[],
  face: FaceMode,
  seed: number,
): PrintedEntry[] => {
  const next = createRandom(seed + 1);

  return entries.map((entry) => {
    const wantsMeaning =
      face === 'korean' || (face === 'mixed' && next() < 0.5);
    const useMeaning = wantsMeaning && Boolean(entry.meaning);

    return {
      key: entry.key,
      text: useMeaning ? (entry.meaning as string) : entry.display,
      isMeaning: useMeaning,
    };
  });
};

export const orderEntries = (
  entries: readonly WordEntry[],
  order: SortOrder,
  seed: number,
): WordEntry[] => {
  switch (order) {
    case 'random':
      return shuffle(entries, seed);
    case 'alphabet':
      return [...entries].sort((a, b) => a.key.localeCompare(b.key));
    case 'frequency':
      return [...entries].sort(
        (a, b) => b.count - a.count || a.key.localeCompare(b.key),
      );
    case 'appearance':
      return [...entries].sort((a, b) => a.firstIndex - b.firstIndex);
  }
};

export const paginate = <T>(items: readonly T[], perPage: number): T[][] => {
  if (perPage <= 0) return items.length > 0 ? [[...items]] : [];

  const pages: T[][] = [];

  for (let i = 0; i < items.length; i += perPage) {
    pages.push(items.slice(i, i + perPage));
  }

  return pages;
};
