
export const lightTheme = {
  colors: {
    background: '#F8F7FC',
    surface: '#FFFFFF',
    primary: '#7357E8',
    secondary: '#A18AFF',
    text: '#24212F',
    textSecondary: '#888494',
    border: '#EAE7F2',
    danger: '#EF5350',
    success: '#43A886',
    white: '#FFFFFF',
  },
};

export const darkTheme = {
  colors: {
    background: '#17151F',
    surface: '#24212F',
    primary: '#A18AFF',
    secondary: '#7357E8',
    text: '#FFFFFF',
    textSecondary: '#AAA5B8',
    border: '#393545',
    danger: '#FF7070',
    success: '#55C9A1',
    white: '#FFFFFF',
  },
};

export type AppTheme = typeof lightTheme;
