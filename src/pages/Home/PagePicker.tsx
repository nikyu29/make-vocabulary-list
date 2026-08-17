import { memo, useMemo, useState } from 'react';
import { Button } from '@/components/common';
import type { Wordbook } from '@/hooks';
import { allPages, parsePageRange, type PageThumbnail } from '@/lib';
import * as s from './style.css';

interface CardProps {
  pageNumber: number;
  thumbnail?: PageThumbnail;
  wordCount: number;
  selected: boolean;
  onToggle: (pageNumber: number) => void;
}

/**
 * 쪽 카드 한 장.
 *
 * 그림은 그려지는 대로 한 장씩 들어와서, 메모하지 않으면 쪽이 도착할 때마다
 * 모든 카드가 다시 그려진다. 200쪽짜리면 200×200번이다.
 */
const PageCard = memo(function PageCard({
  pageNumber,
  thumbnail,
  wordCount,
  selected,
  onToggle,
}: CardProps) {
  return (
    <button
      type="button"
      className={selected ? s.pageCardOn : s.pageCard}
      aria-pressed={selected}
      onClick={() => onToggle(pageNumber)}
    >
      <span
        className={s.pageThumb}
        /* 세로 A4 만 있는 게 아니다. 가로 쪽을 세로 칸에 넣으면 위아래로 여백만 남는다. */
        style={thumbnail && { aspectRatio: thumbnail.aspectRatio }}
      >
        {thumbnail ? (
          <img
            className={s.pageImage}
            src={thumbnail.url}
            /* 쪽 번호와 단어 수는 아래 줄에서 이미 읽어준다. 그림까지 읽으면 겹친다. */
            alt=""
            loading="lazy"
            decoding="async"
            draggable={false}
          />
        ) : (
          /* 그림은 텍스트보다 늦게 그려진다. 그동안 쪽 번호로 고를 수 있게 둔다. */
          <span className={s.pageLoading}>{pageNumber}</span>
        )}
      </span>

      <span className={s.pageMeta}>
        <b>{pageNumber}쪽</b>
        <span className={wordCount === 0 ? s.pageEmpty : undefined}>
          {wordCount === 0 ? '단어 없음' : `${wordCount}개`}
        </span>
      </span>
    </button>
  );
});

interface Props {
  wordbook: Wordbook;
}

const PagePicker = ({ wordbook }: Props) => {
  const {
    source,
    selectedPages,
    thumbnails,
    canRenderThumbnails,
    pageCount,
    pageWordCounts,
    changePages,
    togglePage,
  } = wordbook;

  const [range, setRange] = useState('');
  const [rangeError, setRangeError] = useState<string>();

  const pages = useMemo(() => allPages(pageCount), [pageCount]);
  const selected = useMemo(() => new Set(selectedPages), [selectedPages]);

  const applyRange = () => {
    const parsed = parsePageRange(range, pageCount);

    if (!parsed) {
      setRangeError(`1~${pageCount} 사이로 적어주세요. 예: 3 또는 3~5`);
      return;
    }

    setRangeError(undefined);
    changePages(parsed);
  };

  return (
    <div className={s.pickerBody}>
      <div className={s.pickerBar}>
        <div className={s.rangeRow}>
          <input
            type="text"
            className={s.rangeInput}
            value={range}
            placeholder="예: 3 또는 3~5"
            aria-label="쪽 범위"
            onChange={(event) => setRange(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter') applyRange();
            }}
          />
          <Button onClick={applyRange}>범위 적용</Button>
          <Button variant="ghost" onClick={() => changePages(pages)}>
            전체
          </Button>
          <Button variant="ghost" onClick={() => changePages([])}>
            해제
          </Button>
        </div>

        <span className={s.pickerHint}>
          {rangeError ??
            /* 그림은 파일에서만 그릴 수 있다. 새로고침 뒤에는 파일이 없어 영영 안 나온다. */
            (canRenderThumbnails || source?.format !== 'pdf'
              ? '쪽을 눌러 고르세요. 고른 쪽의 단어만 문제로 나옵니다.'
              : '새로고침 뒤에는 미리보기 그림이 없습니다. 쪽 번호와 단어 수로 고르거나, 파일을 다시 올리세요.')}
        </span>
      </div>

      <div className={s.pageGrid}>
        {pages.map((pageNumber) => (
          <PageCard
            key={pageNumber}
            pageNumber={pageNumber}
            thumbnail={thumbnails[pageNumber]}
            wordCount={pageWordCounts[pageNumber - 1] ?? 0}
            selected={selected.has(pageNumber)}
            onToggle={togglePage}
          />
        ))}
      </div>

      {source?.format === 'docx' && (
        <p className={s.pickerHint}>
          Word 파일은 쪽 구분이 없어 통째로 한 쪽으로 다룹니다.
        </p>
      )}
    </div>
  );
};

export default PagePicker;
