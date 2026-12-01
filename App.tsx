import { StatusBar } from 'expo-status-bar';
import Slider from '@react-native-community/slider';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  Image,
  useWindowDimensions,
  type GestureResponderEvent,
} from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Circle, Path } from 'react-native-svg';
import {
  INK_COLORS,
  PEN_THICKNESSES,
  getScaledPenWidth,
  loadDrawingPreferences,
  saveDrawingPreferences,
} from './drawingPreferences';
import { QUIZ_TEMPLATES } from './quizTemplates';
import {
  getDueFlashcardCharacters,
  loadFlashcardStats,
  recordFlashcardAttempt,
  saveFlashcardStats,
  type FlashcardStats,
} from './flashcardStats';
import {
  loadAppTheme,
  saveAppTheme,
  type AppTheme,
} from './appearancePreferences';

type Point = {
  x: number;
  y: number;
};

type CanvasSize = {
  width: number;
  height: number;
};

type Stroke = {
  id: number;
  color: string;
  width: number;
  points: (Point | null)[];
};

type CharacterSource = 'alphabet' | 'matras' | 'virama' | 'samyuktakshara' | 'words';
type FlashcardPracticeMode = 'review' | 'mixed';
type CharacterTemplate = {
  letter: string;
  transliteration: string;
  components?: string;
};

const DARK_THEME_INK_COLORS: Record<string, string> = {
  '#27312D': '#F1F1E9',
  '#4577A8': '#78ACDD',
  '#C45B4D': '#F08373',
  '#548267': '#85C99E',
  '#C18A35': '#F0BD65',
};
const APP_THEMES: { value: AppTheme; label: string }[] = [
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
];

const getThemeInkColor = (color: string, isDarkMode: boolean) =>
  isDarkMode ? DARK_THEME_INK_COLORS[color] ?? color : color;

const CHARACTER_GROUPS: { title: string; characters: CharacterTemplate[] }[] = [
  {
    title: 'Vowels',
    characters: [
      { letter: 'अ', transliteration: 'a' },
      { letter: 'आ', transliteration: 'ā' },
      { letter: 'इ', transliteration: 'i' },
      { letter: 'ई', transliteration: 'ī' },
      { letter: 'उ', transliteration: 'u' },
      { letter: 'ऊ', transliteration: 'ū' },
      { letter: 'ऋ', transliteration: 'ṛ' },
      { letter: 'ॠ', transliteration: 'ṝ' },
      { letter: 'ऌ', transliteration: 'ḷ' },
      { letter: 'ॡ', transliteration: 'ḹ' },
      { letter: 'ए', transliteration: 'e' },
      { letter: 'ऐ', transliteration: 'ai' },
      { letter: 'ओ', transliteration: 'o' },
      { letter: 'औ', transliteration: 'au' },
    ],
  },
  {
    title: 'Velar',
    characters: [
      { letter: 'क', transliteration: 'ka' },
      { letter: 'ख', transliteration: 'kha' },
      { letter: 'ग', transliteration: 'ga' },
      { letter: 'घ', transliteration: 'gha' },
      { letter: 'ङ', transliteration: 'ṅa' },
    ],
  },
  {
    title: 'Palatal',
    characters: [
      { letter: 'च', transliteration: 'ca' },
      { letter: 'छ', transliteration: 'cha' },
      { letter: 'ज', transliteration: 'ja' },
      { letter: 'झ', transliteration: 'jha' },
      { letter: 'ञ', transliteration: 'ña' },
    ],
  },
  {
    title: 'Retroflex',
    characters: [
      { letter: 'ट', transliteration: 'ṭa' },
      { letter: 'ठ', transliteration: 'ṭha' },
      { letter: 'ड', transliteration: 'ḍa' },
      { letter: 'ढ', transliteration: 'ḍha' },
      { letter: 'ण', transliteration: 'ṇa' },
    ],
  },
  {
    title: 'Dental',
    characters: [
      { letter: 'त', transliteration: 'ta' },
      { letter: 'थ', transliteration: 'tha' },
      { letter: 'द', transliteration: 'da' },
      { letter: 'ध', transliteration: 'dha' },
      { letter: 'न', transliteration: 'na' },
    ],
  },
  {
    title: 'Labial',
    characters: [
      { letter: 'प', transliteration: 'pa' },
      { letter: 'फ', transliteration: 'pha' },
      { letter: 'ब', transliteration: 'ba' },
      { letter: 'भ', transliteration: 'bha' },
      { letter: 'म', transliteration: 'ma' },
    ],
  },
  {
    title: 'Approximants',
    characters: [
      { letter: 'य', transliteration: 'ya' },
      { letter: 'र', transliteration: 'ra' },
      { letter: 'ल', transliteration: 'la' },
      { letter: 'व', transliteration: 'va' },
    ],
  },
  {
    title: 'Sibilants and other',
    characters: [
      { letter: 'श', transliteration: 'śa' },
      { letter: 'ष', transliteration: 'ṣa' },
      { letter: 'स', transliteration: 'sa' },
      { letter: 'ह', transliteration: 'ha' },
      { letter: 'ळ', transliteration: 'ḷa' },
    ],
  },
];

const FLASHCARD_CHARACTERS = CHARACTER_GROUPS.flatMap(({ characters }) => characters);

export const getNextQuizCharacter = (
  currentLetter?: string,
  random: () => number = Math.random,
): CharacterTemplate => {
  const options = FLASHCARD_CHARACTERS.filter(({ letter }) => letter !== currentLetter);
  return options[Math.floor(random() * options.length)];
};

export const getNextReviewCharacter = (
  stats: FlashcardStats,
  currentLetter?: string,
  now: Date = new Date(),
): CharacterTemplate | null => {
  const dueCharacters = getDueFlashcardCharacters(FLASHCARD_CHARACTERS, stats, now);
  const candidates =
    dueCharacters.length > 1 && currentLetter
      ? dueCharacters.filter(({ letter }) => letter !== currentLetter)
      : dueCharacters;
  return candidates[0] ?? null;
};

export const getFlashcardOptions = (
  target: CharacterTemplate,
  random: () => number = Math.random,
) => {
  const distractors = FLASHCARD_CHARACTERS.filter(
    ({ letter }) => letter !== target.letter,
  );
  const selected: CharacterTemplate[] = [];

  while (selected.length < 2 && distractors.length > 0) {
    const index = Math.min(
      distractors.length - 1,
      Math.floor(random() * distractors.length),
    );
    selected.push(distractors.splice(index, 1)[0]);
  }

  const options = [target, ...selected];
  for (let index = options.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.min(index, Math.floor(random() * (index + 1)));
    [options[index], options[swapIndex]] = [options[swapIndex], options[index]];
  }
  return options;
};

