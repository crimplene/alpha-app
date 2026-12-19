import Svg, { Path } from 'react-native-svg';
import { getThemeColors } from './themeStyles';

const paths = {
  pen: 'M4 20l1-5L16 4l4 4L9 19z M13 7l4 4 M4 20l5-1',
  eraser: 'M4 14l9-10 7 7-8 9H9z M8 10l8 7 M12 20h8',
  clear: 'M5 5l14 14 M19 5L5 19',
} as const;

// A consistent outline set using the existing SVG dependency. The visible word
// supplies the name; these decorative marks must not add spoken duplicates.
export function DrawingToolIcon({ name, isDarkMode, disabled = false }: {
  name: keyof typeof paths;
  isDarkMode: boolean;
  disabled?: boolean;
}) {
  return (
    <Svg
      testID={`tool-icon-${name}`}
      width={20}
      height={20}
      viewBox="0 0 24 24"
      accessible={false}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <Path
        testID={`tool-icon-path-${name}`}
        d={paths[name]}
        stroke={getThemeColors(isDarkMode).secondaryText}
        opacity={disabled ? 0.45 : 1}
        strokeWidth={1.8}
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
    </Svg>
  );
}
