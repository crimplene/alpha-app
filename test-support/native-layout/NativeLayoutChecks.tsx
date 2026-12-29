import { createContext, useCallback, useContext, useMemo, useRef, useLayoutEffect, useState, type ReactNode, type RefObject } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions, type TextLayoutEvent } from 'react-native';
import { useSafeAreaFrame, useSafeAreaInsets } from 'react-native-safe-area-context';
import { checkInkCheckpoint, checkInkPreservation, checkInkEdit, type NativeDrawing } from './inkAssertions';
import { checkNativeLayout, type LayoutCapture, type Rect, type Target, type WorkspaceContent } from './assertions';

type NativeNode = { measureInWindow: (callback: (x: number, y: number, width: number, height: number) => void) => void };
type Entry = Omit<Target, 'rect'> & { node: NativeNode };
type Registry = { entries: Map<string, Entry>; revision: number; drawing?: NativeDrawing };
const RegistryContext = createContext<Registry | null>(null);

type TargetProps = { ref?: (node: NativeNode | null) => void; collapsable?: false; onTextLayout?: (event: TextLayoutEvent) => void };

/** No refs or layout handlers are attached when the opt-in checker is absent. */
export function useNativeLayoutTarget(id: string, options: { parent?: string; clip?: string; text?: boolean } = {}): TargetProps {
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

/** Register only the geometry supplied to the renderer, without changing ink ownership. */
export function useNativeDrawing(value: NativeDrawing) {
  const registry = useContext(RegistryContext);
  useLayoutEffect(() => {
    if (!registry) return;
    registry.drawing = value;
    registry.revision++;
    return () => { delete registry.drawing; registry.revision++; };
  }, [registry, value]);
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

async function collect(registry: Registry, providerRef: RefObject<NativeNode | null>) {
  const provider = providerRef.current;
  if (!provider) throw new Error('Missing native safe-area provider measurement');
  // Wait for actual native layout, then require two consistent measurements.
  for (let attempt = 0; attempt < 3; attempt++) {
    await nextFrame();
    const revision = registry.revision;
    const entries = [...registry.entries];
    const read = async () => {
      const [providerBounds, targets] = await Promise.all([
        measure({ node: provider }),
        Promise.all(entries.map(async ([id, entry]) => [id, {
          rect: await measure(entry), parent: entry.parent, clip: entry.clip,
          ...(entry.lines ? { lines: entry.lines } : {}),
        }])),
      ]);
      return { providerBounds, targets: Object.fromEntries(targets) as Record<string, Target>, drawing: registry.drawing };
    };
    const first = await read();
    await nextFrame();
    const second = await read();
    if (providerRef.current === provider && revision === registry.revision && JSON.stringify(first) === JSON.stringify(second)) return second;
  }
  throw new Error('Native layout is still changing; wait for the screen to settle and capture again');
}

type Props = { providerRef: RefObject<NativeNode | null>; enabled: boolean; quizPromptId?: string; templateId?: string; theme?: LayoutCapture['theme']; mode: LayoutCapture['mode']; revealed: boolean; content: WorkspaceContent; children: ReactNode };
export function NativeLayoutChecks({ enabled, children, ...state }: Props) {
  // Release builds cannot enable the checker, even if an environment flag is set.
  if (!__DEV__ || !enabled || Platform.OS === 'web') return children;
  return <EnabledChecks {...state}>{children}</EnabledChecks>;
}

function EnabledChecks({ mode, revealed, content, children, providerRef, quizPromptId, templateId, theme }: Omit<Props, 'enabled'>) {
  const registry = useMemo<Registry>(() => ({ entries: new Map(), revision: 0 }), []);
  const viewport = useWindowDimensions();
  const frame = useSafeAreaFrame();
  const insets = useSafeAreaInsets();
  const checkpoint = useRef<LayoutCapture | undefined>(undefined);
  const inkCheckpoint = useRef<LayoutCapture | undefined>(undefined);
  const editedCheckpoint = useRef<LayoutCapture | undefined>(undefined);
  const [open, setOpen] = useState(false);
  const [report, setReport] = useState('Capture this screen to inspect its native bounds.');
  const [busy, setBusy] = useState(false);
  const capture = async (saveCheckpoint: boolean, compareReveal = false, inkAction?: 'save' | 'preserve' | 'erase' | 'continue' | 'clear') => {
    setBusy(true);
    setReport('Measuring native layout…');
    try {
      if (compareReveal && !checkpoint.current) throw new Error('No pre-Reveal checkpoint: save one before Reveal to check stability');
      if (saveCheckpoint && (mode !== 'quiz' || revealed)) throw new Error('Save a checkpoint in Quiz before Reveal');
      const { providerBounds, targets, drawing } = await collect(registry, providerRef);
      const value: LayoutCapture = {
        platform: Platform.OS,
        viewport: { width: viewport.width, height: viewport.height, fontScale: viewport.fontScale },
        // Provider frame context is root-relative on Android, whereas targets
        // use measureInWindow. Measure the provider with that same API before
        // applying its local insets; never subtract a guessed status-bar size.
        safeArea: { x: providerBounds.x + insets.left, y: providerBounds.y + insets.top, width: providerBounds.width - insets.left - insets.right, height: providerBounds.height - insets.top - insets.bottom },
        mode, revealed, content, targets, drawing, quizPromptId, templateId, theme,
        capturedAt: new Date().toISOString(),
      };
      const errors = checkNativeLayout(value, compareReveal ? checkpoint.current : undefined);
      if (inkAction === 'save') errors.push(...checkInkCheckpoint(value));
      else if (inkAction) {
        const baseline = inkAction === 'continue' ? editedCheckpoint.current : inkCheckpoint.current;
        if (!baseline) errors.push('drawing: save a non-empty ink checkpoint first');
        else errors.push(...(inkAction === 'preserve' ? checkInkPreservation(baseline, value) : checkInkEdit(baseline, value, inkAction)));
      }
      if (inkAction === 'save') {
        inkCheckpoint.current = errors.length ? undefined : value;
        editedCheckpoint.current = undefined;
        checkpoint.current = errors.length ? undefined : value;
      }
      if (inkAction === 'erase' && !errors.length) editedCheckpoint.current = value;
      if (saveCheckpoint) {
        checkpoint.current = errors.length ? undefined : value;
      }
      const result = { capture: value, safeAreaSource: { providerFrame: frame, providerBounds, insets }, errors, inkAction, inkCheckpoint: inkAction ? inkCheckpoint.current : undefined, revealCompared: compareReveal, checkpointSaved: saveCheckpoint && !errors.length };
      console.info(`NATIVE_LAYOUT_CAPTURE ${JSON.stringify(result)}`);
      setReport([
        errors.length ? 'Native layout failed' : inkAction ? (inkAction === 'save' ? 'Ink checkpoint saved' : `Ink ${inkAction} passed`) : saveCheckpoint ? 'Reveal checkpoint saved' : compareReveal ? 'Reveal stability passed' : 'Native layout passed',
        `${Platform.OS} · ${viewport.width}×${viewport.height} · font scale ${viewport.fontScale} · ${mode}${revealed ? ' revealed' : ''}`,
        `${Object.keys(value.targets).length} measured targets`,
        `Strokes: ${drawing?.marks.length ?? 0}` ,
        ...errors,
        !saveCheckpoint && !compareReveal && mode === 'quiz' && revealed ? 'Layout only: Reveal stability was not checked.' : '',
      ].filter(Boolean).join('\n'));
    } catch (error) {
      setReport(`Native layout failed\n${error instanceof Error ? error.message : String(error)}`);
    } finally { setBusy(false); }
  };
  const actions: [string, () => void][] = [
    ['Save ink checkpoint', () => { void capture(false, false, 'save'); }],
    ['Check ink preservation', () => { void capture(false, false, 'preserve'); }],
    ['Check erased ink', () => { void capture(false, false, 'erase'); }],
    ['Check continued ink', () => { void capture(false, false, 'continue'); }],
    ['Check cleared ink', () => { void capture(false, false, 'clear'); }],
    ['Capture native layout', () => { void capture(false); }],
    ['Save pre-Reveal checkpoint', () => { void capture(true); }],
    ['Check Reveal stability', () => { void capture(false, true); }],
    ['Reset Reveal checkpoint', () => { checkpoint.current = undefined; setReport('Reveal checkpoint reset'); }],
  ];
  return (
    <RegistryContext.Provider value={registry}>
      {children}
      <Pressable accessibilityRole="button" accessibilityLabel="Open native layout checks"
        testID={`native-layout-${viewport.width > viewport.height ? 'landscape' : 'portrait'}`}
        style={[styles.launcher, { top: insets.top + 2, left: insets.left + 2 }]} onPress={() => { setReport('Capture this screen to inspect its native bounds.'); setOpen(true); }}>
        <Text style={styles.text}>Layout checks</Text>
      </Pressable>
      {open && <View style={styles.overlay}>
        <View style={[styles.backdrop, { paddingTop: insets.top + 12, paddingBottom: insets.bottom + 12, paddingLeft: insets.left + 12, paddingRight: insets.right + 12 }]}>
          <Pressable accessibilityRole="button" accessibilityLabel="Dismiss layout checks" style={[styles.button, { backgroundColor: '#FFFFFF' }]} onPress={() => setOpen(false)}>
            <Text style={styles.text}>Dismiss layout checks</Text>
          </Pressable>
          <ScrollView style={styles.panel} contentContainerStyle={styles.panelContent}>
            <Text style={styles.title}>Native layout test tools</Text>
            <Text testID="native-layout-report" style={styles.text}>{report}</Text>
            {actions.map(([label, action]) => (
              <Pressable key={label} accessibilityRole="button" accessibilityLabel={label} disabled={busy}
                style={styles.button} onPress={action}><Text style={styles.text}>{label}</Text></Pressable>
            ))}
          </ScrollView>
        </View>
      </View>}
    </RegistryContext.Provider>
  );
}
const styles = StyleSheet.create({
  overlay: { ...StyleSheet.absoluteFill, zIndex: 200 },
  launcher: { position: 'absolute', zIndex: 100, padding: 3, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#111111' },
  text: { color: '#111111', fontSize: 12 },
  title: { color: '#111111', fontSize: 18, fontWeight: '700' },
  backdrop: { flex: 1, backgroundColor: '#00000099', paddingHorizontal: 12, justifyContent: 'center' },
  panel: { flexGrow: 0, flexShrink: 1, backgroundColor: '#FFFFFF' },
  panelContent: { padding: 12, gap: 12 },
  button: { minHeight: 48, borderWidth: 1, borderColor: '#111111', padding: 10, justifyContent: 'center' },
});
