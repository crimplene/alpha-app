import { createLessonCatalog } from './lessonCatalog';
import { type LearningSetId } from './writingSystems';
import { ALPHABET_GUIDES, CONJUNCT_GUIDES, CONJUNCT_STROKE_ORDERS, MATRA_GUIDES, MATRA_STROKE_ORDERS, STARTER_VOWEL_STROKE_ORDERS, VIRAMA_GUIDES, VIRAMA_STROKE_ORDERS, WORD_GUIDES, vectorArtwork, type GuideArtwork, type StrokeOrder, type VectorArtwork } from './characterGuideArtwork';

export type CharacterTemplate = {
  id: string;
  artwork: GuideArtwork;
  strokeOrder?: StrokeOrder;
  letter: string;
  transliteration: string;
  components?: string;
};

type CharacterGroup<T extends CharacterTemplate = CharacterTemplate> = {
  id: string;
  title: string;
  characters: T[];
};

// Artwork keys refer to the authored outlines independently of editable display text.
const CHARACTER_GROUPS: CharacterGroup<CharacterTemplate & { artwork: VectorArtwork }>[] = [
  {
    id: 'alphabet:vowels',
    title: 'Vowels',
    characters: [
      { id: 'alphabet:a', letter: 'अ', transliteration: 'a', artwork: vectorArtwork(ALPHABET_GUIDES['अ']), strokeOrder: STARTER_VOWEL_STROKE_ORDERS['अ'] },
      { id: 'alphabet:ā', letter: 'आ', transliteration: 'ā', artwork: vectorArtwork(ALPHABET_GUIDES['आ']), strokeOrder: STARTER_VOWEL_STROKE_ORDERS['आ'] },
      { id: 'alphabet:i', letter: 'इ', transliteration: 'i', artwork: vectorArtwork(ALPHABET_GUIDES['इ']), strokeOrder: STARTER_VOWEL_STROKE_ORDERS['इ'] },
      { id: 'alphabet:ī', letter: 'ई', transliteration: 'ī', artwork: vectorArtwork(ALPHABET_GUIDES['ई']), strokeOrder: STARTER_VOWEL_STROKE_ORDERS['ई'] },
      { id: 'alphabet:u', letter: 'उ', transliteration: 'u', artwork: vectorArtwork(ALPHABET_GUIDES['उ']) },
      { id: 'alphabet:ū', letter: 'ऊ', transliteration: 'ū', artwork: vectorArtwork(ALPHABET_GUIDES['ऊ']) },
      { id: 'alphabet:ṛ', letter: 'ऋ', transliteration: 'ṛ', artwork: vectorArtwork(ALPHABET_GUIDES['ऋ']) },
      { id: 'alphabet:ṝ', letter: 'ॠ', transliteration: 'ṝ', artwork: vectorArtwork(ALPHABET_GUIDES['ॠ']) },
      { id: 'alphabet:ḷ', letter: 'ऌ', transliteration: 'ḷ', artwork: vectorArtwork(ALPHABET_GUIDES['ऌ']) },
      { id: 'alphabet:ḹ', letter: 'ॡ', transliteration: 'ḹ', artwork: vectorArtwork(ALPHABET_GUIDES['ॡ']) },
      { id: 'alphabet:e', letter: 'ए', transliteration: 'e', artwork: vectorArtwork(ALPHABET_GUIDES['ए']) },
      { id: 'alphabet:ai', letter: 'ऐ', transliteration: 'ai', artwork: vectorArtwork(ALPHABET_GUIDES['ऐ']) },
      { id: 'alphabet:o', letter: 'ओ', transliteration: 'o', artwork: vectorArtwork(ALPHABET_GUIDES['ओ']) },
      { id: 'alphabet:au', letter: 'औ', transliteration: 'au', artwork: vectorArtwork(ALPHABET_GUIDES['औ']) },
    ],
  },
  {
    id: 'alphabet:velar',
    title: 'Velar',
    characters: [
      { id: 'alphabet:ka', letter: 'क', transliteration: 'ka', artwork: vectorArtwork(ALPHABET_GUIDES['क']) },
      { id: 'alphabet:kha', letter: 'ख', transliteration: 'kha', artwork: vectorArtwork(ALPHABET_GUIDES['ख']) },
      { id: 'alphabet:ga', letter: 'ग', transliteration: 'ga', artwork: vectorArtwork(ALPHABET_GUIDES['ग']) },
      { id: 'alphabet:gha', letter: 'घ', transliteration: 'gha', artwork: vectorArtwork(ALPHABET_GUIDES['घ']) },
      { id: 'alphabet:ṅa', letter: 'ङ', transliteration: 'ṅa', artwork: vectorArtwork(ALPHABET_GUIDES['ङ']) },
    ],
  },
  {
    id: 'alphabet:palatal',
    title: 'Palatal',
    characters: [
      { id: 'alphabet:ca', letter: 'च', transliteration: 'ca', artwork: vectorArtwork(ALPHABET_GUIDES['च']) },
      { id: 'alphabet:cha', letter: 'छ', transliteration: 'cha', artwork: vectorArtwork(ALPHABET_GUIDES['छ']) },
      { id: 'alphabet:ja', letter: 'ज', transliteration: 'ja', artwork: vectorArtwork(ALPHABET_GUIDES['ज']) },
      { id: 'alphabet:jha', letter: 'झ', transliteration: 'jha', artwork: vectorArtwork(ALPHABET_GUIDES['झ']) },
      { id: 'alphabet:ña', letter: 'ञ', transliteration: 'ña', artwork: vectorArtwork(ALPHABET_GUIDES['ञ']) },
    ],
  },
  {
    id: 'alphabet:retroflex',
    title: 'Retroflex',
    characters: [
      {
        id: 'alphabet:ṭa',
        letter: 'ट',
        transliteration: 'ṭa',
        artwork: vectorArtwork(ALPHABET_GUIDES['ट']),
        strokeOrder: [
          {
            path: 'M58 12 V37 H50 C26 37 14 48 14 65 C14 84 28 94 45 94 Q62 94 75 84',
            arrow: 'M67 85 L75 84 L72 91',
            label: { x: 68, y: 17 },
          },
          {
            path: 'M3 5.7 H77',
            arrow: 'M71 1.7 L77 5.7 L71 9.7',
            label: { x: 8, y: 17 },
          },
        ],
      },
      { id: 'alphabet:ṭha', letter: 'ठ', transliteration: 'ṭha', artwork: vectorArtwork(ALPHABET_GUIDES['ठ']) },
      { id: 'alphabet:ḍa', letter: 'ड', transliteration: 'ḍa', artwork: vectorArtwork(ALPHABET_GUIDES['ड']) },
      { id: 'alphabet:ḍha', letter: 'ढ', transliteration: 'ḍha', artwork: vectorArtwork(ALPHABET_GUIDES['ढ']) },
      { id: 'alphabet:ṇa', letter: 'ण', transliteration: 'ṇa', artwork: vectorArtwork(ALPHABET_GUIDES['ण']) },
    ],
  },
  {
    id: 'alphabet:dental',
    title: 'Dental',
    characters: [
      { id: 'alphabet:ta', letter: 'त', transliteration: 'ta', artwork: vectorArtwork(ALPHABET_GUIDES['त']) },
      { id: 'alphabet:tha', letter: 'थ', transliteration: 'tha', artwork: vectorArtwork(ALPHABET_GUIDES['थ']) },
      { id: 'alphabet:da', letter: 'द', transliteration: 'da', artwork: vectorArtwork(ALPHABET_GUIDES['द']) },
      { id: 'alphabet:dha', letter: 'ध', transliteration: 'dha', artwork: vectorArtwork(ALPHABET_GUIDES['ध']) },
      { id: 'alphabet:na', letter: 'न', transliteration: 'na', artwork: vectorArtwork(ALPHABET_GUIDES['न']) },
    ],
  },
  {
    id: 'alphabet:labial',
    title: 'Labial',
    characters: [
      { id: 'alphabet:pa', letter: 'प', transliteration: 'pa', artwork: vectorArtwork(ALPHABET_GUIDES['प']) },
      { id: 'alphabet:pha', letter: 'फ', transliteration: 'pha', artwork: vectorArtwork(ALPHABET_GUIDES['फ']) },
      { id: 'alphabet:ba', letter: 'ब', transliteration: 'ba', artwork: vectorArtwork(ALPHABET_GUIDES['ब']) },
      { id: 'alphabet:bha', letter: 'भ', transliteration: 'bha', artwork: vectorArtwork(ALPHABET_GUIDES['भ']) },
      { id: 'alphabet:ma', letter: 'म', transliteration: 'ma', artwork: vectorArtwork(ALPHABET_GUIDES['म']) },
    ],
  },
  {
    id: 'alphabet:approximants',
    title: 'Approximants',
    characters: [
      { id: 'alphabet:ya', letter: 'य', transliteration: 'ya', artwork: vectorArtwork(ALPHABET_GUIDES['य']) },
      { id: 'alphabet:ra', letter: 'र', transliteration: 'ra', artwork: vectorArtwork(ALPHABET_GUIDES['र']) },
      { id: 'alphabet:la', letter: 'ल', transliteration: 'la', artwork: vectorArtwork(ALPHABET_GUIDES['ल']) },
      { id: 'alphabet:va', letter: 'व', transliteration: 'va', artwork: vectorArtwork(ALPHABET_GUIDES['व']) },
    ],
  },
  {
    id: 'alphabet:sibilants-other',
    title: 'Sibilants and other',
    characters: [
      { id: 'alphabet:śa', letter: 'श', transliteration: 'śa', artwork: vectorArtwork(ALPHABET_GUIDES['श']) },
      { id: 'alphabet:ṣa', letter: 'ष', transliteration: 'ṣa', artwork: vectorArtwork(ALPHABET_GUIDES['ष']) },
      { id: 'alphabet:sa', letter: 'स', transliteration: 'sa', artwork: vectorArtwork(ALPHABET_GUIDES['स']) },
      { id: 'alphabet:ha', letter: 'ह', transliteration: 'ha', artwork: vectorArtwork(ALPHABET_GUIDES['ह']) },
      { id: 'alphabet:ḷa', letter: 'ळ', transliteration: 'ḷa', artwork: vectorArtwork(ALPHABET_GUIDES['ळ']) },
    ],
  },
];

