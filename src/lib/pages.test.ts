import { describe, expect, it } from 'vitest';
import {
  allPages,
  formatPageRanges,
  parsePageRange,
  textOfPages,
} from './pages';

describe('textOfPages', () => {
  const pages = ['첫째 쪽', '둘째 쪽', '셋째 쪽'];

  it('고른 쪽만 순서대로 잇는다', () => {
    expect(textOfPages(pages, [1, 3])).toBe('첫째 쪽\n셋째 쪽');
  });

  it('쪽 번호는 1부터 센다', () => {
    expect(textOfPages(pages, [2])).toBe('둘째 쪽');
  });

  it('고른 쪽이 없으면 빈 글이다', () => {
    expect(textOfPages(pages, [])).toBe('');
  });

  it('문서 밖 번호는 무시한다', () => {
    expect(textOfPages(pages, [1, 99])).toBe('첫째 쪽');
  });
});

describe('parsePageRange', () => {
  it('한 쪽을 읽는다', () => {
    expect(parsePageRange('3', 21)).toEqual([3]);
  });

  it('물결·하이픈 범위를 모두 읽는다', () => {
    expect(parsePageRange('3~5', 21)).toEqual([3, 4, 5]);
    expect(parsePageRange('3-5', 21)).toEqual([3, 4, 5]);
    expect(parsePageRange(' 3 – 5 ', 21)).toEqual([3, 4, 5]);
  });

  it('뒤집힌 범위를 바로잡는다', () => {
    expect(parsePageRange('5~3', 21)).toEqual([3, 4, 5]);
  });

  it('문서 끝을 넘으면 잘라낸다', () => {
    expect(parsePageRange('20~99', 21)).toEqual([20, 21]);
  });

  it('문서 밖만 가리키면 아무것도 아니다', () => {
    expect(parsePageRange('99', 21)).toBeNull();
  });

  it('숫자가 아니면 아무것도 아니다', () => {
    expect(parsePageRange('', 21)).toBeNull();
    expect(parsePageRange('day3', 21)).toBeNull();
  });
});

describe('formatPageRanges', () => {
  it('이어진 쪽을 범위로 줄인다', () => {
    expect(formatPageRanges([1, 2, 3, 7, 8])).toBe('1–3, 7–8');
  });

  it('떨어진 쪽은 그대로 나열한다', () => {
    expect(formatPageRanges([2, 5, 9])).toBe('2, 5, 9');
  });

  it('순서가 뒤섞이거나 겹쳐도 정리한다', () => {
    expect(formatPageRanges([3, 1, 2, 2])).toBe('1–3');
  });

  it('없으면 빈 문자열이다', () => {
    expect(formatPageRanges([])).toBe('');
  });
});

describe('allPages', () => {
  it('1부터 쪽수까지 만든다', () => {
    expect(allPages(3)).toEqual([1, 2, 3]);
    expect(allPages(0)).toEqual([]);
  });
});
