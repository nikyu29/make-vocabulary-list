import { style } from '@vanilla-extract/css';
import { PAGE } from '@/constants';
import { elevation, flex, theme } from '@/styles';

/** 미리보기 배율. 인쇄할 때는 무시된다. */
export const SHEET_SCALE_VAR = '--sheet-scale';

export const stack = style([
  flex.COLUMN_VERTICAL,
  {
    gap: '20px',
    transform: `scale(var(${SHEET_SCALE_VAR}, 1))`,
    transformOrigin: 'top center',

    '@media': {
      print: {
        gap: 0,
        transform: 'none',
      },
    },
  },
]);

/* 머리말도 꼬리말도 없으므로 여백 안쪽이 전부 문제 자리다. */
export const page = style({
  flexShrink: 0,
  width: `${PAGE.width}mm`,
  height: `${PAGE.height}mm`,
  padding: `${PAGE.padding}mm`,
  backgroundColor: '#FFFFFF',
  color: theme.print.ink,
  boxShadow: elevation[3],
  breakAfter: 'page',
  breakInside: 'avoid',
  overflow: 'hidden',

  selectors: {
    '&:last-child': { breakAfter: 'auto' },
  },

  '@media': {
    print: {
      boxShadow: 'none',
    },
  },
});

/** 세로로 먼저 채운다. 단어장은 위에서 아래로 읽는 게 자연스럽다. */
export const grid = style({
  display: 'grid',
  height: '100%',
  gridAutoFlow: 'column',
  columnGap: '8mm',
});

export const row = style([
  flex.VERTICAL,
  {
    gap: '2mm',
    minWidth: 0,
    paddingBottom: '0.8mm',
  },
]);

export const index = style({
  flexShrink: 0,
  minWidth: '7mm',
  fontSize: '0.75em',
  color: theme.print.faint,
  fontVariantNumeric: 'tabular-nums',
});

export const checkbox = style({
  flexShrink: 0,
  width: '3.2mm',
  height: '3.2mm',
  border: `0.3mm solid ${theme.print.line}`,
  borderRadius: '0.5mm',
});

export const word = style({
  flexShrink: 0,
  maxWidth: '60%',
  fontWeight: 600,
  letterSpacing: '-0.01em',
  overflow: 'hidden',
  textOverflow: 'ellipsis',
  whiteSpace: 'nowrap',
});

/** 뜻은 영어 단어보다 길어서 자리를 더 준다. */
export const meaning = style([
  word,
  {
    maxWidth: '84%',
    fontWeight: 500,
  },
]);

/* 답란은 최소한만 지키고 나머지는 문제에 양보한다. 잘린 문제는 못 푼다. */
export const answerLine = style({
  flex: 1,
  minWidth: '6mm',
  height: '0.9em',
  borderBottom: `0.25mm dotted ${theme.print.line}`,
});