export const ALPHABET_CHARACTERS = CHARACTER_GROUPS.flatMap(({ characters }) => characters);
export const FLASHCARD_CHARACTERS = ALPHABET_CHARACTERS;

const MATRA_GROUPS: CharacterGroup[] = [
  {
    id: 'matras:ka-vowel-signs',
    title: 'Mātrā (क + vowel sign)',
    characters: [
      { id: 'matras:kā', letter: 'का', transliteration: 'kā', artwork: vectorArtwork(MATRA_GUIDES['का']), strokeOrder: MATRA_STROKE_ORDERS['का'] },
      { id: 'matras:ki', letter: 'कि', transliteration: 'ki', artwork: vectorArtwork(MATRA_GUIDES['कि']), strokeOrder: MATRA_STROKE_ORDERS['कि'] },
      { id: 'matras:kī', letter: 'की', transliteration: 'kī', artwork: vectorArtwork(MATRA_GUIDES['की']), strokeOrder: MATRA_STROKE_ORDERS['की'] },
      { id: 'matras:ku', letter: 'कु', transliteration: 'ku', artwork: vectorArtwork(MATRA_GUIDES['कु']), strokeOrder: MATRA_STROKE_ORDERS['कु'] },
      { id: 'matras:kū', letter: 'कू', transliteration: 'kū', artwork: vectorArtwork(MATRA_GUIDES['कू']), strokeOrder: MATRA_STROKE_ORDERS['कू'] },
      { id: 'matras:kṛ', letter: 'कृ', transliteration: 'kṛ', artwork: vectorArtwork(MATRA_GUIDES['कृ']), strokeOrder: MATRA_STROKE_ORDERS['कृ'] },
      { id: 'matras:kṝ', letter: 'कॄ', transliteration: 'kṝ', artwork: vectorArtwork(MATRA_GUIDES['कॄ']), strokeOrder: MATRA_STROKE_ORDERS['कॄ'] },
      { id: 'matras:kḷ', letter: 'कॢ', transliteration: 'kḷ', artwork: vectorArtwork(MATRA_GUIDES['कॢ']), strokeOrder: MATRA_STROKE_ORDERS['कॢ'] },
      { id: 'matras:kḹ', letter: 'कॣ', transliteration: 'kḹ', artwork: vectorArtwork(MATRA_GUIDES['कॣ']), strokeOrder: MATRA_STROKE_ORDERS['कॣ'] },
      { id: 'matras:ke', letter: 'के', transliteration: 'ke', artwork: vectorArtwork(MATRA_GUIDES['के']), strokeOrder: MATRA_STROKE_ORDERS['के'] },
      { id: 'matras:kai', letter: 'कै', transliteration: 'kai', artwork: vectorArtwork(MATRA_GUIDES['कै']), strokeOrder: MATRA_STROKE_ORDERS['कै'] },
      { id: 'matras:ko', letter: 'को', transliteration: 'ko', artwork: vectorArtwork(MATRA_GUIDES['को']), strokeOrder: MATRA_STROKE_ORDERS['को'] },
      { id: 'matras:kau', letter: 'कौ', transliteration: 'kau', artwork: vectorArtwork(MATRA_GUIDES['कौ']), strokeOrder: MATRA_STROKE_ORDERS['कौ'] },
    ],
  },
];
function viramaTemplate(
  id: string,
  letter: keyof typeof VIRAMA_GUIDES & keyof typeof VIRAMA_STROKE_ORDERS,
  transliteration: string,
): CharacterTemplate & { artwork: VectorArtwork; strokeOrder: StrokeOrder } {
  return {
    id,
    letter,
    transliteration,
    artwork: vectorArtwork(VIRAMA_GUIDES[letter]),
    strokeOrder: VIRAMA_STROKE_ORDERS[letter],
  };
}

