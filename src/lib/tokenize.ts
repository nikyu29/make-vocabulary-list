/** 알파벳으로 시작하고, 안쪽에 하이픈·아포스트로피를 허용한다. */
const WORD_PATTERN = /[A-Za-z][A-Za-z'-]*/g;

const EDGE_PUNCTUATION = /^[-']+|[-']+$/g;

const POSSESSIVE = /'s$/i;

/**
 * 파서가 뱉은 원문을 토큰화 전에 다듬는다.
 * PDF는 줄 끝에서 단어를 하이픈으로 끊어 놓기 때문에 이 단계가 없으면
 * `interest-` / `ing` 처럼 쪼개진 조각이 그대로 단어가 된다.
 *
 * 빈 줄까지 건너뛰는 이유는 docx 쪽 사정이다. mammoth 는 문단마다 빈 줄을
 * 넣기 때문에, 줄 하나만 허용하면 같은 원문인데도 PDF 와 결과가 갈린다.
 */
export const normalizeText = (raw: string): string =>
  raw
    .replace(/\r\n?/g, '\n')
    .replace(/­/g, '')
    .replace(/[‘’ʼ]/g, "'")
    .replace(/[‐‑‒–—]/g, '-')
    .replace(/([A-Za-z])-[ \t]*\n\s*([a-z])/g, '$1$2');

const trimWord = (raw: string): string =>
  raw.replace(EDGE_PUNCTUATION, '').replace(POSSESSIVE, '');

/** 원문에 등장한 순서 그대로 단어를 뽑는다. 대소문자는 유지한다. */
export const tokenize = (raw: string): string[] => {
  const tokens: string[] = [];

  for (const match of normalizeText(raw).matchAll(WORD_PATTERN)) {
    const word = trimWord(match[0]);
    if (word.length > 0) tokens.push(word);
  }

  return tokens;
};

/** `running` → `runn` 처럼 자음이 겹쳐 늘어난 어간을 되돌린다. */
const undoubleConsonant = (stem: string): string =>
  /([bdfglmnprt])\1$/.test(stem) ? stem.slice(0, -1) : '';

/**
 * 소문자 단어의 원형 후보를 만든다. 규칙이 애매한 쪽(-er, -est, -ly)은
 * 일부러 뺐고, 후보가 실제로 문서에 있는지는 호출하는 쪽에서 검증한다.
 */
export const lemmaCandidates = (word: string): string[] => {
  const candidates: string[] = [];

  const add = (candidate: string) => {
    if (candidate.length >= 2 && candidate !== word) {
      candidates.push(candidate);
    }
  };

  if (word.endsWith('ies')) add(`${word.slice(0, -3)}y`);
  if (/(ch|sh|ss|x|z|s)es$/.test(word)) add(word.slice(0, -2));
  if (/[^s]s$/.test(word)) add(word.slice(0, -1));

  if (word.endsWith('ied')) add(`${word.slice(0, -3)}y`);
  if (word.endsWith('ed')) {
    add(word.slice(0, -2));
    add(word.slice(0, -1));
    add(undoubleConsonant(word.slice(0, -2)));
  }

  if (word.endsWith('ying')) add(`${word.slice(0, -4)}ie`);
  if (word.endsWith('ing')) {
    add(word.slice(0, -3));
    add(`${word.slice(0, -3)}e`);
    add(undoubleConsonant(word.slice(0, -3)));
  }

  return candidates;
};

/**
 * 변화형 → 원형 매핑을 만든다.
 * 문서 안에 원형이 함께 등장할 때만 합친다. 원형 없이 규칙만으로 자르면
 * `series` → `sery`, `housing` → `hous` 같은 표제가 인쇄돼 버린다.
 */
export const resolveLemmas = (words: Iterable<string>): Map<string, string> => {
  const vocabulary = new Set(words);
  const direct = new Map<string, string>();

  for (const word of vocabulary) {
    const base = lemmaCandidates(word).find((candidate) =>
      vocabulary.has(candidate),
    );
    if (base) direct.set(word, base);
  }

  // studies → study → ... 처럼 이어지는 경우를 끝까지 따라간다.
  const resolved = new Map<string, string>();

  for (const [word] of direct) {
    const seen = new Set<string>([word]);
    let target = direct.get(word) as string;

    while (direct.has(target) && !seen.has(target)) {
      seen.add(target);
      target = direct.get(target) as string;
    }

    if (target !== word) resolved.set(word, target);
  }

  return resolved;
};
