import Slider from '@react-native-community/slider';
import { useMemo, useState } from 'react';
import { Modal, Pressable, StyleSheet, Switch, Text, View } from 'react-native';
import { type InkSettingsPlacement } from './src/WorkspaceLayout';
import { type AppTheme } from './appearancePreferences';
import { INK_COLORS, PEN_THICKNESSES } from './drawingPreferences';
import { getThemeInkColor, getThemeStyles, THEME_COLORS } from './themeStyles';

const APP_THEMES: { value: AppTheme; label: string }[] = [
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
];

type DrawingSettingsProps = {
  isLandscape: boolean;
  placement: InkSettingsPlacement;
  inkColor: string;
  penWidth: number;
  appTheme: AppTheme;
  preferencesError: string | null;
  appThemeError: string | null;
  onInkColorChange: (color: string) => void;
  onPenWidthChange: (width: number) => void;
  onAppThemeChange: (theme: AppTheme) => void;
};

export function DrawingSettings({
  isLandscape, placement, inkColor, penWidth, appTheme, preferencesError,
  appThemeError, onInkColorChange, onPenWidthChange, onAppThemeChange,
}: DrawingSettingsProps) {
  const [settingsOpen, setSettingsOpen] = useState(false);
  const isDarkMode = appTheme === 'dark';
  const styles = useMemo(() => getThemeStyles(baseStyles, isDarkMode, {
    selectedThemeOptionText: 'selectedText',
    activeThicknessLabel: 'selectedText',
    inkSettingsTitle: 'primaryText',
    themeOptionText: 'secondaryText',
    summaryText: 'secondaryText',
    thicknessLabel: 'secondaryText',
  }), [isDarkMode]);
  const selectedThicknessIndex = PEN_THICKNESSES.findIndex(({ width }) => width === penWidth);
  const effectiveInkColor = getThemeInkColor(inkColor, isDarkMode);
  const showInlineInkControls = placement === 'inline';
  const dockInkSettings = placement === 'docked';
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
                <View
                  style={[styles.modalColorSwatch, { backgroundColor: swatchColor }]}
                />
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

  const inkSettingsContent = (
    <View style={styles.inkSettingsContent}>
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

      {!showInlineInkControls && inkControls}
    </View>
  );

  return (
    <>
      {showInlineInkControls && (
        <View style={styles.inlineInkControls}>{inkControls}</View>
      )}
      <View style={styles.drawingControlsPanel}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={showInlineInkControls ? 'Appearance settings' : 'Ink and pen settings'}
          accessibilityHint={showInlineInkControls ? undefined : 'Opens ink color and pen thickness settings'}
          accessibilityState={{ expanded: settingsOpen }}
          onPress={() => setSettingsOpen((open) => dockInkSettings ? !open : true)}
          style={({ pressed }) => [
            styles.drawingControlsHeader,
            pressed && styles.colorOptionPressed,
          ]}
        >
          <Text
            style={[
              styles.drawingControlsTitle,
              isLandscape && styles.landscapeControlTitle,
            ]}
          >
            {showInlineInkControls ? 'Appearance' : 'Ink & pen'}
          </Text>
          <View style={styles.drawingControlsSummary}>
            {!showInlineInkControls && (
              <>
                <View style={[styles.summarySwatch, { backgroundColor: effectiveInkColor }]} />
                <Text style={styles.summaryText}>
                  {PEN_THICKNESSES[selectedThicknessIndex].label}
                </Text>
              </>
            )}
            <Text style={styles.disclosureIcon}>{dockInkSettings && settingsOpen ? '⌄' : '›'}</Text>
          </View>
        </Pressable>
        {dockInkSettings && settingsOpen && (
          <View testID="docked-ink-settings" style={styles.dockedInkSettings}>
            {inkSettingsContent}
          </View>
        )}
      </View>
      {preferencesError && (
        <Text accessibilityRole="alert" style={styles.preferencesError}>
          {preferencesError}
        </Text>
      )}
      <Modal
        animationType={isLandscape ? 'fade' : 'slide'}
        transparent
        visible={settingsOpen && !dockInkSettings}
        testID="ink-settings-modal"
        supportedOrientations={[
          'portrait',
          'portrait-upside-down',
          'landscape',
          'landscape-left',
          'landscape-right',
        ]}
        onRequestClose={() => setSettingsOpen(false)}
      >
        <View
          testID="ink-settings-backdrop"
          style={[
            styles.inkSettingsBackdrop,
            {
              backgroundColor: isDarkMode
                ? 'rgba(0, 0, 0, 0.68)'
                : 'rgba(38, 49, 43, 0.28)',
            },
            isLandscape && styles.landscapeInkSettingsBackdrop,
          ]}
        >
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={showInlineInkControls ? 'Close appearance settings' : 'Close ink and pen settings'}
            onPress={() => setSettingsOpen(false)}
            style={StyleSheet.absoluteFill}
          />
          <View
            style={[
              styles.inkSettingsSheet,
              isLandscape
                ? styles.landscapeInkSettingsDialog
                : styles.portraitInkSettingsSheet,
            ]}
          >
            <View style={styles.inkSettingsHeader}>
              <Text style={styles.inkSettingsTitle}>{showInlineInkControls ? 'Appearance' : 'Ink & pen'}</Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Done"
                onPress={() => setSettingsOpen(false)}
                style={({ pressed }) => [
                  styles.inkSettingsDone,
                  pressed && styles.colorOptionPressed,
                ]}
              >
                <Text style={styles.inkSettingsDoneText}>Done</Text>
              </Pressable>
            </View>

            {inkSettingsContent}
          </View>
        </View>
      </Modal>
    </>
  );
}

