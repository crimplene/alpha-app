import { StatusBar } from 'expo-status-bar';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  Image,
  useWindowDimensions,
} from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import {
  INK_COLORS,
  PEN_THICKNESSES,
  loadDrawingPreferences,
  saveDrawingPreferences,
} from './drawingPreferences';
import {
  loadAppTheme,
  saveAppTheme,
  type AppTheme,
} from './appearancePreferences';

import { type CharacterSource } from './characterCatalog';
import { WritingQuizPrompt } from './WritingQuiz';
import { FlashcardsScreen } from './FlashcardsScreen';
import { CharacterPicker } from './CharacterPicker';
import { TracerCanvas } from './TracerCanvas';
import { useWritingAttempt, type WritingMode } from './useWritingAttempt';
import { getThemeStyles } from './themeStyles';
import { DrawingSettings } from './DrawingSettings';

const WRITING_MODES = [
  { id: 'practice', label: 'Practice', accessibilityLabel: 'Practice mode' },
  { id: 'quiz', label: 'Quiz', accessibilityLabel: 'Quiz mode' },
  { id: 'flashcards', label: 'Flashcards', accessibilityLabel: 'Flashcards mode' },
] as const;

export default function App() {
  const { width: windowWidth, height: windowHeight } = useWindowDimensions();
  const isLandscape = windowWidth > windowHeight;
  const [inkColor, setInkColor] = useState<string>(INK_COLORS[0].value);
  const [penWidth, setPenWidth] = useState<number>(PEN_THICKNESSES[1].width);
  const [showStrokeOrder, setShowStrokeOrder] = useState(true);
  const strokeOrderChangedRef = useRef(false);
  const [preferencesReady, setPreferencesReady] = useState(false);
  const [preferencesError, setPreferencesError] = useState<string | null>(null);
  const preferencesChangedRef = useRef(false);
  const [appTheme, setAppTheme] = useState<AppTheme>('light');
  const isDarkMode = appTheme === 'dark';
  const [appThemeReady, setAppThemeReady] = useState(false);
  const [appThemeError, setAppThemeError] = useState<string | null>(null);
  const appThemeChangedRef = useRef(false);
  const writing = useWritingAttempt(showStrokeOrder);
  const { mode, selection, selectedTemplate, strokeOrder, quiz } = writing;
  const isQuizMode = mode === 'quiz';
  const isFlashcardMode = mode === 'flashcards';
  const flashcardsRef = useRef<{ start: () => void }>(null);
  const styles = useMemo(() => getThemeStyles(baseStyles, isDarkMode), [isDarkMode]);
  const [isCharacterPickerVisible, setCharacterPickerVisible] = useState(false);

  useEffect(() => {
    let active = true;

    const restorePreferences = async () => {
      try {
        const preferences = await loadDrawingPreferences();
        if (!active) return;

        if (!preferencesChangedRef.current) {
          if (preferences.inkColor) setInkColor(preferences.inkColor);
          if (preferences.penWidth) setPenWidth(preferences.penWidth);
        }
        if (!strokeOrderChangedRef.current && preferences.showStrokeOrder !== undefined) {
          setShowStrokeOrder(preferences.showStrokeOrder);
        }
      } catch (error) {
        console.error('Unable to load drawing preferences.', error);
        if (active) {
          setPreferencesError('Drawing preferences could not be loaded.');
        }
      } finally {
        if (active) setPreferencesReady(true);
      }
    };

    void restorePreferences();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!preferencesReady) return;

    let active = true;
    void saveDrawingPreferences({ inkColor, penWidth, showStrokeOrder })
      .then(() => {
        if (active) setPreferencesError(null);
      })
      .catch((error: unknown) => {
        console.error('Unable to save drawing preferences.', error);
        if (active) {
          setPreferencesError('Drawing preferences could not be saved.');
        }
      });

    return () => {
      active = false;
    };
  }, [inkColor, penWidth, showStrokeOrder, preferencesReady]);

  useEffect(() => {
    let active = true;
    void loadAppTheme()
      .then((theme) => {
        if (active && !appThemeChangedRef.current) setAppTheme(theme);
      })
      .catch((error: unknown) => {
        console.error('Unable to load appearance preference.', error);
        if (active) setAppThemeError('Appearance preference could not be loaded.');
      })
      .finally(() => {
        if (active) setAppThemeReady(true);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!appThemeReady) return;
    let active = true;
    void saveAppTheme(appTheme)
      .then(() => {
        if (active) setAppThemeError(null);
      })
      .catch((error: unknown) => {
        console.error('Unable to save appearance preference.', error);
        if (active) setAppThemeError('Appearance preference could not be saved.');
      });
    return () => {
      active = false;
    };
  }, [appTheme, appThemeReady]);

  const updateInkColor = (color: string) => {
    preferencesChangedRef.current = true;
    setInkColor(color);
  };

  const updateAppTheme = (theme: AppTheme) => {
    appThemeChangedRef.current = true;
    setAppTheme(theme);
    setAppThemeError(null);
  };

  const updatePenWidth = (width: number) => {
    preferencesChangedRef.current = true;
    setPenWidth(width);
  };

  const updateStrokeOrder = (enabled: boolean) => {
    strokeOrderChangedRef.current = true;
    setShowStrokeOrder(enabled);
  };

  const enterMode = (nextMode: WritingMode) => {
    if (writing.enterMode(nextMode) && nextMode === 'flashcards') {
      flashcardsRef.current?.start();
    }
  };

  const chooseGuideCharacter = (source: CharacterSource, lesson: number, id: string) => {
    writing.selectTemplate(source, lesson, id);
    setCharacterPickerVisible(false);
  };

  return (
    <SafeAreaProvider>
      <SafeAreaView style={styles.screen}>
        <StatusBar style={isDarkMode ? 'light' : 'dark'} />
        <View style={[styles.content, isLandscape && styles.landscapeContent]}>
          <View style={[styles.mainLayout, isLandscape && styles.landscapeMainLayout]}>
            <ScrollView
              style={[styles.sidebar, isLandscape && styles.landscapeSidebar]}
              contentContainerStyle={styles.sidebarContent}
              scrollEnabled={isLandscape}
              showsVerticalScrollIndicator={isLandscape}
            >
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
                  onPress={() => enterMode(id)}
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
              mode={mode}
              viewport={{ width: windowWidth, height: windowHeight }}
              inkColor={inkColor}
              penWidth={penWidth}
              appTheme={appTheme}
              showStrokeOrder={showStrokeOrder}
              preferencesError={preferencesError}
              appThemeError={appThemeError}
              onInkColorChange={updateInkColor}
              onPenWidthChange={updatePenWidth}
              onAppThemeChange={updateAppTheme}
              onStrokeOrderChange={strokeOrder ? updateStrokeOrder : undefined}
            />
          )}

            </ScrollView>

          <CharacterPicker
            visible={isCharacterPickerVisible}
            characterSource={selection.source}
            selectedLesson={selection.lesson}
            selectedTemplateId={selection.id}
            onClose={() => setCharacterPickerVisible(false)}
            onSelect={chooseGuideCharacter}
            isDarkMode={isDarkMode}
          />

          <View style={styles.workspace}>
            <FlashcardsScreen
              ref={flashcardsRef}
              visible={isFlashcardMode}
              isLandscape={isLandscape}
              isDarkMode={isDarkMode}
            />

            {!isFlashcardMode && (
              <>
                {isQuizMode && quiz.character && (
                  <WritingQuizPrompt
                    character={quiz.character}
                    answerVisible={quiz.answerVisible}
                    onReveal={quiz.reveal}
                    onRetry={quiz.retry}
                    onNext={quiz.next}
                    isLandscape={isLandscape}
                    isDarkMode={isDarkMode}
                  />
                )}
                <TracerCanvas
                  attemptId={writing.attemptId}
                  guide={writing.guide}
                  inkColor={inkColor}
                  penWidth={penWidth}
                  viewport={{ width: windowWidth, height: windowHeight }}
                  isDarkMode={isDarkMode}
                  onSwipe={writing.onSwipe}
                />
              </>
            )}
          </View>
          </View>
        </View>
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

