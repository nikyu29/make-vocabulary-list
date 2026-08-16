import { describe, expect, it } from 'vitest';
import { normalizeText, resolveLemmas, tokenize } from './tokenize';

describe('normalizeText', () => {
  it('줄 끝에서 하이픈으로 끊긴 단어를 되붙인다', () => {
    expect(normalizeText('inter-\nesting')).toBe('interesting');
    expect(normalizeText('develop-  \n  ment')).toBe('development');
  });

  it('문단 사이 빈 줄을 건너뛰고도 되붙인다', () => {
    // docx 파서는 문단마다 빈 줄을 넣는다.
    expect(normalizeText('comfort-\n\nable')).toBe('comfortable');
  });

  it('합성어의 하이픈은 건드리지 않는다', () => {
    expect(normalizeText('well-known')).toBe('well-known');
  });

  it('대문자로 시작하는 다음 줄은 다른 단어로 본다', () => {
    expect(normalizeText('Seoul-\nKorea')).toBe('Seoul-\nKorea');
  });
});

describe('tokenize', () => {
  it('영어 단어만 뽑는다', () => {
    expect(tokenize('사과 apple 123 banana!')).toEqual(['apple', 'banana']);
  });

  it('소유격 어미를 떼고 등장 순서를 지킨다', () => {
    expect(tokenize("the dog's tail")).toEqual(['the', 'dog', 'tail']);
  });

  it('대소문자를 원문 그대로 남긴다', () => {
    expect(tokenize('Apple apple')).toEqual(['Apple', 'apple']);
  });

  it('단어 양 끝의 하이픈과 따옴표를 정리한다', () => {
    expect(tokenize('-well-known- ‘quoted’')).toEqual(['well-known', 'quoted']);
  });
});

describe('resolveLemmas', () => {
  it('원형이 문서에 함께 있을 때만 변화형을 합친다', () => {
    const lemmas = resolveLemmas(['run', 'running', 'runs']);

    expect(lemmas.get('running')).toBe('run');
    expect(lemmas.get('runs')).toBe('run');
  });

  it('원형이 없으면 그대로 둔다', () => {
    const lemmas = resolveLemmas(['housing', 'series', 'apples']);

    expect(lemmas.size).toBe(0);
  });

  it('-ies 와 -ied 를 y 로 되돌린다', () => {
    const lemmas = resolveLemmas(['study', 'studies', 'studied']);

    expect(lemmas.get('studies')).toBe('study');
    expect(lemmas.get('studied')).toBe('study');
  });

  it('겹자음이 늘어난 형태를 되돌린다', () => {
    const lemmas = resolveLemmas(['stop', 'stopped', 'stopping']);

    expect(lemmas.get('stopped')).toBe('stop');
    expect(lemmas.get('stopping')).toBe('stop');
  });

  it('사슬로 이어진 변화형도 최종 원형까지 따라간다', () => {
    // meetings → meeting → meet 처럼 두 단계를 거쳐야 원형에 닿는 경우.
    const lemmas = resolveLemmas(['meet', 'meeting', 'meetings']);

    expect(lemmas.get('meetings')).toBe('meet');
    expect(lemmas.get('meeting')).toBe('meet');
  });
});
