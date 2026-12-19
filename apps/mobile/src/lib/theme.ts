import { colours } from '@jamii/brand';

export { colours };

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const;
export const radius = { sm: 8, md: 12, lg: 16, pill: 999 } as const;

export const type = {
  display: { fontSize: 28, fontWeight: '700' as const, letterSpacing: -0.5, color: colours.clay },
  title: { fontSize: 20, fontWeight: '700' as const, color: colours.clay },
  heading: { fontSize: 16, fontWeight: '600' as const, color: colours.clay },
  body: { fontSize: 15, lineHeight: 22, color: colours.clay700 },
  small: { fontSize: 13, lineHeight: 18, color: colours.clay500 },
} as const;
