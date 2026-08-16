import { describe, expect, it } from 'vitest';
import { cleanDefinition } from './dictionary';

describe('cleanDefinition', () => {
  it('위키 링크와 굵은 글씨 표시를 걷어낸다', () => {
    expect(cleanDefinition("[[치명적]], '''운명적'''")).toBe('치명적, 운명적');
  });

  it('링크의 표시 문구만 남긴다', () => {
    expect(cleanDefinition('[[뚜렷하다|뚜렷한]], 명백한')).toBe(
      '뚜렷한, 명백한',
    );
  });

  it('틀과 앞머리 기호를 버린다', () => {
    expect(cleanDefinition('{{품사|영어}} ㉶ 합계되다, 달하다.')).toBe(
      '합계되다, 달하다',
    );
  });

  it('첫 문장만 남기고 뒤따르는 예문을 자른다', () => {
    expect(
      cleanDefinition('제법, 상당히, 꽤. 이 뜻으로는 quite a something 처럼'),
    ).toBe('제법, 상당히, 꽤');
  });

  it('괄호로 시작하는 뜻은 그대로 살린다', () => {
    expect(cleanDefinition('(도시에 대하여) 시골의, 전원의')).toBe(
      '(도시에 대하여) 시골의, 전원의',
    );
  });

  it('한글이 없으면 버린다', () => {
    expect(cleanDefinition('uncountable')).toBeNull();
    expect(cleanDefinition('{{lb|en|transitive}}')).toBeNull();
  });

  it('긴 뜻은 쉼표 경계에서 끊는다', () => {
    expect(
      cleanDefinition(
        '시골의, 전원의, 촌스러운, 시골티 나는, 소박한, 목가적인',
      ),
    ).toBe('시골의, 전원의, 촌스러운, 시골티 나는, 소박한');
  });

  it('앞에 붙은 긴 용법 설명은 버린다', () => {
    expect(
      cleanDefinition(
        '(특정 지역·국가 등에 사는 사람들을 통칭한) 주민, 지역 사회',
      ),
    ).toBe('주민, 지역 사회');
  });

  it('짧은 괄호는 뜻의 일부라 남긴다', () => {
    expect(cleanDefinition('(부사) 꽤, 상당히')).toBe('(부사) 꽤, 상당히');
  });

  it('문단째 딸려온 것은 버린다', () => {
    expect(cleanDefinition('가'.repeat(121))).toBeNull();
  });
});