const VIRAMA_GROUPS: CharacterGroup<CharacterTemplate & { artwork: VectorArtwork }>[] = [
  {
    id: 'virama:consonants',
    title: 'Consonants with Virāma (no vowel)',
    characters: [
      viramaTemplate('virama:ka', 'क्', 'k'),
      viramaTemplate('virama:kha', 'ख्', 'kh'),
      viramaTemplate('virama:ga', 'ग्', 'g'),
      viramaTemplate('virama:gha', 'घ्', 'gh'),
      viramaTemplate('virama:ṅa', 'ङ्', 'ṅ'),
      viramaTemplate('virama:ca', 'च्', 'c'),
      viramaTemplate('virama:cha', 'छ्', 'ch'),
      viramaTemplate('virama:ja', 'ज्', 'j'),
      viramaTemplate('virama:jha', 'झ्', 'jh'),
      viramaTemplate('virama:ña', 'ञ्', 'ñ'),
      viramaTemplate('virama:ṭa', 'ट्', 'ṭ'),
      viramaTemplate('virama:ṭha', 'ठ्', 'ṭh'),
      viramaTemplate('virama:ḍa', 'ड्', 'ḍ'),
      viramaTemplate('virama:ḍha', 'ढ्', 'ḍh'),
      viramaTemplate('virama:ṇa', 'ण्', 'ṇ'),
      viramaTemplate('virama:ta', 'त्', 't'),
      viramaTemplate('virama:tha', 'थ्', 'th'),
      viramaTemplate('virama:da', 'द्', 'd'),
      viramaTemplate('virama:dha', 'ध्', 'dh'),
      viramaTemplate('virama:na', 'न्', 'n'),
      viramaTemplate('virama:pa', 'प्', 'p'),
      viramaTemplate('virama:pha', 'फ्', 'ph'),
      viramaTemplate('virama:ba', 'ब्', 'b'),
      viramaTemplate('virama:bha', 'भ्', 'bh'),
      viramaTemplate('virama:ma', 'म्', 'm'),
      viramaTemplate('virama:ya', 'य्', 'y'),
      viramaTemplate('virama:ra', 'र्', 'r'),
      viramaTemplate('virama:la', 'ल्', 'l'),
      viramaTemplate('virama:va', 'व्', 'v'),
      viramaTemplate('virama:śa', 'श्', 'ś'),
      viramaTemplate('virama:ṣa', 'ष्', 'ṣ'),
      viramaTemplate('virama:sa', 'स्', 's'),
      viramaTemplate('virama:ha', 'ह्', 'h'),
      viramaTemplate('virama:ḷa', 'ळ्', 'ḷ'),
    ],
  },
];
const SAMYUKTAKSHARA_GROUPS: CharacterGroup[] = [
  {
    id: 'samyuktakshara:common',
    title: 'Important and common conjuncts',
    characters: [
      { id: 'samyuktakshara:kṣa', letter: 'क्ष', transliteration: 'kṣa', components: 'क् + ष', artwork: vectorArtwork(CONJUNCT_GUIDES['क्ष']), strokeOrder: CONJUNCT_STROKE_ORDERS['क्ष'] },
      { id: 'samyuktakshara:tra', letter: 'त्र', transliteration: 'tra', components: 'त् + र', artwork: vectorArtwork(CONJUNCT_GUIDES['त्र']), strokeOrder: CONJUNCT_STROKE_ORDERS['त्र'] },
      { id: 'samyuktakshara:jña', letter: 'ज्ञ', transliteration: 'jña', components: 'ज् + ञ', artwork: vectorArtwork(CONJUNCT_GUIDES['ज्ञ']), strokeOrder: CONJUNCT_STROKE_ORDERS['ज्ञ'] },
      { id: 'samyuktakshara:śra', letter: 'श्र', transliteration: 'śra', components: 'श् + र', artwork: vectorArtwork(CONJUNCT_GUIDES['श्र']), strokeOrder: CONJUNCT_STROKE_ORDERS['श्र'] },
      { id: 'samyuktakshara:kta', letter: 'क्त', transliteration: 'kta', components: 'क् + त', artwork: vectorArtwork(CONJUNCT_GUIDES['क्त']), strokeOrder: CONJUNCT_STROKE_ORDERS['क्त'] },
      { id: 'samyuktakshara:tta', letter: 'त्त', transliteration: 'tta', components: 'त् + त', artwork: vectorArtwork(CONJUNCT_GUIDES['त्त']), strokeOrder: CONJUNCT_STROKE_ORDERS['त्त'] },
      { id: 'samyuktakshara:ddha', letter: 'द्ध', transliteration: 'ddha', components: 'द् + ध', artwork: vectorArtwork(CONJUNCT_GUIDES['द्ध']), strokeOrder: CONJUNCT_STROKE_ORDERS['द्ध'] },
      { id: 'samyuktakshara:dya', letter: 'द्य', transliteration: 'dya', components: 'द् + य', artwork: vectorArtwork(CONJUNCT_GUIDES['द्य']), strokeOrder: CONJUNCT_STROKE_ORDERS['द्य'] },
      { id: 'samyuktakshara:dva', letter: 'द्व', transliteration: 'dva', components: 'द् + व', artwork: vectorArtwork(CONJUNCT_GUIDES['द्व']), strokeOrder: CONJUNCT_STROKE_ORDERS['द्व'] },
      { id: 'samyuktakshara:tva', letter: 'त्व', transliteration: 'tva', components: 'त् + व', artwork: vectorArtwork(CONJUNCT_GUIDES['त्व']), strokeOrder: CONJUNCT_STROKE_ORDERS['त्व'] },
    ],
  },
  {
    id: 'samyuktakshara:ra',
    title: 'Conjuncts involving र (ra)',
    characters: [
      { id: 'samyuktakshara:kra', letter: 'क्र', transliteration: 'kra', components: 'क् + र', artwork: vectorArtwork(CONJUNCT_GUIDES['क्र']), strokeOrder: CONJUNCT_STROKE_ORDERS['क्र'] },
      { id: 'samyuktakshara:gra', letter: 'ग्र', transliteration: 'gra', components: 'ग् + र', artwork: vectorArtwork(CONJUNCT_GUIDES['ग्र']), strokeOrder: CONJUNCT_STROKE_ORDERS['ग्र'] },
      { id: 'samyuktakshara:pra', letter: 'प्र', transliteration: 'pra', components: 'प् + र', artwork: vectorArtwork(CONJUNCT_GUIDES['प्र']), strokeOrder: CONJUNCT_STROKE_ORDERS['प्र'] },
      { id: 'samyuktakshara:bra', letter: 'ब्र', transliteration: 'bra', components: 'ब् + र', artwork: vectorArtwork(CONJUNCT_GUIDES['ब्र']), strokeOrder: CONJUNCT_STROKE_ORDERS['ब्र'] },
      { id: 'samyuktakshara:dra', letter: 'द्र', transliteration: 'dra', components: 'द् + र', artwork: vectorArtwork(CONJUNCT_GUIDES['द्र']), strokeOrder: CONJUNCT_STROKE_ORDERS['द्र'] },
      { id: 'samyuktakshara:bhra', letter: 'भ्र', transliteration: 'bhra', components: 'भ् + र', artwork: vectorArtwork(CONJUNCT_GUIDES['भ्र']), strokeOrder: CONJUNCT_STROKE_ORDERS['भ्र'] },
      { id: 'samyuktakshara:phra', letter: 'फ्र', transliteration: 'phra', components: 'फ् + र', artwork: vectorArtwork(CONJUNCT_GUIDES['फ्र']), strokeOrder: CONJUNCT_STROKE_ORDERS['फ्र'] },
      { id: 'samyuktakshara:vra', letter: 'व्र', transliteration: 'vra', components: 'व् + र', artwork: vectorArtwork(CONJUNCT_GUIDES['व्र']), strokeOrder: CONJUNCT_STROKE_ORDERS['व्र'] },
      { id: 'samyuktakshara:rka', letter: 'र्क', transliteration: 'rka', components: 'र् + क', artwork: vectorArtwork(CONJUNCT_GUIDES['र्क']), strokeOrder: CONJUNCT_STROKE_ORDERS['र्क'] },
      { id: 'samyuktakshara:rma', letter: 'र्म', transliteration: 'rma', components: 'र् + म', artwork: vectorArtwork(CONJUNCT_GUIDES['र्म']), strokeOrder: CONJUNCT_STROKE_ORDERS['र्म'] },
    ],
  },
  {
    id: 'samyuktakshara:nasal',
    title: 'Nasal consonant combinations',
    characters: [
      { id: 'samyuktakshara:nta', letter: 'न्त', transliteration: 'nta', components: 'न् + त', artwork: vectorArtwork(CONJUNCT_GUIDES['न्त']), strokeOrder: CONJUNCT_STROKE_ORDERS['न्त'] },
      { id: 'samyuktakshara:nda', letter: 'न्द', transliteration: 'nda', components: 'न् + द', artwork: vectorArtwork(CONJUNCT_GUIDES['न्द']), strokeOrder: CONJUNCT_STROKE_ORDERS['न्द'] },
      { id: 'samyuktakshara:ndha', letter: 'न्ध', transliteration: 'ndha', components: 'न् + ध', artwork: vectorArtwork(CONJUNCT_GUIDES['न्ध']), strokeOrder: CONJUNCT_STROKE_ORDERS['न्ध'] },
      { id: 'samyuktakshara:nna', letter: 'न्न', transliteration: 'nna', components: 'न् + न', artwork: vectorArtwork(CONJUNCT_GUIDES['न्न']), strokeOrder: CONJUNCT_STROKE_ORDERS['न्न'] },
      { id: 'samyuktakshara:mpa', letter: 'म्प', transliteration: 'mpa', components: 'म् + प', artwork: vectorArtwork(CONJUNCT_GUIDES['म्प']), strokeOrder: CONJUNCT_STROKE_ORDERS['म्प'] },
      { id: 'samyuktakshara:mba', letter: 'म्ब', transliteration: 'mba', components: 'म् + ब', artwork: vectorArtwork(CONJUNCT_GUIDES['म्ब']), strokeOrder: CONJUNCT_STROKE_ORDERS['म्ब'] },
      { id: 'samyuktakshara:mbha', letter: 'म्भ', transliteration: 'mbha', components: 'म् + भ', artwork: vectorArtwork(CONJUNCT_GUIDES['म्भ']), strokeOrder: CONJUNCT_STROKE_ORDERS['म्भ'] },
      { id: 'samyuktakshara:ṅka', letter: 'ङ्क', transliteration: 'ṅka', components: 'ङ् + क', artwork: vectorArtwork(CONJUNCT_GUIDES['ङ्क']), strokeOrder: CONJUNCT_STROKE_ORDERS['ङ्क'] },
      { id: 'samyuktakshara:ṅga', letter: 'ङ्ग', transliteration: 'ṅga', components: 'ङ् + ग', artwork: vectorArtwork(CONJUNCT_GUIDES['ङ्ग']), strokeOrder: CONJUNCT_STROKE_ORDERS['ङ्ग'] },
      { id: 'samyuktakshara:ñca', letter: 'ञ्च', transliteration: 'ñca', components: 'ञ् + च', artwork: vectorArtwork(CONJUNCT_GUIDES['ञ्च']), strokeOrder: CONJUNCT_STROKE_ORDERS['ञ्च'] },
    ],
  },
  {
    id: 'samyuktakshara:sibilants',
    title: 'Conjuncts involving स, श and ष',
    characters: [
      { id: 'samyuktakshara:sta', letter: 'स्त', transliteration: 'sta', components: 'स् + त', artwork: vectorArtwork(CONJUNCT_GUIDES['स्त']), strokeOrder: CONJUNCT_STROKE_ORDERS['स्त'] },
      { id: 'samyuktakshara:stha', letter: 'स्थ', transliteration: 'stha', components: 'स् + थ', artwork: vectorArtwork(CONJUNCT_GUIDES['स्थ']), strokeOrder: CONJUNCT_STROKE_ORDERS['स्थ'] },
      { id: 'samyuktakshara:sna', letter: 'स्न', transliteration: 'sna', components: 'स् + न', artwork: vectorArtwork(CONJUNCT_GUIDES['स्न']), strokeOrder: CONJUNCT_STROKE_ORDERS['स्न'] },
      { id: 'samyuktakshara:sma', letter: 'स्म', transliteration: 'sma', components: 'स् + म', artwork: vectorArtwork(CONJUNCT_GUIDES['स्म']), strokeOrder: CONJUNCT_STROKE_ORDERS['स्म'] },
      { id: 'samyuktakshara:sva', letter: 'स्व', transliteration: 'sva', components: 'स् + व', artwork: vectorArtwork(CONJUNCT_GUIDES['स्व']), strokeOrder: CONJUNCT_STROKE_ORDERS['स्व'] },
      { id: 'samyuktakshara:ska', letter: 'स्क', transliteration: 'ska', components: 'स् + क', artwork: vectorArtwork(CONJUNCT_GUIDES['स्क']), strokeOrder: CONJUNCT_STROKE_ORDERS['स्क'] },
      { id: 'samyuktakshara:śca', letter: 'श्च', transliteration: 'śca', components: 'श् + च', artwork: vectorArtwork(CONJUNCT_GUIDES['श्च']), strokeOrder: CONJUNCT_STROKE_ORDERS['श्च'] },
      { id: 'samyuktakshara:śna', letter: 'श्न', transliteration: 'śna', components: 'श् + न', artwork: vectorArtwork(CONJUNCT_GUIDES['श्न']), strokeOrder: CONJUNCT_STROKE_ORDERS['श्न'] },
      { id: 'samyuktakshara:ṣṭa', letter: 'ष्ट', transliteration: 'ṣṭa', components: 'ष् + ट', artwork: vectorArtwork(CONJUNCT_GUIDES['ष्ट']), strokeOrder: CONJUNCT_STROKE_ORDERS['ष्ट'] },
      { id: 'samyuktakshara:ṣṭha', letter: 'ष्ठ', transliteration: 'ṣṭha', components: 'ष् + ठ', artwork: vectorArtwork(CONJUNCT_GUIDES['ष्ठ']), strokeOrder: CONJUNCT_STROKE_ORDERS['ष्ठ'] },
    ],
  },
  {
    id: 'samyuktakshara:other',
    title: 'Other useful conjuncts',
    characters: [
      { id: 'samyuktakshara:cca', letter: 'च्च', transliteration: 'cca', components: 'च् + च', artwork: vectorArtwork(CONJUNCT_GUIDES['च्च']), strokeOrder: CONJUNCT_STROKE_ORDERS['च्च'] },
      { id: 'samyuktakshara:ccha', letter: 'च्छ', transliteration: 'ccha', components: 'च् + छ', artwork: vectorArtwork(CONJUNCT_GUIDES['च्छ']), strokeOrder: CONJUNCT_STROKE_ORDERS['च्छ'] },
      { id: 'samyuktakshara:jja', letter: 'ज्ज', transliteration: 'jja', components: 'ज् + ज', artwork: vectorArtwork(CONJUNCT_GUIDES['ज्ज']), strokeOrder: CONJUNCT_STROKE_ORDERS['ज्ज'] },
      { id: 'samyuktakshara:tna', letter: 'त्न', transliteration: 'tna', components: 'त् + न', artwork: vectorArtwork(CONJUNCT_GUIDES['त्न']), strokeOrder: CONJUNCT_STROKE_ORDERS['त्न'] },
      { id: 'samyuktakshara:tma', letter: 'त्म', transliteration: 'tma', components: 'त् + म', artwork: vectorArtwork(CONJUNCT_GUIDES['त्म']), strokeOrder: CONJUNCT_STROKE_ORDERS['त्म'] },
      { id: 'samyuktakshara:tya', letter: 'त्य', transliteration: 'tya', components: 'त् + य', artwork: vectorArtwork(CONJUNCT_GUIDES['त्य']), strokeOrder: CONJUNCT_STROKE_ORDERS['त्य'] },
      { id: 'samyuktakshara:nya', letter: 'न्य', transliteration: 'nya', components: 'न् + य', artwork: vectorArtwork(CONJUNCT_GUIDES['न्य']), strokeOrder: CONJUNCT_STROKE_ORDERS['न्य'] },
      { id: 'samyuktakshara:pya', letter: 'प्य', transliteration: 'pya', components: 'प् + य', artwork: vectorArtwork(CONJUNCT_GUIDES['प्य']), strokeOrder: CONJUNCT_STROKE_ORDERS['प्य'] },
      { id: 'samyuktakshara:lla', letter: 'ल्ल', transliteration: 'lla', components: 'ल् + ल', artwork: vectorArtwork(CONJUNCT_GUIDES['ल्ल']), strokeOrder: CONJUNCT_STROKE_ORDERS['ल्ल'] },
      { id: 'samyuktakshara:stra', letter: 'स्त्र', transliteration: 'stra', components: 'स् + त् + र', artwork: vectorArtwork(CONJUNCT_GUIDES['स्त्र']), strokeOrder: CONJUNCT_STROKE_ORDERS['स्त्र'] },
    ],
  },
];
const WORD_GROUPS: CharacterGroup<CharacterTemplate & { artwork: VectorArtwork }>[] = [
  {
    id: 'words:group-1',
    title: 'Words 1–5',
    characters: [
      { id: 'words:ahiṃsā', letter: 'अहिंसा', transliteration: 'ahiṃsā', artwork: vectorArtwork(WORD_GUIDES['अहिंसा']) },
      { id: 'words:aṣṭāṅga', letter: 'अष्टाङ्ग', transliteration: 'aṣṭāṅga', artwork: vectorArtwork(WORD_GUIDES['अष्टाङ्ग']) },
      { id: 'words:avidyā', letter: 'अविद्या', transliteration: 'avidyā', artwork: vectorArtwork(WORD_GUIDES['अविद्या']) },
      { id: 'words:bhakti', letter: 'भक्ति', transliteration: 'bhakti', artwork: vectorArtwork(WORD_GUIDES['भक्ति']) },
      { id: 'words:devanāgarī', letter: 'देवनागरी', transliteration: 'devanāgarī', artwork: vectorArtwork(WORD_GUIDES['देवनागरी']) },
    ],
  },
  {
    id: 'words:group-2',
    title: 'Words 6–10',
    characters: [
      { id: 'words:dhana', letter: 'धन', transliteration: 'dhana', artwork: vectorArtwork(WORD_GUIDES['धन']) },
      { id: 'words:karma', letter: 'कर्म', transliteration: 'karma', artwork: vectorArtwork(WORD_GUIDES['कर्म']) },
      { id: 'words:mantra', letter: 'मन्त्र', transliteration: 'mantra', artwork: vectorArtwork(WORD_GUIDES['मन्त्र']) },
      { id: 'words:mudrā', letter: 'मुद्रा', transliteration: 'mudrā', artwork: vectorArtwork(WORD_GUIDES['मुद्रा']) },
      { id: 'words:niyama', letter: 'नियम', transliteration: 'niyama', artwork: vectorArtwork(WORD_GUIDES['नियम']) },
    ],
  },
  {
    id: 'words:group-3',
    title: 'Words 11–15',
    characters: [
      { id: 'words:prakṛti', letter: 'प्रकृति', transliteration: 'prakṛti', artwork: vectorArtwork(WORD_GUIDES['प्रकृति']) },
      { id: 'words:prāṇāyāma', letter: 'प्राणायाम', transliteration: 'prāṇāyāma', artwork: vectorArtwork(WORD_GUIDES['प्राणायाम']) },
      { id: 'words:pratyāhāra', letter: 'प्रत्याहार', transliteration: 'pratyāhāra', artwork: vectorArtwork(WORD_GUIDES['प्रत्याहार']) },
      { id: 'words:puruṣa', letter: 'पुरुष', transliteration: 'puruṣa', artwork: vectorArtwork(WORD_GUIDES['पुरुष']) },
      { id: 'words:saṃskāra', letter: 'संस्कार', transliteration: 'saṃskāra', artwork: vectorArtwork(WORD_GUIDES['संस्कार']) },
    ],
  },
  {
    id: 'words:group-4',
    title: 'Words 16–20',
    characters: [
      { id: 'words:saṅgha', letter: 'सङ्घ', transliteration: 'saṅgha', artwork: vectorArtwork(WORD_GUIDES['सङ्घ']) },
      { id: 'words:sūtra', letter: 'सूत्र', transliteration: 'sūtra', artwork: vectorArtwork(WORD_GUIDES['सूत्र']) },
      { id: 'words:yama', letter: 'यम', transliteration: 'yama', artwork: vectorArtwork(WORD_GUIDES['यम']) },
      { id: 'words:yoga', letter: 'योग', transliteration: 'yoga', artwork: vectorArtwork(WORD_GUIDES['योग']) },
      { id: 'words:yogī', letter: 'योगी', transliteration: 'yogī', artwork: vectorArtwork(WORD_GUIDES['योगी']) },
    ],
  },
];
// Catalog order is the order in which sources appear in the picker.
const AUTHORED_SOURCES = {
  alphabet: {
    learningSetId: 'sanskrit-devanagari',
    title: 'Alphabet',
    subtitle: 'Choose an alphabet character to trace',
    hasLessons: false,
    groups: CHARACTER_GROUPS,
  },
  matras: {
    learningSetId: 'sanskrit-devanagari',
    title: 'Mātrā',
    subtitle: 'Choose a vowel sign attached to क',
    hasLessons: false,
    groups: MATRA_GROUPS,
  },
  virama: {
    learningSetId: 'sanskrit-devanagari',
    title: 'Virāma',
    subtitle: 'Choose a consonant without its inherent vowel',
    hasLessons: false,
    groups: VIRAMA_GROUPS,
  },
  samyuktakshara: {
    learningSetId: 'sanskrit-devanagari',
    title: 'Saṃyuktākṣara',
    subtitle: 'Choose a conjunct to trace',
    hasLessons: true,
    groups: SAMYUKTAKSHARA_GROUPS,
  },
  words: {
    learningSetId: 'sanskrit-devanagari',
    title: 'Words',
    subtitle: 'Choose a Sanskrit word to trace',
    hasLessons: true,
    groups: WORD_GROUPS,
  },
} satisfies Record<string, { learningSetId: LearningSetId; title: string; subtitle: string; hasLessons: boolean; groups: CharacterGroup[] }>;

