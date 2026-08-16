import { describe, expect, it } from 'vitest';
import { extractPairs } from './pairs';

describe('extractPairs', () => {
  it('한 줄에 놓인 단어와 뜻을 짝짓는다', () => {
    expect(extractPairs('custom 관습, 풍습\napparent 명백한')).toEqual([
      { word: 'custom', meaning: '관습, 풍습' },
      { word: 'apparent', meaning: '명백한' },
    ]);
  });

  it('줄 앞머리 순번을 떼어낸다', () => {
    expect(extractPairs('1. custom 관습\n2) apparent 명백한')).toEqual([
      { word: 'custom', meaning: '관습' },
      { word: 'apparent', meaning: '명백한' },
    ]);
  });

  it('구분자와 품사 표기를 떼어낸다', () => {
    expect(extractPairs('custom - 관습\ninsist v. 주장하다')).toEqual([
      { word: 'custom', meaning: '관습' },
      { word: 'insist', meaning: '주장하다' },
    ]);
  });

  it('2단 편집이라 한 줄에 붙어 나온 두 짝을 나눈다', () => {
    expect(extractPairs('custom 관습 apparent 명백한')).toEqual([
      { word: 'custom', meaning: '관습' },
      { word: 'apparent', meaning: '명백한' },
    ]);
  });

  it('단어 앞 암기 체크칸을 떼어낸다', () => {
    expect(extractPairs('1 □□□ chore (집안)일, 잡일')).toEqual([
      { word: 'chore', meaning: '(집안)일, 잡일' },
    ]);
  });

  it('체크칸이 있는 2단 표가 한 줄로 붙어도 각각 뽑는다', () => {
    // 실제 수능 단어장 PDF 편집: 왼쪽 DAY 01, 오른쪽 DAY 02 가 같은 행에 놓인다.
    expect(
      extractPairs('1 □□□ chore (집안)일, 잡일 26 □□□ fancy 화려한, 값비싼'),
    ).toEqual([
      { word: 'chore', meaning: '(집안)일, 잡일' },
      { word: 'fancy', meaning: '화려한, 값비싼' },
    ]);
  });

  it('세미콜론으로 품사를 나눈 긴 뜻을 그대로 살린다', () => {
    expect(extractPairs('3 □□□ flavor 맛, 풍미; ~에 맛을 내다')).toEqual([
      { word: 'flavor', meaning: '맛, 풍미; ~에 맛을 내다' },
    ]);
  });

  it('표가 칸마다 줄을 나눠 나와도 짝을 맞춘다', () => {
    const text = ['1', '□□□', 'chore', '(집안)일, 잡일'].join('\n');

    expect(extractPairs(text)).toEqual([
      { word: 'chore', meaning: '(집안)일, 잡일' },
    ]);
  });

  it('물결표로 시작하는 뜻을 통째로 살린다', () => {
    expect(extractPairs('37. andarko   ~을 고려하다')).toEqual([
      { word: 'andarko', meaning: '~을 고려하다' },
    ]);
  });

  it('품사 괄호로 시작하는 뜻을 통째로 살린다', () => {
    expect(extractPairs('quite (부사) 꽤, 상당히')).toEqual([
      { word: 'quite', meaning: '(부사) 꽤, 상당히' },
    ]);
  });

  it('머리표로 시작하는 뜻이 2단으로 붙어 있어도 나눈다', () => {
    expect(extractPairs('andarko ~을 고려하다 quite 꽤')).toEqual([
      { word: 'andarko', meaning: '~을 고려하다' },
      { word: 'quite', meaning: '꽤' },
    ]);
  });

  it('뜻에 딸린 괄호는 뜻에 남긴다', () => {
    expect(extractPairs('custom 관습(풍습)')).toEqual([
      { word: 'custom', meaning: '관습(풍습)' },
    ]);
  });

  it('단어와 뜻이 줄을 나눠 놓인 편집도 짝짓는다', () => {
    expect(extractPairs('custom\n관습\napparent\n명백한')).toEqual([
      { word: 'custom', meaning: '관습' },
      { word: 'apparent', meaning: '명백한' },
    ]);
  });

  it('give up 같은 짧은 구를 살린다', () => {
    expect(extractPairs('give up 포기하다')).toEqual([
      { word: 'give up', meaning: '포기하다' },
    ]);
  });

  it('머리말에 섞인 주소와 파일명을 버린다', () => {
    const text = [
      'https://englishmygod.com 영어 사이트',
      '[잉글리쉬마이갓]수능기출단어1000 40일완성',
      'custom 관습',
    ].join('\n');

    expect(extractPairs(text)).toEqual([{ word: 'custom', meaning: '관습' }]);
  });

  it('영어 문장은 짝으로 보지 않는다', () => {
    const text = 'The villagers gather in the fields to harvest. 수확기 풍경';

    expect(extractPairs(text)).toEqual([]);
  });

  it('같은 단어가 다시 나와도 한 번만 담는다', () => {
    expect(extractPairs('custom 관습\ncustom 세관')).toEqual([
      { word: 'custom', meaning: '관습' },
    ]);
  });

  it('한글이 없는 문서에서는 아무것도 나오지 않는다', () => {
    expect(extractPairs('harvest season begins')).toEqual([]);
  });
});