export function StrokeOrderControl({ enabled, isDarkMode, onChange }: {
  enabled: boolean;
  isDarkMode: boolean;
  onChange: (enabled: boolean) => void;
}) {
  const styles = useMemo(() => getThemeStyles(baseStyles, isDarkMode, {
    selectedThemeOptionText: 'selectedText',
    activeThicknessLabel: 'selectedText',
    inkSettingsTitle: 'primaryText',
    themeOptionText: 'secondaryText',
    summaryText: 'secondaryText',
    thicknessLabel: 'secondaryText',
  }), [isDarkMode]);
  return (
    <View style={styles.strokeOrderRow}>
      <Text style={styles.strokeOrderLabel}>Stroke order</Text>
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
  appearancePicker: {
    gap: 2,
  },
  themeSelector: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    padding: 3,
    borderRadius: 12,
    backgroundColor: THEME_COLORS.light.control,
    gap: 3,
  },
  themeOption: {
    minWidth: 82,
    minHeight: 34,
    paddingHorizontal: 12,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  selectedThemeOption: {
    backgroundColor: THEME_COLORS.light.surface,
  },
  themeOptionText: {
    fontSize: 12,
    fontWeight: '600',
  },
  selectedThemeOptionText: {
  },
  appearanceError: {
    marginTop: 6,
    color: '#A33B32',
    fontSize: 12,
  },
  landscapeControlTitle: {
    fontSize: 11,
  },
  selectedColorOption: {
    borderColor: '#B9C6B9',
  },
  colorOptionPressed: {
    backgroundColor: THEME_COLORS.light.pressed,
  },
  inlineInkControls: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginBottom: 8,
    borderRadius: 14,
    backgroundColor: '#ECEDE8',
  },
  drawingControlsPanel: {
    marginBottom: 8,
    borderRadius: 14,
    backgroundColor: '#ECEDE8',
    overflow: 'hidden',
  },
  preferencesError: {
    marginBottom: 8,
    color: '#A33B32',
    fontSize: 12,
  },
  strokeOrderRow: {
    minHeight: 48,
    minWidth: 150,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    paddingHorizontal: 4,
  },
  strokeOrderLabel: {
    flexShrink: 1,
    color: '#53655A',
    fontSize: 12,
    fontWeight: '600',
  },
  drawingControlsHeader: {
    minHeight: 40,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  drawingControlsTitle: {
    color: '#53655A',
    fontSize: 12,
    fontWeight: '600',
  },
  drawingControlsSummary: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  summarySwatch: {
    width: 13,
    height: 13,
    borderRadius: 7,
    borderWidth: 1,
    borderColor: '#FFFFFF',
  },
  summaryText: {
    fontSize: 11,
  },
  disclosureIcon: {
    width: 18,
    color: '#53655A',
    textAlign: 'right',
    fontSize: 17,
    lineHeight: 20,
  },
  thicknessSliderArea: {
    flex: 1,
    maxWidth: 250,
  },
  thicknessSlider: {
    width: '100%',
    height: 32,
  },
  thicknessLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 10,
    marginTop: -4,
  },
  thicknessLabel: {
    fontSize: 10,
  },
  activeThicknessLabel: {
    fontWeight: '600',
  },
  inkSettingsBackdrop: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(38, 49, 43, 0.28)',
  },
  landscapeInkSettingsBackdrop: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  inkSettingsSheet: {
    backgroundColor: THEME_COLORS.light.surface,
    borderColor: '#E4E6DF',
  },
  portraitInkSettingsSheet: {
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 24,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderWidth: 1,
    borderBottomWidth: 0,
  },
  landscapeInkSettingsDialog: {
    width: 440,
    maxWidth: '82%',
    paddingHorizontal: 18,
    paddingTop: 10,
    paddingBottom: 18,
    borderRadius: 18,
    borderWidth: 1,
  },
  inkSettingsHeader: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  inkSettingsTitle: {
    fontSize: 17,
    fontWeight: '700',
  },
  inkSettingsDone: {
    minWidth: 48,
    minHeight: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  inkSettingsDoneText: {
    color: '#526D5D',
    fontSize: 14,
    fontWeight: '700',
  },
  dockedInkSettings: {
    paddingHorizontal: 12,
    paddingBottom: 12,
  },
  inkSettingsContent: {
    gap: 12,
  },
  modalColorPicker: {
    minHeight: 50,
  },
  modalSectionTitle: {
    color: '#53655A',
    fontSize: 12,
    fontWeight: '700',
    marginBottom: 8,
  },
  modalColorOptions: {
    flexWrap: 'wrap',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  modalColorOption: {
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 2,
    borderColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalColorSwatch: {
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  modalThicknessPicker: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
});
