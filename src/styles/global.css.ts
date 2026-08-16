import { globalFontFace, globalStyle } from '@vanilla-extract/css';
import theme from './theme';

export const pretendard = 'Pretendard';

/* gh/orioncactus 경로는 404 다. npm 배포본을 쓴다. */
globalFontFace(pretendard, {
  src: 'url("https://cdn.jsdelivr.net/npm/pretendard@1.3.9/dist/web/variable/woff2/PretendardVariable.woff2") format("woff2-variations")',
  fontWeight: '45 920',
  fontStyle: 'normal',
  fontDisplay: 'swap',
});

globalStyle('*, *::before, *::after', {
  margin: 0,
  padding: 0,
  boxSizing: 'border-box',
});

globalStyle('html, body, #root', {
  width: '100%',
  minHeight: '100vh',
});

globalStyle('html', {
  fontSize: '16px',
});

globalStyle('body', {
  /* 인쇄물이 기기마다 달라지지 않도록 웹폰트를 앞에 둔다. */
  fontFamily: `${pretendard}, -apple-system, system-ui, 'Segoe UI', Roboto, sans-serif`,
  fontSize: '0.875rem',
  color: theme.textPrimary,
  backgroundColor: theme.background,
  WebkitFontSmoothing: 'antialiased',
  MozOsxFontSmoothing: 'grayscale',
});

globalStyle('button', {
  border: 'none',
  background: 'none',
  cursor: 'pointer',
  fontFamily: 'inherit',
  color: 'inherit',
});

globalStyle('input, select', {
  border: 'none',
  outline: 'none',
  fontFamily: 'inherit',
  color: 'inherit',
});

globalStyle('ul, ol', {
  listStyle: 'none',
});

globalStyle(':focus-visible', {
  outline: `2px solid ${theme.accent}`,
  outlineOffset: '2px',
});

/* 인쇄할 때는 화면 배경을 걷어내고, 시트가 자기 높이대로 흐르게 둔다. */
globalStyle('html, body, #root', {
  '@media': {
    print: {
      width: 'auto',
      minHeight: 0,
      backgroundColor: '#FFFFFF',
    },
  },
});

globalStyle('*', {
  '@media': {
    print: {
      // 배경색과 테두리가 빠지면 표가 무너져서 강제로 살린다.
      WebkitPrintColorAdjust: 'exact',
      printColorAdjust: 'exact',
    },
  },
});
