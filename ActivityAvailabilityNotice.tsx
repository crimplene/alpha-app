import { Pressable, StyleSheet, Text, View } from 'react-native';
import { getThemeColors } from './themeStyles';
import { useNativeLayoutTarget } from './test-support/native-layout/NativeLayoutChecks';

export function ActivityAvailabilityNotice({ activities, isLandscape, isDarkMode, onChooseAlphabet }: {
  activities: string[];
  isLandscape: boolean;
  isDarkMode: boolean;
  onChooseAlphabet?: () => void;
}) {
  const colors = getThemeColors(isDarkMode);
  const clip = isLandscape ? 'controls' : undefined;
  const target = useNativeLayoutTarget('activity-notice', { clip });
  const copy = useNativeLayoutTarget('activity-notice-text', { parent: 'activity-notice', clip, text: true });
  const choice = useNativeLayoutTarget('choose-supported-content', { parent: 'activity-notice', clip });
  const choiceText = useNativeLayoutTarget('choose-supported-content-text', { parent: 'choose-supported-content', clip, text: true });
  return (
    <View {...target} style={styles.notice}>
      <View style={styles.copy}>
        <Text {...copy} style={[styles.text, { color: colors.primaryText }]}>
          {activities.join(' and ')} {activities.length === 1 ? 'is' : 'are'} unavailable for this selection.
        </Text>
        {onChooseAlphabet && <Text style={[styles.text, { color: colors.secondaryText }]}>Available for Alphabet.</Text>}
      </View>
      {onChooseAlphabet && (
        <Pressable {...choice} accessibilityRole="button" accessibilityLabel="Choose Alphabet"
          onPress={onChooseAlphabet}
          style={({ pressed }) => [styles.choose, { backgroundColor: pressed ? colors.pressed : colors.selected }]}>
          <Text {...choiceText} style={[styles.choiceText, { color: colors.selectedText }]}>Choose Alphabet</Text>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  notice: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 },
  copy: { flexGrow: 1, flexShrink: 1, flexBasis: 160, gap: 2 },
  text: { fontSize: 12 },
  choose: { minHeight: 48, paddingHorizontal: 10, paddingVertical: 8, borderRadius: 12, justifyContent: 'center' },
  choiceText: { fontSize: 12, fontWeight: '600' },
});
