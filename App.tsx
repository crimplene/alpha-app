import { NativeLayoutChecks, useNativeLayoutTarget } from './test-support/native-layout/NativeLayoutChecks';
import { StrokeOrderControl } from './StrokeOrderControl';
import { SelectedContentContext } from './SelectedContentContext';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useMemo, useRef, useState, type ReactNode } from 'react';
import {
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
  Image,
  useWindowDimensions,
  type ViewInstance,
} from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { usePreferences } from './usePreferences';
import { CharacterPicker } from './CharacterPicker';
import { type TracerTool } from './TracerCanvas';
import { useWritingAttempt, type WritingMode } from './useWritingAttempt';
import { getThemeStyles, THEME_COLORS } from './themeStyles';
import { AppSettings } from './AppSettings';
import { useFlashcardSession } from './useFlashcardSession';
import { DEFAULT_CONTENT_SELECTION, getSelectedActivityPools } from './activityPools';
import { getDefaultTemplateId, resolveTemplateSelection } from './characterCatalog';
import { getDistinctFlashcardAnswerCount } from './characterQuestions';
import { ActivityAvailabilityNotice } from './ActivityAvailabilityNotice';
import { LEARNING_SETS } from './writingSystems';
import { WorkspaceContext } from './src/WorkspaceContext';
import { WorkspaceLayout } from './src/WorkspaceLayout';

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
  const { width, height, fontScale } = useWindowDimensions();
  const viewport = { width, height };
  const isLandscape = width > height;
  const nativeLayoutChecksEnabled = __DEV__ && Platform.OS !== 'web' && process.env.EXPO_PUBLIC_NATIVE_LAYOUT_CHECKS === '1';
  const nativeLayoutProviderRef = useRef<ViewInstance | null>(null);
  const setNativeLayoutProvider = useCallback((node: unknown) => {
    // safe-area-context's ref declaration still uses pre-0.88 View types;
    // its native host supplies the current ViewInstance at runtime.
    nativeLayoutProviderRef.current = node as ViewInstance | null;
  }, []);
  const {
    inkColor, penWidth, showStrokeOrder, appTheme, preferencesError, appThemeError,
    updateInkColor, updatePenWidth, updateStrokeOrder, updateAppTheme,
  } = usePreferences();
  const isDarkMode = appTheme === 'dark';
  const writing = useWritingAttempt(mode, showStrokeOrder);
  const { selection, selectedTemplate } = writing;
  const availability = {
    practice: true,
    quiz: writing.pools.quiz.length > 0,
    flashcards: getDistinctFlashcardAnswerCount(writing.pools.flashcards) >= 2,
  };
  const unavailableActivities = WRITING_MODES.filter(({ id }) => !availability[id]);
  const alphabetId = getDefaultTemplateId('alphabet');
  const alphabetSelection = alphabetId ? resolveTemplateSelection(alphabetId) : undefined;
  const alphabetPools = alphabetSelection ? getSelectedActivityPools(alphabetSelection) : undefined;
  const canChooseAlphabet = Boolean(alphabetSelection && alphabetPools && unavailableActivities.length &&
    unavailableActivities.every(({ id }) => id === 'quiz' ? alphabetPools.quiz.length > 0
      : id === 'flashcards' && getDistinctFlashcardAnswerCount(alphabetPools.flashcards) >= 2));
  const isQuizMode = mode === 'quiz';
  const isFlashcardMode = mode === 'flashcards';
  const learningSetId = selection?.learningSetId ?? DEFAULT_CONTENT_SELECTION.learningSetId;
  const flashcards = useFlashcardSession(isFlashcardMode, writing.pools.flashcards, {
    learningSetId, languageId: LEARNING_SETS[learningSetId].languageId,
  });
  const [tool, setTool] = useState<TracerTool>('pen');
  if (isFlashcardMode && tool !== 'pen') setTool('pen');
  const styles = useMemo(() => getThemeStyles(baseStyles, isDarkMode, {
    activeModeText: 'selectedText',
    title: 'primaryText',
    modeText: 'secondaryText',
    unavailableLabel: 'secondaryText',
  }), [isDarkMode]);
  const [isCharacterPickerVisible, setCharacterPickerVisible] = useState(false);

  const chooseGuideCharacter = (id: string, lessonId?: string) => {
    writing.selectTemplate(id, lessonId);
    setCharacterPickerVisible(false);
  };

  return (
    <SafeAreaProvider ref={nativeLayoutChecksEnabled ? setNativeLayoutProvider : undefined}>
      <NativeLayoutChecks quizPromptId={isQuizMode ? writing.quiz.character?.id : undefined} providerRef={nativeLayoutProviderRef} enabled={nativeLayoutChecksEnabled} mode={mode} revealed={isQuizMode && writing.quiz.answerVisible}
        templateId={isQuizMode ? writing.quiz.character?.id : isFlashcardMode ? undefined : selectedTemplate?.id}
        theme={isDarkMode ? 'dark' : 'light'}
        content={{ selectedContent: !selectedTemplate ? 'none' : selection?.source === 'words' ? 'word' : 'character', strokeOrderAvailable: Boolean(writing.strokeOrder) }}>
      <SafeAreaView style={styles.screen}>
        <StatusBar style={isDarkMode ? 'light' : 'dark'} />
        <WorkspaceLayout
          isLandscape={isLandscape}
          hasWritingTools={!isFlashcardMode}
          activityNotice={unavailableActivities.length > 0 ? (
            <ActivityAvailabilityNotice
              activities={unavailableActivities.map(({ label }) => label)}
              isLandscape={isLandscape} isDarkMode={isDarkMode}
              onChooseAlphabet={canChooseAlphabet && alphabetId ? () => {
                writing.selectTemplate(alphabetId, alphabetSelection?.lessonId);
                if (mode !== 'practice') onModeChange('practice');
              } : undefined}
            />
          ) : undefined}
          selectedContent={!isQuizMode && !isFlashcardMode ? (
            <SelectedContentContext selection={selection} isDarkMode={isDarkMode} onChoose={() => setCharacterPickerVisible(true)} />
          ) : undefined}
          drawingOptions={writing.strokeOrder && !isQuizMode && !isFlashcardMode ? (
            <StrokeOrderControl enabled={showStrokeOrder} isDarkMode={isDarkMode} onChange={updateStrokeOrder} />
          ) : undefined}
          identity={
              <View style={[styles.header, isLandscape && styles.landscapeHeader]}>
                <Image
                  source={require('./assets/icon.png')}
                  style={[styles.brandIcon, isLandscape && styles.landscapeBrandIcon]}
                  resizeMode="cover"
                  accessible
                  accessibilityLabel="Akshara app icon"
                />
                <View style={styles.identity}>
                  <Text style={styles.brand}>Alphappa</Text>
                  <Text style={styles.title}>Devanāgarī practice</Text>
                </View>
                <AppSettings
                  isLandscape={isLandscape}
                  inkColor={inkColor}
                  penWidth={penWidth}
                  appTheme={appTheme}
                  preferencesError={preferencesError}
                  appThemeError={appThemeError}
                  onInkColorChange={updateInkColor}
                  onPenWidthChange={updatePenWidth}
                  onAppThemeChange={updateAppTheme}
                />
              </View>
          }
          controls={
            <>


              <View
                style={[
                  styles.practiceControlRow,
                  isLandscape && styles.landscapePracticeControlRow,
                ]}
              >
                <View style={styles.modeSelector} accessibilityRole="tablist" accessibilityLabel="Activity">
                  {WRITING_MODES.map((option) => (
                    <ActivityButton key={option.id} option={option} selected={mode === option.id} disabled={!availability[option.id]} onPress={() => { if (availability[option.id]) onModeChange(option.id); }} styles={styles} fontScale={fontScale} />
                  ))}
                </View>


              </View>


            </>
          }
        >
          <WorkspaceContext.Provider value={{
            viewport, isLandscape, isDarkMode, writing, flashcards, inkColor, penWidth, tool, setTool,
            strokeOrderPreference: { enabled: showStrokeOrder, onChange: updateStrokeOrder },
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
      </NativeLayoutChecks>
    </SafeAreaProvider>
  );
}

function ActivityButton({ option: { id, label, accessibilityLabel }, selected, disabled, onPress, styles, fontScale }: {
  option: typeof WRITING_MODES[number]; selected: boolean; disabled: boolean; onPress: () => void;
  styles: ReturnType<typeof getThemeStyles<typeof baseStyles>>; fontScale: number;
}) {
  const target = useNativeLayoutTarget(`activity-${id}`, { clip: 'controls' });
  const text = useNativeLayoutTarget(`activity-${id}-text`, { parent: `activity-${id}`, clip: 'controls', text: true });
  return (
    <Pressable {...target} accessibilityRole="tab" accessibilityLabel={accessibilityLabel}
      accessibilityState={{ selected, disabled }} disabled={disabled} onPress={onPress}
      style={({ pressed }) => [styles.modeButton, { minWidth: 70 * Math.min(fontScale, 1.3) }, selected && styles.activeModeButton, pressed && styles.vowelButtonPressed]}>
      <Text {...text} style={[styles.modeText, selected && styles.activeModeText]}>{label}</Text>
      {disabled && <Text style={styles.unavailableLabel}>Unavailable</Text>}
    </Pressable>
  );
}

const baseStyles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: THEME_COLORS.light.page,
  },
  header: {
    minHeight: 48,
    marginBottom: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flexWrap: 'wrap',
  },
  landscapeHeader: {
    minHeight: 44,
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
  identity: {
    flex: 1,
    minWidth: 0,
  },
  modeSelector: {
    flexWrap: 'wrap',
    width: '100%',
    alignSelf: 'stretch',
    flexDirection: 'row',
    marginBottom: 0,
    padding: 3,
    borderRadius: 12,
    backgroundColor: THEME_COLORS.light.control,
    gap: 3,
  },

  modeButton: {
    flexBasis: 0,
    flexGrow: 1,
    flexShrink: 1,
    minWidth: 0,
    minHeight: 48,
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
  unavailableLabel: { fontSize: 10, marginTop: 2 },
  activeModeText: {
  },
  practiceControlRow: {
    flexDirection: 'column',
    alignItems: 'stretch',
    gap: 8,
    marginBottom: 12,
  },
  landscapePracticeControlRow: {
    gap: 6,
    marginBottom: 8,
  },
  title: {
    fontSize: 18,
    lineHeight: 24,
    fontWeight: '600',
    letterSpacing: -0.8,
  },
  vowelButtonPressed: {
    backgroundColor: THEME_COLORS.light.pressed,
  },
});
