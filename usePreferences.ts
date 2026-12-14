import { useCallback, useEffect, useRef, useState } from 'react';
import { loadAppTheme, saveAppTheme, type AppTheme } from './appearancePreferences';
import {
  INK_COLORS,
  PEN_THICKNESSES,
  loadDrawingPreferences,
  saveDrawingPreferences,
  type DrawingPreferences,
} from './drawingPreferences';

function createPreferenceStore<Values extends object>(
  defaults: Values,
  label: string,
  read: () => Promise<Partial<Values>>,
  write: (values: Values) => Promise<void>,
) {
  let writes = Promise.resolve();

  return {
    defaults,
    label,
    read: () => writes.then(read),
    write(values: Values) {
      const result = writes.then(() => write(values));
      writes = result.catch(() => {});
      return result;
    },
  };
}

const drawingStore = createPreferenceStore<DrawingPreferences>(
  { inkColor: INK_COLORS[0].value, penWidth: PEN_THICKNESSES[1].width, showStrokeOrder: true },
  'Drawing preferences',
  loadDrawingPreferences,
  saveDrawingPreferences,
);

const appearanceStore = createPreferenceStore<{ appTheme: AppTheme }>(
  { appTheme: 'light' },
  'Appearance preference',
  async () => ({ appTheme: await loadAppTheme() }),
  ({ appTheme }) => saveAppTheme(appTheme),
);

function useStoredPreferences<Values extends object>(
  store: ReturnType<typeof createPreferenceStore<Values>>,
) {
  const [values, setValues] = useState(store.defaults);
  const [error, setError] = useState<string | null>(null);
  const [readAttempt, setReadAttempt] = useState(0);
  const latestValues = useRef(store.defaults);
  const pendingEdits = useRef<Partial<Values> | null>({});
  const readFailed = useRef(false);
  const latestWrite = useRef(0);

  const save = useCallback((next: Values) => {
    const version = ++latestWrite.current;
    void store.write(next).then(
      () => {
        if (version === latestWrite.current) setError(null);
      },
      (cause: unknown) => {
        console.error(`Unable to save ${store.label.toLowerCase()}.`, cause);
        if (version === latestWrite.current) setError(`${store.label} could not be saved.`);
      },
    );
  }, [store]);

  useEffect(() => {
    let active = true;
    void store.read().then(
      (stored) => {
        if (!active) return;

        const edits = pendingEdits.current;
        const restored = { ...store.defaults, ...stored, ...edits };
        pendingEdits.current = null;
        latestValues.current = restored;
        setValues(restored);
        setError(null);
        if (edits && Object.keys(edits).length > 0) save(restored);
      },
      (cause: unknown) => {
        if (!active) return;

        console.error(`Unable to load ${store.label.toLowerCase()}.`, cause);
        readFailed.current = true;
        setError(`${store.label} could not be loaded.`);
      },
    );

    return () => {
      active = false;
      latestWrite.current += 1;
    };
  }, [readAttempt, save, store]);

  function update(edits: Partial<Values>) {
    const next = { ...latestValues.current, ...edits };
    latestValues.current = next;
    setValues(next);

    if (pendingEdits.current === null) {
      save(next);
    } else {
      pendingEdits.current = { ...pendingEdits.current, ...edits };
      // Keep edits in memory until the other fields can be read safely.
      if (readFailed.current) {
        readFailed.current = false;
        setReadAttempt((attempt) => attempt + 1);
      }
    }
  }

  return { values, error, update };
}

export function usePreferences() {
  const drawing = useStoredPreferences(drawingStore);
  const appearance = useStoredPreferences(appearanceStore);

  return {
    ...drawing.values,
    ...appearance.values,
    preferencesError: drawing.error,
    appThemeError: appearance.error,
    updateInkColor: (inkColor: string) => drawing.update({ inkColor }),
    updatePenWidth: (penWidth: number) => drawing.update({ penWidth }),
    updateStrokeOrder: (showStrokeOrder: boolean) => drawing.update({ showStrokeOrder }),
    updateAppTheme: (appTheme: AppTheme) => appearance.update({ appTheme }),
  };
}
