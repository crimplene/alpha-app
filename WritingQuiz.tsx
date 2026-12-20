import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ALPHABET_CHARACTERS, type CharacterTemplate } from './characterCatalog';
import { chooseDifferentCharacter } from './characterQuestions';
import { getThemeStyles, THEME_COLORS } from './themeStyles';

export const getNextQuizCharacter = (currentId?: string, random = Math.random) =>
  chooseDifferentCharacter(ALPHABET_CHARACTERS, currentId, random);

type QuizSession = {
  prompts: ReturnType<typeof getNextQuizCharacter>[];
  index: number;
  answerVisible: boolean;
};

export function useWritingQuiz() {
  const [session, setSession] = useState<QuizSession | null>(null);

  const setAnswerVisible = (answerVisible: boolean) =>
    setSession((current) => current && { ...current, answerVisible });

  return {
    character: session?.prompts[session.index] ?? null,
    answerVisible: session?.answerVisible ?? false,
    canGoBack: (session?.index ?? 0) > 0,
    start: () => {
      setSession({ prompts: [getNextQuizCharacter()], index: 0, answerVisible: false });
    },
    move: (direction: 1 | -1) => {
      const roll = direction === 1 ? Math.random() : 0;
      setSession((current) => {
        if (!current) return current;
        const index = current.index + direction;
        if (index < 0) return current;

        const prompts = index === current.prompts.length
          ? [...current.prompts, getNextQuizCharacter(current.prompts[current.index].id, () => roll)]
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
  isLandscape,
  isDarkMode,
}: WritingQuizPromptProps) {
  const styles = useMemo(() => getThemeStyles(baseStyles, isDarkMode), [isDarkMode]);
  const promptAction = answerVisible
    ? { label: 'Retry', accessibilityLabel: 'Retry quiz question', onPress: onRetry }
    : { label: 'Reveal', accessibilityLabel: 'Reveal answer', onPress: onReveal };

  return (
    <View
      testID="quiz-prompt-layer"
      style={[
        styles.quizPromptStrip,
        isLandscape && styles.landscapeQuizPromptStrip,
      ]}
    >
      <View style={styles.quizPromptCopy}>
        <View testID="quiz-character-pair" style={styles.quizCharacterPair}>
          <Text
            accessibilityLabel={`Quiz prompt: ${character.transliteration}`}
            testID="quiz-prompt"
            style={[styles.quizPrompt, isLandscape && styles.landscapeQuizPrompt]}
          >
            {character.transliteration}
          </Text>
          <Text
            testID="quiz-answer-slot"
            accessibilityLabel={answerVisible ? 'Devanāgarī answer' : undefined}
            aria-hidden={!answerVisible}
            accessibilityElementsHidden={!answerVisible}
            importantForAccessibility={answerVisible ? 'auto' : 'no-hide-descendants'}
            style={[
              styles.quizPrompt,
              isLandscape && styles.landscapeQuizPrompt,
              { opacity: answerVisible ? 1 : 0 },
            ]}
          >
            {character.letter}
          </Text>
        </View>
        <Text
          style={[
            styles.quizPromptHint,
            isLandscape && styles.landscapeQuizPromptHint,
          ]}
        >
          Write in Devanāgarī
        </Text>
      </View>
      <View style={styles.quizActions} accessibilityLabel="Quiz actions">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Previous quiz question"
          accessibilityState={{ disabled: !canGoBack }}
          disabled={!canGoBack}
          onPress={onPrevious}
          style={({ pressed }) => [styles.quizActionButton, pressed && styles.vowelButtonPressed]}
        >
          <Text style={styles.quizActionText}>Previous</Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={promptAction.accessibilityLabel}
          onPress={promptAction.onPress}
          style={({ pressed }) => [
            styles.quizActionButton,
            pressed && styles.vowelButtonPressed,
          ]}
        >
          <View>
            <Text style={[styles.quizActionText, { opacity: answerVisible ? 0 : 1 }]}>Reveal</Text>
            {answerVisible && <Text style={[styles.quizActionText, styles.retryLabel]}>Retry</Text>}
          </View>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Next quiz question"
          onPress={onNext}
          style={({ pressed }) => [
            styles.quizActionButton,
            pressed && styles.vowelButtonPressed,
          ]}
        >
          <Text style={styles.quizActionText}>Next</Text>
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
  landscapeQuizPromptStrip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 14,
  },
  quizPromptCopy: {
    flexBasis: 100,
    flexGrow: 1,
    flexShrink: 1,
    flexDirection: 'column',
    alignItems: 'flex-start',
    gap: 2,
  },
  quizCharacterPair: {
    flexDirection: 'row',
    alignItems: 'baseline',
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
