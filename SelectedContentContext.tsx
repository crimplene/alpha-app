import { useNativeLayoutTarget } from './test-support/native-layout/NativeLayoutChecks';
import { Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { CHARACTER_SOURCES, type resolveTemplateSelection } from './characterCatalog';
import { getThemeColors } from './themeStyles';

export function SelectedContentContext({ selection, isDarkMode, onChoose }: {
  selection: ReturnType<typeof resolveTemplateSelection>;
  isDarkMode: boolean;
  onChoose: () => void;
}) {
  const { fontScale, width, height } = useWindowDimensions();
  const clip = width > height ? 'controls' : undefined;
  const contextTarget = useNativeLayoutTarget('selected-content', { clip });
  const nameTarget = useNativeLayoutTarget('selected-name', { parent: 'selected-content', clip, text: true });
  const chooseTarget = useNativeLayoutTarget('choose-template', { parent: 'selected-content', clip });
  const choiceText = useNativeLayoutTarget('choose-template-text', { parent: 'choose-template', clip, text: true });
  const colors = getThemeColors(isDarkMode);
  const template = selection?.template;
  const isWord = selection?.source === 'words';
  const label = isWord ? 'Choose word' : 'Choose character';
  const stackChoice = fontScale >= 1.3;
  return (
    <View {...contextTarget} testID="selected-content-context" style={styles.context}>
      <Text style={[styles.group, { color: colors.secondaryText }]}>{CHARACTER_SOURCES[selection?.source ?? 'alphabet'].title}</Text>
      <View testID="selected-content-choice-row" style={[styles.row, stackChoice && styles.stackedRow]}>
        {template && (
          <View style={[styles.pair, { flexBasis: stackChoice ? 'auto' : 160 * fontScale }]}>
            <Text {...nameTarget} accessibilityLabel={`Selected ${isWord ? 'word' : 'character'}: ${template.transliteration}, ${template.letter}`}
              style={[styles.name, { color: colors.primaryText }]}>{template.transliteration}</Text>
          </View>
        )}
        <Pressable {...chooseTarget} accessibilityRole="button" accessibilityLabel={label} accessibilityHint="Opens the template picker."
          onPress={onChoose} style={({ pressed }) => [styles.choose, { backgroundColor: pressed ? colors.pressed : colors.selected }]}>
          <Text {...choiceText} style={[styles.chooseText, { color: colors.selectedText }]}>{label}</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  context: { width: '100%', gap: 8 },
  group: { fontSize: 12, fontWeight: '600' },
  row: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 },
  stackedRow: { flexDirection: 'column', alignItems: 'stretch' },
  pair: { flexDirection: 'row', flexGrow: 1, flexShrink: 1, maxWidth: '100%', minWidth: 0, alignItems: 'center', gap: 10 },
  name: { fontSize: 20, fontWeight: '600', flexShrink: 1 },
  choose: { minHeight: 48, paddingHorizontal: 10, paddingVertical: 8, justifyContent: 'center', borderRadius: 12 },
  chooseText: { fontSize: 14, fontWeight: '600' },
});