// The authoring groups above retain the existing content order. Runtime membership
// resolves IDs against one content registry instead of owning copies of templates.
const authoredSources = Object.values(AUTHORED_SOURCES);
export const CHARACTER_LESSON_CATALOG = createLessonCatalog(
  authoredSources.flatMap(({ groups }) => groups.flatMap(({ characters }) => characters)),
  authoredSources.flatMap(({ groups }) => groups.map(({ id, title, characters }) => ({
    id, title, templateIds: characters.map(({ id: templateId }) => templateId),
  }))),
);

type CatalogGroup = CharacterGroup & { templateIds: readonly string[] };
export const CHARACTER_SOURCES = Object.fromEntries(
  Object.entries(AUTHORED_SOURCES).map(([source, definition]) => [source, {
    ...definition,
    groups: definition.groups.map(({ id }) => {
      const lesson = CHARACTER_LESSON_CATALOG.getLesson(id)!;
      return { ...lesson, characters: CHARACTER_LESSON_CATALOG.getLessonTemplates(id) };
    }),
  }]),
) as { [Source in keyof typeof AUTHORED_SOURCES]: Omit<typeof AUTHORED_SOURCES[Source], 'groups' | 'hasLessons'> & { hasLessons: boolean; groups: CatalogGroup[] } };

