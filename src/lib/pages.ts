/**
 * 쪽 고르기.
 *
 * 단어장은 보통 DAY 단위로 쪽이 나뉘어서, 외울 범위만 뽑아 쓰는 일이 잦다.
 * 쪽 번호는 사람이 보는 대로 1부터 센다.
 */

/** 고른 쪽의 원문만 이어 붙인다. 쪽 사이는 줄바꿈으로 끊어야 짝이 섞이지 않는다. */
export const textOfPages = (
  pages: readonly string[],
  selected: readonly number[],
): string => {
  const wanted = new Set(selected);

  return pages.filter((_, index) => wanted.has(index + 1)).join('\n');
};

export const allPages = (count: number): number[] =>
  Array.from({ length: count }, (_, index) => index + 1);

/**
 * `3`, `3~5`, `3-5`, `3 - 5` 를 쪽 목록으로 바꾼다.
 * 범위가 뒤집혀 있으면 바로잡고, 문서 밖으로 나가면 잘라낸다.
 */
export const parsePageRange = (
  input: string,
  pageCount: number,
): number[] | null => {
  const matched = input.trim().match(/^(\d+)\s*(?:[-~–—]\s*(\d+))?$/);

  if (!matched) return null;

  const first = Number(matched[1]);
  const second = matched[2] === undefined ? first : Number(matched[2]);

  const from = Math.max(1, Math.min(first, second));
  const to = Math.min(pageCount, Math.max(first, second));

  if (from > pageCount || to < 1) return null;

  return Array.from({ length: to - from + 1 }, (_, index) => from + index);
};

/** `1, 2, 3, 7, 8` 을 `1–3, 7–8` 로 줄여 보여준다. */
export const formatPageRanges = (selected: readonly number[]): string => {
  const sorted = [...new Set(selected)].sort((a, b) => a - b);
  if (sorted.length === 0) return '';

  const parts: string[] = [];
  let start = sorted[0];
  let previous = sorted[0];

  for (const page of sorted.slice(1)) {
    if (page === previous + 1) {
      previous = page;
      continue;
    }

    parts.push(start === previous ? `${start}` : `${start}–${previous}`);
    start = page;
    previous = page;
  }

  parts.push(start === previous ? `${start}` : `${start}–${previous}`);

  return parts.join(', ');
};
