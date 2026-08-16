import { useMemo, useState } from 'react';
import type { Wordbook } from '@/hooks';
import * as s from './style.css';

/** 칩을 전부 그리면 느려져서, 넘치는 만큼은 검색으로 찾게 한다. */
const VISIBLE_LIMIT = 400;

interface Props {
  wordbook: Wordbook;
}

const WordPicker = ({ wordbook }: Props) => {
  const { entries, selectedEntries, toggleEntry, readingMode, hasMeanings } =
    wordbook;
  const [query, setQuery] = useState('');

  const isPairMode = readingMode === 'pair';

  const matched = useMemo(() => {
    const keyword = query.trim().toLowerCase();
    if (!keyword) return entries;

    return entries.filter(
      (entry) =>
        entry.key.includes(keyword) || entry.meaning?.includes(keyword),
    );
  }, [entries, query]);

  const visible = matched.slice(0, VISIBLE_LIMIT);
  const hidden = matched.length - visible.length;

  return (
    <section className={s.section}>
      <div className={s.sectionHead}>
        <h2 className={s.sectionTitle}>단어 고르기</h2>
        <span className={s.sectionNote}>
          {selectedEntries.length} / {entries.length}개 선택
        </span>
      </div>

      <input
        type="search"
        className={s.search}
        value={query}
        placeholder={hasMeanings ? '단어 또는 뜻 검색' : '단어 검색'}
        onChange={(event) => setQuery(event.target.value)}
      />

      <div className={s.bulkRow}>
        <button
          type="button"
          className={s.bulkButton}
          onClick={() => wordbook.setAllExcluded(false)}
        >
          전체 선택
        </button>
        <button
          type="button"
          className={s.bulkButton}
          onClick={() => wordbook.setAllExcluded(true)}
        >
          전체 해제
        </button>
        {/* 짝을 읽을 때는 단어마다 한 번씩이라 등장 횟수로 거를 수 없다. */}
        {!isPairMode && (
          <button
            type="button"
            className={s.bulkButton}
            onClick={() => wordbook.excludeBelowCount(2)}
            title="문서에 한 번만 나온 단어를 목록에서 뺍니다"
          >
            1회 등장 빼기
          </button>
        )}
      </div>

      {/*
        뜻이 있으면 길이가 제각각이라 알약형 칩에 넣으면 줄바꿈이 나고 모양이 무너진다.
        그때는 한 줄에 하나씩 놓아 단어와 뜻의 자리를 고정한다.
      */}
      {hasMeanings ? (
        <div className={s.wordList}>
          {visible.map((entry) => (
            <button
              key={entry.key}
              type="button"
              className={entry.excluded ? s.wordRowExcluded : s.wordRow}
              aria-pressed={!entry.excluded}
              onClick={() => toggleEntry(entry.key)}
              title={entry.meaning}
            >
              <span className={s.rowWord}>{entry.display}</span>
              <span className={s.rowMeaning}>{entry.meaning}</span>
            </button>
          ))}

          {matched.length === 0 && (
            <p className={s.emptyWords}>검색 결과가 없습니다.</p>
          )}
        </div>
      ) : (
        <div className={s.chipList}>
          {visible.map((entry) => (
            <button
              key={entry.key}
              type="button"
              className={entry.excluded ? s.chipExcluded : s.chip}
              aria-pressed={!entry.excluded}
              onClick={() => toggleEntry(entry.key)}
            >
              {entry.display}
              <span className={s.chipCount}>{entry.count}</span>
            </button>
          ))}

          {matched.length === 0 && (
            <p className={s.emptyWords}>검색 결과가 없습니다.</p>
          )}
        </div>
      )}

      {hidden > 0 && (
        <span className={s.sectionNote}>
          외 {hidden}개는 검색으로 찾을 수 있습니다.
        </span>
      )}
    </section>
  );
};

export default WordPicker;
