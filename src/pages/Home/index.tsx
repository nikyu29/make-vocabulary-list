import { Button, Dropzone } from '@/components/common';
import Sheet from '@/components/sheet';
import { PAGE } from '@/constants';
import { useAutoScale, useWordbook } from '@/hooks';
import ControlPanel from './ControlPanel';
import PagePicker from './PagePicker';
import * as s from './style.css';

/** A4 폭 210mm 를 96dpi 화면 픽셀로 환산한 값. */
const PAGE_WIDTH_PX = (PAGE.width / 25.4) * 96;

const Home = () => {
  const wordbook = useWordbook();
  const { ref, scale } = useAutoScale(PAGE_WIDTH_PX);

  const { source, selectedEntries, printedEntries, sheetOptions, pageCount } =
    wordbook;

  const { stage, setStage } = wordbook;
  const canPickPages = pageCount > 1;

  if (!source) {
    return (
      <main className={s.landing}>
        <h1 className={s.landingTitle}>PDF·Word로 단어장 만들기</h1>
        <p className={s.landingLead}>
          파일에서 영어 단어를 뽑아 랜덤으로 배치하고 A4로 인쇄합니다. 파일은
          서버로 보내지 않고 브라우저 안에서만 처리합니다.
        </p>

        <div className={s.landingBox}>
          <Dropzone
            onSelect={wordbook.openFile}
            busy={wordbook.busy}
            status={wordbook.status}
            error={wordbook.error}
          />
        </div>
      </main>
    );
  }

  return (
    <div className={s.shell}>
      <header className={s.header}>
        <div className={s.brand}>
          <h1 className={s.brandTitle}>단어장 만들기</h1>
          <span className={s.brandBadge}>{selectedEntries.length}단어</span>
        </div>

        <div className={s.headerActions}>
          <Button variant="ghost" onClick={wordbook.reset}>
            새 파일
          </Button>
          <Button
            variant="primary"
            onClick={() => window.print()}
            disabled={selectedEntries.length === 0}
          >
            인쇄
          </Button>
        </div>
      </header>

      <div className={s.columns}>
        <ControlPanel wordbook={wordbook} />

        <main className={s.preview}>
          <div className={s.previewBar}>
            {canPickPages ? (
              <div className={s.stageTabs}>
                <button
                  type="button"
                  className={stage === 'pages' ? s.stageTab.on : s.stageTab.off}
                  aria-pressed={stage === 'pages'}
                  onClick={() => setStage('pages')}
                >
                  1. 쪽 고르기 ({wordbook.selectedPages.length}/{pageCount})
                </button>
                <button
                  type="button"
                  className={stage === 'sheet' ? s.stageTab.on : s.stageTab.off}
                  aria-pressed={stage === 'sheet'}
                  onClick={() => setStage('sheet')}
                >
                  2. 단어장 확인
                </button>
              </div>
            ) : (
              <span className={s.previewMeta}>
                A4 세로 · 미리보기 {Math.round(scale * 100)}%
              </span>
            )}

            <span className={s.previewMeta}>
              {stage === 'pages'
                ? '고른 쪽의 단어만 문제지에 실립니다'
                : "브라우저 인쇄 설정에서 배율은 100%, 여백은 '없음'으로 두세요"}
            </span>
          </div>

          {stage === 'pages' && canPickPages ? (
            <PagePicker wordbook={wordbook} />
          ) : (
            <div className={s.stage} ref={ref}>
              {selectedEntries.length === 0 ? (
                <p className={s.emptyWords}>
                  인쇄할 단어가 없습니다. 쪽이나 단어를 골라주세요.
                </p>
              ) : (
                <Sheet
                  entries={printedEntries}
                  options={sheetOptions}
                  scale={scale}
                />
              )}
            </div>
          )}
        </main>
      </div>
    </div>
  );
};

export default Home;
