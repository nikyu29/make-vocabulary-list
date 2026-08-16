import { style, styleVariants } from '@vanilla-extract/css';
import { flex, font, layout, theme } from '@/styles';

const root = style([
  flex.CENTER,
  font.label,
  {
    gap: '6px',
    height: '36px',
    padding: '0 14px',
    borderRadius: layout.radius.md,
    whiteSpace: 'nowrap',
    transition: 'background-color 0.12s, color 0.12s, border-color 0.12s',

    ':disabled': {
      cursor: 'not-allowed',
      opacity: 0.45,
    },
  },
]);

export const base = styleVariants({
  primary: [
    root,
    {
      backgroundColor: theme.accent,
      color: theme.onAccent,
      selectors: {
        '&:hover:not(:disabled)': { backgroundColor: theme.accentStrong },
      },
    },
  ],
  secondary: [
    root,
    {
      backgroundColor: theme.surface,
      color: theme.textPrimary,
      border: `1px solid ${theme.outline}`,
      selectors: {
        '&:hover:not(:disabled)': { backgroundColor: theme.track },
      },
    },
  ],
  ghost: [
    root,
    {
      color: theme.textSecondary,
      selectors: {
        '&:hover:not(:disabled)': {
          backgroundColor: theme.track,
          color: theme.textPrimary,
        },
      },
    },
  ],
});

export const full = style({
  width: '100%',
});
