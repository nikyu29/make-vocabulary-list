import { useState } from 'react';
import {
  Button,
  NumberField,
  SegmentedControl,
  Switch,
} from '@/components/common';
import {
  EXTRACT_LIMIT,
  FACE_DESCRIPTION,
  FACE_LABEL,
  FONT_SCALE_LABEL,
  ORDER_LABEL,
  READING_MODE_DESCRIPTION,
  READING_MODE_LABEL,
  SHEET_GRID,
} from '@/constants';
import type { Wordbook } from '@/hooks';
import type { FaceMode, FontScale, ReadingMode, SortOrder } from '@/types';
import WordPicker from './WordPicker';
import * as s from './style.css';

const ORDER_OPTIONS = (Object.keys(ORDER_LABEL) as SortOrder[]).map(
  (order) => ({ value: order, label: ORDER_LABEL[order] }),
);

/* 짝을 읽을 때는 단어마다 한 번씩이라 빈도순이 의미가 없다. */
const PAIR_ORDER_OPTIONS = (ORDER_OPTIONS || []).filter(
  (option) => option.value !== 'frequency',
);

const READING_MODE_OPTIONS = (
  Object.keys(READING_MODE_LABEL) as ReadingMode[]
).map((mode) => ({
  value: mode,
  label: READING_MODE_LABEL[mode],
  title: READING_MODE_DESCRIPTION[mode],
}));

const FACE_OPTIONS = (Object.keys(FACE_LABEL) as FaceMode[]).map((face) => ({
  value: face,
  label: FACE_LABEL[face],
  title: FACE_DESCRIPTION[face],
}));

const FONT_SCALE_OPTIONS = (Object.keys(FONT_SCALE_LABEL) as FontScale[]).map(
  (scale) => ({ value: scale, label: FONT_SCALE_LABEL[scale] }),
);

interface Props {
  wordbook: Wordbook;
}

