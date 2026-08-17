import { style, styleVariants } from '@vanilla-extract/css';
import {
  elevation,
  flex,
  font,
  layout,
  screen,
  spacing,
  theme,
} from '@/styles';

/* ── 화면 골격 ─────────────────────────────────────────────── */

/*
 * 넓은 화면에서는 패널과 미리보기가 각자 스크롤하는 2단 화면,
 * 좁은 화면에서는 위아래로 쌓여 페이지가 통째로 스크롤된다.
 */
export const shell = style({
  display: 'grid',
  /*
   * `1fr` 은 `minmax(auto, 1fr)` 이라 행의 최소 높이가 콘텐츠 높이가 된다.
   * 단어가 많아 패널이 길어지면 행이 100vh 를 넘겨 늘어나고, 패널의 자체
   * 스크롤 대신 문서 전체가 스크롤돼 아래에 빈 공간이 드러난다. 그래서 0 으로 막는다.
   */
  gridTemplateRows: `${layout.headerHeight} minmax(0, 1fr)`,
  height: '100vh',

  '@media': {
    [screen.narrow]: {
      height: 'auto',
      minHeight: '100vh',
    },
    print: {
      display: 'block',
      height: 'auto',
    },
  },
});

export const screenOnly = style({
  '@media': {
    print: { display: 'none' },
  },
});

export const header = style([
  flex.BETWEEN,
  screenOnly,
  {
    gap: spacing.md,
    padding: `0 ${spacing.lg}`,
    borderBottom: `1px solid ${theme.outline}`,
    backgroundColor: theme.surface,

    '@media': {
      /* 페이지가 통째로 스크롤되는 폭에서는 인쇄 버튼이 따라다녀야 한다. */
      [screen.narrow]: {
        position: 'sticky',
        top: 0,
        zIndex: 10,
        height: layout.headerHeight,
      },
    },
  },
]);

export const brand = style([flex.VERTICAL, { gap: spacing.sm }]);

export const brandTitle = style([font.appTitle]);

export const brandBadge = style([
  font.caption,
  {
    padding: '3px 8px',
    borderRadius: layout.radius.pill,
    backgroundColor: theme.accentSoft,
    color: theme.accent,
  },
]);

export const headerActions = style([flex.VERTICAL, { gap: spacing.sm }]);

export const columns = style({
  display: 'grid',
  gridTemplateColumns: `${layout.panelWidth} minmax(0, 1fr)`,
  minHeight: 0,

  '@media': {
    [screen.narrow]: {
      gridTemplateColumns: '1fr',
    },
    print: {
      display: 'block',
    },
  },
});

export const panel = style([
  screenOnly,
  {
    display: 'flex',
    flexDirection: 'column',
    gap: spacing.lg,
    padding: spacing.lg,
    borderRight: `1px solid ${theme.outline}`,
    backgroundColor: theme.surface,
    overflowY: 'auto',

    '@media': {
      [screen.narrow]: {
        borderRight: 'none',
        borderBottom: `1px solid ${theme.outline}`,
        overflowY: 'visible',
      },
    },
  },
]);

/* ── 미리보기 ───────────────────────────────────────────────── */

export const preview = style([
  flex.COLUMN_FLEX,
  {
    minWidth: 0,
    minHeight: 0,

    '@media': {
      print: { display: 'block' },
    },
  },
]);

export const previewBar = style([
  flex.BETWEEN,
  screenOnly,
  {
    gap: spacing.md,
    padding: `${spacing.sm} ${spacing.lg}`,
    borderBottom: `1px solid ${theme.outline}`,
  },
]);

export const previewMeta = style([
  font.caption,
  { color: theme.textSecondary },
]);

export const stage = style({
  flex: 1,
  minHeight: 0,
  padding: spacing.lg,
  overflow: 'auto',
  backgroundColor: theme.gray[100],

  '@media': {
    [screen.narrow]: {
      overflow: 'visible',
    },
    print: {
      padding: 0,
      overflow: 'visible',
      backgroundColor: 'transparent',
    },
  },
});

/* ── 쪽 고르기 ─────────────────────────────────────────────── */

export const stageTabs = style([flex.VERTICAL, { gap: '2px' }]);

const stageTabBase = style([
  font.label,
  flex.CENTER,
  {
    height: '30px',
    padding: `0 ${spacing.md}`,
    borderRadius: layout.radius.md,
    color: theme.textSecondary,

    ':hover': { color: theme.textPrimary },
  },
]);

export const stageTab = styleVariants({
  off: [stageTabBase],
  on: [
    stageTabBase,
    {
      backgroundColor: theme.surface,
      color: theme.accent,
      boxShadow: elevation[1],
      ':hover': { color: theme.accent },
    },
  ],
});

