import { useNativeLayoutTarget } from './test-support/native-layout/NativeLayoutChecks';
import { useMemo } from 'react';
import { StyleSheet, Switch, Text, View } from 'react-native';
import { getThemeStyles } from './themeStyles';

export function StrokeOrderControl({ enabled, isDarkMode, onChange }: {
  enabled: boolean;
  isDarkMode: boolean;
  onChange: (enabled: boolean) => void;
}) {
  const row = useNativeLayoutTarget('stroke-control');
  const label = useNativeLayoutTarget('stroke-control-text', { parent: 'stroke-control', text: true });
  const styles = useMemo(() => getThemeStyles(baseStyles, isDarkMode), [isDarkMode]);
  return (
    <View {...row} style={styles.strokeOrderRow}>
      <Text {...label} style={styles.strokeOrderLabel}>Stroke order</Text>
      <Switch
        accessibilityLabel="Stroke order"
        accessibilityState={{ checked: enabled }}
        value={enabled}
        onValueChange={onChange}
      />
    </View>
  );
}

const baseStyles = StyleSheet.create({
  strokeOrderRow: { minHeight: 48, minWidth: 150, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, paddingHorizontal: 4 },
  strokeOrderLabel: { flexShrink: 1, color: '#53655A', fontSize: 12, fontWeight: '600' },
});
