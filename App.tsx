import { StatusBar } from 'expo-status-bar';
import Slider from '@react-native-community/slider';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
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

import { getActiveCharacterGroups, getCharacterTemplate, type CharacterSource } from './characterCatalog';
import { useWritingQuiz, WritingQuizPrompt } from './WritingQuiz';
import { FlashcardsScreen } from './FlashcardsScreen';
import { CharacterPicker } from './CharacterPicker';
import { TracerCanvas, type TracerGuide } from './TracerCanvas';
import { getThemeInkColor, getThemeStyles } from './themeStyles';

const APP_THEMES: { value: AppTheme; label: string }[] = [
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
];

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
  const [showDrawingControls, setShowDrawingControls] = useState(false);
  const [selectedTemplateId, setSelectedTemplateId] = useState<string | null>(null);
  const [mode, setMode] = useState<'practice' | 'quiz' | 'flashcards'>('practice');
  const isQuizMode = mode === 'quiz';
  const isFlashcardMode = mode === 'flashcards';
  const flashcardsRef = useRef<{ start: () => void }>(null);
  const quiz = useWritingQuiz();
  const styles = useMemo(() => getThemeStyles(baseStyles, isDarkMode), [isDarkMode]);
  const [characterSource, setCharacterSource] = useState<CharacterSource>('alphabet');
  const [selectedLesson, setSelectedLesson] = useState(0);
  const [isCharacterPickerVisible, setCharacterPickerVisible] = useState(false);
  const [pendingTemplate, setPendingTemplate] = useState<{
    source: CharacterSource;
    lesson: number;
    id: string;
  } | null>(null);
  const activeCharacterGroups = getActiveCharacterGroups(characterSource, selectedLesson);
  const activeCharacters = activeCharacterGroups.flatMap(({ characters }) => characters);
  const selectedTemplate = selectedTemplateId === null
    ? undefined
    : getCharacterTemplate(selectedTemplateId);
  const tracerRef = useRef<{ clear: () => void; hasInk: () => boolean }>(null);
  const clearCanvas = () => tracerRef.current?.clear();
  const strokeOrder = mode === 'practice' ? selectedTemplate?.strokeOrder : undefined;
  const guide: TracerGuide | null = isQuizMode
    ? quiz.character && {
        source: 'alphabet',
        letter: quiz.character.letter,
        vector: quiz.character.vector,
        visible: quiz.answerVisible,
      }
    : selectedTemplate ? {
        source: characterSource,
        letter: selectedTemplate.letter,
        transliteration: selectedTemplate.transliteration,
        vector: selectedTemplate.vector,
        strokeOrder: showStrokeOrder ? strokeOrder : undefined,
        visible: true,
      } : null;
  const selectedThicknessIndex = PEN_THICKNESSES.findIndex(({ width }) => width === penWidth);
  const effectiveInkColor = getThemeInkColor(inkColor, isDarkMode);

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

  const startQuiz = () => {
    quiz.start();
    setMode('quiz');
    clearCanvas();
  };

  const startFlashcards = () => {
    flashcardsRef.current?.start();
    setMode('flashcards');
    clearCanvas();
  };

  const returnToPractice = () => {
    setMode('practice');
    clearCanvas();
  };

  const selectGuideCharacter = (source: CharacterSource, lesson: number, id: string) => {
    clearCanvas();
    setCharacterSource(source);
    setSelectedLesson(lesson);
    setSelectedTemplateId(id);
  };

  const requestGuideChange = (source: CharacterSource, lesson: number, id: string) => {
    if (id === selectedTemplateId) {
      setCharacterPickerVisible(false);
      return;
    }
    if (tracerRef.current?.hasInk()) {
      setPendingTemplate({ source, lesson, id });
      return;
    }
    selectGuideCharacter(source, lesson, id);
    setCharacterPickerVisible(false);
  };

  const dismissTemplateConfirmation = () => {
    setPendingTemplate(null);
    setCharacterPickerVisible(false);
  };

  const changeGuideBySwipe = (direction: 1 | -1) => {
    const currentIndex = activeCharacters.findIndex(({ id }) => id === selectedTemplateId);
    const nextIndex =
      currentIndex === -1
        ? direction === 1
          ? 0
          : activeCharacters.length - 1
        : (currentIndex + direction + activeCharacters.length) % activeCharacters.length;
    requestGuideChange(characterSource, selectedLesson, activeCharacters[nextIndex].id);
  };

  const showInlineInkControls = isLandscape && windowWidth >= 1000;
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
                onPress={() => updateInkColor(color.value)}
                style={({ pressed }) => [
                  styles.modalColorOption,
                  selected && styles.selectedColorOption,
                  pressed && styles.colorOptionPressed,
                ]}
              >
                <View
                  style={[
                    styles.modalColorSwatch,
                  { backgroundColor: swatchColor },
                  ]}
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
              updatePenWidth(PEN_THICKNESSES[Math.round(value)].width)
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

  const templateConfirmation = pendingTemplate && (
    <View style={[styles.inkSettingsBackdrop, styles.landscapeInkSettingsBackdrop]}>
      <View
        style={[styles.inkSettingsSheet, styles.landscapeInkSettingsDialog]}
        accessibilityViewIsModal
      >
        <Text accessibilityRole="header" style={styles.modalSectionTitle}>Change template?</Text>
        <Text style={styles.drawingControlsTitle}>Changing templates clears your drawing.</Text>
        <View style={styles.templateConfirmationActions}>
          <Pressable
            accessibilityRole="button"
            onPress={dismissTemplateConfirmation}
            style={styles.templateConfirmationButton}
          >
            <Text style={styles.drawingControlsTitle}>Keep drawing</Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            onPress={() => {
              selectGuideCharacter(pendingTemplate.source, pendingTemplate.lesson, pendingTemplate.id);
              dismissTemplateConfirmation();
            }}
            style={[styles.templateConfirmationButton, styles.templateConfirmationPrimaryButton]}
          >
            <Text style={styles.drawingControlsTitle}>Change template</Text>
          </Pressable>
        </View>
      </View>
    </View>
  );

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
              <Pressable
                accessibilityRole="tab"
                accessibilityLabel="Practice mode"
                accessibilityState={{ selected: !isQuizMode && !isFlashcardMode }}
                onPress={returnToPractice}
                style={({ pressed }) => [
                  styles.modeButton,
                  !isQuizMode && !isFlashcardMode && styles.activeModeButton,
                  pressed && styles.vowelButtonPressed,
                ]}
              >
                <Text
                  style={[
                    styles.modeText,
                    !isQuizMode && !isFlashcardMode && styles.activeModeText,
                  ]}
                >
                  Practice
                </Text>
              </Pressable>
              <Pressable
                accessibilityRole="tab"
                accessibilityLabel="Quiz mode"
                accessibilityState={{ selected: isQuizMode }}
                onPress={startQuiz}
                style={({ pressed }) => [
                  styles.modeButton,
                  isQuizMode && styles.activeModeButton,
                  pressed && styles.vowelButtonPressed,
                ]}
              >
                <Text style={[styles.modeText, isQuizMode && styles.activeModeText]}>
                  Quiz
                </Text>
              </Pressable>
              <Pressable
                accessibilityRole="tab"
                accessibilityLabel="Flashcards mode"
                accessibilityState={{ selected: isFlashcardMode }}
                onPress={startFlashcards}
                style={({ pressed }) => [
                  styles.modeButton,
                  isFlashcardMode && styles.activeModeButton,
                  pressed && styles.vowelButtonPressed,
                ]}
              >
                <Text
                  style={[styles.modeText, isFlashcardMode && styles.activeModeText]}
                >
                  Flashcards
                </Text>
              </Pressable>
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

          {!isFlashcardMode && (
            <>
              {showInlineInkControls && (
                <View style={styles.inlineInkControls}>{inkControls}</View>
              )}
              <View style={styles.drawingControlsPanel}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={showInlineInkControls ? 'Appearance settings' : 'Ink and pen settings'}
                  accessibilityHint={showInlineInkControls ? undefined : 'Opens ink color and pen thickness settings'}
                  accessibilityState={{ expanded: showDrawingControls }}
                  onPress={() => setShowDrawingControls(true)}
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
                    <Text style={styles.disclosureIcon}>›</Text>
                  </View>
                </Pressable>
              </View>
              {strokeOrder && (
                <View style={styles.drawingControlsHeader}>
                  <Text style={styles.drawingControlsTitle}>Stroke order</Text>
                  <Switch
                    accessibilityLabel="Stroke order"
                    accessibilityState={{ checked: showStrokeOrder }}
                    value={showStrokeOrder}
                    onValueChange={(enabled) => {
                      strokeOrderChangedRef.current = true;
                      setShowStrokeOrder(enabled);
                    }}
                  />
                </View>
              )}
              {preferencesError && (
                <Text accessibilityRole="alert" style={styles.preferencesError}>
                  {preferencesError}
                </Text>
              )}
            </>
          )}

            </ScrollView>

          <CharacterPicker
            visible={isCharacterPickerVisible}
            characterSource={characterSource}
            selectedLesson={selectedLesson}
            selectedTemplateId={selectedTemplateId}
            onClose={dismissTemplateConfirmation}
            onSelect={requestGuideChange}
            confirmation={templateConfirmation}
            isDarkMode={isDarkMode}
          />

          {!isCharacterPickerVisible && pendingTemplate && (
            <Modal
              transparent
              animationType="fade"
              visible
              supportedOrientations={['portrait', 'portrait-upside-down', 'landscape']}
              onRequestClose={dismissTemplateConfirmation}
            >
              {templateConfirmation}
            </Modal>
          )}

          <Modal
            animationType={isLandscape ? 'fade' : 'slide'}
            transparent
            visible={showDrawingControls}
            testID="ink-settings-modal"
            supportedOrientations={[
              'portrait',
              'portrait-upside-down',
              'landscape',
              'landscape-left',
              'landscape-right',
            ]}
            onRequestClose={() => setShowDrawingControls(false)}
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
                onPress={() => setShowDrawingControls(false)}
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
                  <Text style={styles.inkSettingsTitle}>Ink & pen</Text>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Done"
                    onPress={() => setShowDrawingControls(false)}
                    style={({ pressed }) => [
                      styles.inkSettingsDone,
                      pressed && styles.vowelButtonPressed,
                    ]}
                  >
                    <Text style={styles.inkSettingsDoneText}>Done</Text>
                  </Pressable>
                </View>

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
                            onPress={() => updateAppTheme(value)}
                            style={({ pressed }) => [
                              styles.themeOption,
                              selected && styles.selectedThemeOption,
                              pressed && styles.vowelButtonPressed,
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
              </View>
            </View>
          </Modal>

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
                    onShow={quiz.reveal}
                    onNext={() => {
                      quiz.next();
                      clearCanvas();
                    }}
                    isLandscape={isLandscape}
                    isDarkMode={isDarkMode}
                  />
                )}
                <TracerCanvas
                  ref={tracerRef}
                  guide={guide}
                  inkColor={inkColor}
                  penWidth={penWidth}
                  viewport={{ width: windowWidth, height: windowHeight }}
                  isDarkMode={isDarkMode}
                  onSwipe={!isQuizMode && selectedTemplate ? changeGuideBySwipe : undefined}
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
  appearancePicker: {
    gap: 2,
  },
  themeSelector: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    padding: 3,
    borderRadius: 12,
    backgroundColor: '#E9ECE6',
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
    backgroundColor: '#FFFEFC',
  },
  themeOptionText: {
    color: '#7E877F',
    fontSize: 12,
    fontWeight: '600',
  },
  selectedThemeOptionText: {
    color: '#394A3F',
  },
  appearanceError: {
    marginTop: 6,
    color: '#A33B32',
    fontSize: 12,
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
  landscapeControlTitle: {
    fontSize: 11,
  },
  selectedColorOption: {
    borderColor: '#B9C6B9',
  },
  colorOptionPressed: {
    opacity: 0.7,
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
    color: '#7E877F',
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
    color: '#929790',
    fontSize: 10,
  },
  activeThicknessLabel: {
    color: '#394A3F',
    fontWeight: '600',
  },
  templateConfirmationActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'flex-end',
    gap: 8,
    marginTop: 12,
  },
  templateConfirmationButton: {
    minHeight: 48,
    justifyContent: 'center',
    paddingHorizontal: 12,
    borderRadius: 12,
    backgroundColor: '#ECEDE8',
  },
  templateConfirmationPrimaryButton: {
    backgroundColor: '#DDE8DD',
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
    backgroundColor: '#FFFEFC',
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
    color: '#26312B',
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
  vowelButtonPressed: {
    opacity: 0.7,
  },
});
