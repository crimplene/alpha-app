import Slider from '@react-native-community/slider';
import { useMemo, useRef, useState, type ComponentRef } from 'react';
import { AccessibilityInfo, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { type AppTheme } from './appearancePreferences';
import { INK_COLORS, PEN_THICKNESSES } from './drawingPreferences';
import { getThemeInkColor, getThemeStyles, THEME_COLORS } from './themeStyles';

const APP_THEMES: { value: AppTheme; label: string }[] = [
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
];

type AppSettingsProps = {
  isLandscape: boolean;
  inkColor: string;
  penWidth: number;
  appTheme: AppTheme;
  preferencesError: string | null;
  appThemeError: string | null;
  onInkColorChange: (color: string) => void;
  onPenWidthChange: (width: number) => void;
  onAppThemeChange: (theme: AppTheme) => void;
};

export function AppSettings({
  isLandscape, inkColor, penWidth, appTheme, preferencesError,
  appThemeError, onInkColorChange, onPenWidthChange, onAppThemeChange,
}: AppSettingsProps) {
  const [settingsOpen, setSettingsOpen] = useState(false);
  const trigger = useRef<ComponentRef<typeof View>>(null);
  const done = useRef<ComponentRef<typeof View>>(null);
  const content = useRef<ComponentRef<typeof ScrollView>>(null);
  const isDarkMode = appTheme === 'dark';
  const styles = useMemo(() => getThemeStyles(baseStyles, isDarkMode, {
    selectedThemeOptionText: 'selectedText',
    activeThicknessLabel: 'selectedText',
    inkSettingsTitle: 'primaryText',
    themeOptionText: 'secondaryText',
    thicknessLabel: 'secondaryText',
  }), [isDarkMode]);
  const focusTrigger = () => {
    trigger.current?.focus();
    if (Platform.OS !== 'web' && trigger.current) AccessibilityInfo.sendAccessibilityEvent(trigger.current, 'focus');
  };
  const close = () => {
    setSettingsOpen(false);
    // iOS restores focus after its dismissal animation; Android/Web after commit.
    if (Platform.OS !== 'ios') requestAnimationFrame(focusTrigger);
  };
  const selectedThicknessIndex = PEN_THICKNESSES.findIndex(({ width }) => width === penWidth);
  const inkControls = (
    <>
      <View style={styles.modalColorPicker}>
        <Text style={styles.modalSectionTitle}>Ink</Text>
        <View style={styles.modalColorOptions}>
          {INK_COLORS.map((color) => {
            const selected = inkColor === color.value;
            const swatchColor = getThemeInkColor(color.value, isDarkMode);
            return (
              <Pressable
                key={color.value}
                accessibilityRole="radio"
                accessibilityLabel={`${color.name} ink`}
                accessibilityState={{ checked: selected }}
                onPress={() => onInkColorChange(color.value)}
                style={({ pressed }) => [
                  styles.modalColorOption,
                  selected && styles.selectedColorOption,
                  pressed && styles.colorOptionPressed,
                ]}
              >
                <View style={[styles.modalColorSwatch, { backgroundColor: swatchColor }]} />
                <Text style={styles.colorName}>{color.name}{selected ? ' ✓' : ''}</Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      <View style={styles.modalThicknessPicker}>
        <Text style={styles.modalSectionTitle}>Pen</Text>
        <View style={styles.thicknessSliderArea}>
          <Slider
            accessibilityRole="adjustable"
            accessibilityLabel="Pen thickness"
            accessibilityHint="Swipe up or down to change between Fine, Medium, and Bold."
            accessibilityValue={{
              min: 0,
              max: PEN_THICKNESSES.length - 1,
              now: selectedThicknessIndex,
              text: PEN_THICKNESSES[selectedThicknessIndex].label,
            }}
            minimumValue={0}
            maximumValue={PEN_THICKNESSES.length - 1}
            step={1}
            value={selectedThicknessIndex}
            onValueChange={(value) =>
              onPenWidthChange(PEN_THICKNESSES[Math.round(value)].width)
            }
            minimumTrackTintColor={isDarkMode ? '#8FAF96' : '#758B79'}
            maximumTrackTintColor={isDarkMode ? '#48544B' : '#D8DDD5'}
            thumbTintColor={isDarkMode ? '#A8C6AE' : '#526D5D'}
            style={styles.thicknessSlider}
          />
          <View style={styles.thicknessLabels}>
            {PEN_THICKNESSES.map(({ label, width }) => (
              <Text
                key={label}
                style={[
                  styles.thicknessLabel,
                  penWidth === width && styles.activeThicknessLabel,
                ]}
              >
                {label}
              </Text>
            ))}
          </View>
        </View>
      </View>
    </>
  );

  return (
    <>
      <Pressable
        ref={trigger}
        accessibilityRole="button"
        accessibilityLabel="Settings"
        accessibilityHint="Change appearance, ink colour and pen thickness."
        accessibilityState={{ expanded: settingsOpen }}
        onPress={() => setSettingsOpen(true)}
        style={({ pressed }) => [styles.settingsButton, pressed && styles.colorOptionPressed]}
      >
        <Text style={styles.settingsButtonText}>Settings</Text>
      </Pressable>
      {!settingsOpen && preferencesError && <Text accessibilityRole="alert" style={styles.appearanceError}>{preferencesError}</Text>}
      <Modal
        animationType={isLandscape ? 'fade' : 'slide'}
        transparent
        visible={settingsOpen}
        testID="app-settings-modal"
        supportedOrientations={['portrait', 'portrait-upside-down', 'landscape', 'landscape-left', 'landscape-right']}
        onRequestClose={close}
        onDismiss={focusTrigger}
        onShow={() => {
          content.current?.scrollTo({ y: 0, animated: false });
          done.current?.focus();
          if (Platform.OS !== 'web' && done.current) AccessibilityInfo.sendAccessibilityEvent(done.current, 'focus');
        }}
      >
        <SafeAreaView accessibilityViewIsModal testID="settings-safe-area" style={[styles.settingsBackdrop, isLandscape && styles.landscapeBackdrop]}>
          <Pressable accessibilityRole="button" accessibilityLabel="Close settings" onPress={close} style={StyleSheet.absoluteFill} />
          <View style={[styles.settingsSheet, isLandscape && styles.landscapeSheet]}>
            <View style={styles.inkSettingsHeader}>
              <Text accessibilityRole="header" style={styles.inkSettingsTitle}>Settings</Text>
              <Pressable ref={done} accessibilityRole="button" accessibilityLabel="Done" onPress={close}
                style={({ pressed }) => [styles.settingsButton, pressed && styles.colorOptionPressed]}>
                <Text style={styles.settingsButtonText}>Done</Text>
              </Pressable>
            </View>
            <ScrollView ref={content} testID="settings-content" contentContainerStyle={styles.inkSettingsContent}>
              <View style={styles.appearancePicker}>
                <Text style={styles.modalSectionTitle}>Appearance</Text>
                <View
                  style={styles.themeSelector}
                  accessibilityRole="radiogroup"
                  accessibilityLabel="Appearance"
                >
                  {APP_THEMES.map(({ value, label }) => {
                    const selected = appTheme === value;
                    return (
                      <Pressable
                        key={value}
                        accessibilityRole="radio"
                        accessibilityLabel={`${label} theme`}
                        accessibilityState={{ checked: selected }}
                        onPress={() => onAppThemeChange(value)}
                        style={({ pressed }) => [
                          styles.themeOption,
                          selected && styles.selectedThemeOption,
                          pressed && styles.colorOptionPressed,
                        ]}
                      >
                        <Text
                          style={[
                            styles.themeOptionText,
                            selected && styles.selectedThemeOptionText,
                          ]}
                        >
                          {label}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
                {appThemeError && (
                  <Text accessibilityRole="alert" style={styles.appearanceError}>
                    {appThemeError}
                  </Text>
                )}
              </View>

              {inkControls}
              {preferencesError && <Text accessibilityRole="alert" style={styles.appearanceError}>{preferencesError}</Text>}
            </ScrollView>
          </View>
        </SafeAreaView>
      </Modal>
    </>
  );
}

const baseStyles = StyleSheet.create({
  settingsButton: { minWidth: 48, minHeight: 48, paddingHorizontal: 8, alignItems: 'center', justifyContent: 'center', borderRadius: 12, backgroundColor: THEME_COLORS.light.control },
  settingsButtonText: { color: '#394A3F', fontSize: 14, fontWeight: '600' },
  settingsBackdrop: { flex: 1, justifyContent: 'flex-end', padding: 12, backgroundColor: 'rgba(0,0,0,0.4)' },
  landscapeBackdrop: { justifyContent: 'center', alignItems: 'center' },
  settingsSheet: { maxHeight: '100%', width: '100%', maxWidth: 560, alignSelf: 'center', borderRadius: 20, padding: 16, backgroundColor: THEME_COLORS.light.surface },
  landscapeSheet: { maxWidth: 560 },
  inkSettingsHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, marginBottom: 8 },
  inkSettingsTitle: { fontSize: 20, fontWeight: '700' },
  inkSettingsContent: { gap: 20, paddingBottom: 16 },
  appearancePicker: { gap: 8 },
  themeSelector: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  themeOption: { minHeight: 48, minWidth: 82, padding: 10, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: THEME_COLORS.light.control },
  selectedThemeOption: { backgroundColor: THEME_COLORS.light.selected, borderWidth: 2, borderColor: '#526D5D' },
  themeOptionText: { fontSize: 14, fontWeight: '600' },
  selectedThemeOptionText: {},
  appearanceError: { color: '#A33B32', fontSize: 14 },
  selectedColorOption: { borderColor: '#526D5D' },
  colorOptionPressed: { backgroundColor: THEME_COLORS.light.pressed },
  modalSectionTitle: { color: '#53655A', fontSize: 16, fontWeight: '700' },
  modalColorPicker: { gap: 8 },
  modalColorOptions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  modalColorOption: { minWidth: 64, minHeight: 64, padding: 6, gap: 4, borderRadius: 12, borderWidth: 2, borderColor: 'transparent', alignItems: 'center', justifyContent: 'center' },
  modalColorSwatch: { width: 28, height: 28, borderRadius: 14, borderWidth: 1, borderColor: '#FFFFFF' },
  colorName: { color: '#53655A', fontSize: 12 },
  modalThicknessPicker: { gap: 8 },
  thicknessSliderArea: { width: '100%' },
  thicknessSlider: { width: '100%', height: 48 },
  thicknessLabels: { flexDirection: 'row', justifyContent: 'space-between', gap: 8 },
  thicknessLabel: { fontSize: 14 },
  activeThicknessLabel: { fontWeight: '700' },
});
