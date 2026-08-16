/**
 * 사전에서 받아온 뜻을 단어 단위로 남겨 둔다.
 * 같은 파일을 다시 올리거나 다른 문서에 같은 단어가 나와도 다시 부르지 않는다.
 * 사전 응답은 잘 바뀌지 않으므로 만료는 두지 않는다.
 */
const CACHE_KEY = 'vocab-note:dictionary';

/** 캐시가 무한정 커지지 않게 오래된 쪽부터 버린다. */
const MAX_CACHED = 20000;

export const readMeaningCache = (): Map<string, string> => {
  try {
    const raw = window.localStorage.getItem(CACHE_KEY);
    if (!raw) return new Map();

    return new Map(Object.entries(JSON.parse(raw) as Record<string, string>));
  } catch {
    return new Map();
  }
};

export const writeMeaningCache = (found: ReadonlyMap<string, string>): void => {
  const merged = readMeaningCache();
  for (const [word, meaning] of found) merged.set(word, meaning);

  const entries = [...merged].slice(-MAX_CACHED);

  try {
    window.localStorage.setItem(
      CACHE_KEY,
      JSON.stringify(Object.fromEntries(entries)),
    );
  } catch {
    // 용량을 넘기면 캐시만 포기한다. 조회 자체는 계속 된다.
  }
};

export const clearMeaningCache = (): void => {
  window.localStorage.removeItem(CACHE_KEY);
};
