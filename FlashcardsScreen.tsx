import { useMemo, useRef, type ComponentRef } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { getThemeStyles, THEME_COLORS } from './themeStyles';
import { type useFlashcardSession } from './useFlashcardSession';

type FlashcardsScreenProps = {
  session: ReturnType<typeof useFlashcardSession>;
  isLandscape: boolean;
  isDarkMode: boolean;
};

export function FlashcardsScreen({ session, isLandscape, isDarkMode }: FlashcardsScreenProps) {
  const styles = useMemo(() => getThemeStyles(baseStyles, isDarkMode, {
    activeFlashcardPracticeModeText: 'selectedText',
    flashcardCharacter: 'primaryText',
    flashcardRetryText: 'selectedText',
    flashcardOptionText: 'selectedText',
    flashcardOptionTextAnswered: 'primaryText',
    flashcardNextText: 'selectedText',
    flashcardPracticeModeText: 'secondaryText',
    flashcardCharacterStats: 'secondaryText',
    flashcardProgressText: 'secondaryText',
  }), [isDarkMode]);
  const { fontScale } = useWindowDimensions();
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const { current, progressError, retryLoad, changeMode, answer, advance } =
    session;
  if (session.unavailable) return <Text style={styles.flashcardProgressText}>Flashcards is unavailable for this selection. Choose content in Practice.</Text>;
  if (!current) {
    return (
      <View style={styles.flashcardProgressMessage}>
        {progressError ? (
          <>
            <Text accessibilityRole="alert" style={styles.flashcardError}>
              {progressError}
            </Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Retry loading flashcard progress"
              onPress={retryLoad}
              style={({ pressed }) => [
                styles.flashcardRetryButton,
                pressed && styles.vowelButtonPressed,
              ]}
            >
              <Text style={styles.flashcardRetryText}>Retry</Text>
            </Pressable>
          </>
        ) : (
          <Text style={styles.flashcardProgressText}>
            Loading saved progress…
          </Text>
        )}
      </View>
    );
  }

  const {
    question: { character, options, answer: selectedAnswer },
    mode, score, reviewComplete, dueCount, characterProgress,
    canReview, canChangeToMixed, canAnswer, nextAction,
  } = current;

  const characterStyle = isLandscape ? styles.landscapeFlashcardCharacter : styles.flashcardCharacter;
  const outline = character.artwork.kind === 'vector' ? character.artwork.outline : null;

  const nextFlashcard = () => {
    if (advance()) scrollRef.current?.scrollTo({ y: 0, animated: false });
  };

  return (
    <ScrollView
      ref={scrollRef}
      testID="flashcard-screen"
      style={styles.flashcardViewport}
      contentContainerStyle={[
        styles.flashcardContent,
        isLandscape && styles.landscapeFlashcardScreen,
      ]}
    >
      <View
        style={styles.flashcardPracticeModes}
        accessibilityRole="tablist"
        accessibilityLabel="Flashcard practice type"
      >
        <Pressable
          accessibilityRole="tab"
          accessibilityLabel="Review due cards"
          accessibilityState={{
            selected: mode === 'review',
            disabled: !canReview,
          }}
          disabled={!canReview}
          onPress={() => changeMode('review')}
          style={({ pressed }) => [
            styles.flashcardPracticeModeButton,
            mode === 'review' &&
              styles.activeFlashcardPracticeModeButton,
            !canReview &&
              styles.disabledFlashcardPracticeModeButton,
            pressed && styles.vowelButtonPressed,
          ]}
        >
          <Text
            style={[
              styles.flashcardPracticeModeText,
              mode === 'review' &&
                styles.activeFlashcardPracticeModeText,
            ]}
          >
            Review due ({dueCount})
          </Text>
        </Pressable>
        <Pressable
          accessibilityRole="tab"
          accessibilityLabel="Mixed practice"
          accessibilityState={{
            selected: mode === 'mixed',
            disabled: !canChangeToMixed,
          }}
          disabled={!canChangeToMixed}
          onPress={() => changeMode('mixed')}
          style={({ pressed }) => [
            styles.flashcardPracticeModeButton,
            mode === 'mixed' &&
              styles.activeFlashcardPracticeModeButton,
            !canChangeToMixed &&
              styles.disabledFlashcardPracticeModeButton,
            pressed && styles.vowelButtonPressed,
          ]}
        >
          <Text
            style={[
              styles.flashcardPracticeModeText,
              mode === 'mixed' &&
                styles.activeFlashcardPracticeModeText,
            ]}
          >
            Mixed practice
          </Text>
        </Pressable>
      </View>
      {reviewComplete && (
        <Text
          testID="flashcard-review-complete"
          style={styles.flashcardReviewComplete}
        >
          Review complete. Continuing with mixed practice.
        </Text>
      )}
      <View style={styles.flashcardScoreRow}>
        <Text style={styles.flashcardScore}>
          Success {score.successes}
        </Text>
        <Text style={styles.flashcardScore}>
          Failure {score.failures}
        </Text>
      </View>

      <View
        style={[
          styles.flashcardCard,
          isLandscape && styles.landscapeFlashcardCard,
        ]}
      >
        <View
          testID="flashcard-character"
          accessible
          accessibilityRole="image"
          accessibilityLabel={`Flashcard character ${character.letter}`}
          style={[styles.flashcardGlyph, { minHeight: characterStyle.lineHeight * fontScale }]}
        >
          {outline ? (
            <Svg
              width="100%"
              height={characterStyle.fontSize * fontScale}
              viewBox={`0 0 ${outline.aspectRatio * 100} 100`}
              accessible={false}
            >
              <Path testID="flashcard-outline" d={outline.path} fill={styles.flashcardCharacter.color} />
            </Svg>
          ) : (
            <Text style={[styles.flashcardCharacter, characterStyle]}>{character.letter}</Text>
          )}
        </View>
        <Text style={styles.flashcardCharacterStats}>
          Correctly identified{' '}
          {characterProgress?.successes ?? 0} of{' '}
          {characterProgress?.attempts ?? 0} times
        </Text>
      </View>


      <View
        style={[
          styles.flashcardOptions,
          isLandscape && styles.landscapeFlashcardOptions,
        ]}
      >
        {options.map((option) => {
          const selected = selectedAnswer?.letter === option.letter;
          const correct =
            selectedAnswer !== null &&
            option.letter === character.letter;
          const incorrect = selected && !selectedAnswer.correct;
          return (
            <Pressable
              key={option.letter}
              accessibilityRole="radio"
              accessibilityLabel={`Flashcard option ${option.transliteration}`}
              accessibilityState={{
                checked: selected,
                disabled: !canAnswer,
              }}
              disabled={!canAnswer}
              onPress={() => answer(option.letter)}
              style={({ pressed }) => [
                styles.flashcardOption,
                isLandscape && styles.landscapeFlashcardOption,
                correct && styles.flashcardCorrectOption,
                incorrect && styles.flashcardIncorrectOption,
                pressed && styles.vowelButtonPressed,
              ]}
            >
              <Text
                style={[
                  styles.flashcardOptionText,
                  (correct || incorrect) && styles.flashcardOptionTextAnswered,
                ]}
              >
                {option.transliteration}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {selectedAnswer !== null && (
        <Text
          testID="flashcard-feedback"
          accessibilityRole="alert"
          style={[
            styles.flashcardFeedback,
            selectedAnswer.correct
              ? styles.flashcardSuccessText
              : styles.flashcardFailureText,
          ]}
        >
          {selectedAnswer.correct
            ? 'Correct!'
            : `Not quite. The answer is ${character.transliteration}.`}
        </Text>
      )}

      {progressError && (
        <Text accessibilityRole="alert" style={styles.flashcardError}>
          {progressError}
        </Text>
      )}

      {nextAction && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={nextAction === 'continueMixed' ? 'Continue mixed practice' : 'Next flashcard'}
          onPress={nextFlashcard}
          style={({ pressed }) => [
            styles.flashcardNextButton,
            pressed && styles.vowelButtonPressed,
          ]}
        >
          <Text style={styles.flashcardNextText}>
            {nextAction === 'continueMixed' ? 'Continue mixed practice' : 'Next card'}
          </Text>
        </Pressable>
      )}
    </ScrollView>
  );
}

const baseStyles = StyleSheet.create({
  flashcardViewport: {
    flex: 1,
  },
  flashcardContent: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    gap: 16,
  },
  landscapeFlashcardScreen: {
    paddingVertical: 4,
    gap: 8,
  },
  flashcardPracticeModes: {
    width: '100%',
    maxWidth: 520,
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 8,
  },
  flashcardPracticeModeButton: {
    flex: 1,
    minWidth: 130,
    minHeight: 40,
    paddingHorizontal: 10,
    borderRadius: 12,
    backgroundColor: THEME_COLORS.light.control,
    alignItems: 'center',
    justifyContent: 'center',
  },
  activeFlashcardPracticeModeButton: {
    backgroundColor: THEME_COLORS.light.selected,
  },
  disabledFlashcardPracticeModeButton: {
    backgroundColor: '#ECEDE8',
  },
  flashcardPracticeModeText: {
    fontSize: 12,
    fontWeight: '600',
    textAlign: 'center',
  },
  activeFlashcardPracticeModeText: {
  },
  flashcardReviewComplete: {
    color: '#53655A',
    fontSize: 12,
    textAlign: 'center',
  },
  flashcardScoreRow: {
    width: '100%',
    maxWidth: 520,
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 4,
  },
  flashcardScore: {
    color: '#53655A',
    fontSize: 13,
    fontWeight: '600',
  },
  flashcardCard: {
    width: '100%',
    maxWidth: 520,
    minHeight: 180,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 18,
    borderRadius: 20,
    backgroundColor: THEME_COLORS.light.surface,
  },
  landscapeFlashcardCard: {
    minHeight: 120,
    padding: 12,
  },
  flashcardGlyph: {
    width: '100%',
    justifyContent: 'center',
  },
  flashcardCharacter: {
    fontSize: 78,
    lineHeight: 104,
    textAlign: 'center',
  },
  landscapeFlashcardCharacter: {
    fontSize: 56,
    lineHeight: 72,
  },
  flashcardCharacterStats: {
    marginTop: 6,
    fontSize: 12,
    textAlign: 'center',
  },
  flashcardProgressMessage: {
    alignItems: 'center',
    gap: 8,
    flex: 1,
    justifyContent: 'center',
  },
  flashcardProgressText: {
    fontSize: 12,
  },
  flashcardError: {
    color: '#A33B32',
    fontSize: 12,
    textAlign: 'center',
  },
  flashcardRetryButton: {
    minHeight: 36,
    minWidth: 80,
    paddingHorizontal: 14,
    borderRadius: 10,
    backgroundColor: THEME_COLORS.light.control,
    alignItems: 'center',
    justifyContent: 'center',
  },
  flashcardRetryText: {
    fontSize: 12,
    fontWeight: '600',
  },
  flashcardOptions: {
    width: '100%',
    maxWidth: 520,
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 8,
  },
  landscapeFlashcardOptions: {
    gap: 12,
  },
  flashcardOption: {
    flex: 1,
    minHeight: 60,
    paddingHorizontal: 8,
    paddingVertical: 10,
    borderRadius: 13,
    borderWidth: 1,
    borderColor: '#E8E8E2',
    backgroundColor: THEME_COLORS.light.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  landscapeFlashcardOption: {
    minHeight: 50,
  },
  flashcardOptionText: {
    fontSize: 16,
    fontWeight: '600',
    textAlign: 'center',
  },
  flashcardOptionTextAnswered: {
  },
  flashcardCorrectOption: {
    borderColor: '#718F72',
    backgroundColor: '#E2EEE0',
  },
  flashcardIncorrectOption: {
    borderColor: '#C77A70',
    backgroundColor: '#F6E5E1',
  },
  flashcardFeedback: {
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'center',
  },
  flashcardSuccessText: {
    color: '#446C48',
  },
  flashcardFailureText: {
    color: '#A33B32',
  },
  flashcardNextButton: {
    minHeight: 46,
    minWidth: 150,
    paddingHorizontal: 18,
    borderRadius: 12,
    backgroundColor: THEME_COLORS.light.selected,
    alignItems: 'center',
    justifyContent: 'center',
  },
  flashcardNextText: {
    fontSize: 14,
    fontWeight: '600',
  },
  vowelButtonPressed: {
    backgroundColor: THEME_COLORS.light.pressed,
  },
});
