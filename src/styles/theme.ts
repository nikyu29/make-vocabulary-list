const gray = {
  900: '#14161A',
  700: '#343A40',
  500: '#6B7280',
  400: '#9CA3AF',
  300: '#D1D5DB',
  200: '#E5E7EB',
  100: '#F1F3F5',
  50: '#F8F9FB',
  0: '#FFFFFF',
} as const;

const theme = {
  gray,

  background: gray[50],
  surface: gray[0],
  track: gray[100],

  accent: '#4263EB',
  accentSoft: '#EDF0FF',
  accentStrong: '#31489F',
  onAccent: '#FFFFFF',

  warn: '#B45309',
  warnSoft: '#FFFBEB',
  ok: '#15803D',
  error: '#B91C1C',
  errorSoft: '#FEF2F2',

  outline: gray[200],
  outlineStrong: gray[300],

  textPrimary: gray[900],
  textSecondary: gray[500],
  textTertiary: gray[400],

  /** 인쇄물은 화면 색을 쓰지 않는다. 잉크는 검정, 보조선은 옅은 회색. */
  print: {
    ink: '#000000',
    line: '#B8BCC4',
    faint: '#8A8F98',
  },
} as const;

export default theme;
