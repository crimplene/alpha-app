import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from 'react';
import { Modal, Platform, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions, type TextLayoutEvent } from 'react-native';
import { useSafeAreaFrame, useSafeAreaInsets } from 'react-native-safe-area-context';
import { checkNativeLayout, type LayoutCapture, type Rect, type Target } from './assertions';

type NativeNode = { measureInWindow: (callback: (x: number, y: number, width: number, height: number) => void) => void };
type Entry = Omit<Target, 'rect'> & { node: NativeNode };
type Registry = { entries: Map<string, Entry>; revision: number };
const RegistryContext = createContext<Registry | null>(null);

/** No refs or layout handlers are attached when the opt-in checker is absent. */
export function useNativeLayoutTarget(id: string, options: { parent?: string; clip?: string; text?: boolean } = {}) {
  const registry = useContext(RegistryContext);
  const { parent, clip, text } = options;
  const measuredLines = useRef<readonly Rect[]>([]);
  const ref = useCallback((node: NativeNode | null) => {
    if (!registry) return;
    registry.revision++;
    if (!node) { registry.entries.delete(id); return; }
    registry.entries.set(id, { node, parent, clip, ...(text ? { lines: measuredLines.current } : {}) });
  }, [registry, id, parent, clip, text]);
  const onTextLayout = useCallback(({ nativeEvent: { lines } }: TextLayoutEvent) => {
    const entry = registry?.entries.get(id);
    if (!entry || !registry) return;
    measuredLines.current = lines.map(({ x, y, width, height }) => ({ x, y, width, height }));
    entry.lines = measuredLines.current;
    registry.revision++;
  }, [registry, id]);
  return registry ? { ref, collapsable: false as const, ...(text ? { onTextLayout } : {}) } : {};
}

function measure(entry: Entry): Promise<Rect> {
  return new Promise((resolve, reject) => {
    const timeout = setTimeout(() => reject(new Error('Native measurement timed out')), 1500);
    entry.node.measureInWindow((x, y, width, height) => {
      clearTimeout(timeout);
      resolve({ x, y, width, height });
    });
  });
}
const nextFrame = () => new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));

async function collect(registry: Registry): Promise<Record<string, Target>> {
  // Wait for actual native layout, then require two consistent measurements.
  for (let attempt = 0; attempt < 3; attempt++) {
    await nextFrame();
    const revision = registry.revision;
    const entries = [...registry.entries];
    const read = async () => Object.fromEntries(await Promise.all(entries.map(async ([id, entry]) => [id, {
      rect: await measure(entry), parent: entry.parent, clip: entry.clip,
      ...(entry.lines ? { lines: entry.lines } : {}),
    }]))) as Record<string, Target>;
    const first = await read();
    await nextFrame();
    const second = await read();
    if (revision === registry.revision && JSON.stringify(first) === JSON.stringify(second)) return second;
  }
  throw new Error('Native layout is still changing; wait for the screen to settle and capture again');
}

type Props = { enabled: boolean; mode: LayoutCapture['mode']; revealed: boolean; children: ReactNode };
export function NativeLayoutChecks({ enabled, children, ...state }: Props) {
  // Release builds cannot enable the checker, even if an environment flag is set.
  if (!__DEV__ || !enabled || Platform.OS === 'web') return children;
  return <EnabledChecks {...state}>{children}</EnabledChecks>;
}

