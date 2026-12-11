export const lightTheme = {
  colors: {
    background: '#F7F6FA',
    surface: '#FFFFFF',
    surfaceMuted: '#F0EEF6',
    primary: '#7155D9',
    primaryStrong: '#7155D9',
    secondary: '#A18AFF',
    accentSoft: '#EEE9FF',
    text: '#24212F',
    textSecondary: '#858190',
    border: '#E8E5EF',
    danger: '#D94C58',
    success: '#31866D',
    white: '#FFFFFF',
  },
};

export const darkTheme = {
  colors: {
    background: '#17151E',
    surface: '#24212D',
    surfaceMuted: '#302C3A',
    primary: '#A992FF',
    primaryStrong: '#6046A8',
    secondary: '#8E75EA',
    accentSoft: '#352D4C',
    text: '#F5F3FA',
    textSecondary: '#AAA6B5',
    border: '#3A3645',
    danger: '#FF8088',
    success: '#65C9A6',
    white: '#FFFFFF',
  },
};

export const noteColors = {
  lavender: { light: '#F0ECFF', dark: '#332D49' },
  peach: { light: '#FFF0E8', dark: '#49332D' },
  mint: { light: '#E8F5EF', dark: '#294239' },
  sky: { light: '#E9F1FC', dark: '#29394C' },
  butter: { light: '#F8F1D9', dark: '#48402A' },
} as const;

export type NoteColor = keyof typeof noteColors;

export const noteCategories = [
  'Personal',
  'Work',
  'Ideas',
  'Study',
  'Other',
] as const;

export type NoteCategory = (typeof noteCategories)[number] | (string & {});

export type AppTheme = {
  colors: {
    [Key in keyof typeof lightTheme.colors]: string;
  };
};