export const pickerBody = style([
  flex.COLUMN_FLEX,
  {
    flex: 1,
    minHeight: 0,
    gap: spacing.md,
    padding: spacing.lg,
    overflowY: 'auto',
  },
]);

export const pickerBar = style([flex.COLUMN_FLEX, { gap: '6px' }]);

export const rangeRow = style([
  flex.VERTICAL,
  { flexWrap: 'wrap', gap: '6px' },
]);

export const rangeInput = style([
  font.body,
  {
    width: '150px',
    height: '36px',
    padding: `0 ${spacing.sm}`,
    borderRadius: layout.radius.md,
    border: `1px solid ${theme.outline}`,
    backgroundColor: theme.surface,

    '::placeholder': { color: theme.textTertiary },
    ':focus': { borderColor: theme.accent },
  },
]);

export const pickerHint = style([font.caption, { color: theme.textSecondary }]);

/*
 * 칸 폭에 위쪽 한계를 두는 이유는, 그림을 미리 그려 두기 때문이다.
 * `1fr` 로 두면 칸이 300px 까지 늘어나 200px 로 구워 둔 그림이 늘어나 뭉갠다.
 * 아래쪽은 좁은 화면에서 알아볼 수 있는 선이다.
 */
export const pageGrid = style({
  display: 'grid',
  gap: spacing.md,
  gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 200px))',
  /* 쪽마다 모양이 달라도(가로 쪽) 같은 줄의 카드가 함께 늘어나지 않게 한다. */
  alignItems: 'start',
});

const pageCardBase = style([
  flex.COLUMN_FLEX,
  {
    gap: '6px',
    padding: '6px',
    borderRadius: layout.radius.md,
    border: `1.5px solid ${theme.outline}`,
    backgroundColor: theme.surface,
    transition: 'border-color 0.12s, box-shadow 0.12s',

    ':hover': { borderColor: theme.outlineStrong },
  },
]);

export const pageCard = style([pageCardBase]);

export const pageCardOn = style([
  pageCardBase,
  {
    borderColor: theme.accent,
    boxShadow: elevation[2],
  },
]);

/** 그림이 오기 전에도 자리를 잡아 둬야 격자가 흔들리지 않는다. 실제 비율은 도착하면 덮어쓴다. */
export const pageThumb = style([
  flex.CENTER,
  {
    width: '100%',
    aspectRatio: '1 / 1.414',
    borderRadius: layout.radius.sm,
    backgroundColor: theme.track,
    overflow: 'hidden',
    /*
     * 고르지 않은 쪽은 그림만 흐리게 둔다.
     * 카드째로 흐리면 쪽 번호와 단어 수까지 흐려져, 정작 고를 때 볼 것이 안 보인다.
     */
    opacity: 0.45,
    transition: 'opacity 0.12s',

    selectors: {
      [`${pageCardOn} &`]: { opacity: 1 },
      [`${pageCard}:hover &`]: { opacity: 0.75 },
    },
  },
]);

export const pageImage = style({
  display: 'block',
  width: '100%',
  height: '100%',
  /* 칸을 쪽 비율대로 잡아 뒀으니 채워도 잘리지 않는다. */
  objectFit: 'cover',
});

export const pageLoading = style([font.metric, { color: theme.textTertiary }]);

export const pageMeta = style([
  flex.BETWEEN,
  font.caption,
  { padding: '0 2px', color: theme.textSecondary },
]);

export const pageEmpty = style({ color: theme.textTertiary });

/* ── 첫 화면 ───────────────────────────────────────────────── */

/*
 * 화면 한가운데에 세운다.
 * 부모(#root)에 확정 높이가 없어 `100%` 는 auto 로 풀리므로 뷰포트 단위를 쓴다.
 * 주소창이 접혔다 펴지는 모바일까지 감안해 dvh 로 잡는다.
 */
export const landing = style([
  flex.COLUMN_CENTER,
  {
    gap: spacing.lg,
    minHeight: '100dvh',
    padding: spacing.xl,
  },
]);

export const landingBox = style({
  width: '100%',
  maxWidth: '520px',
});

export const landingTitle = style([
  font.appTitle,
  { textAlign: 'center', fontSize: '1.5rem' },
]);

export const landingLead = style([
  font.body,
  {
    maxWidth: '460px',
    color: theme.textSecondary,
    textAlign: 'center',
  },
]);

/* ── 패널 내부 ─────────────────────────────────────────────── */

export const section = style([flex.COLUMN_FLEX, { gap: spacing.md }]);

export const sectionHead = style([flex.BETWEEN, { gap: spacing.sm }]);

