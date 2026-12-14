import { useEffect, useImperativeHandle, useMemo, useRef, useState, type ComponentRef, type Ref } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { FLASHCARD_CHARACTERS, type CharacterTemplate } from './characterCatalog';
import { getFlashcardOptions, getNextFlashcardCharacter, getNextReviewCharacter } from './characterQuestions';
import { getThemeStyles } from './themeStyles';
import {
  getDueFlashcardCharacters,
  loadFlashcardStats,
  recordFlashcardAttempt,
  saveFlashcardStats,
  type FlashcardStats,
} from './flashcardStats';

type FlashcardPracticeMode = 'review' | 'mixed';

type FlashcardsScreenProps = {
  ref: Ref<{ start: () => void }>;
  visible: boolean;
  isLandscape: boolean;
  isDarkMode: boolean;
};

export function FlashcardsScreen({ ref, visible, isLandscape, isDarkMode }: FlashcardsScreenProps) {
  const styles = useMemo(() => getThemeStyles(baseStyles, isDarkMode), [isDarkMode]);
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const [flashcardCharacter, setFlashcardCharacter] =
    useState<CharacterTemplate | null>(null);
  const [flashcardOptions, setFlashcardOptions] = useState<CharacterTemplate[]>([]);
  const [selectedFlashcardAnswer, setSelectedFlashcardAnswer] = useState<string | null>(
    null,
  );
  const [flashcardSessionScore, setFlashcardSessionScore] = useState({
    successes: 0,
    failures: 0,
  });
  const [flashcardPracticeMode, setFlashcardPracticeMode] =
    useState<FlashcardPracticeMode>('mixed');
  const [flashcardReviewComplete, setFlashcardReviewComplete] = useState(false);
  const [flashcardStats, setFlashcardStats] = useState<FlashcardStats>({});
  const [flashcardStatsReady, setFlashcardStatsReady] = useState(false);
  const [flashcardStatsError, setFlashcardStatsError] = useState<string | null>(null);
  const flashcardStatsSaveQueue = useRef<Promise<void>>(Promise.resolve());
  const [flashcardReviewNow, setFlashcardReviewNow] = useState(() => Date.now());
  const dueFlashcardCharacters = useMemo(
    () =>
      getDueFlashcardCharacters(
        FLASHCARD_CHARACTERS,
        flashcardStats,
        new Date(flashcardReviewNow),
      ),
    [flashcardReviewNow, flashcardStats],
  );
  useEffect(() => {
    let active = true;
    void loadFlashcardStats()
      .then((stats) => {
        if (active) {
          setFlashcardStats(stats);
          setFlashcardStatsReady(true);
        }
      })
      .catch((error: unknown) => {
        console.error('Unable to load flashcard statistics.', error);
        if (active) {
          setFlashcardStatsError('Saved flashcard progress could not be loaded.');
        }
      });
    return () => {
      active = false;
    };
  }, []);

  const retryLoadFlashcardStats = () => {
    setFlashcardStatsError(null);
    void loadFlashcardStats()
      .then((stats) => {
        setFlashcardStats(stats);
        setFlashcardStatsReady(true);
      })
      .catch((error: unknown) => {
        console.error('Unable to load flashcard statistics.', error);
        setFlashcardStatsError('Saved flashcard progress could not be loaded.');
      });
  };

  const startFlashcards = () => {
    const now = new Date();
    const firstReviewCharacter = flashcardStatsReady
      ? getNextReviewCharacter(flashcardStats, undefined, now)
      : null;
    const nextMode: FlashcardPracticeMode = firstReviewCharacter ? 'review' : 'mixed';
    const firstCharacter = firstReviewCharacter ?? getNextFlashcardCharacter();
    setFlashcardReviewNow(now.getTime());
    setFlashcardPracticeMode(nextMode);
    setFlashcardReviewComplete(false);
    setFlashcardCharacter(firstCharacter);
    setFlashcardOptions(getFlashcardOptions(firstCharacter));
    setSelectedFlashcardAnswer(null);
    setFlashcardSessionScore({ successes: 0, failures: 0 });
  };

  const nextFlashcard = () => {
    if (!flashcardCharacter) return;
    scrollRef.current?.scrollTo({ y: 0, animated: false });
    const now = new Date();
    setFlashcardReviewNow(now.getTime());
    const nextReviewCharacter =
      flashcardPracticeMode === 'review'
        ? getNextReviewCharacter(
            flashcardStats,
            flashcardCharacter.letter,
            now,
          )
        : null;
    const reviewComplete =
      flashcardPracticeMode === 'review' && nextReviewCharacter === null;
    const nextCharacter =
      nextReviewCharacter ?? getNextFlashcardCharacter(flashcardCharacter.id);
    if (reviewComplete) {
      setFlashcardPracticeMode('mixed');
      setFlashcardReviewComplete(true);
    } else {
      setFlashcardReviewComplete(false);
    }
    setFlashcardCharacter(nextCharacter);
    setFlashcardOptions(getFlashcardOptions(nextCharacter));
    setSelectedFlashcardAnswer(null);
  };

  const changeFlashcardPracticeMode = (mode: FlashcardPracticeMode) => {
    if (mode === flashcardPracticeMode || selectedFlashcardAnswer !== null) return;

    const now = new Date();
    const nextCharacter =
      mode === 'review'
        ? getNextReviewCharacter(flashcardStats, undefined, now)
        : getNextFlashcardCharacter(flashcardCharacter?.id);
    if (!nextCharacter) return;

    setFlashcardReviewNow(now.getTime());
    setFlashcardPracticeMode(mode);
    setFlashcardReviewComplete(false);
    setFlashcardCharacter(nextCharacter);
    setFlashcardOptions(getFlashcardOptions(nextCharacter));
    setSelectedFlashcardAnswer(null);
  };

  const answerFlashcard = (option: CharacterTemplate) => {
    if (
      !flashcardStatsReady ||
      !flashcardCharacter ||
      selectedFlashcardAnswer !== null
    ) {
      return;
    }
    const success = option.letter === flashcardCharacter.letter;
    setSelectedFlashcardAnswer(option.letter);
    setFlashcardSessionScore((current) => ({
      successes: current.successes + (success ? 1 : 0),
      failures: current.failures + (success ? 0 : 1),
    }));

    const reviewedAt = new Date();
    const nextStats = recordFlashcardAttempt(
      flashcardStats,
      flashcardCharacter.letter,
      success,
      reviewedAt,
    );
    setFlashcardReviewNow(reviewedAt.getTime());
    setFlashcardStats(nextStats);
    setFlashcardStatsError(null);
    flashcardStatsSaveQueue.current = flashcardStatsSaveQueue.current
      .then(() => saveFlashcardStats(nextStats))
      .then(() => setFlashcardStatsError(null))
      .catch((error: unknown) => {
        console.error('Unable to save flashcard statistics.', error);
        setFlashcardStatsError('Flashcard progress could not be saved.');
      });
  };

  useImperativeHandle(ref, () => ({ start: startFlashcards }));

  if (!visible || !flashcardCharacter) return null;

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
            selected: flashcardPracticeMode === 'review',
            disabled:
              !flashcardStatsReady ||
              dueFlashcardCharacters.length === 0 ||
              selectedFlashcardAnswer !== null,
          }}
          disabled={
            !flashcardStatsReady ||
            dueFlashcardCharacters.length === 0 ||
            selectedFlashcardAnswer !== null
          }
          onPress={() => changeFlashcardPracticeMode('review')}
          style={({ pressed }) => [
            styles.flashcardPracticeModeButton,
            flashcardPracticeMode === 'review' &&
              styles.activeFlashcardPracticeModeButton,
            (dueFlashcardCharacters.length === 0 ||
              selectedFlashcardAnswer !== null) &&
              styles.disabledFlashcardPracticeModeButton,
            pressed && styles.vowelButtonPressed,
          ]}
        >
          <Text
            style={[
              styles.flashcardPracticeModeText,
              flashcardPracticeMode === 'review' &&
                styles.activeFlashcardPracticeModeText,
            ]}
          >
            Review due ({dueFlashcardCharacters.length})
          </Text>
        </Pressable>
        <Pressable
          accessibilityRole="tab"
          accessibilityLabel="Mixed practice"
          accessibilityState={{
            selected: flashcardPracticeMode === 'mixed',
            disabled: selectedFlashcardAnswer !== null,
          }}
          disabled={selectedFlashcardAnswer !== null}
          onPress={() => changeFlashcardPracticeMode('mixed')}
          style={({ pressed }) => [
            styles.flashcardPracticeModeButton,
            flashcardPracticeMode === 'mixed' &&
              styles.activeFlashcardPracticeModeButton,
            selectedFlashcardAnswer !== null &&
              styles.disabledFlashcardPracticeModeButton,
            pressed && styles.vowelButtonPressed,
          ]}
        >
          <Text
            style={[
              styles.flashcardPracticeModeText,
              flashcardPracticeMode === 'mixed' &&
                styles.activeFlashcardPracticeModeText,
            ]}
          >
            Mixed practice
          </Text>
        </Pressable>
      </View>
      {flashcardReviewComplete && (
        <Text
          testID="flashcard-review-complete"
          style={styles.flashcardReviewComplete}
        >
          No more cards are due. Continuing with mixed practice.
        </Text>
      )}
      <View style={styles.flashcardScoreRow}>
        <Text style={styles.flashcardScore}>
          Success {flashcardSessionScore.successes}
        </Text>
        <Text style={styles.flashcardScore}>
          Failure {flashcardSessionScore.failures}
        </Text>
      </View>

      <View
        style={[
          styles.flashcardCard,
          isLandscape && styles.landscapeFlashcardCard,
        ]}
      >
        <Text
          testID="flashcard-character"
          accessibilityLabel={`Flashcard character ${flashcardCharacter.letter}`}
          style={[
            styles.flashcardCharacter,
            isLandscape && styles.landscapeFlashcardCharacter,
          ]}
        >
          {flashcardCharacter.letter}
        </Text>
        <Text style={styles.flashcardCharacterStats}>
          Correctly identified{' '}
          {flashcardStats[flashcardCharacter.letter]?.successes ?? 0} of{' '}
          {flashcardStats[flashcardCharacter.letter]?.attempts ?? 0} times
        </Text>
      </View>

      {!flashcardStatsReady && (
        <View style={styles.flashcardProgressMessage}>
          {flashcardStatsError ? (
            <>
              <Text accessibilityRole="alert" style={styles.flashcardError}>
                {flashcardStatsError}
              </Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Retry loading flashcard progress"
                onPress={retryLoadFlashcardStats}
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
      )}

      <View
        style={[
          styles.flashcardOptions,
          isLandscape && styles.landscapeFlashcardOptions,
        ]}
      >
        {flashcardOptions.map((option) => {
          const selected = selectedFlashcardAnswer === option.letter;
          const correct =
            selectedFlashcardAnswer !== null &&
            option.letter === flashcardCharacter.letter;
          const incorrect =
            selected && option.letter !== flashcardCharacter.letter;
          return (
            <Pressable
              key={option.letter}
              accessibilityRole="radio"
              accessibilityLabel={`Flashcard option ${option.transliteration}`}
              accessibilityState={{
                checked: selected,
                disabled:
                  !flashcardStatsReady ||
                  selectedFlashcardAnswer !== null,
              }}
              disabled={
                !flashcardStatsReady ||
                selectedFlashcardAnswer !== null
              }
              onPress={() => answerFlashcard(option)}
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

      {selectedFlashcardAnswer !== null && (
        <Text
          testID="flashcard-feedback"
          accessibilityRole="alert"
          style={[
            styles.flashcardFeedback,
            selectedFlashcardAnswer === flashcardCharacter.letter
              ? styles.flashcardSuccessText
              : styles.flashcardFailureText,
          ]}
        >
          {selectedFlashcardAnswer === flashcardCharacter.letter
            ? 'Correct!'
            : `Not quite. The answer is ${flashcardCharacter.transliteration}.`}
        </Text>
      )}

      {flashcardStatsError && flashcardStatsReady && (
        <Text accessibilityRole="alert" style={styles.flashcardError}>
          {flashcardStatsError}
        </Text>
      )}

      {selectedFlashcardAnswer !== null && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={
            flashcardPracticeMode === 'review' &&
            dueFlashcardCharacters.length === 0
              ? 'Continue mixed practice'
              : 'Next flashcard'
          }
          onPress={nextFlashcard}
          style={({ pressed }) => [
            styles.flashcardNextButton,
            pressed && styles.vowelButtonPressed,
          ]}
        >
          <Text style={styles.flashcardNextText}>
            {flashcardPracticeMode === 'review' &&
            dueFlashcardCharacters.length === 0
              ? 'Continue mixed practice'
              : 'Next card'}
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
    backgroundColor: '#E9ECE6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  activeFlashcardPracticeModeButton: {
    backgroundColor: '#DDE8DD',
  },
  disabledFlashcardPracticeModeButton: {
    backgroundColor: '#ECEDE8',
  },
  flashcardPracticeModeText: {
    color: '#7E877F',
    fontSize: 12,
    fontWeight: '600',
    textAlign: 'center',
  },
  activeFlashcardPracticeModeText: {
    color: '#394A3F',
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
    backgroundColor: '#FFFEFC',
  },
  landscapeFlashcardCard: {
    minHeight: 120,
    padding: 12,
  },
  flashcardCharacter: {
    color: '#26312B',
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
    color: '#858B84',
    fontSize: 12,
    textAlign: 'center',
  },
  flashcardProgressMessage: {
    alignItems: 'center',
    gap: 8,
  },
  flashcardProgressText: {
    color: '#858B84',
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
    backgroundColor: '#E9ECE6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  flashcardRetryText: {
    color: '#394A3F',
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
    backgroundColor: '#FFFEFC',
    alignItems: 'center',
    justifyContent: 'center',
  },
  landscapeFlashcardOption: {
    minHeight: 50,
  },
  flashcardOptionText: {
    color: '#394A3F',
    fontSize: 16,
    fontWeight: '600',
    textAlign: 'center',
  },
  flashcardOptionTextAnswered: {
    color: '#26312B',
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
    backgroundColor: '#DDE8DD',
    alignItems: 'center',
    justifyContent: 'center',
  },
  flashcardNextText: {
    color: '#394A3F',
    fontSize: 14,
    fontWeight: '600',
  },
  vowelButtonPressed: {
    opacity: 0.7,
  },
});