const MATRA_GROUPS: { title: string; characters: CharacterTemplate[] }[] = [
  {
    title: 'Mātrā (क + vowel sign)',
    characters: [
      { letter: 'का', transliteration: 'kā' },
      { letter: 'कि', transliteration: 'ki' },
      { letter: 'की', transliteration: 'kī' },
      { letter: 'कु', transliteration: 'ku' },
      { letter: 'कू', transliteration: 'kū' },
      { letter: 'कृ', transliteration: 'kṛ' },
      { letter: 'कॄ', transliteration: 'kṝ' },
      { letter: 'कॢ', transliteration: 'kḷ' },
      { letter: 'कॣ', transliteration: 'kḹ' },
      { letter: 'के', transliteration: 'ke' },
      { letter: 'कै', transliteration: 'kai' },
      { letter: 'को', transliteration: 'ko' },
      { letter: 'कौ', transliteration: 'kau' },
    ],
  },
];
const VIRAMA_GROUPS: { title: string; characters: CharacterTemplate[] }[] = [
  {
    title: 'Consonants with Virāma (no vowel)',
    characters: [
      { letter: 'क्', transliteration: 'k' },
      { letter: 'ख्', transliteration: 'kh' },
      { letter: 'ग्', transliteration: 'g' },
      { letter: 'घ्', transliteration: 'gh' },
      { letter: 'ङ्', transliteration: 'ṅ' },
      { letter: 'च्', transliteration: 'c' },
      { letter: 'छ्', transliteration: 'ch' },
      { letter: 'ज्', transliteration: 'j' },
      { letter: 'झ्', transliteration: 'jh' },
      { letter: 'ञ्', transliteration: 'ñ' },
      { letter: 'ट्', transliteration: 'ṭ' },
      { letter: 'ठ्', transliteration: 'ṭh' },
      { letter: 'ड्', transliteration: 'ḍ' },
      { letter: 'ढ्', transliteration: 'ḍh' },
      { letter: 'ण्', transliteration: 'ṇ' },
      { letter: 'त्', transliteration: 't' },
      { letter: 'थ्', transliteration: 'th' },
      { letter: 'द्', transliteration: 'd' },
      { letter: 'ध्', transliteration: 'dh' },
      { letter: 'न्', transliteration: 'n' },
      { letter: 'प्', transliteration: 'p' },
      { letter: 'फ्', transliteration: 'ph' },
      { letter: 'ब्', transliteration: 'b' },
      { letter: 'भ्', transliteration: 'bh' },
      { letter: 'म्', transliteration: 'm' },
      { letter: 'य्', transliteration: 'y' },
      { letter: 'र्', transliteration: 'r' },
      { letter: 'ल्', transliteration: 'l' },
      { letter: 'व्', transliteration: 'v' },
      { letter: 'श्', transliteration: 'ś' },
      { letter: 'ष्', transliteration: 'ṣ' },
      { letter: 'स्', transliteration: 's' },
      { letter: 'ह्', transliteration: 'h' },
      { letter: 'ळ्', transliteration: 'ḷ' },
    ],
  },
];
const SAMYUKTAKSHARA_GROUPS: {
  title: string;
  characters: CharacterTemplate[];
}[] = [
  {
    title: 'Important and common conjuncts',
    characters: [
      { letter: 'क्ष', transliteration: 'kṣa', components: 'क् + ष' },
      { letter: 'त्र', transliteration: 'tra', components: 'त् + र' },
      { letter: 'ज्ञ', transliteration: 'jña', components: 'ज् + ञ' },
      { letter: 'श्र', transliteration: 'śra', components: 'श् + र' },
      { letter: 'क्त', transliteration: 'kta', components: 'क् + त' },
      { letter: 'त्त', transliteration: 'tta', components: 'त् + त' },
      { letter: 'द्ध', transliteration: 'ddha', components: 'द् + ध' },
      { letter: 'द्य', transliteration: 'dya', components: 'द् + य' },
      { letter: 'द्व', transliteration: 'dva', components: 'द् + व' },
      { letter: 'त्व', transliteration: 'tva', components: 'त् + व' },
    ],
  },
  {
    title: 'Conjuncts involving र (ra)',
    characters: [
      { letter: 'क्र', transliteration: 'kra', components: 'क् + र' },
      { letter: 'ग्र', transliteration: 'gra', components: 'ग् + र' },
      { letter: 'प्र', transliteration: 'pra', components: 'प् + र' },
      { letter: 'ब्र', transliteration: 'bra', components: 'ब् + र' },
      { letter: 'द्र', transliteration: 'dra', components: 'द् + र' },
      { letter: 'भ्र', transliteration: 'bhra', components: 'भ् + र' },
      { letter: 'फ्र', transliteration: 'phra', components: 'फ् + र' },
      { letter: 'व्र', transliteration: 'vra', components: 'व् + र' },
      { letter: 'र्क', transliteration: 'rka', components: 'र् + क' },
      { letter: 'र्म', transliteration: 'rma', components: 'र् + म' },
    ],
  },
  {
    title: 'Nasal consonant combinations',
    characters: [
      { letter: 'न्त', transliteration: 'nta', components: 'न् + त' },
      { letter: 'न्द', transliteration: 'nda', components: 'न् + द' },
      { letter: 'न्ध', transliteration: 'ndha', components: 'न् + ध' },
      { letter: 'न्न', transliteration: 'nna', components: 'न् + न' },
      { letter: 'म्प', transliteration: 'mpa', components: 'म् + प' },
      { letter: 'म्ब', transliteration: 'mba', components: 'म् + ब' },
      { letter: 'म्भ', transliteration: 'mbha', components: 'म् + भ' },
      { letter: 'ङ्क', transliteration: 'ṅka', components: 'ङ् + क' },
      { letter: 'ङ्ग', transliteration: 'ṅga', components: 'ङ् + ग' },
      { letter: 'ञ्च', transliteration: 'ñca', components: 'ञ् + च' },
    ],
  },
  {
    title: 'Conjuncts involving स, श and ष',
    characters: [
      { letter: 'स्त', transliteration: 'sta', components: 'स् + त' },
      { letter: 'स्थ', transliteration: 'stha', components: 'स् + थ' },
      { letter: 'स्न', transliteration: 'sna', components: 'स् + न' },
      { letter: 'स्म', transliteration: 'sma', components: 'स् + म' },
      { letter: 'स्व', transliteration: 'sva', components: 'स् + व' },
      { letter: 'स्क', transliteration: 'ska', components: 'स् + क' },
      { letter: 'श्च', transliteration: 'śca', components: 'श् + च' },
      { letter: 'श्न', transliteration: 'śna', components: 'श् + न' },
      { letter: 'ष्ट', transliteration: 'ṣṭa', components: 'ष् + ट' },
      { letter: 'ष्ठ', transliteration: 'ṣṭha', components: 'ष् + ठ' },
    ],
  },
  {
    title: 'Other useful conjuncts',
    characters: [
      { letter: 'च्च', transliteration: 'cca', components: 'च् + च' },
      { letter: 'च्छ', transliteration: 'ccha', components: 'च् + छ' },
      { letter: 'ज्ज', transliteration: 'jja', components: 'ज् + ज' },
      { letter: 'त्न', transliteration: 'tna', components: 'त् + न' },
      { letter: 'त्म', transliteration: 'tma', components: 'त् + म' },
      { letter: 'त्य', transliteration: 'tya', components: 'त् + य' },
      { letter: 'न्य', transliteration: 'nya', components: 'न् + य' },
      { letter: 'प्य', transliteration: 'pya', components: 'प् + य' },
      { letter: 'ल्ल', transliteration: 'lla', components: 'ल् + ल' },
      { letter: 'स्त्र', transliteration: 'stra', components: 'स् + त् + र' },
    ],
  },
];
const WORD_GROUPS: { title: string; characters: CharacterTemplate[] }[] = [
  {
    title: 'Words 1–5',
    characters: [
      { letter: 'अहिंसा', transliteration: 'ahiṃsā' },
      { letter: 'अष्टाङ्ग', transliteration: 'aṣṭāṅga' },
      { letter: 'अविद्या', transliteration: 'avidyā' },
      { letter: 'भक्ति', transliteration: 'bhakti' },
      { letter: 'देवनागरी', transliteration: 'devanāgarī' },
    ],
  },
  {
    title: 'Words 6–10',
    characters: [
      { letter: 'धन', transliteration: 'dhana' },
      { letter: 'कर्म', transliteration: 'karma' },
      { letter: 'मन्त्र', transliteration: 'mantra' },
      { letter: 'मुद्रा', transliteration: 'mudrā' },
      { letter: 'नियम', transliteration: 'niyama' },
    ],
  },
  {
    title: 'Words 11–15',
    characters: [
      { letter: 'प्रकृति', transliteration: 'prakṛti' },
      { letter: 'प्राणायाम', transliteration: 'prāṇāyāma' },
      { letter: 'प्रत्याहार', transliteration: 'pratyāhāra' },
      { letter: 'पुरुष', transliteration: 'puruṣa' },
      { letter: 'संस्कार', transliteration: 'saṃskāra' },
    ],
  },
  {
    title: 'Words 16–20',
    characters: [
      { letter: 'सङ्घ', transliteration: 'saṅgha' },
      { letter: 'सूत्र', transliteration: 'sūtra' },
      { letter: 'यम', transliteration: 'yama' },
      { letter: 'योग', transliteration: 'yoga' },
      { letter: 'योगी', transliteration: 'yogī' },
    ],
  },
];
const CHARACTER_SOURCES: Record<
  CharacterSource,
  { title: string; groups: { title: string; characters: CharacterTemplate[] }[] }
> = {
  alphabet: { title: 'Alphabet', groups: CHARACTER_GROUPS },
  matras: { title: 'Mātrā', groups: MATRA_GROUPS },
  virama: { title: 'Virāma', groups: VIRAMA_GROUPS },
  samyuktakshara: {
    title: 'Saṃyuktākṣara',
    groups: SAMYUKTAKSHARA_GROUPS,
  },
  words: { title: 'Words', groups: WORD_GROUPS },
};
const DRAW_POINT_SPACING = 3;
const VOWEL_SWIPE_DISTANCE = 72;
const DRAW_GESTURE_DISTANCE = 6;

const countDevanagariClusters = (text: string) => {
  let count = 0;
  let followsVirama = false;

  for (const character of text) {
    const codePoint = character.codePointAt(0) ?? 0;
    const isMark =
      (codePoint >= 0x0900 && codePoint <= 0x0903) ||
      (codePoint >= 0x093a && codePoint <= 0x094d) ||
      (codePoint >= 0x0951 && codePoint <= 0x0957) ||
      (codePoint >= 0x0962 && codePoint <= 0x0963);
    if (isMark) {
      followsVirama = codePoint === 0x094d;
      continue;
    }

    const isConsonant =
      (codePoint >= 0x0915 && codePoint <= 0x0939) ||
      (codePoint >= 0x0958 && codePoint <= 0x095f);
    if (isConsonant && followsVirama) {
      followsVirama = false;
      continue;
    }

    followsVirama = false;
    count += 1;
  }

  return Math.max(count, 1);
};

export const getGuideFontSize = (
  size: CanvasSize,
  source: CharacterSource,
  character: string | null,
) => {
  const isComplexGuide = source === 'matras' || source === 'samyuktakshara';
  if (source === 'words' && character !== null) {
    const clusterCount = countDevanagariClusters(character);
    return Math.min(
      (size.width * 0.9) / (clusterCount * 0.92),
      size.height * 0.52,
    );
  }

  return Math.min(
    size.width * (isComplexGuide ? 0.56 : 1.22),
    size.height * (isComplexGuide ? 0.55 : 0.58),
  );
};

const getQuizTemplateBounds = (
  size: CanvasSize,
  aspectRatio: number,
): { left: number; top: number; width: number; height: number } | null => {
  if (size.width <= 0 || size.height <= 0 || aspectRatio <= 0) return null;

  const height = Math.min(size.height * 0.68, (size.width * 0.9) / aspectRatio);
  const width = height * aspectRatio;
  return {
    left: (size.width - width) / 2,
    top: (size.height - height) / 2,
    width,
    height,
  };
};

const getTouchCenter = (event: GestureResponderEvent): Point | null => {
  const { touches } = event.nativeEvent;
  if (touches.length < 2) return null;

  return {
    x: touches.reduce((total, touch) => total + touch.pageX, 0) / touches.length,
    y: touches.reduce((total, touch) => total + touch.pageY, 0) / touches.length,
  };
};

const interpolatePoints = (start: Point, end: Point, spacing: number): Point[] => {
  const distance = Math.hypot(end.x - start.x, end.y - start.y);
  const steps = Math.max(1, Math.ceil(distance / spacing));

  return Array.from({ length: steps }, (_, index) => {
    const progress = (index + 1) / steps;
    return {
      x: start.x + (end.x - start.x) * progress,
      y: start.y + (end.y - start.y) * progress,
    };
  });
};

const splitStroke = (stroke: Stroke): Point[][] => {
  const segments: Point[][] = [];
  let segment: Point[] = [];

  stroke.points.forEach((point) => {
    if (point) {
      segment.push(point);
    } else if (segment.length > 0) {
      segments.push(segment);
      segment = [];
    }
  });

  if (segment.length > 0) segments.push(segment);
  return segments;
};