function EnabledChecks({ mode, revealed, children }: Omit<Props, 'enabled'>) {
  const registry = useMemo<Registry>(() => ({ entries: new Map(), revision: 0 }), []);
  const viewport = useWindowDimensions();
  const frame = useSafeAreaFrame();
  const insets = useSafeAreaInsets();
  const checkpoint = useRef<LayoutCapture | undefined>(undefined);
  const [open, setOpen] = useState(false);
  const [report, setReport] = useState('Capture this screen to inspect its native bounds.');
  const [busy, setBusy] = useState(false);
  const capture = async (saveCheckpoint: boolean, compareReveal = false) => {
    setBusy(true);
    setReport('Measuring native layout…');
    try {
      if (compareReveal && !checkpoint.current) throw new Error('No pre-Reveal checkpoint: save one before Reveal to check stability');
      if (saveCheckpoint && (mode !== 'quiz' || revealed)) throw new Error('Save a checkpoint in Quiz before Reveal');
      const value: LayoutCapture = {
        platform: Platform.OS,
        viewport: { width: viewport.width, height: viewport.height, fontScale: viewport.fontScale },
        safeArea: { x: frame.x + insets.left, y: frame.y + insets.top, width: frame.width - insets.left - insets.right, height: frame.height - insets.top - insets.bottom },
        mode, revealed, targets: await collect(registry),
      };
      const errors = checkNativeLayout(value, compareReveal ? checkpoint.current : undefined);
      if (saveCheckpoint) {
        checkpoint.current = errors.length ? undefined : value;
      }
      const result = { capture: value, errors, revealCompared: compareReveal, checkpointSaved: saveCheckpoint && !errors.length };
      console.info(`NATIVE_LAYOUT_CAPTURE ${JSON.stringify(result)}`);
      setReport([
        errors.length ? 'Native layout failed' : saveCheckpoint ? 'Reveal checkpoint saved' : compareReveal ? 'Reveal stability passed' : 'Native layout passed',
        `${Platform.OS} · ${viewport.width}×${viewport.height} · font scale ${viewport.fontScale} · ${mode}${revealed ? ' revealed' : ''}`,
        `${Object.keys(value.targets).length} measured targets`,
        ...errors,
        !saveCheckpoint && !compareReveal && mode === 'quiz' && revealed ? 'Layout only: Reveal stability was not checked.' : '',
      ].filter(Boolean).join('\n'));
    } catch (error) {
      setReport(`Native layout failed\n${error instanceof Error ? error.message : String(error)}`);
    } finally { setBusy(false); }
  };
  const actions: [string, () => void][] = [
    ['Capture native layout', () => { void capture(false); }],
    ['Save pre-Reveal checkpoint', () => { void capture(true); }],
    ['Check Reveal stability', () => { void capture(false, true); }],
    ['Reset Reveal checkpoint', () => { checkpoint.current = undefined; setReport('Reveal checkpoint reset'); }],
  ];
  return (
    <RegistryContext.Provider value={registry}>
      {children}
      <Pressable accessibilityRole="button" accessibilityLabel="Open native layout checks"
        style={[styles.launcher, { top: insets.top + 2, left: insets.left + 2 }]} onPress={() => { setReport('Capture this screen to inspect its native bounds.'); setOpen(true); }}>
        <Text style={styles.text}>Layout checks</Text>
      </Pressable>
      <Modal visible={open} supportedOrientations={['portrait', 'landscape-left', 'landscape-right']} transparent animationType="none" onRequestClose={() => setOpen(false)}>
        <View style={[styles.backdrop, { paddingTop: insets.top + 12, paddingBottom: insets.bottom + 12, paddingLeft: insets.left + 12, paddingRight: insets.right + 12 }]}>
          <Pressable accessibilityRole="button" accessibilityLabel="Dismiss layout checks" style={[styles.button, { backgroundColor: '#FFFFFF' }]} onPress={() => setOpen(false)}>
            <Text style={styles.text}>Dismiss layout checks</Text>
          </Pressable>
          <ScrollView style={styles.panel} contentContainerStyle={styles.panelContent}>
            <Text style={styles.title}>Native layout test tools</Text>
            <Text style={styles.text}>{report}</Text>
            {actions.map(([label, action]) => (
              <Pressable key={label} accessibilityRole="button" accessibilityLabel={label} disabled={busy}
                style={styles.button} onPress={action}><Text style={styles.text}>{label}</Text></Pressable>
            ))}
          </ScrollView>
        </View>
      </Modal>
    </RegistryContext.Provider>
  );
}
const styles = StyleSheet.create({
  launcher: { position: 'absolute', zIndex: 100, padding: 3, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#111111' },
  text: { color: '#111111', fontSize: 12 },
  title: { color: '#111111', fontSize: 18, fontWeight: '700' },
  backdrop: { flex: 1, backgroundColor: '#00000099', paddingHorizontal: 12, justifyContent: 'center' },
  panel: { flexGrow: 0, flexShrink: 1, backgroundColor: '#FFFFFF' },
  panelContent: { padding: 12, gap: 12 },
  button: { minHeight: 48, borderWidth: 1, borderColor: '#111111', padding: 10, justifyContent: 'center' },
});
