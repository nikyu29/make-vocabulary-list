import { style } from '@vanilla-extract/css';
import { flex, font, layout, theme } from '@/styles';

export const zone = style([
  flex.COLUMN_CENTER,
  {
    gap: '12px',
    padding: '48px 24px',
    borderRadius: layout.radius.lg,
    border: `1.5px dashed ${theme.outlineStrong}`,
    backgroundColor: theme.surface,
    textAlign: 'center',
    transition: 'border-color 0.12s, background-color 0.12s',
  },
]);

export const zoneCompact = style([zone, { gap: '8px', padding: '20px 16px' }]);

export const dragging = style({
  borderColor: theme.accent,
  backgroundColor: theme.accentSoft,
});

export const busy = style({
  borderStyle: 'solid',
  borderColor: theme.outline,
});

export const input = style({
  display: 'none',
});

export const title = style([font.bodyStrong, { color: theme.textPrimary }]);

export const pick = style([
  font.label,
  {
    height: '34px',
    padding: '0 16px',
    borderRadius: layout.radius.md,
    backgroundColor: theme.accent,
    color: theme.onAccent,

    ':hover': { backgroundColor: theme.accentStrong },
  },
]);

export const hint = style([font.caption, { color: theme.textTertiary }]);

export const error = style([font.caption, { color: theme.error }]);
