const darkBackgroundColors: Record<string, string> = {
  '#F4EFE4': '#151B17',
  '#F4F4F0': '#1B221E',
  '#F3F4EF': '#2B332D',
  '#FFFEFC': '#202824',
  '#E9ECE6': '#2D3630',
  '#ECEDE8': '#28302B',
  '#ECEDE9': '#292F2B',
  '#DDE8DD': '#344A3B',
  '#E2EEE0': '#304837',
  '#F6E5E1': '#4E3030',
  '#A6ADA4': '#46514A',
};

const darkTextColors: Record<string, string> = {
  '#26312B': '#F1F1E9',
  '#394A3F': '#E1E9E0',
  '#39443E': '#DCE5DD',
  '#526D5D': '#A8C4AB',
  '#53655A': '#B7C6B8',
  '#718477': '#A1BFA7',
  '#7E877F': '#AAB5AB',
  '#858B84': '#9BA69D',
  '#929790': '#A5AFA6',
  '#A0A49D': '#9DA8A0',
  '#A33B32': '#F18C81',
  '#446C48': '#9BCB9D',
  '#B8BCB5': '#7E8980',
};

const darkBorderColors: Record<string, string> = {
  '#E8E8E2': '#3A443D',
  '#E4E6DF': '#3B443F',
  '#9EAF9F': '#627967',
  '#718F72': '#6E9974',
  '#C77A70': '#B86F67',
  '#B9C6B9': '#607663',
};

export const getThemeStyles = <T extends Record<string, object>>(
  styles: T,
  isDarkMode: boolean,
): T => {
  if (!isDarkMode) return styles;

  const themedStyles = Object.fromEntries(
    Object.entries(styles).map(([name, style]) => {
      const themedStyle = Object.fromEntries(
        Object.entries(style).map(([property, value]) => {
          if (typeof value !== 'string') return [property, value];
          if (property === 'backgroundColor') {
            return [property, darkBackgroundColors[value] ?? value];
          }
          if (property === 'color') {
            return [property, darkTextColors[value] ?? value];
          }
          if (property.toLowerCase().endsWith('color')) {
            return [property, darkBorderColors[value] ?? value];
          }
          return [property, value];
        }),
      );
      return [name, themedStyle];
    }),
  );

  return themedStyles as T;
};

const DARK_THEME_INK_COLORS: Record<string, string> = {
  '#27312D': '#F1F1E9',
  '#4577A8': '#78ACDD',
  '#C45B4D': '#F08373',
  '#548267': '#85C99E',
  '#C18A35': '#F0BD65',
};
export const getThemeInkColor = (color: string, isDarkMode: boolean) =>
  isDarkMode ? DARK_THEME_INK_COLORS[color] ?? color : color;