const baseStyles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#F4EFE4',
  },
  content: {
    flex: 1,
    paddingHorizontal: 24,
    paddingTop: 16,
    paddingBottom: 12,
  },
  landscapeContent: {
    paddingHorizontal: 12,
    paddingTop: 8,
    paddingBottom: 8,
  },
  mainLayout: {
    flex: 1,
  },
  landscapeMainLayout: {
    flexDirection: 'row',
    gap: 12,
  },
  sidebar: {
    flexGrow: 0,
    flexShrink: 0,
  },
  sidebarContent: {
    flexGrow: 0,
  },
  landscapeSidebar: {
    width: '34%',
    maxWidth: 320,
  },
  workspace: {
    flex: 1,
    minHeight: 0,
    minWidth: 0,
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
    backgroundColor: '#E9ECE6',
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
    backgroundColor: '#FFFEFC',
  },
  modeText: {
    color: '#7E877F',
    fontSize: 12,
    fontWeight: '600',
  },
  activeModeText: {
    color: '#394A3F',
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
    backgroundColor: '#DDE8DD',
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
    color: '#7E877F',
    fontSize: 9,
    lineHeight: 11,
    fontWeight: '600',
  },
  landscapeCompactTemplateLabel: {
    fontSize: 8,
  },
  compactTemplateCharacter: {
    color: '#394A3F',
    fontSize: 16,
    lineHeight: 18,
    fontWeight: '700',
  },
  landscapeCompactTemplateCharacter: {
    fontSize: 14,
    lineHeight: 16,
  },
  title: {
    color: '#26312B',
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
    opacity: 0.7,
  },
});
