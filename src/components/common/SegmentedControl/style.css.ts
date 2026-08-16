import { style } from '@vanilla-extract/css';
import { elevation, flex, font, layout, theme } from '@/styles';

export const field = style([flex.COLUMN_FLEX, { gap: '6px' }]);

export const label = style([font.label, { color: theme.textSecondary }]);

export const track = style([
  flex.FLEX,
  {
    gap: '2px',
    padding: '3px',
    borderRadius: layout.radius.md,
    backgroundColor: theme.track,
  },
]);

export const item = style([
  flex.CENTER,
  font.label,
  {
    flex: 1,
    height: '30px',
    padding: '0 8px',
    borderRadius: '7px',
    color: theme.textSecondary,
    whiteSpace: 'nowrap',
    transition: 'background-color 0.12s, color 0.12s',

    ':hover': { color: theme.textPrimary },
  },
]);

export const itemSelected = style([
  item,
  {
    backgroundColor: theme.surface,
    color: theme.accent,
    boxShadow: elevation[1],

    ':hover': { color: theme.accent },
  },
]);
