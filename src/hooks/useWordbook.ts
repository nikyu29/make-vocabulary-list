import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  DEFAULT_EXTRACT_OPTIONS,
  DEFAULT_SHEET_OPTIONS,
  MAX_PERSISTED_TEXT,
  STORAGE_KEY,
} from '@/constants';
import {
  buildEntries,
  createSeed,
  extractPairs,
  hasEnoughPairs,
  lookupMeanings,
  orderEntries,
  readDocument,
  readMeaningCache,
  resolveFaces,
  UnsupportedFileError,
  writeMeaningCache,
} from '@/lib';
import type {
  ExtractOptions,
  FaceMode,
  ReadingMode,
  SheetOptions,
  SourceDocument,
  WordEntry,
} from '@/types';

interface PersistedState {
  source: SourceDocument | null;
  entries: WordEntry[];
  extractOptions: ExtractOptions;
  sheetOptions: SheetOptions;
  readingMode: ReadingMode;
  pairsFound: boolean;
}

const load = (): PersistedState | null => {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as PersistedState) : null;
  } catch {
    return null;
  }
};

const useWordbook = () => {
  const restored = useMemo(() => load(), []);

  const [source, setSource] = useState<SourceDocument | null>(
    restored?.source ?? null,
  );
  const [entries, setEntries] = useState<WordEntry[]>(restored?.entries ?? []);
  const [extractOptions, setExtractOptions] = useState<ExtractOptions>(
    restored?.extractOptions ?? DEFAULT_EXTRACT_OPTIONS,
  );
  const [sheetOptions, setSheetOptions] = useState<SheetOptions>(
    restored?.sheetOptions ?? { ...DEFAULT_SHEET_OPTIONS, seed: createSeed() },
  );

  const [readingMode, setReadingMode] = useState<ReadingMode>(
    restored?.readingMode ?? 'word',
  );
  /** 문서에서 뜻을 찾아냈는지. 한글 시트를 고를 수 있는지가 여기 달렸다. */
  const [pairsFound, setPairsFound] = useState(restored?.pairsFound ?? false);

  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<string>();
  const [error, setError] = useState<string>();

  /** 사전에서 뜻을 받아오는 중일 때의 진행 문구. */
  const [lookupStatus, setLookupStatus] = useState<string>();

  /*
   * 새로고침해도 작업하던 단어장이 남아 있게 저장한다.
   * 원문은 추출 조건을 다시 걸 때 필요하지만, 통째로 넣으면 용량을 넘기므로
   * 한도를 넘는 문서는 단어 목록만 남긴다.
   */
  useEffect(() => {
    const payload: PersistedState = {
      source: source && {
        ...source,
        text: source.text.length > MAX_PERSISTED_TEXT ? '' : source.text,
      },
      entries,
      extractOptions,
      sheetOptions,
      readingMode,
      pairsFound,
    };

    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // 용량을 넘기면 저장만 건너뛴다. 화면 동작에는 영향이 없다.
    }
  }, [source, entries, extractOptions, sheetOptions, readingMode, pairsFound]);

  const openFile = useCallback(
    async (file: File) => {
      setBusy(true);
      setError(undefined);
      setStatus('파일을 여는 중…');

      try {
        const document = await readDocument(file, (loaded, total) =>
          setStatus(`${total}쪽 중 ${loaded}쪽 읽는 중…`),
        );

        /* 단어장 형식으로 편집된 문서면 뜻까지 함께 읽는다. */
        const pairs = extractPairs(document.text);
        const foundPairs = hasEnoughPairs(pairs);
        const mode: ReadingMode = foundPairs ? 'pair' : 'word';

        const nextEntries = buildEntries(document.text, extractOptions, mode);

        if (nextEntries.length === 0) {
          setError(
            '영어 단어를 찾지 못했습니다. 스캔한 이미지 PDF는 글자를 읽을 수 없습니다.',
          );
          return;
        }

        setSource(document);
        setEntries(nextEntries);
        setReadingMode(mode);
        setPairsFound(foundPairs);
        setSheetOptions((previous) => ({
          ...previous,
          face: 'english',
          order:
            mode === 'pair' && previous.order === 'frequency'
              ? 'appearance'
              : previous.order,
          seed: createSeed(),
        }));
      } catch (caught) {
        setError(
          caught instanceof UnsupportedFileError
            ? caught.message
            : '파일을 읽지 못했습니다. 파일이 손상되었거나 암호가 걸려 있을 수 있습니다.',
        );
      } finally {
        setBusy(false);
        setStatus(undefined);
      }
    },
    [extractOptions],
  );

  /**
   * 추출 조건이 바뀌면 원문에서 단어를 다시 뽑는다.
   * 제외 표시와 이미 채운 뜻은 살린다. 사전에서 받아온 뜻이 조건 하나 건드릴 때마다
   * 날아가면 다시 받아야 한다.
   */
  const reextract = useCallback(
    (options: ExtractOptions, mode: ReadingMode) => {
      if (!source?.text) return;

      const excluded = new Set(
        entries.filter((entry) => entry.excluded).map((entry) => entry.key),
      );
      const meanings = new Map(
        entries
          .filter((entry) => entry.meaning)
          .map((entry) => [entry.key, entry.meaning as string]),
      );

      setEntries(
        buildEntries(source.text, options, mode).map((entry) => ({
          ...entry,
          meaning: entry.meaning ?? meanings.get(entry.key),
          excluded: excluded.has(entry.key),
        })),
      );
    },
    [entries, source],
  );

  const updateExtractOptions = useCallback(
    (patch: Partial<ExtractOptions>) => {
      const next = { ...extractOptions, ...patch };
      setExtractOptions(next);
      reextract(next, readingMode);
    },
    [extractOptions, readingMode, reextract],
  );

  const changeReadingMode = useCallback(
    (mode: ReadingMode) => {
      setReadingMode(mode);
      reextract(extractOptions, mode);

      setSheetOptions((previous) => ({
        ...previous,
        /* 단어만 읽으면 뜻이 사라지므로 인쇄면을 영어로 되돌린다. */
        face: mode === 'word' ? 'english' : previous.face,
        /* 짝은 단어마다 한 번씩이라 빈도순이 의미가 없다. */
        order:
          mode === 'pair' && previous.order === 'frequency'
            ? 'appearance'
            : previous.order,
      }));
    },
    [extractOptions, reextract],
  );

  const updateSheetOptions = useCallback((patch: Partial<SheetOptions>) => {
    setSheetOptions((previous) => ({ ...previous, ...patch }));
  }, []);

  /**
   * 문제 유형을 바꾼다.
   * 한글 뜻은 영어 단어보다 훨씬 넓어서 3단에 넣으면 끝이 잘린다.
   * 잘린 문제는 풀 수가 없으므로 단 수를 좁혀 준다. 넓히지는 않는다.
   */
  const changeFace = useCallback((face: FaceMode) => {
    setSheetOptions((previous) => ({
      ...previous,
      face,
      columns:
        face === 'english' ? previous.columns : Math.min(previous.columns, 2),
    }));
  }, []);

  /**
   * 문서에 뜻이 없을 때 위키낱말사전에서 받아 채운다.
   * 이미 뜻이 있는 단어는 건드리지 않는다. 문서에 적힌 뜻이 늘 더 정확하다.
   */
  const fetchMeanings = useCallback(async () => {
    const missing = entries
      .filter((entry) => !entry.meaning)
      .map((entry) => entry.key);

    if (missing.length === 0) return;

    /* 전에 받아둔 단어는 다시 부르지 않는다. 같은 파일을 또 올려도 즉시 채워진다. */
    const cached = readMeaningCache();
    const found = new Map(
      missing.flatMap((word) => {
        const meaning = cached.get(word);
        return meaning ? [[word, meaning] as const] : [];
      }),
    );
    const targets = missing.filter((word) => !found.has(word));

    setError(undefined);
    setLookupStatus(`사전에서 뜻 찾는 중… 0 / ${targets.length}`);

    try {
      if (targets.length > 0) {
        const fetched = await lookupMeanings(
          targets,
          ({ done, total, phase }) => {
            const label =
              phase === 'primary'
                ? '사전에서 뜻 찾는 중'
                : '빠진 단어 채우는 중';
            setLookupStatus(`${label}… ${done} / ${total}`);
          },
        );

        writeMeaningCache(fetched);
        for (const [word, meaning] of fetched) found.set(word, meaning);
      }

      if (found.size === 0) {
        setError('사전에서 이 단어들의 뜻을 찾지 못했습니다.');
        return;
      }

      setEntries((previous) =>
        previous.map((entry) =>
          entry.meaning ? entry : { ...entry, meaning: found.get(entry.key) },
        ),
      );
    } catch {
      setError('사전을 불러오지 못했습니다. 네트워크 연결을 확인해주세요.');
    } finally {
      setLookupStatus(undefined);
    }
  }, [entries]);

  const toggleEntry = useCallback((key: string) => {
    setEntries((previous) =>
      previous.map((entry) =>
        entry.key === key ? { ...entry, excluded: !entry.excluded } : entry,
      ),
    );
  }, []);

  const setAllExcluded = useCallback((excluded: boolean) => {
    setEntries((previous) => previous.map((entry) => ({ ...entry, excluded })));
  }, []);

  /** 한 번만 스친 단어는 대개 인명이나 파서가 흘린 조각이다. */
  const excludeBelowCount = useCallback((minCount: number) => {
    setEntries((previous) =>
      previous.map((entry) =>
        entry.count < minCount ? { ...entry, excluded: true } : entry,
      ),
    );
  }, []);

  const reshuffle = useCallback(() => {
    setSheetOptions((previous) => ({
      ...previous,
      order: 'random',
      seed: createSeed(),
    }));
  }, []);

  const reset = useCallback(() => {
    window.localStorage.removeItem(STORAGE_KEY);
    setSource(null);
    setEntries([]);
    setError(undefined);
    setReadingMode('word');
    setPairsFound(false);
    setSheetOptions({ ...DEFAULT_SHEET_OPTIONS, seed: createSeed() });
  }, []);

  const selectedEntries = useMemo(
    () => entries.filter((entry) => !entry.excluded),
    [entries],
  );

  const orderedEntries = useMemo(
    () => orderEntries(selectedEntries, sheetOptions.order, sheetOptions.seed),
    [selectedEntries, sheetOptions.order, sheetOptions.seed],
  );

  /** 문서에서 뽑았든 사전에서 받았든, 뜻이 하나라도 있어야 한글 문제를 낼 수 있다. */
  const hasMeanings = useMemo(
    () => entries.some((entry) => Boolean(entry.meaning)),
    [entries],
  );

  const missingMeaningCount = useMemo(
    () => entries.filter((entry) => !entry.meaning).length,
    [entries],
  );

  /** 정렬이 끝난 목록에 인쇄면까지 입힌 최종 결과. 시트는 이걸 그대로 찍는다. */
  const printedEntries = useMemo(
    () => resolveFaces(orderedEntries, sheetOptions.face, sheetOptions.seed),
    [orderedEntries, sheetOptions.face, sheetOptions.seed],
  );

  return {
    source,
    entries,
    selectedEntries,
    orderedEntries,
    printedEntries,
    extractOptions,
    sheetOptions,
    readingMode,
    pairsFound,
    hasMeanings,
    missingMeaningCount,
    busy,
    status,
    error,
    lookupStatus,
    /** 원문이 남아 있어야 추출 조건을 다시 걸 수 있다. */
    canReextract: Boolean(source?.text),
    openFile,
    fetchMeanings,
    updateExtractOptions,
    changeReadingMode,
    updateSheetOptions,
    changeFace,
    toggleEntry,
    setAllExcluded,
    excludeBelowCount,
    reshuffle,
    reset,
  };
};

export type Wordbook = ReturnType<typeof useWordbook>;

export default useWordbook;
