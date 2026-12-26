// Shared colour roles for interface copy. Drawing ink and tracing artwork have
// separate contracts; changing text contrast must not recolour instructional art.
export const THEME_COLORS = {
  light: {
    primaryText: '#26312B',
    secondaryText: '#425648',
    selectedText: '#394A3F',
    page: '#F4EFE4',
    surface: '#FFFEFC',
    control: '#E9ECE6',
    selected: '#DDE8DD',
    pressed: '#D3DFD2',
  },
  dark: {
    primaryText: '#F1F1E9',
    secondaryText: '#BBCABE',
    selectedText: '#E1E9E0',
    page: '#151B17',
    surface: '#202824',
    control: '#2D3630',
    selected: '#344A3B',
    pressed: '#3A5141',
  },
} as const;

// Option C (#149): readable guide plus a canvas-coloured ink boundary.
// Plan B is the same guide fill with inkSeparationWidth set to 0 in both themes.
// Width is the boundary on each side, scaled like learner ink by the tracer.
const TRACING_APPEARANCE = {
  light: { guideFill: '#718477', guideOpacity: 0.88, inkSeparationColor: THEME_COLORS.light.surface, inkSeparationWidth: 1.2,
    strokeCueColor: '#263F31', strokeCueText: '#FFFFFF', strokeStartColor: '#A33D16' },
  dark: { guideFill: '#A1BFA7', guideOpacity: 0.54, inkSeparationColor: THEME_COLORS.dark.surface, inkSeparationWidth: 1.2,
    strokeCueColor: '#D2E8D6', strokeCueText: '#172720', strokeStartColor: '#FFBF69' },
} as const;

export const getTracingAppearance = (isDarkMode: boolean) =>
  TRACING_APPEARANCE[isDarkMode ? 'dark' : 'light'];

type TextColourRole = 'primaryText' | 'secondaryText' | 'selectedText';

export const getThemeColors = (isDarkMode: boolean) =>
  THEME_COLORS[isDarkMode ? 'dark' : 'light'];

// Legacy literal mappings support styles not yet migrated to explicit roles.
const darkBackgroundColors: Record<string, string> = {
  '#F4EFE4': THEME_COLORS.dark.page,
  '#F4F4F0': '#1B221E',
  '#F3F4EF': '#2B332D',
  '#FFFEFC': THEME_COLORS.dark.surface,
  '#E9ECE6': THEME_COLORS.dark.control,
  '#ECEDE8': '#28302B',
  '#ECEDE9': '#292F2B',
  '#DDE8DD': THEME_COLORS.dark.selected,
  '#E2EEE0': '#304837',
  '#F6E5E1': '#4E3030',
  '#A6ADA4': '#46514A',
  '#D3DFD2': THEME_COLORS.dark.pressed,
};

const darkTextColors: Record<string, string> = {
  '#26312B': THEME_COLORS.dark.primaryText,
  '#394A3F': THEME_COLORS.dark.selectedText,
  '#39443E': '#DCE5DD',
  '#526D5D': '#A8C4AB',
  '#53655A': '#B7C6B8',
  '#718477': '#A1BFA7',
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

type ThemedStyles<T, Roles> = {
  [Name in keyof T]: Name extends keyof Roles ? T[Name] & { color: string } : T[Name];
};

export const getThemeStyles = <
  T extends Record<string, object>,
  Roles extends Partial<Record<keyof T, TextColourRole>> = Record<never, never>,
>(
  styles: T,
  isDarkMode: boolean,
  textRoles: Roles = {} as Roles,
): ThemedStyles<T, Roles> => {
  const colours = getThemeColors(isDarkMode);

  const themedStyles = Object.fromEntries(
    Object.entries(styles).map(([name, style]) => {
      const themedStyle = Object.fromEntries(
        Object.entries(style).map(([property, value]) => {
          if (!isDarkMode || typeof value !== 'string') return [property, value];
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
      const role = (textRoles as Partial<Record<string, TextColourRole>>)[name];
      return [name, role ? { ...themedStyle, color: colours[role] } : themedStyle];
    }),
  );

  return themedStyles as ThemedStyles<T, Roles>;
};

const DARK_THEME_INK_COLORS: Record<string, string> = {
  '#27312D': '#F1F1E9',
  '#4577A8': '#78ACDD',
  '#C45B4D': '#F08373',
  '#548267': '#85C99E',
  '#C18A35': '#F0BD65',
};
// Persisted values identify inks; display variants can change independently.
const LIGHT_THEME_INK_COLORS: Record<string, string> = {
  '#C18A35': '#96651F',
};
export const getThemeInkColor = (color: string, isDarkMode: boolean) =>
  (isDarkMode ? DARK_THEME_INK_COLORS : LIGHT_THEME_INK_COLORS)[color] ?? color;