export const sectionTitle = style([font.sectionTitle]);

export const sectionNote = style([font.caption, { color: theme.textTertiary }]);

export const divider = style({
  height: '1px',
  backgroundColor: theme.outline,
});

export const sourceCard = style([
  flex.COLUMN_FLEX,
  {
    gap: '6px',
    padding: spacing.md,
    borderRadius: layout.radius.md,
    backgroundColor: theme.track,
  },
]);

export const sourceName = style([
  font.bodyStrong,
  {
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
  },
]);

export const sourceMeta = style([font.caption, { color: theme.textSecondary }]);

export const warning = style([
  font.caption,
  {
    padding: '8px 10px',
    borderRadius: layout.radius.sm,
    backgroundColor: theme.warnSoft,
    color: theme.warn,
  },
]);

export const optionList = style([flex.COLUMN_FLEX, { gap: '10px' }]);

export const seedRow = style([flex.BETWEEN, { gap: spacing.sm }]);

export const seedValue = style([
  font.label,
  {
    color: theme.textSecondary,
    fontVariantNumeric: 'tabular-nums',
  },
]);

/* ── 단어 고르기 ───────────────────────────────────────────── */

export const search = style([
  font.body,
  {
    width: '100%',
    height: '34px',
    padding: `0 ${spacing.sm}`,
    borderRadius: layout.radius.md,
    border: `1px solid ${theme.outline}`,
    backgroundColor: theme.surface,

    '::placeholder': { color: theme.textTertiary },
    ':focus': { borderColor: theme.accent },
  },
]);

export const bulkRow = style([flex.VERTICAL, { flexWrap: 'wrap', gap: '6px' }]);

export const bulkButton = style([
  font.caption,
  {
    height: '28px',
    padding: '0 10px',
    borderRadius: layout.radius.pill,
    border: `1px solid ${theme.outline}`,
    color: theme.textSecondary,

    ':hover': { borderColor: theme.outlineStrong, color: theme.textPrimary },
  },
]);

export const chipList = style([
  flex.FLEX,
  {
    flexWrap: 'wrap',
    gap: '6px',
    maxHeight: '320px',
    padding: '2px',
    overflowY: 'auto',
  },
]);

export const chip = style([
  flex.VERTICAL,
  font.caption,
  {
    gap: '5px',
    height: '28px',
    padding: '0 10px',
    borderRadius: layout.radius.pill,
    border: `1px solid ${theme.outline}`,
    backgroundColor: theme.surface,
    color: theme.textPrimary,

    ':hover': { borderColor: theme.accent },
  },
]);

export const chipExcluded = style([
  chip,
  {
    borderStyle: 'dashed',
    backgroundColor: 'transparent',
    color: theme.textTertiary,
    textDecoration: 'line-through',
  },
]);

/* ── 뜻이 있을 때의 단어 목록 ───────────────────────────────
 * 뜻은 길이가 제각각이라 알약형 칩에 넣으면 줄바꿈이 나고 모양이 무너진다.
 * 한 줄에 하나씩, 단어는 왼쪽 고정 폭, 뜻은 남는 폭에서 말줄임으로 둔다.
 */

export const wordList = style([
  flex.COLUMN_FLEX,
  {
    gap: '1px',
    maxHeight: '320px',
    overflowY: 'auto',
    borderRadius: layout.radius.md,
    border: `1px solid ${theme.outline}`,
    backgroundColor: theme.surface,
  },
]);

export const wordRow = style([
  flex.VERTICAL,
  {
    gap: spacing.sm,
    width: '100%',
    padding: '7px 10px',
    textAlign: 'left',
    transition: 'background-color 0.12s',

    ':hover': { backgroundColor: theme.track },

    selectors: {
      '&:not(:last-child)': {
        boxShadow: `inset 0 -1px 0 ${theme.gray[100]}`,
      },
    },
  },
]);

export const wordRowExcluded = style([
  wordRow,
  { opacity: 0.4, textDecoration: 'line-through' },
]);

export const rowWord = style([
  font.label,
  {
    flexShrink: 0,
    minWidth: '84px',
    maxWidth: '40%',
    color: theme.textPrimary,
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
  },
]);

export const rowMeaning = style([
  font.caption,
  {
    flex: 1,
    minWidth: 0,
    color: theme.textSecondary,
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
  },
]);

export const chipCount = style({
  color: theme.textTertiary,
  fontVariantNumeric: 'tabular-nums',
  textDecoration: 'none',
});

export const emptyWords = style([
  font.caption,
  { padding: spacing.md, color: theme.textTertiary, textAlign: 'center' },
]);

export const elevated = style({ boxShadow: elevation[1] });
