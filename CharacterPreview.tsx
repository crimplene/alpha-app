import { useNativeLayoutTarget } from './test-support/native-layout/NativeLayoutChecks';
import { StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { type GuideArtwork } from './characterGuideArtwork';
import { getThemeColors } from './themeStyles';

// A read-only catalog preview. Guide fitting, stroke cues and ink stay in the tracer.
export function CharacterPreview({ artwork, height, frameHeight = height, fullWidth = false, visible = true, isDarkMode, accessibilityLabel, testID }: {
  artwork: GuideArtwork;
  height: number;
  frameHeight?: number;
  fullWidth?: boolean;
  visible?: boolean;
  isDarkMode: boolean;
  accessibilityLabel: string;
  testID: string;
}) {
  const target = useNativeLayoutTarget(testID === 'quiz-answer-slot' ? 'quiz-answer' : testID, { parent: testID === 'quiz-answer-slot' ? 'quiz-pair' : undefined });
  const outline = artwork.kind === 'vector' ? artwork.outline : null;
  return (
    <View
      {...target}
      testID={testID}
      accessible={visible}
      accessibilityRole="image"
      accessibilityLabel={visible ? accessibilityLabel : undefined}
      aria-hidden={!visible}
      accessibilityElementsHidden={!visible}
      importantForAccessibility={visible ? 'auto' : 'no-hide-descendants'}
      style={[styles.frame, { width: fullWidth ? '100%' : height * (outline?.aspectRatio ?? 1), height: frameHeight, opacity: visible ? 1 : 0 }]}
    >
      {visible && outline && (
        <Svg testID="character-preview-vector" width="100%" height={height}
          viewBox={`-2 -2 ${outline.aspectRatio * 100 + 4} 104`} preserveAspectRatio="xMidYMid meet" accessible={false}>
          <Path testID="character-preview-path" d={outline.path} fill={getThemeColors(isDarkMode).primaryText} />
        </Svg>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  frame: { maxWidth: '100%', flexShrink: 0, justifyContent: 'center', alignItems: 'center' },
});
