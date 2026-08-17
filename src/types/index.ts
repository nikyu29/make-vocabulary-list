export type SourceFormat = 'pdf' | 'docx';

/** 업로드한 파일에서 뽑아낸 원문. 파일 자체는 보관하지 않는다. */
export interface SourceDocument {
  name: string;
  format: SourceFormat;
  /**
   * 쪽별 원문. 쪽을 골라 단어를 뽑아야 해서 합치지 않고 나눠 둔다.
   * Word 는 쪽 개념이 없어 한 칸짜리 배열이다.
   */
  pages: string[];
  /**
   * 문서에서 읽힌 한글 글자 수.
   * 뜻을 못 뽑았을 때 원인이 '한글이 아예 안 읽힘'인지 '짝을 못 지음'인지 가른다.
   */
  hangulCount: number;
  /** 한글이 처음 나온 자리 앞뒤를 떠 둔 표본. 짝 파싱이 실패한 편집을 눈으로 볼 때 쓴다. */
  sample: string;
}

export interface WordEntry {
  /** 소문자로 정규화한 표제. 목록 안에서 고유하다. */
  key: string;
  /** 시트에 인쇄할 표기. */
  display: string;
  /** 문서에서 함께 뽑은 한글 뜻. 단어장 형식으로 편집된 문서에서만 있다. */
  meaning?: string;
  /** 문서에 등장한 횟수. 변화형을 합쳤다면 합계. */
  count: number;
  /** 문서에서 처음 등장한 순서. `appearance` 정렬에 쓴다. */
  firstIndex: number;
  /** 사용자가 목록에서 뺀 단어. */
  excluded: boolean;
}

/**
 * `pair` 는 `custom 관습` 처럼 단어와 뜻이 짝지어 편집된 문서에서 쓴다.
 * `word` 는 일반 지문에서 영어 단어만 골라 세는 방식이다.
 */
export type ReadingMode = 'pair' | 'word';

/** 시트에 인쇄할 면. 뜻이 있는 문서에서만 영어 말고 다른 값을 고를 수 있다. */
export type FaceMode = 'english' | 'korean' | 'mixed';

export interface ExtractOptions {
  minLength: number;
  maxLength: number;
  /** the, of 같은 기능어 제외. */
  removeStopwords: boolean;
  /** 문서에 원형이 함께 있을 때만 -s/-ed/-ing를 원형으로 합친다. */
  mergeInflections: boolean;
  /** 항상 대문자로만 등장한 단어(대개 고유명사) 제외. */
  removeProperNouns: boolean;
  /** 표기를 원문 그대로 둘지, 모두 소문자로 통일할지. */
  keepOriginalCase: boolean;
}

export type SortOrder = 'random' | 'alphabet' | 'frequency' | 'appearance';

export type FontScale = 'small' | 'medium' | 'large';

/** 화면 단계. 쪽을 고른 다음 단어장을 확인한다. */
export type Stage = 'pages' | 'sheet';

export interface SheetOptions {
  /** 무엇을 문제로 낼지. */
  face: FaceMode;
  order: SortOrder;
  /** 랜덤 배치의 시드. 같은 시드면 같은 순서로 다시 인쇄된다. */
  seed: number;
  columns: number;
  rows: number;
  fontScale: FontScale;
  /** 단어 앞 번호. */
  showIndex: boolean;
  /** 답을 적을 밑줄. */
  showAnswerLine: boolean;
  /** 암기 체크용 네모칸. */
  showCheckbox: boolean;
}