export type CharacterSource = keyof typeof CHARACTER_SOURCES;
export const CHARACTER_SOURCE_ORDER = Object.keys(CHARACTER_SOURCES) as CharacterSource[];

export function resolveTemplateSelection(id: string, lessonId?: string) {
  for (const source of CHARACTER_SOURCE_ORDER) {
    const { groups, hasLessons, learningSetId } = CHARACTER_SOURCES[source];
    for (const [index, group] of groups.entries()) {
      if (lessonId !== undefined && group.id !== lessonId) continue;
      const template = group.characters.find((character) => character.id === id);
      if (template) return { source, lesson: hasLessons ? index : 0, template, learningSetId, lessonId: hasLessons ? group.id : undefined };
    }
  }
}

export function getCharacterTemplate(id: string) {
  return CHARACTER_LESSON_CATALOG.getTemplate(id);
}

export function getLessonGroups(source: CharacterSource): CharacterGroup[] {
  const { groups, hasLessons } = CHARACTER_SOURCES[source];
  return hasLessons ? groups : [];
}

export function getActiveCharacterGroups(source: CharacterSource, lesson: number | string): CharacterGroup[] {
  const { groups, hasLessons } = CHARACTER_SOURCES[source];
  if (!hasLessons) return typeof lesson === 'number' ? groups : [];
  const group = typeof lesson === 'string' ? groups.find(({ id }) => id === lesson) : groups[lesson];
  return group ? [group] : [];
}

export function getDefaultTemplateId(source: CharacterSource, lesson: number | string = 0) {
  const group = getActiveCharacterGroups(source, lesson).find(({ characters }) => characters.length > 0);
  return group?.characters[0].id;
}

export function getAdjacentTemplateId(id: string, direction: 1 | -1, lessonId?: string) {
  const selection = resolveTemplateSelection(id, lessonId);
  if (!selection) return;
  const characters = getActiveCharacterGroups(selection.source, selection.lesson)
    .flatMap(({ characters }) => characters);
  const index = characters.findIndex((character) => character.id === id);
  return characters[(index + direction + characters.length) % characters.length].id;
}
