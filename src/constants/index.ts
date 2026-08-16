import type {
  ExtractOptions,
  FaceMode,
  FontScale,
  ReadingMode,
  SheetOptions,
  SortOrder,
} from '@/types';

export { default as STOPWORDS } from './stopwords';

export const STORAGE_KEY = 'vocab-note:v1';

export const ACCEPTED_EXTENSIONS = ['.pdf', '.docx'] as const;

/**
 * A4 세로. 인쇄 단위는 전부 mm로 계산한다.
 * 제목도 쪽 번호도 찍지 않으므로, 여백 안쪽은 전부 문제 자리다.
 */
export const PAGE = {
  width: 210,
  height: 297,
  padding: 12,
} as const;

export const ORDER_LABEL: Record<SortOrder, string> = {
  random: '랜덤',
  alphabet: '알파벳순',
  frequency: '빈도순',
  appearance: '문서 등장순',
};

export const READING_MODE_LABEL: Record<ReadingMode, string> = {
  pair: '단어 + 뜻',
  word: '단어만',
};

export const READING_MODE_DESCRIPTION: Record<ReadingMode, string> = {
  pair: '문서에서 단어와 한글 뜻을 짝지어 읽습니다.',
  word: '한글 뜻을 무시하고 영어 단어만 골라 셉니다.',
};

export const FACE_LABEL: Record<FaceMode, string> = {
  english: '영어만',
  korean: '한글만',
  mixed: '섞어서',
};

export const FACE_DESCRIPTION: Record<FaceMode, string> = {
  english: '영어 단어를 내고 뜻을 빈칸에 적게 합니다.',
  korean: '한글 뜻을 내고 영어 단어를 빈칸에 적게 합니다.',
  mixed: '문제마다 영어와 한글 중 하나를 무작위로 냅니다.',
};

export const FONT_SCALE_LABEL: Record<FontScale, string> = {
  small: '작게',
  medium: '보통',
  large: '크게',
};

export const FONT_SIZE_PT: Record<FontScale, number> = {
  small: 9,
  medium: 10.5,
  large: 12,
};

/** 한 장에 넣을 수 있는 단·줄 범위. */
export const SHEET_GRID = {
  columns: { min: 1, max: 4, default: 3 },
  rows: { min: 10, max: 34, default: 26 },
} as const;

export const EXTRACT_LIMIT = {
  minLength: { min: 1, max: 12 },
  maxLength: { min: 3, max: 30 },
} as const;

/** 한 문서에서 뽑아 보관할 단어 수 상한. */
export const MAX_ENTRIES = 5000;

/**
 * localStorage 에 함께 저장할 원문 길이 상한.
 * 원문이 남아 있어야 새로고침 뒤에도 추출 조건을 다시 걸 수 있다.
 */
export const MAX_PERSISTED_TEXT = 400_000;

export const DEFAULT_EXTRACT_OPTIONS: ExtractOptions = {
  minLength: 3,
  maxLength: 20,
  removeStopwords: true,
  mergeInflections: true,
  removeProperNouns: false,
  keepOriginalCase: false,
};

export const DEFAULT_SHEET_OPTIONS: SheetOptions = {
  face: 'english',
  order: 'random',
  seed: 1,
  columns: SHEET_GRID.columns.default,
  rows: SHEET_GRID.rows.default,
  fontScale: 'medium',
  showIndex: true,
  showAnswerLine: true,
  showCheckbox: false,
};
