import { style } from '@vanilla-extract/css';
import { flex, font, layout, theme } from '@/styles';

export const field = style([flex.BETWEEN, { gap: '12px' }]);

export const label = style([
  font.label,
  { color: theme.textSecondary, fontStyle: 'normal' },
]);

export const hint = style([
  font.caption,
  {
    marginLeft: '6px',
    color: theme.textTertiary,
    fontStyle: 'normal',
  },
]);

export const control = style([
  flex.VERTICAL,
  {
    flexShrink: 0,
    gap: '2px',
    padding: '2px',
    borderRadius: layout.radius.md,
    backgroundColor: theme.track,
  },
]);

export const step = style([
  flex.CENTER,
  {
    width: '26px',
    height: '26px',
    borderRadius: '7px',
    fontSize: '1rem',
    color: theme.textSecondary,

    ':hover': { backgroundColor: theme.surface, color: theme.textPrimary },
    ':disabled': { cursor: 'not-allowed', opacity: 0.3 },
  },
]);

export const value = style([
  flex.CENTER,
  font.label,
  {
    minWidth: '38px',
    fontVariantNumeric: 'tabular-nums',
  },
]);

export const suffix = style([
  font.caption,
  { marginLeft: '2px', color: theme.textTertiary, fontStyle: 'normal' },
]);