export default function App() {
  const { width: windowWidth, height: windowHeight } = useWindowDimensions();
  const isLandscape = windowWidth > windowHeight;
  const [strokes, setStrokes] = useState<Stroke[]>([]);
  const strokesRef = useRef<Stroke[]>([]);
  const nextStrokeId = useRef(0);
  const [inkColor, setInkColor] = useState<string>(INK_COLORS[0].value);
  const [penWidth, setPenWidth] = useState<number>(PEN_THICKNESSES[1].width);
  const [preferencesReady, setPreferencesReady] = useState(false);
  const [preferencesError, setPreferencesError] = useState<string | null>(null);
  const preferencesChangedRef = useRef(false);
  const [appTheme, setAppTheme] = useState<AppTheme>('light');
  const isDarkMode = appTheme === 'dark';
  const [appThemeReady, setAppThemeReady] = useState(false);
  const [appThemeError, setAppThemeError] = useState<string | null>(null);
  const appThemeChangedRef = useRef(false);
  const [showDrawingControls, setShowDrawingControls] = useState(false);
  const [guideCharacter, setGuideCharacter] = useState<string | null>(null);
  const [isQuizMode, setIsQuizMode] = useState(false);
  const [isFlashcardMode, setIsFlashcardMode] = useState(false);
  const [quizCharacter, setQuizCharacter] = useState<CharacterTemplate | null>(null);
  const [showQuizAnswer, setShowQuizAnswer] = useState(false);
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
  const styles = useMemo(() => getThemeStyles(baseStyles, isDarkMode), [isDarkMode]);
  const [characterSource, setCharacterSource] = useState<CharacterSource>('alphabet');
  const [selectedLesson, setSelectedLesson] = useState(0);
  const [isCharacterPickerVisible, setCharacterPickerVisible] = useState(false);
  const [pickerSize, setPickerSize] = useState<CanvasSize>({ width: 0, height: 0 });
  const isPickerLandscape = pickerSize.width > pickerSize.height;
  const [canvasSize, setCanvasSize] = useState<CanvasSize>({ width: 0, height: 0 });
  const lastTouchRef = useRef<Point | null>(null);
  const gestureStartRef = useRef<Point | null>(null);
  const gestureModeRef = useRef<
    'pending' | 'draw' | 'navigate' | 'navigated' | null
  >(null);
  const hasSelectableLessons =
    characterSource === 'samyuktakshara' || characterSource === 'words';
  const activeLessonGroups =
    characterSource === 'samyuktakshara' ? SAMYUKTAKSHARA_GROUPS : WORD_GROUPS;
  const activeCharacterGroups = hasSelectableLessons
    ? [activeLessonGroups[selectedLesson]]
    : CHARACTER_SOURCES[characterSource].groups;
  const activeCharacters = activeCharacterGroups.flatMap(({ characters }) => characters);
  const guideTransliteration = activeCharacters.find(
    ({ letter }) => letter === guideCharacter,
  )?.transliteration;
  const displayedGuideCharacter = isQuizMode
    ? showQuizAnswer
      ? quizCharacter?.letter ?? null
      : null
    : guideCharacter;
  const guideFontSize = getGuideFontSize(
    canvasSize,
    isQuizMode ? 'alphabet' : characterSource,
    displayedGuideCharacter,
  );
  const quizTemplate =
    isQuizMode && quizCharacter ? QUIZ_TEMPLATES[quizCharacter.letter] : undefined;
  const quizTemplateBounds = quizTemplate
    ? getQuizTemplateBounds(canvasSize, quizTemplate.aspectRatio)
    : null;
  const practiceVectorTemplate =
    !isQuizMode && characterSource === 'alphabet' && guideCharacter
      ? QUIZ_TEMPLATES[guideCharacter]
      : undefined;
  const practiceTemplateBounds = practiceVectorTemplate
    ? getQuizTemplateBounds(canvasSize, practiceVectorTemplate.aspectRatio)
    : null;
  const vectorGuideTemplate = quizTemplate ?? practiceVectorTemplate;
  const vectorGuideBounds = quizTemplate ? quizTemplateBounds : practiceTemplateBounds;
  const showVectorGuide = isQuizMode ? showQuizAnswer : Boolean(practiceVectorTemplate);
  const selectedThicknessIndex = PEN_THICKNESSES.findIndex(({ width }) => width === penWidth);
  const effectiveInkColor = getThemeInkColor(inkColor, isDarkMode);

  useEffect(() => {
    let active = true;

    const restorePreferences = async () => {
      try {
        const preferences = await loadDrawingPreferences();
        if (!active) return;

        if (!preferencesChangedRef.current) {
          if (preferences.inkColor) setInkColor(preferences.inkColor);
          if (preferences.penWidth) setPenWidth(preferences.penWidth);
        }
      } catch (error) {
        console.error('Unable to load drawing preferences.', error);
        if (active) {
          setPreferencesError('Drawing preferences could not be loaded.');
        }
      } finally {
        if (active) setPreferencesReady(true);
      }
    };

    void restorePreferences();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!preferencesReady) return;

    let active = true;
    void saveDrawingPreferences({ inkColor, penWidth })
      .then(() => {
        if (active) setPreferencesError(null);
      })
      .catch((error: unknown) => {
        console.error('Unable to save drawing preferences.', error);
        if (active) {
          setPreferencesError('Drawing preferences could not be saved.');
        }
      });

    return () => {
      active = false;
    };
  }, [inkColor, penWidth, preferencesReady]);

  useEffect(() => {
    let active = true;
    void loadAppTheme()
      .then((theme) => {
        if (active && !appThemeChangedRef.current) setAppTheme(theme);
      })
      .catch((error: unknown) => {
        console.error('Unable to load appearance preference.', error);
        if (active) setAppThemeError('Appearance preference could not be loaded.');
      })
      .finally(() => {
        if (active) setAppThemeReady(true);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!appThemeReady) return;
    let active = true;
    void saveAppTheme(appTheme)
      .then(() => {
        if (active) setAppThemeError(null);
      })
      .catch((error: unknown) => {
        console.error('Unable to save appearance preference.', error);
        if (active) setAppThemeError('Appearance preference could not be saved.');
      });
    return () => {
      active = false;
    };
  }, [appTheme, appThemeReady]);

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

  const updateInkColor = (color: string) => {
    preferencesChangedRef.current = true;
    setInkColor(color);
  };

  const updateAppTheme = (theme: AppTheme) => {
    appThemeChangedRef.current = true;
    setAppTheme(theme);
    setAppThemeError(null);
  };

  const updatePenWidth = (width: number) => {
    preferencesChangedRef.current = true;
    setPenWidth(width);
  };

  const lessonSelector = hasSelectableLessons ? (
    <View
      style={[
        styles.lessonSection,
        isPickerLandscape && styles.landscapeLessonSection,
      ]}
      accessibilityRole="radiogroup"
      accessibilityLabel={`${CHARACTER_SOURCES[characterSource].title} lessons`}
    >
      <Text style={styles.characterGroupTitle}>Choose a lesson</Text>
      <View
        style={[
          styles.lessonGrid,
          isPickerLandscape && styles.landscapeLessonGrid,
        ]}
      >
        {activeLessonGroups.map((group, index) => {
          const selected = selectedLesson === index;
          return (
            <Pressable
              key={group.title}
              accessibilityRole="radio"
              accessibilityLabel={`Lesson ${index + 1}, ${group.title}`}
              accessibilityState={{ checked: selected }}
              onPress={() => {
                setSelectedLesson(index);
                setGuideCharacter(group.characters[0].letter);
                clearCanvas();
                setCharacterPickerVisible(false);
              }}
              style={({ pressed }) => [
                styles.lessonOption,
                isPickerLandscape && styles.landscapeLessonOption,
                selected && styles.selectedLessonOption,
                pressed && styles.vowelButtonPressed,
              ]}
            >
              <Text
                style={[
                  styles.lessonNumber,
                  selected && styles.selectedLessonText,
                ]}
              >
                LESSON {index + 1}
              </Text>
              <Text
                style={[
                  styles.lessonTitle,
                  selected && styles.selectedLessonText,
                ]}
                numberOfLines={2}
              >
                {group.title}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  ) : null;

  const pickerNavigation = (
    <>
      <View
        style={[
          styles.characterSourceSelector,
          isPickerLandscape && styles.landscapeCharacterSourceSelector,
        ]}
        accessibilityRole="radiogroup"
        accessibilityLabel="Template source"
      >
        {(
          ['alphabet', 'matras', 'virama', 'samyuktakshara', 'words'] as const
        ).map((source) => {
          const selected = characterSource === source;
          return (
            <Pressable
              key={source}
              accessibilityRole="radio"
              accessibilityLabel={CHARACTER_SOURCES[source].title}
              accessibilityState={{ checked: selected }}
              onPress={() => {
                setCharacterSource(source);
                const firstCharacter = CHARACTER_SOURCES[source].groups[0].characters[0];
                setGuideCharacter(firstCharacter.letter);
                setSelectedLesson(0);
                clearCanvas();
                setCharacterPickerVisible(false);
              }}
              style={({ pressed }) => [
                styles.characterSourceButton,
                isPickerLandscape && styles.landscapeCharacterSourceButton,
                selected && styles.selectedCharacterSourceButton,
                pressed && styles.vowelButtonPressed,
              ]}
            >
              <Text
                style={[
                  styles.characterSourceText,
                  selected && styles.selectedCharacterSourceText,
                ]}
              >
                {CHARACTER_SOURCES[source].title}
              </Text>
            </Pressable>
          );
        })}
      </View>
      {characterSource === 'matras' && (
        <Text
          style={[
            styles.matraNote,
            isPickerLandscape && styles.landscapeMatraNote,
          ]}
        >
          The inherent vowel अ has no separate Mātrā sign.
        </Text>
      )}
      {characterSource === 'virama' && (
        <Text
          style={[
            styles.matraNote,
            isPickerLandscape && styles.landscapeMatraNote,
          ]}
        >
          Virāma (्) removes the inherent vowel from each consonant.
        </Text>
      )}
      {characterSource === 'samyuktakshara' && (
        <Text
          style={[
            styles.matraNote,
            isPickerLandscape && styles.landscapeMatraNote,
          ]}
        >
          Each tile shows the conjunct, its components, and IAST transliteration.
        </Text>
      )}
      {isPickerLandscape && lessonSelector}
    </>
  );

  const startDrawing = (event: GestureResponderEvent) => {
    const { locationX, locationY } = event.nativeEvent;
    const point = { x: locationX, y: locationY };
    gestureStartRef.current = point;
    lastTouchRef.current = point;
    gestureModeRef.current = 'pending';
  };

  const startTwoFingerNavigation = (event: GestureResponderEvent) => {
    const center = getTouchCenter(event);
    if (
      isQuizMode ||
      !center ||
      guideCharacter === null ||
      gestureModeRef.current !== 'pending'
    ) {
      return;
    }

    gestureStartRef.current = center;
    lastTouchRef.current = null;
    gestureModeRef.current = 'navigate';
  };

  const beginStroke = (point: Point) => {
    const nextStrokes = [
      ...strokesRef.current,
      {
        id: nextStrokeId.current++,
        color: inkColor,
        width: penWidth,
        points: [point],
      },
    ];
    strokesRef.current = nextStrokes;
    setStrokes(nextStrokes);
  };

  const continueDrawing = (event: GestureResponderEvent) => {
    const mode = gestureModeRef.current;
    const gestureStart = gestureStartRef.current;
    if (!mode || !gestureStart || mode === 'navigated') return;

    if (mode === 'navigate') {
      const center = getTouchCenter(event);
      if (!center) return;

      const deltaX = center.x - gestureStart.x;
      const deltaY = center.y - gestureStart.y;
      if (
        Math.abs(deltaX) >= VOWEL_SWIPE_DISTANCE &&
        Math.abs(deltaX) > Math.abs(deltaY) * 1.5
      ) {
        gestureModeRef.current = 'navigated';
        changeGuideBySwipe(deltaX < 0 ? 1 : -1);
      }
      return;
    }

    const previousPoint = lastTouchRef.current;
    if (!previousPoint) return;

    const point = { x: event.nativeEvent.locationX, y: event.nativeEvent.locationY };
    let activeMode = mode;

    if (mode === 'pending') {
      const deltaX = point.x - gestureStart.x;
      const deltaY = point.y - gestureStart.y;

      if (Math.hypot(deltaX, deltaY) < DRAW_GESTURE_DISTANCE) return;

      activeMode = 'draw';
      gestureModeRef.current = activeMode;
      beginStroke(gestureStart);
    }

    const currentStrokes = strokesRef.current;
    const currentStroke = currentStrokes[currentStrokes.length - 1];
    if (!currentStroke) return;

    const nextStrokes = [
      ...currentStrokes.slice(0, -1),
      {
        ...currentStroke,
        points: [
          ...currentStroke.points,
          ...interpolatePoints(previousPoint, point, DRAW_POINT_SPACING),
        ],
      },
    ];
    strokesRef.current = nextStrokes;
    setStrokes(nextStrokes);
    lastTouchRef.current = point;
  };

  const clearCanvas = () => {
    strokesRef.current = [];
    setStrokes([]);
  };

  const startQuiz = () => {
    setQuizCharacter(getNextQuizCharacter());
    setShowQuizAnswer(false);
    setIsFlashcardMode(false);
    setIsQuizMode(true);
    clearCanvas();
  };

  const nextQuizQuestion = () => {
    setQuizCharacter((current) => getNextQuizCharacter(current?.letter));
    setShowQuizAnswer(false);
    clearCanvas();
  };

  const startFlashcards = () => {
    const now = new Date();
    const firstReviewCharacter = flashcardStatsReady
      ? getNextReviewCharacter(flashcardStats, undefined, now)
      : null;
    const nextMode: FlashcardPracticeMode = firstReviewCharacter ? 'review' : 'mixed';
    const firstCharacter = firstReviewCharacter ?? getNextQuizCharacter();
    setFlashcardReviewNow(now.getTime());
    setFlashcardPracticeMode(nextMode);
    setFlashcardReviewComplete(false);
    setFlashcardCharacter(firstCharacter);
    setFlashcardOptions(getFlashcardOptions(firstCharacter));
    setSelectedFlashcardAnswer(null);
    setFlashcardSessionScore({ successes: 0, failures: 0 });
    setIsQuizMode(false);
    setShowQuizAnswer(false);
    setIsFlashcardMode(true);
    clearCanvas();
  };

  const nextFlashcard = () => {
    if (!flashcardCharacter) return;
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
      nextReviewCharacter ?? getNextQuizCharacter(flashcardCharacter.letter);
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
        : getNextQuizCharacter(flashcardCharacter?.letter);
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

  const returnToPractice = () => {
    setIsQuizMode(false);
    setIsFlashcardMode(false);
    setShowQuizAnswer(false);
    clearCanvas();
  };

  const selectGuideCharacter = (letter: string) => {
    clearCanvas();
    setGuideCharacter(letter);
    setCharacterPickerVisible(false);
  };

  const changeGuideBySwipe = (direction: 1 | -1) => {
    const currentIndex = activeCharacters.findIndex(({ letter }) => letter === guideCharacter);
    const nextIndex =
      currentIndex === -1
        ? direction === 1
          ? 0
          : activeCharacters.length - 1
        : (currentIndex + direction + activeCharacters.length) % activeCharacters.length;
    selectGuideCharacter(activeCharacters[nextIndex].letter);
  };

  const stopDrawing = () => {
    if (gestureModeRef.current === 'pending' && gestureStartRef.current) {
      beginStroke(gestureStartRef.current);
    }
    gestureModeRef.current = null;
    gestureStartRef.current = null;
    lastTouchRef.current = null;
  };

  return (
    <SafeAreaProvider>
      <SafeAreaView style={styles.screen}>
        <StatusBar style={isDarkMode ? 'light' : 'dark'} />
        <View style={[styles.content, isLandscape && styles.landscapeContent]}>
          <View style={[styles.mainLayout, isLandscape && styles.landscapeMainLayout]}>
            <ScrollView
              style={[styles.sidebar, isLandscape && styles.landscapeSidebar]}
              contentContainerStyle={styles.sidebarContent}
              scrollEnabled={isLandscape}
              showsVerticalScrollIndicator={isLandscape}
            >
          <View style={[styles.header, isLandscape && styles.landscapeHeader]}>
            <Image
              source={require('./assets/icon.png')}
              style={[styles.brandIcon, isLandscape && styles.landscapeBrandIcon]}
              resizeMode="cover"
              accessible
              accessibilityLabel="Akshara app icon"
            />
            <Text style={styles.brand}>Alphappa</Text>
          </View>

          <View style={[styles.heading, isLandscape && styles.landscapeHeading]}>
            <Text style={[styles.title, isLandscape && styles.landscapeTitle]}>
              Devanāgarī practice
            </Text>
          </View>

          <View
            style={[
              styles.practiceControlRow,
              isLandscape && styles.landscapePracticeControlRow,
            ]}
          >
            <View style={styles.modeSelector} accessibilityRole="tablist">
              <Pressable
                accessibilityRole="tab"
                accessibilityLabel="Practice mode"
                accessibilityState={{ selected: !isQuizMode && !isFlashcardMode }}
                onPress={returnToPractice}
                style={({ pressed }) => [
                  styles.modeButton,
                  !isQuizMode && !isFlashcardMode && styles.activeModeButton,
                  pressed && styles.vowelButtonPressed,
                ]}
              >
                <Text
                  style={[
                    styles.modeText,
                    !isQuizMode && !isFlashcardMode && styles.activeModeText,
                  ]}
                >
                  Practice
                </Text>
              </Pressable>
              <Pressable
                accessibilityRole="tab"
                accessibilityLabel="Quiz mode"
                accessibilityState={{ selected: isQuizMode }}
                onPress={startQuiz}
                style={({ pressed }) => [
                  styles.modeButton,
                  isQuizMode && styles.activeModeButton,
                  pressed && styles.vowelButtonPressed,
                ]}
              >
                <Text style={[styles.modeText, isQuizMode && styles.activeModeText]}>
                  Quiz
                </Text>
              </Pressable>
              <Pressable
                accessibilityRole="tab"
                accessibilityLabel="Flashcards mode"
                accessibilityState={{ selected: isFlashcardMode }}
                onPress={startFlashcards}
                style={({ pressed }) => [
                  styles.modeButton,
                  isFlashcardMode && styles.activeModeButton,
                  pressed && styles.vowelButtonPressed,
                ]}
              >
                <Text
                  style={[styles.modeText, isFlashcardMode && styles.activeModeText]}
                >
                  Flashcards
                </Text>
              </Pressable>
            </View>

            {!isQuizMode && !isFlashcardMode && (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Choose Sanskrit character template"
                accessibilityHint="Opens the character picker grouped by character type."
                onPress={() => setCharacterPickerVisible(true)}
                style={({ pressed }) => [
                  styles.compactTemplateButton,
                  isLandscape && styles.landscapeCompactTemplateButton,
                  pressed && styles.vowelButtonPressed,
                ]}
              >
                <Text
                  style={[
                    styles.compactTemplateLabel,
                    isLandscape && styles.landscapeCompactTemplateLabel,
                  ]}
                >
                  Template
                </Text>
                <Text
                  style={[
                    styles.compactTemplateCharacter,
                    isLandscape && styles.landscapeCompactTemplateCharacter,
                  ]}
                >
                  {guideCharacter ?? 'Choose'}
                </Text>
              </Pressable>
            )}
          </View>

          {!isFlashcardMode && (
            <>
              <View style={styles.drawingControlsPanel}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Ink and pen settings"
                  accessibilityHint="Opens ink color and pen thickness settings"
                  accessibilityState={{ expanded: showDrawingControls }}
                  onPress={() => setShowDrawingControls(true)}
                  style={({ pressed }) => [
                    styles.drawingControlsHeader,
                    pressed && styles.colorOptionPressed,
                  ]}
                >
                  <Text
                    style={[
                      styles.drawingControlsTitle,
                      isLandscape && styles.landscapeControlTitle,
                    ]}
                  >
                    Ink & pen
                  </Text>
                  <View style={styles.drawingControlsSummary}>
                    <View
                      style={[
                        styles.summarySwatch,
                        { backgroundColor: effectiveInkColor },
                      ]}
                    />
                    <Text style={styles.summaryText}>
                      {PEN_THICKNESSES[selectedThicknessIndex].label}
                    </Text>
                    <Text style={styles.disclosureIcon}>›</Text>
                  </View>
                </Pressable>
              </View>
              {preferencesError && (
                <Text accessibilityRole="alert" style={styles.preferencesError}>
                  {preferencesError}
                </Text>
              )}
            </>
          )}

            </ScrollView>

          <Modal
            animationType="slide"
            visible={isCharacterPickerVisible}
            testID="character-picker-modal"
            presentationStyle="fullScreen"
            supportedOrientations={[
              'portrait',
              'portrait-upside-down',
              'landscape',
              'landscape-left',
              'landscape-right',
            ]}
            onRequestClose={() => setCharacterPickerVisible(false)}
          >
            <SafeAreaView
              style={styles.characterPickerScreen}
              onLayout={({ nativeEvent }) =>
                setPickerSize({
                  width: nativeEvent.layout.width,
                  height: nativeEvent.layout.height,
                })
              }
            >
              <View
                style={[
                  styles.characterPickerHeader,
                  isPickerLandscape && styles.landscapeCharacterPickerHeader,
                ]}
              >
                <View>
                  <Text
                    style={[
                      styles.characterPickerTitle,
                      isPickerLandscape && styles.landscapeCharacterPickerTitle,
                    ]}
                  >
                    Choose a template
                  </Text>
                  <Text
                    style={[
                      styles.characterPickerSubtitle,
                      isPickerLandscape && styles.landscapeCharacterPickerSubtitle,
                    ]}
                  >
                    {characterSource === 'alphabet'
                      ? 'Choose an alphabet character to trace'
                      : characterSource === 'matras'
                        ? 'Choose a vowel sign attached to क'
                        : characterSource === 'virama'
                          ? 'Choose a consonant without its inherent vowel'
                          : characterSource === 'samyuktakshara'
                            ? 'Choose a conjunct to trace'
                            : 'Choose a Sanskrit word to trace'}
                  </Text>
                </View>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Close character picker"
                  onPress={() => setCharacterPickerVisible(false)}
                  style={({ pressed }) => [
                    styles.hideGuideButton,
                    isPickerLandscape && styles.landscapePickerCloseButton,
                    pressed && styles.vowelButtonPressed,
                  ]}
                >
                  <Text
                    style={[
                      styles.hideGuideText,
                      isPickerLandscape && styles.landscapePickerCloseText,
                    ]}
                  >
                    Close
                  </Text>
                </Pressable>
              </View>
              <View
                testID="character-picker-body"
                style={[
                  styles.characterPickerBody,
                  isPickerLandscape && styles.landscapeCharacterPickerBody,
                ]}
              >
                {isPickerLandscape ? (
                  <ScrollView
                    style={styles.landscapeCharacterPickerSidebar}
                    contentContainerStyle={styles.landscapeCharacterPickerSidebarContent}
                  >
                    {pickerNavigation}
                  </ScrollView>
                ) : (
                  <View style={styles.characterPickerNavigation}>
                    {pickerNavigation}
                  </View>
                )}
                <ScrollView
                  style={styles.characterPickerTemplates}
                  contentContainerStyle={[
                    styles.characterGroups,
                    isPickerLandscape && styles.landscapeCharacterGroups,
                  ]}
                  accessibilityLabel={`${CHARACTER_SOURCES[characterSource].title} templates`}
                >
                  {!isPickerLandscape && lessonSelector}
                  {activeCharacterGroups.map(({ title, characters }) => (
                    <View
                      key={title}
                      style={[
                        styles.characterGroup,
                        isPickerLandscape && styles.landscapeCharacterGroup,
                      ]}
                    >
                      <Text style={styles.characterGroupTitle}>{title}</Text>
                      <View
                        style={[
                          styles.characterGrid,
                          isPickerLandscape && styles.landscapeCharacterGrid,
                        ]}
                      >
                        {characters.map(({ letter, transliteration, components }) => {
                          const selected = guideCharacter === letter;
                          return (
                            <Pressable
                              key={letter}
                              accessibilityRole="radio"
                              accessibilityLabel={`${transliteration}, ${letter}${components ? `, components ${components}` : ''}`}
                              accessibilityState={{ checked: selected }}
                              onPress={() => selectGuideCharacter(letter)}
                              style={({ pressed }) => [
                                styles.characterOption,
                                isPickerLandscape && styles.landscapeCharacterOption,
                                characterSource === 'samyuktakshara' &&
                                  (isPickerLandscape
                                    ? styles.landscapeConjunctCharacterOption
                                    : styles.conjunctCharacterOption),
                                characterSource === 'words' &&
                                  (isPickerLandscape
                                    ? styles.landscapeWordCharacterOption
                                    : styles.wordCharacterOption),
                                selected && styles.selectedCharacterOption,
                                pressed && styles.vowelButtonPressed,
                              ]}
                            >
                              <Text
                                style={[
                                  styles.characterOptionLetter,
                                  characterSource === 'words' &&
                                    styles.wordCharacterOptionLetter,
                                ]}
                              >
                                {letter}
                              </Text>
                              <Text style={styles.characterOptionTransliteration}>
                                {transliteration}
                              </Text>
                              {components && (
                                <Text style={styles.characterOptionComponents}>
                                  {components}
                                </Text>
                              )}
                            </Pressable>
                          );
                        })}
                      </View>
                    </View>
                  ))}
                </ScrollView>
              </View>
            </SafeAreaView>
          </Modal>

          <Modal
            animationType={isLandscape ? 'fade' : 'slide'}
            transparent
            visible={showDrawingControls}
            testID="ink-settings-modal"
            supportedOrientations={[
              'portrait',
              'portrait-upside-down',
              'landscape',
              'landscape-left',
              'landscape-right',
            ]}
            onRequestClose={() => setShowDrawingControls(false)}
          >
            <View
              testID="ink-settings-backdrop"
              style={[
                styles.inkSettingsBackdrop,
                {
                  backgroundColor: isDarkMode
                    ? 'rgba(0, 0, 0, 0.68)'
                    : 'rgba(38, 49, 43, 0.28)',
                },
                isLandscape && styles.landscapeInkSettingsBackdrop,
              ]}
            >
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Close ink and pen settings"
                onPress={() => setShowDrawingControls(false)}
                style={StyleSheet.absoluteFill}
              />
              <View
                style={[
                  styles.inkSettingsSheet,
                  isLandscape
                    ? styles.landscapeInkSettingsDialog
                    : styles.portraitInkSettingsSheet,
                ]}
              >
                <View style={styles.inkSettingsHeader}>
                  <Text style={styles.inkSettingsTitle}>Ink & pen</Text>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Done"
                    onPress={() => setShowDrawingControls(false)}
                    style={({ pressed }) => [
                      styles.inkSettingsDone,
                      pressed && styles.vowelButtonPressed,
                    ]}
                  >
                    <Text style={styles.inkSettingsDoneText}>Done</Text>
                  </Pressable>
                </View>

                <View style={styles.inkSettingsContent}>
                  <View style={styles.appearancePicker}>
                    <Text style={styles.modalSectionTitle}>Appearance</Text>
                    <View
                      style={styles.themeSelector}
                      accessibilityRole="radiogroup"
                      accessibilityLabel="Appearance"
                    >
                      {APP_THEMES.map(({ value, label }) => {
                        const selected = appTheme === value;
                        return (
                          <Pressable
                            key={value}
                            accessibilityRole="radio"
                            accessibilityLabel={`${label} theme`}
                            accessibilityState={{ checked: selected }}
                            onPress={() => updateAppTheme(value)}
                            style={({ pressed }) => [
                              styles.themeOption,
                              selected && styles.selectedThemeOption,
                              pressed && styles.vowelButtonPressed,
                            ]}
                          >
                            <Text
                              style={[
                                styles.themeOptionText,
                                selected && styles.selectedThemeOptionText,
                              ]}
                            >
                              {label}
                            </Text>
                          </Pressable>
                        );
                      })}
                    </View>
                    {appThemeError && (
                      <Text accessibilityRole="alert" style={styles.appearanceError}>
                        {appThemeError}
                      </Text>
                    )}
                  </View>

                  <View style={styles.modalColorPicker}>
                    <Text style={styles.modalSectionTitle}>Ink</Text>
                    <View style={styles.modalColorOptions}>
                      {INK_COLORS.map((color) => {
                        const selected = inkColor === color.value;
                        const swatchColor = getThemeInkColor(color.value, isDarkMode);
                        return (
                          <Pressable
                            key={color.value}
                            accessibilityRole="radio"
                            accessibilityLabel={`${color.name} ink`}
                            accessibilityState={{ checked: selected }}
                            onPress={() => updateInkColor(color.value)}
                            style={({ pressed }) => [
                              styles.modalColorOption,
                              selected && styles.selectedColorOption,
                              pressed && styles.colorOptionPressed,
                            ]}
                          >
                            <View
                              style={[
                                styles.modalColorSwatch,
                              { backgroundColor: swatchColor },
                              ]}
                            />
                          </Pressable>
                        );
                      })}
                    </View>
                  </View>

                  <View style={styles.modalThicknessPicker}>
                    <Text style={styles.modalSectionTitle}>Pen</Text>
                    <View style={styles.thicknessSliderArea}>
                      <Slider
                        accessibilityRole="adjustable"
                        accessibilityLabel="Pen thickness"
                        accessibilityHint="Swipe up or down to change between Fine, Medium, and Bold."
                        accessibilityValue={{
                          min: 0,
                          max: PEN_THICKNESSES.length - 1,
                          now: selectedThicknessIndex,
                          text: PEN_THICKNESSES[selectedThicknessIndex].label,
                        }}
                        minimumValue={0}
                        maximumValue={PEN_THICKNESSES.length - 1}
                        step={1}
                        value={selectedThicknessIndex}
                        onValueChange={(value) =>
                          updatePenWidth(PEN_THICKNESSES[Math.round(value)].width)
                        }
                        minimumTrackTintColor={isDarkMode ? '#8FAF96' : '#758B79'}
                        maximumTrackTintColor={isDarkMode ? '#48544B' : '#D8DDD5'}
                        thumbTintColor={isDarkMode ? '#A8C6AE' : '#526D5D'}
                        style={styles.thicknessSlider}
                      />
                      <View style={styles.thicknessLabels}>
                        {PEN_THICKNESSES.map(({ label, width }) => (
                          <Text
                            key={label}
                            style={[
                              styles.thicknessLabel,
                              penWidth === width && styles.activeThicknessLabel,
                            ]}
                          >
                            {label}
                          </Text>
                        ))}
                      </View>
                    </View>
                  </View>
                </View>
              </View>
            </View>
          </Modal>

          <View style={styles.workspace}>
            {isFlashcardMode && flashcardCharacter && (
              <View
                testID="flashcard-screen"
                style={[
                  styles.flashcardScreen,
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
              </View>
            )}
            {!isFlashcardMode && (
              <>
            {isQuizMode && quizCharacter && (
              <View
                testID="quiz-prompt-layer"
                style={[
                  styles.quizPromptStrip,
                  isLandscape && styles.landscapeQuizPromptStrip,
                ]}
              >
                <View style={styles.quizPromptCopy}>
                  <Text
                    accessibilityLabel={`Quiz prompt: ${quizCharacter.transliteration}`}
                    testID="quiz-prompt"
                    style={[
                      styles.quizPrompt,
                      isLandscape && styles.landscapeQuizPrompt,
                    ]}
                  >
                    {quizCharacter.transliteration}
                  </Text>
                  {showQuizAnswer && (
                    <Text
                      accessibilityLabel="Devanāgarī answer"
                      style={[
                        styles.quizAnswer,
                        isLandscape && styles.landscapeQuizAnswer,
                      ]}
                    >
                      {quizCharacter.letter}
                    </Text>
                  )}
                  {!showQuizAnswer && (
                    <Text
                      style={[
                        styles.quizPromptHint,
                        isLandscape && styles.landscapeQuizPromptHint,
                      ]}
                    >
                      Write in Devanāgarī
                    </Text>
                  )}
                </View>
                <View style={styles.quizActions}>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={showQuizAnswer ? 'Answer shown' : 'Show answer'}
                    accessibilityState={{ disabled: showQuizAnswer }}
                    disabled={showQuizAnswer}
                    onPress={() => setShowQuizAnswer(true)}
                    style={({ pressed }) => [
                      styles.quizActionButton,
                      showQuizAnswer && styles.quizActionButtonDisabled,
                      pressed && !showQuizAnswer && styles.vowelButtonPressed,
                    ]}
                  >
                    <Text style={styles.quizActionText}>Show</Text>
                  </Pressable>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Next quiz question"
                    onPress={nextQuizQuestion}
                    style={({ pressed }) => [
                      styles.quizActionButton,
                      pressed && styles.vowelButtonPressed,
                    ]}
                  >
                    <Text style={styles.quizActionText}>Next</Text>
                  </Pressable>
                </View>
              </View>
            )}
          <View
            style={[styles.canvas, isLandscape && styles.landscapeCanvas]}
            onLayout={({ nativeEvent }) => {
              const nextSize = {
                width: nativeEvent.layout.width,
                height: nativeEvent.layout.height,
              };
              const currentGuideSize =
                isQuizMode && quizCharacter
                  ? getQuizTemplateBounds(
                      canvasSize,
                      QUIZ_TEMPLATES[quizCharacter.letter].aspectRatio,
                    )?.height ?? 0
                  : guideCharacter
                    ? getGuideFontSize(canvasSize, characterSource, guideCharacter)
                    : 0;
              const nextGuideSize =
                isQuizMode && quizCharacter
                  ? getQuizTemplateBounds(
                      nextSize,
                      QUIZ_TEMPLATES[quizCharacter.letter].aspectRatio,
                    )?.height ?? 0
                  : guideCharacter
                    ? getGuideFontSize(nextSize, characterSource, guideCharacter)
                    : 0;

              if (
                currentGuideSize > 0 &&
                nextGuideSize > 0 &&
                (nextSize.width !== canvasSize.width ||
                  nextSize.height !== canvasSize.height)
              ) {
                const scale = nextGuideSize / currentGuideSize;
                const nextStrokes = strokesRef.current.map((stroke) => ({
                  ...stroke,
                  points: stroke.points.map((point) =>
                    point
                      ? {
                          x:
                            nextSize.width / 2 +
                            (point.x - canvasSize.width / 2) * scale,
                          y:
                            nextSize.height / 2 +
                            (point.y - canvasSize.height / 2) * scale,
                        }
                      : null,
                  ),
                }));
                strokesRef.current = nextStrokes;
                setStrokes(nextStrokes);
              }

              setCanvasSize(nextSize);
            }}
            onStartShouldSetResponder={() => true}
            onResponderGrant={startDrawing}
            onResponderStart={startTwoFingerNavigation}
            onResponderMove={continueDrawing}
            onResponderRelease={stopDrawing}
            onResponderTerminate={stopDrawing}
            accessibilityLabel="Drawing canvas"
            accessibilityHint="Use one finger to draw. With a template selected, use two fingers to swipe to another template."
          >
            {showVectorGuide && vectorGuideTemplate && vectorGuideBounds && (
              <Svg
                pointerEvents="none"
                testID="vector-template-guide"
                width={vectorGuideBounds.width}
                height={vectorGuideBounds.height}
                viewBox={`0 0 ${vectorGuideTemplate.aspectRatio * 100} 100`}
                style={[
                  styles.quizTemplateSvg,
                  {
                    left: vectorGuideBounds.left,
                    top: vectorGuideBounds.top,
                  },
                ]}
              >
                <Path
                  d={vectorGuideTemplate.path}
                  fill={isDarkMode ? '#A1BFA7' : '#718477'}
                  opacity={0.38}
                />
              </Svg>
            )}
            {!isQuizMode && practiceVectorTemplate && guideTransliteration && (
              <Text pointerEvents="none" style={styles.guideTransliteration}>
                {guideTransliteration}
              </Text>
            )}
            {!isQuizMode &&
              characterSource !== 'alphabet' &&
              displayedGuideCharacter !== null &&
              guideFontSize > 0 && (
                <View
                  pointerEvents="none"
                  style={styles.guideOverlay}
                >
                  <Text
                    style={[
                      styles.guideGlyph,
                      {
                        fontSize: guideFontSize,
                        lineHeight: guideFontSize * 1.2,
                      },
                    ]}
                  >
                    {displayedGuideCharacter}
                  </Text>
                  {guideTransliteration && (
                    <Text style={styles.guideTransliteration}>
                      {guideTransliteration}
                    </Text>
                  )}
                </View>
              )}
            <Svg style={StyleSheet.absoluteFill}>
              {strokes.flatMap((stroke) =>
                splitStroke(stroke).map((segment, segmentIndex) => {
                  const strokeColor = getThemeInkColor(stroke.color, isDarkMode);
                  const strokeWidth = getScaledPenWidth(
                    stroke.width,
                    windowWidth,
                    windowHeight,
                  );
                  if (segment.length === 1) {
                    return (
                      <Circle
                        key={`${stroke.id}-${segmentIndex}`}
                        cx={segment[0].x}
                        cy={segment[0].y}
                        r={strokeWidth / 2}
                        fill={strokeColor}
                      />
                    );
                  }
                  const path = segment
                    .map((point, index) => `${index === 0 ? 'M' : 'L'} ${point.x} ${point.y}`)
                    .join(' ');
                  return (
                    <Path
                      key={`${stroke.id}-${segmentIndex}`}
                      d={path}
                      stroke={strokeColor}
                      strokeWidth={strokeWidth}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      fill="none"
                    />
                  );
                }),
              )}
            </Svg>
            {strokes.length === 0 && displayedGuideCharacter === null && !isQuizMode && (
              <View pointerEvents="none" style={styles.canvasHint}>
                <View style={styles.hintIcon}>
                  <View style={styles.hintLine} />
                </View>
                <Text style={styles.hintText}>
                  {isQuizMode
                    ? 'Draw the Devanāgarī character for the prompt'
                    : 'One finger to draw · two fingers to change template'}
                </Text>
              </View>
            )}
          </View>

          <View style={[styles.footer, isLandscape && styles.landscapeFooter]}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Clear drawing"
              accessibilityState={{ disabled: strokes.length === 0 }}
              disabled={strokes.length === 0}
              onPress={clearCanvas}
              style={({ pressed }) => [
                styles.clearButton,
                strokes.length === 0 && styles.clearButtonDisabled,
                pressed && strokes.length > 0 && styles.clearButtonPressed,
              ]}
            >
              <Text style={[styles.clearIcon, strokes.length === 0 && styles.disabledText]}>×</Text>
              <Text style={[styles.clearText, strokes.length === 0 && styles.disabledText]}>Clear</Text>
            </Pressable>
          </View>
              </>
            )}
          </View>
          </View>
        </View>
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

const baseStyles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#F4EFE4',
  },
  content: {
    flex: 1,
    paddingHorizontal: 24,
    paddingTop: 16,
    paddingBottom: 12,
  },
  landscapeContent: {
    paddingHorizontal: 12,
    paddingTop: 8,
    paddingBottom: 8,
  },
  mainLayout: {
    flex: 1,
  },
  landscapeMainLayout: {
    flexDirection: 'row',
    gap: 12,
  },
  sidebar: {
    flexGrow: 0,
    flexShrink: 0,
  },
  sidebarContent: {
    flexGrow: 0,
  },
  landscapeSidebar: {
    width: '34%',
    maxWidth: 320,
  },
  workspace: {
    flex: 1,
    minHeight: 0,
    minWidth: 0,
  },
  landscapeCanvas: {
    minHeight: 0,
    borderRadius: 18,
  },
  header: {
    height: 40,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  landscapeHeader: {
    height: 30,
  },
  brandIcon: {
    width: 40,
    height: 40,
    borderRadius: 10,
  },
  landscapeBrandIcon: {
    width: 30,
    height: 30,
    borderRadius: 8,
  },
  brand: {
    color: '#526D5D',
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 2.2,
  },
  heading: {
    marginTop: 30,
    marginBottom: 12,
  },
  landscapeHeading: {
    marginTop: 10,
    marginBottom: 8,
  },
  modeSelector: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    marginBottom: 0,
    padding: 3,
    borderRadius: 12,
    backgroundColor: '#E9ECE6',
    gap: 3,
  },
  modeButton: {
    minWidth: 68,
    minHeight: 34,
    paddingHorizontal: 6,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  activeModeButton: {
    backgroundColor: '#FFFEFC',
  },
  modeText: {
    color: '#7E877F',
    fontSize: 12,
    fontWeight: '600',
  },
  activeModeText: {
    color: '#394A3F',
  },
  appearancePicker: {
    gap: 2,
  },
  themeSelector: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    padding: 3,
    borderRadius: 12,
    backgroundColor: '#E9ECE6',
    gap: 3,
  },
  themeOption: {
    minWidth: 82,
    minHeight: 34,
    paddingHorizontal: 12,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  selectedThemeOption: {
    backgroundColor: '#FFFEFC',
  },
  themeOptionText: {
    color: '#7E877F',
    fontSize: 12,
    fontWeight: '600',
  },
  selectedThemeOptionText: {
    color: '#394A3F',
  },
  appearanceError: {
    marginTop: 6,
    color: '#A33B32',
    fontSize: 12,
  },
  flashcardScreen: {
    flex: 1,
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
  practiceControlRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 12,
  },
  landscapePracticeControlRow: {
    gap: 6,
    marginBottom: 8,
  },
  compactTemplateButton: {
    height: 40,
    minWidth: 82,
    paddingHorizontal: 10,
    borderRadius: 12,
    backgroundColor: '#DDE8DD',
    alignItems: 'center',
    justifyContent: 'center',
  },
  landscapeCompactTemplateButton: {
    height: 36,
    minWidth: 72,
    paddingHorizontal: 8,
    borderRadius: 10,
  },
  compactTemplateLabel: {
    color: '#7E877F',
    fontSize: 9,
    lineHeight: 11,
    fontWeight: '600',
  },
  landscapeCompactTemplateLabel: {
    fontSize: 8,
  },
  compactTemplateCharacter: {
    color: '#394A3F',
    fontSize: 16,
    lineHeight: 18,
    fontWeight: '700',
  },
  landscapeCompactTemplateCharacter: {
    fontSize: 14,
    lineHeight: 16,
  },
  title: {
    color: '#26312B',
    fontSize: 27,
    lineHeight: 34,
    fontWeight: '600',
    letterSpacing: -0.8,
  },
  landscapeTitle: {
    fontSize: 20,
    lineHeight: 24,
  },
  subtitle: {
    color: '#858B84',
    fontSize: 14,
    marginTop: 6,
  },
  landscapeSubtitle: {
    fontSize: 12,
    marginTop: 2,
  },
  landscapeControlTitle: {
    fontSize: 11,
  },
  colorPicker: {
    minHeight: 40,
    marginBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  colorLabel: {
    color: '#858B84',
    fontSize: 12,
    fontWeight: '600',
  },
  colorOptions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  landscapeColorOptions: {
    gap: 2,
  },
  colorOption: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 2,
    borderColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
  },
  landscapeColorOption: {
    width: 30,
    height: 30,
  },
  selectedColorOption: {
    borderColor: '#B9C6B9',
  },
  colorOptionPressed: {
    opacity: 0.7,
  },
  colorSwatch: {
    width: 22,
    height: 22,
    borderRadius: 11,
  },
  landscapeColorSwatch: {
    width: 20,
    height: 20,
    borderRadius: 10,
  },
  drawingControlsPanel: {
    marginBottom: 8,
    borderRadius: 14,
    backgroundColor: '#ECEDE8',
    overflow: 'hidden',
  },
  preferencesError: {
    marginBottom: 8,
    color: '#A33B32',
    fontSize: 12,
  },
  drawingControlsHeader: {
    minHeight: 40,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  drawingControlsTitle: {
    color: '#53655A',
    fontSize: 12,
    fontWeight: '600',
  },
  drawingControlsSummary: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  summarySwatch: {
    width: 13,
    height: 13,
    borderRadius: 7,
    borderWidth: 1,
    borderColor: '#FFFFFF',
  },
  summaryText: {
    color: '#7E877F',
    fontSize: 11,
  },
  disclosureIcon: {
    width: 18,
    color: '#53655A',
    textAlign: 'right',
    fontSize: 17,
    lineHeight: 20,
  },
  landscapeColorPicker: {
    minHeight: 34,
    marginBottom: 4,
    gap: 8,
  },
  thicknessPicker: {
    minHeight: 48,
    marginBottom: 4,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  thicknessSliderArea: {
    flex: 1,
    maxWidth: 250,
  },
  thicknessSlider: {
    width: '100%',
    height: 32,
  },
  thicknessLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 10,
    marginTop: -4,
  },
  thicknessLabel: {
    color: '#929790',
    fontSize: 10,
  },
  activeThicknessLabel: {
    color: '#394A3F',
    fontWeight: '600',
  },
  inkSettingsBackdrop: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(38, 49, 43, 0.28)',
  },
  landscapeInkSettingsBackdrop: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  inkSettingsSheet: {
    backgroundColor: '#FFFEFC',
    borderColor: '#E4E6DF',
  },
  portraitInkSettingsSheet: {
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 24,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderWidth: 1,
    borderBottomWidth: 0,
  },
  landscapeInkSettingsDialog: {
    width: 440,
    maxWidth: '82%',
    paddingHorizontal: 18,
    paddingTop: 10,
    paddingBottom: 18,
    borderRadius: 18,
    borderWidth: 1,
  },
  inkSettingsHeader: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  inkSettingsTitle: {
    color: '#26312B',
    fontSize: 17,
    fontWeight: '700',
  },
  inkSettingsDone: {
    minWidth: 48,
    minHeight: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  inkSettingsDoneText: {
    color: '#526D5D',
    fontSize: 14,
    fontWeight: '700',
  },
  inkSettingsContent: {
    gap: 12,
  },
  modalColorPicker: {
    minHeight: 50,
  },
  modalSectionTitle: {
    color: '#53655A',
    fontSize: 12,
    fontWeight: '700',
    marginBottom: 8,
  },
  modalColorOptions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  modalColorOption: {
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 2,
    borderColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalColorSwatch: {
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  modalThicknessPicker: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  guideToolbar: {
    minHeight: 48,
    marginBottom: 10,
  },
  landscapeGuideToolbar: {
    minHeight: 40,
    marginBottom: 0,
  },
  guideHeader: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  guideTitle: {
    color: '#39443E',
    fontSize: 13,
    fontWeight: '600',
  },
  landscapeGuideTitle: {
    fontSize: 11,
  },
  guideSubtitle: {
    color: '#929790',
    fontSize: 11,
    marginTop: 3,
  },
  landscapeGuideSubtitle: {
    fontSize: 10,
    marginTop: 1,
  },
  quizActionButton: {
    minWidth: 48,
    minHeight: 38,
    paddingHorizontal: 10,
    borderRadius: 12,
    backgroundColor: '#DDE8DD',
    alignItems: 'center',
    justifyContent: 'center',
  },
  quizActionButtonDisabled: {
    backgroundColor: '#ECEDE8',
  },
  quizActionText: {
    color: '#394A3F',
    fontSize: 13,
    fontWeight: '600',
  },
  quizPromptStrip: {
    minHeight: 76,
    marginBottom: 10,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 18,
    backgroundColor: '#F4EFE4',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  landscapeQuizPromptStrip: {
    minHeight: 58,
    marginBottom: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 14,
  },
  quizPromptCopy: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    columnGap: 10,
  },
  quizActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  quizPrompt: {
    color: '#26312B',
    fontSize: 34,
    lineHeight: 40,
    fontWeight: '700',
    textAlign: 'center',
  },
  landscapeQuizPrompt: {
    fontSize: 32,
    lineHeight: 38,
  },
  quizPromptHint: {
    color: '#53655A',
    fontSize: 13,
    fontWeight: '600',
    marginTop: 2,
  },
  landscapeQuizPromptHint: {
    fontSize: 11,
    marginTop: 0,
  },
  quizAnswer: {
    color: '#26312B',
    fontSize: 30,
    lineHeight: 36,
    fontWeight: '700',
  },
  landscapeQuizAnswer: {
    fontSize: 26,
    lineHeight: 32,
  },
  guideActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  hideGuideButton: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    backgroundColor: '#E9ECE6',
  },
  hideGuideText: {
    color: '#53655A',
    fontSize: 12,
    fontWeight: '600',
  },
  chooseCharacterButton: {
    minWidth: 54,
    height: 44,
    paddingHorizontal: 12,
    borderRadius: 14,
    backgroundColor: '#DDE8DD',
    alignItems: 'center',
    justifyContent: 'center',
  },
  landscapeChooseCharacterButton: {
    minWidth: 42,
    height: 38,
    paddingHorizontal: 8,
    borderRadius: 12,
  },
  chooseCharacterText: {
    color: '#394A3F',
    fontSize: 21,
    fontWeight: '600',
  },
  landscapeChooseCharacterText: {
    fontSize: 17,
  },
  vowelButtonPressed: {
    opacity: 0.7,
  },
  characterPickerScreen: {
    flex: 1,
    backgroundColor: '#F4F4F0',
  },
  characterPickerBody: {
    flex: 1,
    minHeight: 0,
  },
  landscapeCharacterPickerBody: {
    flexDirection: 'row',
  },
  characterPickerNavigation: {
    flexShrink: 0,
  },
  landscapeCharacterPickerSidebar: {
    width: '34%',
    minWidth: 220,
    maxWidth: 320,
    borderRightWidth: 1,
    borderRightColor: '#E4E6DF',
  },
  landscapeCharacterPickerSidebarContent: {
    paddingBottom: 16,
  },
  characterPickerTemplates: {
    flex: 1,
    minHeight: 0,
  },
  characterPickerHeader: {
    minHeight: 76,
    paddingHorizontal: 22,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    borderBottomColor: '#E4E6DF',
  },
  landscapeCharacterPickerHeader: {
    minHeight: 56,
    paddingHorizontal: 16,
  },
  characterPickerTitle: {
    color: '#26312B',
    fontSize: 20,
    fontWeight: '600',
  },
  landscapeCharacterPickerTitle: {
    fontSize: 17,
  },
  characterPickerSubtitle: {
    color: '#858B84',
    fontSize: 13,
    marginTop: 4,
  },
  landscapeCharacterPickerSubtitle: {
    fontSize: 11,
    marginTop: 2,
  },
  landscapePickerCloseButton: {
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  landscapePickerCloseText: {
    fontSize: 11,
  },
  characterSourceSelector: {
    marginHorizontal: 20,
    marginTop: 16,
    padding: 4,
    borderRadius: 14,
    flexDirection: 'row',
    flexWrap: 'wrap',
    backgroundColor: '#E9ECE6',
    gap: 4,
  },
  landscapeCharacterSourceSelector: {
    marginHorizontal: 10,
    marginTop: 12,
    padding: 3,
    gap: 3,
  },
  characterSourceButton: {
    flexBasis: '48%',
    flexGrow: 1,
    minHeight: 40,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  landscapeCharacterSourceButton: {
    minHeight: 34,
    borderRadius: 8,
  },
  selectedCharacterSourceButton: {
    backgroundColor: '#FFFEFC',
  },
  characterSourceText: {
    color: '#7E877F',
    fontSize: 13,
    fontWeight: '600',
  },
  selectedCharacterSourceText: {
    color: '#394A3F',
  },
  matraNote: {
    paddingHorizontal: 22,
    paddingTop: 10,
    color: '#858B84',
    fontSize: 12,
  },
  landscapeMatraNote: {
    paddingHorizontal: 12,
    paddingTop: 6,
    fontSize: 11,
  },
  characterGroups: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 28,
    gap: 20,
  },
  landscapeCharacterGroups: {
    paddingHorizontal: 12,
    paddingTop: 12,
    paddingBottom: 16,
    gap: 12,
  },
  lessonSection: {
    gap: 10,
  },
  landscapeLessonSection: {
    marginHorizontal: 10,
    marginTop: 12,
    gap: 6,
  },
  lessonGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: 8,
  },
  landscapeLessonGrid: {
    flexDirection: 'column',
    justifyContent: 'flex-start',
    rowGap: 6,
  },
  lessonOption: {
    width: '48.5%',
    minHeight: 72,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 13,
    backgroundColor: '#FFFEFC',
    borderWidth: 1,
    borderColor: '#E8E8E2',
    justifyContent: 'center',
    gap: 4,
  },
  landscapeLessonOption: {
    width: '100%',
    minHeight: 54,
    paddingHorizontal: 8,
    paddingVertical: 6,
    borderRadius: 10,
    gap: 2,
  },
  selectedLessonOption: {
    backgroundColor: '#DDE8DD',
    borderColor: '#9EAF9F',
  },
  lessonNumber: {
    color: '#929790',
    fontSize: 9,
    fontWeight: '700',
    letterSpacing: 0.7,
  },
  lessonTitle: {
    color: '#53655A',
    fontSize: 11,
    fontWeight: '600',
  },
  selectedLessonText: {
    color: '#394A3F',
  },
  characterGroup: {
    gap: 10,
  },
  landscapeCharacterGroup: {
    gap: 8,
  },
  characterGroupTitle: {
    color: '#53655A',
    fontSize: 14,
    fontWeight: '600',
  },
  characterGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: 8,
  },
  landscapeCharacterGrid: {
    rowGap: 6,
  },
  characterOption: {
    width: '18%',
    minHeight: 68,
    paddingVertical: 6,
    borderRadius: 14,
    backgroundColor: '#FFFEFC',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#E8E8E2',
  },
  landscapeCharacterOption: {
    minHeight: 58,
    paddingVertical: 4,
    borderRadius: 10,
  },
  landscapeConjunctCharacterOption: {
    minHeight: 70,
  },
  landscapeWordCharacterOption: {
    minHeight: 70,
  },
  conjunctCharacterOption: {
    width: '31%',
    minHeight: 82,
  },
  wordCharacterOption: {
    width: '48.5%',
    minHeight: 82,
  },
  selectedCharacterOption: {
    backgroundColor: '#DDE8DD',
    borderColor: '#9EAF9F',
  },
  characterOptionLetter: {
    color: '#39443E',
    fontSize: 24,
    lineHeight: 32,
  },
  wordCharacterOptionLetter: {
    fontSize: 20,
  },
  characterOptionTransliteration: {
    color: '#858B84',
    fontSize: 10,
  },
  characterOptionComponents: {
    color: '#929790',
    fontSize: 9,
    marginTop: 2,
  },
  canvas: {
    flex: 1,
    minHeight: 220,
    backgroundColor: '#FFFEFC',
    borderRadius: 24,
    borderWidth: 1,
    borderColor: '#E8E8E2',
    overflow: 'hidden',
  },
  quizTemplateSvg: {
    position: 'absolute',
  },
  guideOverlay: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  guideGlyph: {
    color: '#718477',
    opacity: 0.38,
    textAlign: 'center',
    includeFontPadding: false,
  },
  guideTransliteration: {
    position: 'absolute',
    right: '6%',
    bottom: '5%',
    color: '#718477',
    fontSize: 20,
    fontWeight: '700',
    opacity: 0.9,
  },
  canvasHint: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  hintIcon: {
    width: 42,
    height: 42,
    borderRadius: 15,
    backgroundColor: '#F3F4EF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  hintLine: {
    width: 18,
    height: 2,
    borderRadius: 2,
    backgroundColor: '#A6ADA4',
    transform: [{ rotate: '-35deg' }],
  },
  hintText: {
    color: '#A0A49D',
    fontSize: 13,
  },
  footer: {
    minHeight: 76,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  landscapeFooter: {
    minHeight: 54,
    paddingTop: 6,
  },
  clearButton: {
    height: 42,
    paddingHorizontal: 15,
    borderRadius: 15,
    backgroundColor: '#E9ECE6',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  clearButtonDisabled: {
    backgroundColor: '#ECEDE9',
  },
  clearButtonPressed: {
    opacity: 0.7,
  },
  clearIcon: {
    color: '#53655A',
    fontSize: 19,
    lineHeight: 21,
    fontWeight: '400',
  },
  clearText: {
    color: '#53655A',
    fontSize: 13,
    fontWeight: '600',
  },
  disabledText: {
    color: '#B8BCB5',
  },
});

const darkBackgroundColors: Record<string, string> = {
  '#F4EFE4': '#151B17',
  '#F4F4F0': '#1B221E',
  '#F3F4EF': '#2B332D',
  '#FFFEFC': '#202824',
  '#E9ECE6': '#2D3630',
  '#ECEDE8': '#28302B',
  '#ECEDE9': '#292F2B',
  '#DDE8DD': '#344A3B',
  '#E2EEE0': '#304837',
  '#F6E5E1': '#4E3030',
  '#A6ADA4': '#46514A',
};

const darkTextColors: Record<string, string> = {
  '#26312B': '#F1F1E9',
  '#394A3F': '#E1E9E0',
  '#39443E': '#DCE5DD',
  '#526D5D': '#A8C4AB',
  '#53655A': '#B7C6B8',
  '#718477': '#A1BFA7',
  '#7E877F': '#AAB5AB',
  '#858B84': '#9BA69D',
  '#929790': '#A5AFA6',
  '#A0A49D': '#9DA8A0',
  '#A33B32': '#F18C81',
  '#446C48': '#9BCB9D',
  '#B8BCB5': '#7E8980',
};

const darkBorderColors: Record<string, string> = {
  '#E8E8E2': '#3A443D',
  '#E4E6DF': '#3B443F',
  '#9EAF9F': '#627967',
  '#718F72': '#6E9974',
  '#C77A70': '#B86F67',
  '#B9C6B9': '#607663',
};

const getThemeStyles = (
  styles: typeof baseStyles,
  isDarkMode: boolean,
): typeof baseStyles => {
  if (!isDarkMode) return styles;

  const themedStyles = Object.fromEntries(
    Object.entries(styles).map(([name, style]) => {
      const flattenedStyle = StyleSheet.flatten(style);
      if (!flattenedStyle) return [name, {}];
      const themedStyle = Object.fromEntries(
        Object.entries(flattenedStyle).map(([property, value]) => {
          if (typeof value !== 'string') return [property, value];
          if (property === 'backgroundColor') {
            return [property, darkBackgroundColors[value] ?? value];
          }
          if (property === 'color') {
            return [property, darkTextColors[value] ?? value];
          }
          if (property.toLowerCase().endsWith('color')) {
            return [property, darkBorderColors[value] ?? value];
          }
          return [property, value];
        }),
      );
      return [name, themedStyle];
    }),
  );

  return themedStyles as typeof baseStyles;
};
