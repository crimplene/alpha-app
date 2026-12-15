import { useState } from 'react';
import App from '../App';
import { type WritingMode } from '../useWritingAttempt';

export default function TestApp() {
  const [mode, setMode] = useState<WritingMode>('practice');
  return <App mode={mode} onModeChange={setMode} />;
}
