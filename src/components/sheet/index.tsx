import type { CSSProperties } from 'react';
import { FONT_SIZE_PT } from '@/constants';
import { paginate, type PrintedEntry } from '@/lib';
import type { SheetOptions } from '@/types';
import * as s from './style.css';

interface Props {
  /** 정렬과 문제 유형 결정이 끝난 목록. 여기서는 페이지로 자르기만 한다. */
  entries: readonly PrintedEntry[];
  options: SheetOptions;
  /** 미리보기 배율. 인쇄에는 영향을 주지 않는다. */
  scale?: number;
}

interface PageProps {
  entries: readonly PrintedEntry[];
  options: SheetOptions;
  startNumber: number;
}

const WordRow = ({
  entry,
  number,
  options,
}: {
  entry: PrintedEntry;
  number: number;
  options: SheetOptions;
}) => (
  <div className={s.row}>
    {options.showIndex && <span className={s.index}>{number}.</span>}
    {options.showCheckbox && <span className={s.checkbox} />}
    <span className={entry.isMeaning ? s.meaning : s.word}>{entry.text}</span>
    {options.showAnswerLine && <span className={s.answerLine} />}
  </div>
);

/** 종이에는 문제만 찍는다. 제목도 쪽 번호도 없이 여백 안쪽을 전부 쓴다. */
const SheetPage = ({ entries, options, startNumber }: PageProps) => {
  const gridStyle: CSSProperties = {
    fontSize: `${FONT_SIZE_PT[options.fontScale]}pt`,
    gridTemplateColumns: `repeat(${options.columns}, 1fr)`,
    gridTemplateRows: `repeat(${options.rows}, 1fr)`,
  };

  return (
    <article className={s.page}>
      <div className={s.grid} style={gridStyle}>
        {entries.map((entry, offset) => (
          <WordRow
            key={entry.key}
            entry={entry}
            number={startNumber + offset}
            options={options}
          />
        ))}
      </div>
    </article>
  );
};

const Sheet = ({ entries, options, scale = 1 }: Props) => {
  const perPage = Math.max(1, options.columns * options.rows);
  const pages = paginate(entries, perPage);

  return (
    <div
      className={s.stack}
      style={{ [s.SHEET_SCALE_VAR]: scale } as CSSProperties}
    >
      {pages.map((pageEntries, pageIndex) => (
        <SheetPage
          key={pageIndex}
          entries={pageEntries}
          options={options}
          startNumber={pageIndex * perPage + 1}
        />
      ))}
    </div>
  );
};

export default Sheet;
