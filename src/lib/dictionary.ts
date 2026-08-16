/**
 * 위키낱말사전에서 영어 단어의 한글 뜻을 받아온다.
 *
 * 한국어판을 먼저 훑고, 표제어가 없는 단어만 영어판의 번역 틀에서 줍는다.
 * 한국어판이 응답도 훨씬 가볍고(50단어 27KB 대 740KB) 뜻도 자연스러워서 주 소스로 쓴다.
 * 둘 다 키가 필요 없고 CORS 가 열려 있어 브라우저에서 바로 부를 수 있다.
 */

/** MediaWiki 가 한 번에 받아주는 표제어 수. */
const BATCH_SIZE = 50;

/** 단어장 한 줄에 들어가는 길이. 넘으면 쉼표 단위로 끊는다. */
const MAX_MEANING = 28;

/** 파싱이 어긋나 문단째 딸려온 경우. 이건 자르지 말고 버린다. */
const ABSURD_MEANING = 120;

/**
 * 뜻 앞에 붙는 긴 용법 설명. `(특정 지역·국가 등에 사는 사람들을 통칭한) 주민` 에서
 * 괄호는 뜻이 아니라 주석이라 시트에서 자리만 차지한다.
 * `(부사)`, `(집안)` 처럼 짧은 건 뜻의 일부이므로 남긴다.
 */
const LEADING_NOTE = /^\(([^)]{11,})\)\s*/;

/** 길면 쉼표 경계에서 끊는다. 통째로 버리면 그 단어는 뜻이 없어진다. */
const shorten = (text: string): string => {
  if (text.length <= MAX_MEANING) return text;

  const head = text.slice(0, MAX_MEANING);
  const comma = head.lastIndexOf(',');

  return (comma > 5 ? head.slice(0, comma) : head).trim();
};

export interface LookupStatus {
  done: number;
  total: number;
  /** `primary` 는 한국어판, `fallback` 은 못 찾은 단어를 영어판에서 다시 보는 단계. */
  phase: 'primary' | 'fallback';
}

export type LookupProgress = (status: LookupStatus) => void;

const buildUrl = (host: string, titles: readonly string[]) =>
  `https://${host}/w/api.php?action=query&titles=${titles
    .map(encodeURIComponent)
    .join(
      '|',
    )}&prop=revisions&rvprop=content&rvslots=main&format=json&formatversion=2&origin=*`;

interface WikiPage {
  title: string;
  missing?: boolean;
  revisions?: { slots?: { main?: { content?: string } } }[];
}

const fetchPages = async (
  host: string,
  titles: readonly string[],
): Promise<WikiPage[]> => {
  const response = await fetch(buildUrl(host, titles));
  if (!response.ok) return [];

  const json = (await response.json()) as { query?: { pages?: WikiPage[] } };
  return json.query?.pages ?? [];
};

const contentOf = (page: WikiPage) =>
  page.revisions?.[0]?.slots?.main?.content ?? '';

/** 위키 문법과 앞머리 기호를 걷어내고, 한 줄짜리 뜻만 남긴다. */
export const cleanDefinition = (raw: string): string | null => {
  const text = raw
    .replace(/\{\{[^}]*\}\}/g, ' ')
    .replace(/<[^>]*>/g, ' ')
    .replace(/\[\[(?:[^\]|]*\|)?/g, '')
    .replace(/\]\]/g, '')
    .replace(/'{2,}/g, '')
    // ㉶, ①, · 같은 앞머리 기호. 괄호로 시작하는 뜻은 살린다.
    .replace(/^[^가-힣(]+/, '')
    .replace(/\s+/g, ' ')
    .trim();

  // 첫 문장까지만. 뒤에 붙는 예문과 설명은 단어장에 넣을 자리가 없다.
  const firstSentence = text.split(/\.\s+|\.$/)[0].trim();
  const meaning = firstSentence
    .replace(LEADING_NOTE, '')
    .replace(/[.,·;:]+$/, '')
    .trim();

  if (!/[가-힣]/.test(meaning)) return null;
  if (meaning.length > ABSURD_MEANING) return null;

  return shorten(meaning).replace(/[.,·;:]+$/, '');
};

/** 한국어판 문서에서 영어 표제어의 뜻풀이 줄을 찾는다. */
const readKoreanEntry = (wikitext: string): string | null => {
  const english = wikitext
    .split(/^==[^=]/m)
    .find((part) => part.includes('영어'));

  for (const match of (english ?? wikitext).matchAll(/^#\s*(.+)$/gm)) {
    const meaning = cleanDefinition(match[1]);
    if (meaning) return meaning;
  }

  return null;
};

/** 영어판 문서의 `{{t|ko|...}}` 번역 틀에서 한국어만 줍는다. */
const readEnglishEntry = (wikitext: string): string | null => {
  const translations = [...wikitext.matchAll(/\{\{t\+?\|ko\|([^|}]+)/g)].map(
    (match) => match[1],
  );

  for (const candidate of translations) {
    // `주장-하다` 처럼 형태소 경계를 표시한 하이픈은 지운다.
    const meaning = cleanDefinition(candidate.replace(/-/g, ''));
    if (meaning) return meaning;
  }

  return null;
};

const chunk = <T>(items: readonly T[], size: number): T[][] => {
  const chunks: T[][] = [];
  for (let i = 0; i < items.length; i += size) {
    chunks.push(items.slice(i, i + size));
  }
  return chunks;
};

/**
 * 단어마다 한글 뜻을 하나씩 찾아 돌려준다.
 * 찾지 못한 단어는 결과에 담기지 않는다.
 */
export const lookupMeanings = async (
  words: readonly string[],
  onProgress?: LookupProgress,
): Promise<Map<string, string>> => {
  const found = new Map<string, string>();
  if (words.length === 0) return found;

  const remaining: string[] = [];
  let done = 0;

  for (const batch of chunk(words, BATCH_SIZE)) {
    for (const page of await fetchPages('ko.wiktionary.org', batch)) {
      if (page.missing) continue;

      const meaning = readKoreanEntry(contentOf(page));
      if (meaning) found.set(page.title.toLowerCase(), meaning);
    }

    // 문서가 없었든 뜻을 못 골랐든, 비어 있으면 영어판으로 넘긴다.
    for (const word of batch) {
      if (!found.has(word.toLowerCase())) remaining.push(word);
    }

    done += batch.length;
    onProgress?.({ done, total: words.length, phase: 'primary' });
  }

  done = 0;

  for (const batch of chunk(remaining, BATCH_SIZE)) {
    for (const page of await fetchPages('en.wiktionary.org', batch)) {
      if (page.missing) continue;

      const meaning = readEnglishEntry(contentOf(page));
      if (meaning) found.set(page.title.toLowerCase(), meaning);
    }

    done += batch.length;
    onProgress?.({ done, total: remaining.length, phase: 'fallback' });
  }

  return found;
};
