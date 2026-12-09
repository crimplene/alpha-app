import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { type CharacterTemplate } from './characterCatalog';
import { getNextQuizCharacter } from './characterQuestions';
import { getThemeStyles } from './themeStyles';

export function useWritingQuiz() {
  const [character, setCharacter] = useState<ReturnType<typeof getNextQuizCharacter> | null>(null);
  const [answerVisible, setAnswerVisible] = useState(false);

  return {
    character,
    answerVisible,
    start: () => {
      setCharacter(getNextQuizCharacter());
      setAnswerVisible(false);
    },
    next: () => {
      setCharacter((previous) => getNextQuizCharacter(previous?.id));
      setAnswerVisible(false);
    },
    reveal: () => setAnswerVisible(true),
  };
}

type WritingQuizPromptProps = {
  character: CharacterTemplate;
  answerVisible: boolean;
  onShow: () => void;
  onNext: () => void;
  isLandscape: boolean;
  isDarkMode: boolean;
};

export function WritingQuizPrompt({
  character,
  answerVisible,
  onShow,
  onNext,
  isLandscape,
  isDarkMode,
}: WritingQuizPromptProps) {
  const styles = useMemo(() => getThemeStyles(baseStyles, isDarkMode), [isDarkMode]);

  return (
    <View
      testID="quiz-prompt-layer"
      style={[
        styles.quizPromptStrip,
        isLandscape && styles.landscapeQuizPromptStrip,
      ]}
    >
      <View style={styles.quizPromptCopy}>
        <Text
          accessibilityLabel={`Quiz prompt: ${character.transliteration}`}
          testID="quiz-prompt"
          style={[
            styles.quizPrompt,
            isLandscape && styles.landscapeQuizPrompt,
          ]}
        >
          {character.transliteration}
        </Text>
        {answerVisible && (
          <Text
            accessibilityLabel="Devanāgarī answer"
            style={[
              styles.quizAnswer,
              isLandscape && styles.landscapeQuizAnswer,
            ]}
          >
            {character.letter}
          </Text>
        )}
        {!answerVisible && (
          <Text
            style={[
              styles.quizPromptHint,
              isLandscape && styles.landscapeQuizPromptHint,
            ]}
          >
            Write in Devanāgarī
          </Text>
        )}
      </View>
      <View style={styles.quizActions}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={answerVisible ? 'Answer shown' : 'Show answer'}
          accessibilityState={{ disabled: answerVisible }}
          disabled={answerVisible}
          onPress={onShow}
          style={({ pressed }) => [
            styles.quizActionButton,
            answerVisible && styles.quizActionButtonDisabled,
            pressed && !answerVisible && styles.vowelButtonPressed,
          ]}
        >
          <Text style={styles.quizActionText}>Show</Text>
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
    minHeight: 38,
    paddingHorizontal: 10,
    borderRadius: 12,
    backgroundColor: '#DDE8DD',
    alignItems: 'center',
    justifyContent: 'center',
  },
  quizActionButtonDisabled: {
    backgroundColor: '#ECEDE8',
  },
  quizActionText: {
    color: '#394A3F',
    fontSize: 13,
    fontWeight: '600',
  },
  quizPromptStrip: {
    minHeight: 76,
    marginBottom: 10,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 18,
    backgroundColor: '#F4EFE4',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  landscapeQuizPromptStrip: {
    minHeight: 58,
    marginBottom: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 14,
  },
  quizPromptCopy: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    columnGap: 10,
  },
  quizActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  quizPrompt: {
    color: '#26312B',
    fontSize: 34,
    lineHeight: 40,
    fontWeight: '700',
    textAlign: 'center',
  },
  landscapeQuizPrompt: {
    fontSize: 32,
    lineHeight: 38,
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
  quizAnswer: {
    color: '#26312B',
    fontSize: 30,
    lineHeight: 36,
    fontWeight: '700',
  },
  landscapeQuizAnswer: {
    fontSize: 26,
    lineHeight: 32,
  },
  vowelButtonPressed: {
    opacity: 0.7,
  },
});
