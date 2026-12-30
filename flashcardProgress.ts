import AsyncStorage from '@react-native-async-storage/async-storage';
import { createRecognitionProgress } from './recognitionProgress';

// A single queue owns all mounted Flashcard sessions; legacy storage is never read or written.
const progress = createRecognitionProgress(AsyncStorage);
export const loadFlashcardProgress = progress.load;
export const recordFlashcardProgress = progress.record;
export const subscribeFlashcardProgress = progress.subscribe;
