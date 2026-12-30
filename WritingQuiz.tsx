import { useNativeLayoutTarget } from './test-support/native-layout/NativeLayoutChecks';
import { WritingPresentationContext } from './src/WorkspaceContext';
import { CharacterPreview } from './CharacterPreview';
import { useContext, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { ALPHABET_CHARACTERS, type CharacterTemplate } from './characterCatalog';
import { chooseDifferentCharacter } from './characterQuestions';
import { getThemeStyles, THEME_COLORS } from './themeStyles';

export const getNextQuizCharacter = (currentId?: string, random = Math.random) =>
  chooseDifferentCharacter(ALPHABET_CHARACTERS, currentId, random);

type QuizSession = {
  prompts: CharacterTemplate[];
  index: number;
  answerVisible: boolean;
};

export function useWritingQuiz(characters: readonly CharacterTemplate[] = ALPHABET_CHARACTERS) {
  const [session, setSession] = useState<QuizSession | null>(null);
  const [previousPool, setPreviousPool] = useState(characters);
  if (previousPool !== characters) {
    setPreviousPool(characters);
    setSession(null);
  }

  const setAnswerVisible = (answerVisible: boolean) =>
    setSession((current) => current && { ...current, answerVisible });

  return {
    character: session?.prompts[session.index] ?? null,
    answerVisible: session?.answerVisible ?? false,
    canGoBack: (session?.index ?? 0) > 0,
    canGoNext: characters.length > 1,
    start: () => {
      const first = chooseDifferentCharacter(characters);
      setSession(first ? { prompts: [first], index: 0, answerVisible: false } : null);
    },
    move: (direction: 1 | -1) => {
      const roll = direction === 1 ? Math.random() : 0;
      setSession((current) => {
        if (!current || direction === 1 && characters.length < 2) return current;
        const index = current.index + direction;
        if (index < 0) return current;

        const prompts = index === current.prompts.length
          ? [...current.prompts, chooseDifferentCharacter(characters, current.prompts[current.index].id, () => roll)!]
          : current.prompts;
        return { prompts, index, answerVisible: false };
      });
    },
    reveal: () => setAnswerVisible(true),
    retry: () => setAnswerVisible(false),
  };
}

type WritingQuizPromptProps = {
  character: CharacterTemplate;
  answerVisible: boolean;
  onReveal: () => void;
  onRetry: () => void;
  onNext: () => void;
  onPrevious: () => void;
  canGoBack: boolean;
  canGoNext?: boolean;
  isLandscape: boolean;
  isDarkMode: boolean;
};

export function WritingQuizPrompt({
  character,
  answerVisible,
  onReveal,
  onRetry,
  onNext,
  onPrevious,
  canGoBack,
  canGoNext = true,
  isLandscape,
  isDarkMode,
}: WritingQuizPromptProps) {
  const layerTarget = useNativeLayoutTarget('quiz-layer', { parent: 'writing-prompt' });
  const copyTarget = useNativeLayoutTarget('quiz-copy', { parent: 'quiz-layer' });
  const pairTarget = useNativeLayoutTarget('quiz-pair', { parent: 'quiz-copy' });
  const promptTarget = useNativeLayoutTarget('quiz-prompt', { parent: 'quiz-pair', text: true });
  const hintTarget = useNativeLayoutTarget('quiz-hint', { parent: 'quiz-copy', text: true });
  const actionsTarget = useNativeLayoutTarget('quiz-actions', { parent: 'quiz-layer' });
  const previousTarget = useNativeLayoutTarget('quiz-previous', { parent: 'quiz-actions' });
  const revealTarget = useNativeLayoutTarget('quiz-reveal', { parent: 'quiz-actions' });
  const nextTarget = useNativeLayoutTarget('quiz-next', { parent: 'quiz-actions' });
  const previousText = useNativeLayoutTarget('quiz-previous-text', { parent: 'quiz-previous', text: true });
  const revealText = useNativeLayoutTarget('quiz-reveal-text', { parent: 'quiz-reveal', text: true });
  const retryText = useNativeLayoutTarget('quiz-retry-text', { parent: 'quiz-reveal', text: true });
  const nextText = useNativeLayoutTarget('quiz-next-text', { parent: 'quiz-next', text: true });
  const { fontScale } = useWindowDimensions();
  const { compact } = useContext(WritingPresentationContext);
  const styles = useMemo(() => getThemeStyles(baseStyles, isDarkMode), [isDarkMode]);
  const promptAction = answerVisible
    ? { label: 'Retry', accessibilityLabel: 'Retry quiz question', onPress: onRetry }
    : { label: 'Reveal', accessibilityLabel: 'Reveal answer', onPress: onReveal };

  // Recreate native text after reflow so hidden Reveal text also reports fresh lines.
  return (
    <View
      key={isLandscape ? 'landscape' : 'portrait'}
      {...layerTarget}
      testID="quiz-prompt-layer"
      style={[
        styles.quizPromptStrip,
        isLandscape && styles.landscapeQuizPromptStrip,
        compact && styles.compactQuizPromptStrip,
      ]}
    >
      <View {...copyTarget} style={styles.quizPromptCopy}>
        <View {...pairTarget} testID="quiz-character-pair" style={styles.quizCharacterPair}>
          <Text
            {...promptTarget}
            accessibilityLabel={`Quiz prompt: ${character.transliteration}`}
            testID="quiz-prompt"
            style={[styles.quizPrompt, isLandscape && styles.landscapeQuizPrompt]}
          >
            {character.transliteration}
          </Text>
          <CharacterPreview artwork={character.artwork} height={(isLandscape ? 32 : 34) * fontScale}
            frameHeight={(isLandscape ? 42 : 44) * fontScale} visible={answerVisible} isDarkMode={isDarkMode}
            accessibilityLabel={`Devanāgarī answer: ${character.letter}, ${character.transliteration}`} testID="quiz-answer-slot" />
        </View>
        <Text
          {...hintTarget}
          style={[
            styles.quizPromptHint,
            isLandscape && styles.landscapeQuizPromptHint,
          ]}
        >
          Write in Devanāgarī
        </Text>
      </View>
      <View {...actionsTarget} style={[styles.quizActions, compact && styles.compactQuizActions]} accessibilityLabel="Quiz actions">
        <Pressable
          {...previousTarget}
          accessibilityRole="button"
          accessibilityLabel="Previous quiz question"
          accessibilityState={{ disabled: !canGoBack }}
          disabled={!canGoBack}
          onPress={onPrevious}
          style={({ pressed }) => [styles.quizActionButton, compact && styles.compactQuizActionButton, pressed && styles.vowelButtonPressed]}
        >
          <Text {...previousText} style={styles.quizActionText}>Previous</Text>
        </Pressable>
        <Pressable
          {...revealTarget}
          accessibilityRole="button"
          accessibilityLabel={promptAction.accessibilityLabel}
          onPress={promptAction.onPress}
          style={({ pressed }) => [
            styles.quizActionButton,
            compact && styles.compactQuizActionButton,
            pressed && styles.vowelButtonPressed,
          ]}
        >
          <View>
            <Text {...revealText} style={[styles.quizActionText, { opacity: answerVisible ? 0 : 1 }]}>Reveal</Text>
            {answerVisible && <Text {...retryText} style={[styles.quizActionText, styles.retryLabel]}>Retry</Text>}
          </View>
        </Pressable>
        <Pressable
          {...nextTarget}
          accessibilityRole="button"
          accessibilityLabel="Next quiz question"
          disabled={!canGoNext}
          accessibilityState={{ disabled: !canGoNext }}
          onPress={onNext}
          style={({ pressed }) => [
            styles.quizActionButton,
            compact && styles.compactQuizActionButton,
            pressed && styles.vowelButtonPressed,
          ]}
        >
          <Text {...nextText} style={styles.quizActionText}>Next</Text>
        </Pressable>
      </View>
    </View>
  );
}

const baseStyles = StyleSheet.create({
  quizActionButton: {
    minWidth: 48,
    minHeight: 48,
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderRadius: 12,
    backgroundColor: '#DDE8DD',
    alignItems: 'center',
    justifyContent: 'center',
  },
  retryLabel: {
    position: 'absolute',
    alignSelf: 'center',
  },
  quizActionText: {
    color: '#394A3F',
    fontSize: 13,
    fontWeight: '600',
  },
  quizPromptStrip: {
    flexGrow: 1,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 18,
    backgroundColor: '#F4EFE4',
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  compactQuizPromptStrip: { paddingHorizontal: 4, paddingVertical: 4 },
  compactQuizActionButton: { paddingHorizontal: 3 },
  compactQuizActions: { gap: 4 },
  landscapeQuizPromptStrip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 14,
  },
  quizPromptCopy: {
    flexBasis: 'auto',
    flexGrow: 1,
    flexShrink: 1,
    flexDirection: 'column',
    alignItems: 'flex-start',
    gap: 2,
  },
  quizCharacterPair: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  quizActions: {
    flexShrink: 1,
    flexWrap: 'wrap',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  quizPrompt: {
    color: '#26312B',
    fontSize: 34,
    lineHeight: 44,
    includeFontPadding: false,
    textAlignVertical: 'center',
    fontWeight: '700',
    textAlign: 'center',
  },
  landscapeQuizPrompt: {
    fontSize: 32,
    lineHeight: 42,
  },
  quizPromptHint: {
    color: '#53655A',
    fontSize: 13,
    fontWeight: '600',
    marginTop: 2,
  },
  landscapeQuizPromptHint: {
    fontSize: 11,
    marginTop: 0,
  },
  vowelButtonPressed: {
    backgroundColor: THEME_COLORS.light.pressed,
  },
});
