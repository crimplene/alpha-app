import { StatusBar } from 'expo-status-bar';
import { useMemo, useState, type ReactNode } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  View,
  Image,
  useWindowDimensions,
} from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { usePreferences } from './usePreferences';
import { CharacterPicker } from './CharacterPicker';
import { type TracerTool } from './TracerCanvas';
import { useWritingAttempt, type WritingMode } from './useWritingAttempt';
import { getThemeStyles, THEME_COLORS } from './themeStyles';
import { DrawingSettings, StrokeOrderControl } from './DrawingSettings';
import { useFlashcardSession } from './useFlashcardSession';
import { WorkspaceContext } from './src/WorkspaceContext';
import { getWorkspaceLayout, WorkspaceLayout } from './src/WorkspaceLayout';

const WRITING_MODES = [
  { id: 'practice', label: 'Practice', accessibilityLabel: 'Practice mode' },
  { id: 'quiz', label: 'Quiz', accessibilityLabel: 'Quiz mode' },
  { id: 'flashcards', label: 'Flashcards', accessibilityLabel: 'Flashcards mode' },
] as const;

type AppProps = {
  mode: WritingMode;
  onModeChange: (mode: WritingMode) => void;
  children: ReactNode;
};

export default function App({ mode, onModeChange, children }: AppProps) {
  const { width, height } = useWindowDimensions();
  const viewport = { width, height };
  const layout = getWorkspaceLayout(viewport);
  const { isLandscape } = layout;
  const {
    inkColor, penWidth, showStrokeOrder, appTheme, preferencesError, appThemeError,
    updateInkColor, updatePenWidth, updateStrokeOrder, updateAppTheme,
  } = usePreferences();
  const isDarkMode = appTheme === 'dark';
  const writing = useWritingAttempt(mode, showStrokeOrder);
  const { selection, selectedTemplate, strokeOrder } = writing;
  const isQuizMode = mode === 'quiz';
  const isFlashcardMode = mode === 'flashcards';
  const flashcards = useFlashcardSession(isFlashcardMode);
  const [tool, setTool] = useState<TracerTool>('pen');
  if (isFlashcardMode && tool !== 'pen') setTool('pen');
  const styles = useMemo(() => getThemeStyles(baseStyles, isDarkMode, {
    activeModeText: 'selectedText',
    compactTemplateCharacter: 'selectedText',
    title: 'primaryText',
    modeText: 'secondaryText',
    compactTemplateLabel: 'secondaryText',
  }), [isDarkMode]);
  const [isCharacterPickerVisible, setCharacterPickerVisible] = useState(false);

  const chooseGuideCharacter = (id: string) => {
    writing.selectTemplate(id);
    setCharacterPickerVisible(false);
  };

  return (
    <SafeAreaProvider>
      <SafeAreaView style={styles.screen}>
        <StatusBar style={isDarkMode ? 'light' : 'dark'} />
        <WorkspaceLayout
          isLandscape={isLandscape}
          hasWritingTools={!isFlashcardMode}
          strokeOrderControl={strokeOrder && (
            <StrokeOrderControl enabled={showStrokeOrder} isDarkMode={isDarkMode} onChange={updateStrokeOrder} />
          )}
          controls={
            <>
              <View style={[styles.header, isLandscape && styles.landscapeHeader]}>
                <Image
                  source={require('./assets/icon.png')}
                  style={[styles.brandIcon, isLandscape && styles.landscapeBrandIcon]}
                  resizeMode="cover"
                  accessible
                  accessibilityLabel="Akshara app icon"
                />
                <Text style={styles.brand}>Alphappa</Text>
              </View>

              <View style={[styles.heading, isLandscape && styles.landscapeHeading]}>
                <Text style={[styles.title, isLandscape && styles.landscapeTitle]}>
                  Devanāgarī practice
                </Text>
              </View>

              <View
                style={[
                  styles.practiceControlRow,
                  isLandscape && styles.landscapePracticeControlRow,
                ]}
              >
                <View style={styles.modeSelector} accessibilityRole="tablist">
                  {WRITING_MODES.map(({ id, label, accessibilityLabel }) => (
                    <Pressable
                      key={id}
                      accessibilityRole="tab"
                      accessibilityLabel={accessibilityLabel}
                      accessibilityState={{ selected: mode === id }}
                      onPress={() => onModeChange(id)}
                      style={({ pressed }) => [
                        styles.modeButton,
                        mode === id && styles.activeModeButton,
                        pressed && styles.vowelButtonPressed,
                      ]}
                    >
                      <Text style={[styles.modeText, mode === id && styles.activeModeText]}>
                        {label}
                      </Text>
                    </Pressable>
                  ))}
                </View>

                {!isQuizMode && !isFlashcardMode && (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Choose Sanskrit character template"
                    accessibilityHint="Opens the character picker grouped by character type."
                    onPress={() => setCharacterPickerVisible(true)}
                    style={({ pressed }) => [
                      styles.compactTemplateButton,
                      isLandscape && styles.landscapeCompactTemplateButton,
                      pressed && styles.vowelButtonPressed,
                    ]}
                  >
                    <Text
                      style={[
                        styles.compactTemplateLabel,
                        isLandscape && styles.landscapeCompactTemplateLabel,
                      ]}
                    >
                      Template
                    </Text>
                    <Text
                      style={[
                        styles.compactTemplateCharacter,
                        isLandscape && styles.landscapeCompactTemplateCharacter,
                      ]}
                    >
                      {selectedTemplate?.letter ?? 'Choose'}
                    </Text>
                  </Pressable>
                )}
              </View>

              {mode !== 'flashcards' && (
                <DrawingSettings
                  isLandscape={isLandscape}
                  placement={layout.inkSettingsPlacement}
                  inkColor={inkColor}
                  penWidth={penWidth}
                  appTheme={appTheme}
                  preferencesError={preferencesError}
                  appThemeError={appThemeError}
                  onInkColorChange={updateInkColor}
                  onPenWidthChange={updatePenWidth}
                  onAppThemeChange={updateAppTheme}
                />
              )}
            </>
          }
        >
          <WorkspaceContext.Provider value={{
            viewport, isLandscape, isDarkMode, writing, flashcards, inkColor, penWidth, tool, setTool,
          }}>
            {children}
          </WorkspaceContext.Provider>
        </WorkspaceLayout>
        <CharacterPicker
          visible={isCharacterPickerVisible}
          characterSource={selection?.source ?? 'alphabet'}
          selectedLesson={selection?.lesson ?? 0}
          selectedTemplateId={selectedTemplate?.id ?? null}
          onClose={() => setCharacterPickerVisible(false)}
          onSelect={chooseGuideCharacter}
          isDarkMode={isDarkMode}
        />
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

const baseStyles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: THEME_COLORS.light.page,
  },
  header: {
    height: 40,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  landscapeHeader: {
    height: 30,
  },
  brandIcon: {
    width: 40,
    height: 40,
    borderRadius: 10,
  },
  landscapeBrandIcon: {
    width: 30,
    height: 30,
    borderRadius: 8,
  },
  brand: {
    color: '#526D5D',
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 2.2,
  },
  heading: {
    marginTop: 30,
    marginBottom: 12,
  },
  landscapeHeading: {
    marginTop: 10,
    marginBottom: 8,
  },
  modeSelector: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    marginBottom: 0,
    padding: 3,
    borderRadius: 12,
    backgroundColor: THEME_COLORS.light.control,
    gap: 3,
  },
  modeButton: {
    minWidth: 68,
    minHeight: 34,
    paddingHorizontal: 6,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  activeModeButton: {
    backgroundColor: THEME_COLORS.light.surface,
  },
  modeText: {
    fontSize: 12,
    fontWeight: '600',
  },
  activeModeText: {
  },
  practiceControlRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 12,
  },
  landscapePracticeControlRow: {
    gap: 6,
    marginBottom: 8,
  },
  compactTemplateButton: {
    height: 40,
    minWidth: 82,
    paddingHorizontal: 10,
    borderRadius: 12,
    backgroundColor: THEME_COLORS.light.selected,
    alignItems: 'center',
    justifyContent: 'center',
  },
  landscapeCompactTemplateButton: {
    height: 36,
    minWidth: 72,
    paddingHorizontal: 8,
    borderRadius: 10,
  },
  compactTemplateLabel: {
    fontSize: 9,
    lineHeight: 11,
    fontWeight: '600',
  },
  landscapeCompactTemplateLabel: {
    fontSize: 8,
  },
  compactTemplateCharacter: {
    fontSize: 16,
    lineHeight: 18,
    fontWeight: '700',
  },
  landscapeCompactTemplateCharacter: {
    fontSize: 14,
    lineHeight: 16,
  },
  title: {
    fontSize: 27,
    lineHeight: 34,
    fontWeight: '600',
    letterSpacing: -0.8,
  },
  landscapeTitle: {
    fontSize: 20,
    lineHeight: 24,
  },
  vowelButtonPressed: {
    backgroundColor: THEME_COLORS.light.pressed,
  },
});
