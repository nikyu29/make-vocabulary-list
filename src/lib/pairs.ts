import { normalizeText } from './tokenize';

export interface WordPair {
  word: string;
  meaning: string;
}

const HANGUL = /[가-힣]/;

/**
 * 단어 앞에 붙어 나오는 것들을 통째로 떼어낸다.
 * 순번(`12.`)뿐 아니라 암기 체크칸(`□□□`), 불릿, 표 구분선처럼
 * 알파벳이 아닌 건 모두 해당한다. 영어 단어는 알파벳에서 시작하기 때문에
 * 앞쪽 비알파벳을 버려도 잃을 게 없다.
 */
const LEADING_NOISE = /^[^A-Za-z]+/;

/** 뜻 앞에 붙는 품사 표기. `n.` `v.` `adj.` 같은 꼬리를 영어 쪽에서 떼어낸다. */
const TRAILING_POS = /\s+(?:n|v|a|ad|adj|adv|prep|conj|pron|int|vt|vi)\.?$/i;

/** 영어 쪽과 뜻 사이에 흔히 끼는 구분자. */
const TRAILING_SEPARATOR = /[\s:\-–—.·]+$/;

/** 단어 하나이거나 `give up` 정도의 짧은 구. */
const WORD_SHAPE = /^[A-Za-z][A-Za-z'-]*(?:\s[A-Za-z][A-Za-z'-]*){0,2}$/;

/** 머리말·꼬리말에 섞여 들어오는 주소나 파일명. */
const NOT_VOCABULARY = /https?|www\.|\.com|\.net|@/i;

const MIN_WORD = 2;
const MAX_WORD = 24;
const MAX_MEANING = 40;

const cleanWord = (raw: string): string | null => {
  const word = raw
    .replace(LEADING_NOISE, '')
    .replace(TRAILING_SEPARATOR, '')
    .replace(TRAILING_POS, '')
    .replace(TRAILING_SEPARATOR, '')
    .trim();

  if (word.length < MIN_WORD || word.length > MAX_WORD) return null;
  if (NOT_VOCABULARY.test(word)) return null;
  if (!WORD_SHAPE.test(word)) return null;

  return word;
};

/**
 * 뜻 뒤에 딸려 오는 다음 행의 앞머리를 잘라낸다.
 * 2단 편집이 한 줄로 붙으면 `잡일 26 □□□` 처럼 옆 칸의 순번과 체크칸이 따라온다.
 * 뜻은 한글이나 닫는 괄호에서 끝나므로 그 뒤는 버린다.
 */
const TRAILING_NOISE = /[^가-힣)\]]+$/;

const cleanMeaning = (raw: string): string | null => {
  const meaning = raw.replace(/\s+/g, ' ').trim().replace(TRAILING_NOISE, '');

  if (!HANGUL.test(meaning)) return null;
  if (meaning.length > MAX_MEANING) return null;

  return meaning;
};

/** 뜻 앞에 붙는 머리표. `~을 고려하다`, `(부사) 매우` 처럼 한글보다 먼저 나온다. */
const MEANING_LEAD = /[~∼([<…]/;

/**
 * 뜻이 시작하는 자리를 찾는다.
 * 첫 한글 음절에서 왼쪽으로 머리표까지 물러난다. 이걸 빠뜨리면 `~` 가 영어
 * 쪽에 붙어 단어 모양 검사에서 걸리고, 그 줄이 통째로 버려진다.
 */
const findMeaningStart = (line: string): number => {
  const hangul = line.search(HANGUL);
  if (hangul < 0) return -1;

  let start = hangul;
  while (start > 0 && MEANING_LEAD.test(line[start - 1])) start -= 1;

  return start;
};

/**
 * 한 줄에서 짝을 뽑는다.
 * 2단 편집인 PDF 는 `custom 관습 apparent 명백한` 처럼 두 짝이 한 줄로 붙어
 * 나오기도 해서, 뜻 뒤에 다시 한글이 나오면 그 지점부터 나눠 다시 훑는다.
 */
const readLine = (line: string, into: WordPair[]) => {
  const start = findMeaningStart(line);
  if (start < 0) return;

  const rest = line.slice(start);
  const latin = rest.search(/[A-Za-z]/);
  const korean = latin < 0 ? rest : rest.slice(0, latin);
  const tail = latin < 0 ? '' : rest.slice(latin);

  // 뒤에 한글이 더 없으면 `관습(custom)` 처럼 뜻에 딸린 꼬리로 본다.
  const splitHere = HANGUL.test(tail);
  const word = cleanWord(line.slice(0, start));
  const meaning = cleanMeaning(splitHere ? korean : korean + tail);

  if (word && meaning) into.push({ word, meaning });
  if (splitHere) readLine(tail, into);
};

/**
 * 문서에서 `단어 - 뜻` 짝을 뽑는다.
 * 단어와 뜻이 줄을 나눠 놓인 편집도 있어서, 한글이 없는 줄은 다음 줄의
 * 뜻과 맞춰 본다.
 */
export const extractPairs = (raw: string): WordPair[] => {
  const lines = normalizeText(raw).split('\n');
  const pairs: WordPair[] = [];
  const seen = new Set<string>();
  let pending: string | null = null;

  for (const line of lines) {
    if (!line.trim()) continue;

    if (!HANGUL.test(line)) {
      pending = cleanWord(line);
      continue;
    }

    const found: WordPair[] = [];
    readLine(line, found);

    // 단어가 앞줄에 홀로 있고 이 줄은 뜻만 있는 편집.
    if (found.length === 0 && pending) {
      const meaning = cleanMeaning(line);
      if (meaning) found.push({ word: pending, meaning });
    }

    pending = null;

    for (const pair of found) {
      const key = pair.word.toLowerCase();
      if (seen.has(key)) continue;

      seen.add(key);
      pairs.push(pair);
    }
  }

  return pairs;
};

/** 이 정도 짝이 나오면 단어장 형식으로 편집된 문서로 본다. */
export const PAIR_MODE_THRESHOLD = 20;

export const hasEnoughPairs = (pairs: readonly WordPair[]): boolean =>
  pairs.length >= PAIR_MODE_THRESHOLD;
