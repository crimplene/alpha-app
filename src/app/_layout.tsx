import { Slot, usePathname, useRouter } from 'expo-router';
import App from '../../App';
import { type WritingMode } from '../../useWritingAttempt';

const modePaths = {
  practice: '/',
  quiz: '/quiz',
  flashcards: '/flashcards',
} as const satisfies Record<WritingMode, string>;

export default function RootLayout() {
  const pathname = usePathname();
  const router = useRouter();
  const mode = pathname === modePaths.quiz
    ? 'quiz'
    : pathname === modePaths.flashcards ? 'flashcards' : 'practice';

  return (
    <App mode={mode} onModeChange={(nextMode) => {
      if (nextMode !== mode) router.push(modePaths[nextMode]);
    }}>
      <Slot />
    </App>
  );
}
