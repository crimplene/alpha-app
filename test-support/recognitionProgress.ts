import AsyncStorage from '@react-native-async-storage/async-storage';
import { type FlashcardStats } from '../flashcardScheduling';
import { createRecognitionProgress, RECOGNITION_PROGRESS_STORAGE_KEY } from '../recognitionProgress';

import { alphabetIdentity, alphabetKey } from './recognitionFixtures';
export { alphabetIdentity, alphabetKey, alphabetStats } from './recognitionFixtures';

export async function seedRecognitionStats(byLetter: FlashcardStats) {
  const records = Object.fromEntries(Object.entries(byLetter).map(([letter, stats]) =>
    [alphabetKey(letter), { identity: alphabetIdentity(letter), stats }]));
  await AsyncStorage.setItem(RECOGNITION_PROGRESS_STORAGE_KEY, JSON.stringify({
    format: 'alphappa-recognition-progress', version: 2, records,
    legacy: { raw: null, unresolved: [] },
  }));
}
export const readRecognitionStats = () => createRecognitionProgress(AsyncStorage).load();
