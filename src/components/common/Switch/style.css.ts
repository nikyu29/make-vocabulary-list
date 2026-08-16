import { style } from '@vanilla-extract/css';
import { flex, font, theme } from '@/styles';

export const row = style([
  flex.VERTICAL,
  {
    /*
     * 숨긴 checkbox 를 이 안에 가둔다. 기준이 될 조상이 없으면 컨테이닝 블록이
     * 문서가 되어, 패널의 overflow 클리핑을 빠져나가 문서 높이를 늘려 버린다.
     */
    position: 'relative',
    gap: '10px',
    cursor: 'pointer',
    userSelect: 'none',
  },
]);

/* 스위치 모양은 직접 그리고, 접근성은 진짜 checkbox 가 담당한다. */
export const input = style({
  position: 'absolute',
  width: '1px',
  height: '1px',
  opacity: 0,
  pointerEvents: 'none',
});

export const track = style({
  flexShrink: 0,
  width: '34px',
  height: '20px',
  padding: '2px',
  borderRadius: '999px',
  backgroundColor: theme.gray[300],
  transition: 'background-color 0.14s',

  selectors: {
    /* 실제 포커스는 숨긴 checkbox 가 받고, 링은 이 트랙에 그린다. */
    [`${input}:focus-visible ~ &`]: {
      outline: `2px solid ${theme.accent}`,
      outlineOffset: '2px',
    },
  },
});

export const trackOn = style([track, { backgroundColor: theme.accent }]);

export const thumb = style({
  display: 'block',
  width: '16px',
  height: '16px',
  borderRadius: '999px',
  backgroundColor: theme.surface,
  transform: 'translateX(0)',
  transition: 'transform 0.14s',
});

export const thumbOn = style([thumb, { transform: 'translateX(14px)' }]);

export const label = style([font.body, { color: theme.textPrimary }]);
