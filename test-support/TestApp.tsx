import { useState } from 'react';
import App from '../App';
import { type WritingMode } from '../useWritingAttempt';
import PracticeRoute from '../src/app';
import QuizRoute from '../src/app/quiz';
import FlashcardsRoute from '../src/app/flashcards';

const routes = {
  practice: PracticeRoute,
  quiz: QuizRoute,
  flashcards: FlashcardsRoute,
};

export default function TestApp() {
  const [mode, setMode] = useState<WritingMode>('practice');
  const Route = routes[mode];
  return <App mode={mode} onModeChange={setMode}><Route /></App>;
}