const ControlPanel = ({ wordbook }: Props) => {
  const {
    source,
    entries = [],
    selectedEntries = [],
    extractOptions,
    sheetOptions,
    readingMode,
    pairsFound,
    hasMeanings,
    missingMeaningCount,
    lookupStatus,
    canReextract,
    updateExtractOptions,
    updateSheetOptions,
    changeReadingMode,
  } = wordbook || {};

  // 쪽 고르기 입력 상태 관리
  const [pageRangeInput, setPageRangeInput] = useState('');

  const isPairMode = readingMode === 'pair';
  /* 한글이 한 글자도 안 읽혔다면 파서 문제가 아니라 문서에 글자가 없는 것이다. */
  const noHangulInFile = (source?.hangulCount ?? 0) === 0;
  const perPage = (sheetOptions?.columns || 1) * (sheetOptions?.rows || 1);
  const pageCount = Math.max(1, Math.ceil((selectedEntries?.length || 0) / perPage));

  // 타입스크립트 에러 방지를 위한 안전한 메타 변수 처리
  const formatText = source?.format ? source.format.toUpperCase() : '';
  const pageCountNum = source ? (source as any).pageCount : undefined;
  const pageCountText = pageCountNum ? ` · ${pageCountNum}쪽` : '';
  const entriesCount = entries?.length || 0;

  return (
    <aside className={s.panel}>
      <section className={s.section}>
        <div className={s.sourceCard}>
          <span className={s.sourceName}>{source?.name}</span>
          <span className={s.sourceMeta}>
            {formatText}
            {pageCountText}
            {` · 단어 ${entriesCount}개`}
          </span>
        </div>

        {/* 쪽 고르기 UI 추가 섹션 */}
        <div style={{ marginTop: '12px' }}>
          <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, marginBottom: '6px' }}>
            쪽 고르기 (예: 1-10, 15, 20-25)
          </label>
          <input
            type="text"
            value={pageRangeInput}
            onChange={(e) => setPageRangeInput(e.target.value)}
            placeholder="추출할 페이지 범위를 입력하세요"
            style={{
              width: '100%',
              padding: '8px 12px',
              borderRadius: '6px',
              border: '1px solid #d1d5db',
              fontSize: '14px',
              boxSizing: 'border-box'
            }}
          />
        </div>

        {/*
          뜻을 못 뽑았을 때 원인을 화면에서 바로 가른다.
          한글 0자면 문서에서 글자 자체가 안 읽힌 것이고, 한글은 읽혔는데 짝이
          안 지어졌다면 편집이 특이한 것이다. 둘은 해결책이 다르다.
        */}
        {!pairsFound && !hasMeanings && (
          <p className={s.warning}>
            {noHangulInFile
              ? '이 문서에서 한글이 한 글자도 읽히지 않았습니다. 뜻이 이미지로 들어 있거나 글자 정보가 없는 PDF입니다.'
              : `한글은 ${(source?.hangulCount ?? 0).toLocaleString()}자 읽혔지만 단어와 짝을 짓지 못했습니다.`}{' '}
            아래에서 사전으로 뜻을 채울 수 있습니다.
          </p>
        )}

        {missingMeaningCount > 0 && (
          <>
            <Button
              full
              variant={hasMeanings ? 'secondary' : 'primary'}
              onClick={wordbook?.fetchMeanings}
              disabled={Boolean(lookupStatus)}
              title="위키낱말사전에서 한글 뜻을 받아옵니다"
            >
              {lookupStatus ?? `사전에서 뜻 채우기 (${missingMeaningCount}개)`}
            </Button>
            <span className={s.sectionNote}>
              위키낱말사전에서 받아옵니다. 뜻이 다르면 문서에서 뽑은 쪽이 늘
              우선입니다.
            </span>
          </>
        )}
      </section>

      <div className={s.divider} />

      <section className={s.section}>
        <div className={s.sectionHead}>
          <h2 className={s.sectionTitle}>단어 추출</h2>
        </div>

        {!canReextract && (
          <p className={s.warning}>
            원문이 너무 길어 보관하지 못했습니다. 추출 조건을 바꾸려면 파일을
            다시 올려주세요.
          </p>
        )}

        {pairsFound && (
          <>
            <SegmentedControl
              label="읽는 방식"
              options={READING_MODE_OPTIONS}
              value={readingMode}
              onChange={changeReadingMode}
            />
            <span className={s.sectionNote}>
              {READING_MODE_DESCRIPTION[readingMode]}
            </span>
          </>
        )}

        <div className={s.optionList}>
          <NumberField
            label="최소 길이"
            value={extractOptions?.minLength}
            min={EXTRACT_LIMIT.minLength.min}
            max={EXTRACT_LIMIT.minLength.max}
            suffix="자"
            onChange={(minLength) => updateExtractOptions({ minLength })}
          />
          <NumberField
            label="최대 길이"
            value={extractOptions?.maxLength}
            min={EXTRACT_LIMIT.maxLength.min}
            max={EXTRACT_LIMIT.maxLength.max}
            suffix="자"
            onChange={(maxLength) => updateExtractOptions({ maxLength })}
          />
          <Switch
            label="기능어 제외"
            description="the, of, is 같은 단어를 뺍니다"
            checked={extractOptions?.removeStopwords}
            onChange={(removeStopwords) =>
              updateExtractOptions({ removeStopwords })
            }
          />
          {/* 짝을 읽을 때는 변화형마다 뜻이 따로 달려 있어 합치지 않는다. */}
          {!isPairMode && (
            <>
              <Switch
                label="변화형 합치기"
                description="문서에 원형이 함께 있을 때만 -s, -ed, -ing 를 원형으로 합칩니다"
                checked={extractOptions?.mergeInflections}
                onChange={(mergeInflections) =>
                  updateExtractOptions({ mergeInflections })
                }
              />
              <Switch
                label="고유명사 제외"
                description="문서에서 늘 대문자로만 나온 단어를 뺍니다"
                checked={extractOptions?.removeProperNouns}
                onChange={(removeProperNouns) =>
                  updateExtractOptions({ removeProperNouns })
                }
              />
            </>
          )}
          <Switch
            label="원문 대소문자 유지"
            checked={extractOptions?.keepOriginalCase}
            onChange={(keepOriginalCase) =>
              updateExtractOptions({ keepOriginalCase })
            }
          />
        </div>
      </section>

      <div className={s.divider} />

      <WordPicker wordbook={wordbook} />

      <div className={s.divider} />

      <section className={s.section}>
        <div className={s.sectionHead}>
          <h2 className={s.sectionTitle}>인쇄</h2>
          <span className={s.sectionNote}>
            {pageCount}장 · 쪽당 {perPage}개
          </span>
        </div>

        {hasMeanings ? (
          <>
            <SegmentedControl
              label="문제 유형"
              options={FACE_OPTIONS}
              value={sheetOptions?.face}
              onChange={wordbook?.changeFace}
            />
            <span className={s.sectionNote}>
              {FACE_DESCRIPTION[sheetOptions?.face]}
            </span>
          </>
        ) : (
          <span className={s.sectionNote}>
            영어 단어를 내고 뜻을 빈칸에 적게 합니다.
          </span>
        )}

        <SegmentedControl
          label="배치 순서"
          options={isPairMode ? PAIR_ORDER_OPTIONS : ORDER_OPTIONS}
          value={sheetOptions?.order}
          onChange={(order) => updateSheetOptions({ order })}
        />

        {sheetOptions?.order === 'random' && (
          <div className={s.seedRow}>
            <span className={s.seedValue}>배치 번호 {sheetOptions?.seed}</span>
            <button
              type="button"
              className={s.bulkButton}
              onClick={wordbook?.reshuffle}
              title="같은 배치 번호로는 언제든 같은 순서가 다시 나옵니다"
            >
              다시 섞기
            </button>
          </div>
        )}

        <SegmentedControl
          label="글자 크기"
          options={FONT_SCALE_OPTIONS}
          value={sheetOptions?.fontScale}
          onChange={(fontScale) => updateSheetOptions({ fontScale })}
        />

        <div className={s.optionList}>
          <NumberField
            label="단 수"
            value={sheetOptions?.columns}
            min={SHEET_GRID.columns.min}
            max={SHEET_GRID.columns.max}
            suffix="칸"
            onChange={(columns) => updateSheetOptions({ columns })}
          />
          <NumberField
            label="줄 수"
            value={sheetOptions?.rows}
            min={SHEET_GRID.rows.min}
            max={SHEET_GRID.rows.max}
            suffix="줄"
            onChange={(rows) => updateSheetOptions({ rows })}
          />
          <Switch
            label="번호 표시"
            checked={sheetOptions?.showIndex}
            onChange={(showIndex) => updateSheetOptions({ showIndex })}
          />
          <Switch
            label="답 쓰는 줄"
            checked={sheetOptions?.showAnswerLine}
            onChange={(showAnswerLine) =>
              updateSheetOptions({ showAnswerLine })
            }
          />
          <Switch
            label="암기 체크칸"
            checked={sheetOptions?.showCheckbox}
            onChange={(showCheckbox) => updateSheetOptions({ showCheckbox })}
          />
        </div>
      </section>
    </aside>
  );
};

export default ControlPanel;