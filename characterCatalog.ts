import { ALPHABET_GUIDES, VIRAMA_GUIDES, type VectorGuide } from './characterGuideArtwork';

export type CharacterSource = 'alphabet' | 'matras' | 'virama' | 'samyuktakshara' | 'words';

export type CharacterTemplate = {
  id: string;
  vector?: VectorGuide;
  // Stroke paths, arrows, and label positions use the vector guide's viewBox.
  strokeOrder?: readonly {
    path: string;
    arrow: string;
    label: { x: number; y: number };
  }[];
  letter: string;
  transliteration: string;
  components?: string;
};

type CharacterGroup<T extends CharacterTemplate = CharacterTemplate> = {
  title: string;
  characters: T[];
};

// Artwork keys refer to the authored outlines independently of editable display text.
const CHARACTER_GROUPS: CharacterGroup<CharacterTemplate & { vector: VectorGuide }>[] = [
  {
    title: 'Vowels',
    characters: [
      { id: 'alphabet:a', letter: 'अ', transliteration: 'a', vector: ALPHABET_GUIDES['अ'] },
      { id: 'alphabet:ā', letter: 'आ', transliteration: 'ā', vector: ALPHABET_GUIDES['आ'] },
      { id: 'alphabet:i', letter: 'इ', transliteration: 'i', vector: ALPHABET_GUIDES['इ'] },
      { id: 'alphabet:ī', letter: 'ई', transliteration: 'ī', vector: ALPHABET_GUIDES['ई'] },
      { id: 'alphabet:u', letter: 'उ', transliteration: 'u', vector: ALPHABET_GUIDES['उ'] },
      { id: 'alphabet:ū', letter: 'ऊ', transliteration: 'ū', vector: ALPHABET_GUIDES['ऊ'] },
      { id: 'alphabet:ṛ', letter: 'ऋ', transliteration: 'ṛ', vector: ALPHABET_GUIDES['ऋ'] },
      { id: 'alphabet:ṝ', letter: 'ॠ', transliteration: 'ṝ', vector: ALPHABET_GUIDES['ॠ'] },
      { id: 'alphabet:ḷ', letter: 'ऌ', transliteration: 'ḷ', vector: ALPHABET_GUIDES['ऌ'] },
      { id: 'alphabet:ḹ', letter: 'ॡ', transliteration: 'ḹ', vector: ALPHABET_GUIDES['ॡ'] },
      { id: 'alphabet:e', letter: 'ए', transliteration: 'e', vector: ALPHABET_GUIDES['ए'] },
      { id: 'alphabet:ai', letter: 'ऐ', transliteration: 'ai', vector: ALPHABET_GUIDES['ऐ'] },
      { id: 'alphabet:o', letter: 'ओ', transliteration: 'o', vector: ALPHABET_GUIDES['ओ'] },
      { id: 'alphabet:au', letter: 'औ', transliteration: 'au', vector: ALPHABET_GUIDES['औ'] },
    ],
  },
  {
    title: 'Velar',
    characters: [
      { id: 'alphabet:ka', letter: 'क', transliteration: 'ka', vector: ALPHABET_GUIDES['क'] },
      { id: 'alphabet:kha', letter: 'ख', transliteration: 'kha', vector: ALPHABET_GUIDES['ख'] },
      { id: 'alphabet:ga', letter: 'ग', transliteration: 'ga', vector: ALPHABET_GUIDES['ग'] },
      { id: 'alphabet:gha', letter: 'घ', transliteration: 'gha', vector: ALPHABET_GUIDES['घ'] },
      { id: 'alphabet:ṅa', letter: 'ङ', transliteration: 'ṅa', vector: ALPHABET_GUIDES['ङ'] },
    ],
  },
  {
    title: 'Palatal',
    characters: [
      { id: 'alphabet:ca', letter: 'च', transliteration: 'ca', vector: ALPHABET_GUIDES['च'] },
      { id: 'alphabet:cha', letter: 'छ', transliteration: 'cha', vector: ALPHABET_GUIDES['छ'] },
      { id: 'alphabet:ja', letter: 'ज', transliteration: 'ja', vector: ALPHABET_GUIDES['ज'] },
      { id: 'alphabet:jha', letter: 'झ', transliteration: 'jha', vector: ALPHABET_GUIDES['झ'] },
      { id: 'alphabet:ña', letter: 'ञ', transliteration: 'ña', vector: ALPHABET_GUIDES['ञ'] },
    ],
  },
  {
    title: 'Retroflex',
    characters: [
      {
        id: 'alphabet:ṭa',
        letter: 'ट',
        transliteration: 'ṭa',
        vector: ALPHABET_GUIDES['ट'],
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
      { id: 'alphabet:ṭha', letter: 'ठ', transliteration: 'ṭha', vector: ALPHABET_GUIDES['ठ'] },
      { id: 'alphabet:ḍa', letter: 'ड', transliteration: 'ḍa', vector: ALPHABET_GUIDES['ड'] },
      { id: 'alphabet:ḍha', letter: 'ढ', transliteration: 'ḍha', vector: ALPHABET_GUIDES['ढ'] },
      { id: 'alphabet:ṇa', letter: 'ण', transliteration: 'ṇa', vector: ALPHABET_GUIDES['ण'] },
    ],
  },
  {
    title: 'Dental',
    characters: [
      { id: 'alphabet:ta', letter: 'त', transliteration: 'ta', vector: ALPHABET_GUIDES['त'] },
      { id: 'alphabet:tha', letter: 'थ', transliteration: 'tha', vector: ALPHABET_GUIDES['थ'] },
      { id: 'alphabet:da', letter: 'द', transliteration: 'da', vector: ALPHABET_GUIDES['द'] },
      { id: 'alphabet:dha', letter: 'ध', transliteration: 'dha', vector: ALPHABET_GUIDES['ध'] },
      { id: 'alphabet:na', letter: 'न', transliteration: 'na', vector: ALPHABET_GUIDES['न'] },
    ],
  },
  {
    title: 'Labial',
    characters: [
      { id: 'alphabet:pa', letter: 'प', transliteration: 'pa', vector: ALPHABET_GUIDES['प'] },
      { id: 'alphabet:pha', letter: 'फ', transliteration: 'pha', vector: ALPHABET_GUIDES['फ'] },
      { id: 'alphabet:ba', letter: 'ब', transliteration: 'ba', vector: ALPHABET_GUIDES['ब'] },
      { id: 'alphabet:bha', letter: 'भ', transliteration: 'bha', vector: ALPHABET_GUIDES['भ'] },
      { id: 'alphabet:ma', letter: 'म', transliteration: 'ma', vector: ALPHABET_GUIDES['म'] },
    ],
  },
  {
    title: 'Approximants',
    characters: [
      { id: 'alphabet:ya', letter: 'य', transliteration: 'ya', vector: ALPHABET_GUIDES['य'] },
      { id: 'alphabet:ra', letter: 'र', transliteration: 'ra', vector: ALPHABET_GUIDES['र'] },
      { id: 'alphabet:la', letter: 'ल', transliteration: 'la', vector: ALPHABET_GUIDES['ल'] },
      { id: 'alphabet:va', letter: 'व', transliteration: 'va', vector: ALPHABET_GUIDES['व'] },
    ],
  },
  {
    title: 'Sibilants and other',
    characters: [
      { id: 'alphabet:śa', letter: 'श', transliteration: 'śa', vector: ALPHABET_GUIDES['श'] },
      { id: 'alphabet:ṣa', letter: 'ष', transliteration: 'ṣa', vector: ALPHABET_GUIDES['ष'] },
      { id: 'alphabet:sa', letter: 'स', transliteration: 'sa', vector: ALPHABET_GUIDES['स'] },
      { id: 'alphabet:ha', letter: 'ह', transliteration: 'ha', vector: ALPHABET_GUIDES['ह'] },
      { id: 'alphabet:ḷa', letter: 'ळ', transliteration: 'ḷa', vector: ALPHABET_GUIDES['ळ'] },
    ],
  },
];

export const ALPHABET_CHARACTERS = CHARACTER_GROUPS.flatMap(({ characters }) => characters);
export const FLASHCARD_CHARACTERS = ALPHABET_CHARACTERS;

const MATRA_GROUPS: CharacterGroup[] = [
  {
    title: 'Mātrā (क + vowel sign)',
    characters: [
      { id: 'matras:kā', letter: 'का', transliteration: 'kā' },
      { id: 'matras:ki', letter: 'कि', transliteration: 'ki' },
      { id: 'matras:kī', letter: 'की', transliteration: 'kī' },
      { id: 'matras:ku', letter: 'कु', transliteration: 'ku' },
      { id: 'matras:kū', letter: 'कू', transliteration: 'kū' },
      { id: 'matras:kṛ', letter: 'कृ', transliteration: 'kṛ' },
      { id: 'matras:kṝ', letter: 'कॄ', transliteration: 'kṝ' },
      { id: 'matras:kḷ', letter: 'कॢ', transliteration: 'kḷ' },
      { id: 'matras:kḹ', letter: 'कॣ', transliteration: 'kḹ' },
      { id: 'matras:ke', letter: 'के', transliteration: 'ke' },
      { id: 'matras:kai', letter: 'कै', transliteration: 'kai' },
      { id: 'matras:ko', letter: 'को', transliteration: 'ko' },
      { id: 'matras:kau', letter: 'कौ', transliteration: 'kau' },
    ],
  },
];
const VIRAMA_GROUPS: CharacterGroup<CharacterTemplate & { vector: VectorGuide }>[] = [
  {
    title: 'Consonants with Virāma (no vowel)',
    characters: [
      { id: 'virama:ka', letter: 'क्', transliteration: 'k', vector: VIRAMA_GUIDES['क्'] },
      { id: 'virama:kha', letter: 'ख्', transliteration: 'kh', vector: VIRAMA_GUIDES['ख्'] },
      { id: 'virama:ga', letter: 'ग्', transliteration: 'g', vector: VIRAMA_GUIDES['ग्'] },
      { id: 'virama:gha', letter: 'घ्', transliteration: 'gh', vector: VIRAMA_GUIDES['घ्'] },
      { id: 'virama:ṅa', letter: 'ङ्', transliteration: 'ṅ', vector: VIRAMA_GUIDES['ङ्'] },
      { id: 'virama:ca', letter: 'च्', transliteration: 'c', vector: VIRAMA_GUIDES['च्'] },
      { id: 'virama:cha', letter: 'छ्', transliteration: 'ch', vector: VIRAMA_GUIDES['छ्'] },
      { id: 'virama:ja', letter: 'ज्', transliteration: 'j', vector: VIRAMA_GUIDES['ज्'] },
      { id: 'virama:jha', letter: 'झ्', transliteration: 'jh', vector: VIRAMA_GUIDES['झ्'] },
      { id: 'virama:ña', letter: 'ञ्', transliteration: 'ñ', vector: VIRAMA_GUIDES['ञ्'] },
      { id: 'virama:ṭa', letter: 'ट्', transliteration: 'ṭ', vector: VIRAMA_GUIDES['ट्'] },
      { id: 'virama:ṭha', letter: 'ठ्', transliteration: 'ṭh', vector: VIRAMA_GUIDES['ठ्'] },
      { id: 'virama:ḍa', letter: 'ड्', transliteration: 'ḍ', vector: VIRAMA_GUIDES['ड्'] },
      { id: 'virama:ḍha', letter: 'ढ्', transliteration: 'ḍh', vector: VIRAMA_GUIDES['ढ्'] },
      { id: 'virama:ṇa', letter: 'ण्', transliteration: 'ṇ', vector: VIRAMA_GUIDES['ण्'] },
      { id: 'virama:ta', letter: 'त्', transliteration: 't', vector: VIRAMA_GUIDES['त्'] },
      { id: 'virama:tha', letter: 'थ्', transliteration: 'th', vector: VIRAMA_GUIDES['थ्'] },
      { id: 'virama:da', letter: 'द्', transliteration: 'd', vector: VIRAMA_GUIDES['द्'] },
      { id: 'virama:dha', letter: 'ध्', transliteration: 'dh', vector: VIRAMA_GUIDES['ध्'] },
      { id: 'virama:na', letter: 'न्', transliteration: 'n', vector: VIRAMA_GUIDES['न्'] },
      { id: 'virama:pa', letter: 'प्', transliteration: 'p', vector: VIRAMA_GUIDES['प्'] },
      { id: 'virama:pha', letter: 'फ्', transliteration: 'ph', vector: VIRAMA_GUIDES['फ्'] },
      { id: 'virama:ba', letter: 'ब्', transliteration: 'b', vector: VIRAMA_GUIDES['ब्'] },
      { id: 'virama:bha', letter: 'भ्', transliteration: 'bh', vector: VIRAMA_GUIDES['भ्'] },
      { id: 'virama:ma', letter: 'म्', transliteration: 'm', vector: VIRAMA_GUIDES['म्'] },
      { id: 'virama:ya', letter: 'य्', transliteration: 'y', vector: VIRAMA_GUIDES['य्'] },
      { id: 'virama:ra', letter: 'र्', transliteration: 'r', vector: VIRAMA_GUIDES['र्'] },
      { id: 'virama:la', letter: 'ल्', transliteration: 'l', vector: VIRAMA_GUIDES['ल्'] },
      { id: 'virama:va', letter: 'व्', transliteration: 'v', vector: VIRAMA_GUIDES['व्'] },
      { id: 'virama:śa', letter: 'श्', transliteration: 'ś', vector: VIRAMA_GUIDES['श्'] },
      { id: 'virama:ṣa', letter: 'ष्', transliteration: 'ṣ', vector: VIRAMA_GUIDES['ष्'] },
      { id: 'virama:sa', letter: 'स्', transliteration: 's', vector: VIRAMA_GUIDES['स्'] },
      { id: 'virama:ha', letter: 'ह्', transliteration: 'h', vector: VIRAMA_GUIDES['ह्'] },
      { id: 'virama:ḷa', letter: 'ळ्', transliteration: 'ḷ', vector: VIRAMA_GUIDES['ळ्'] },
    ],
  },
];
const SAMYUKTAKSHARA_GROUPS: CharacterGroup[] = [
  {
    title: 'Important and common conjuncts',
    characters: [
      { id: 'samyuktakshara:kṣa', letter: 'क्ष', transliteration: 'kṣa', components: 'क् + ष' },
      { id: 'samyuktakshara:tra', letter: 'त्र', transliteration: 'tra', components: 'त् + र' },
      { id: 'samyuktakshara:jña', letter: 'ज्ञ', transliteration: 'jña', components: 'ज् + ञ' },
      { id: 'samyuktakshara:śra', letter: 'श्र', transliteration: 'śra', components: 'श् + र' },
      { id: 'samyuktakshara:kta', letter: 'क्त', transliteration: 'kta', components: 'क् + त' },
      { id: 'samyuktakshara:tta', letter: 'त्त', transliteration: 'tta', components: 'त् + त' },
      { id: 'samyuktakshara:ddha', letter: 'द्ध', transliteration: 'ddha', components: 'द् + ध' },
      { id: 'samyuktakshara:dya', letter: 'द्य', transliteration: 'dya', components: 'द् + य' },
      { id: 'samyuktakshara:dva', letter: 'द्व', transliteration: 'dva', components: 'द् + व' },
      { id: 'samyuktakshara:tva', letter: 'त्व', transliteration: 'tva', components: 'त् + व' },
    ],
  },
  {
    title: 'Conjuncts involving र (ra)',
    characters: [
      { id: 'samyuktakshara:kra', letter: 'क्र', transliteration: 'kra', components: 'क् + र' },
      { id: 'samyuktakshara:gra', letter: 'ग्र', transliteration: 'gra', components: 'ग् + र' },
      { id: 'samyuktakshara:pra', letter: 'प्र', transliteration: 'pra', components: 'प् + र' },
      { id: 'samyuktakshara:bra', letter: 'ब्र', transliteration: 'bra', components: 'ब् + र' },
      { id: 'samyuktakshara:dra', letter: 'द्र', transliteration: 'dra', components: 'द् + र' },
      { id: 'samyuktakshara:bhra', letter: 'भ्र', transliteration: 'bhra', components: 'भ् + र' },
      { id: 'samyuktakshara:phra', letter: 'फ्र', transliteration: 'phra', components: 'फ् + र' },
      { id: 'samyuktakshara:vra', letter: 'व्र', transliteration: 'vra', components: 'व् + र' },
      { id: 'samyuktakshara:rka', letter: 'र्क', transliteration: 'rka', components: 'र् + क' },
      { id: 'samyuktakshara:rma', letter: 'र्म', transliteration: 'rma', components: 'र् + म' },
    ],
  },
  {
    title: 'Nasal consonant combinations',
    characters: [
      { id: 'samyuktakshara:nta', letter: 'न्त', transliteration: 'nta', components: 'न् + त' },
      { id: 'samyuktakshara:nda', letter: 'न्द', transliteration: 'nda', components: 'न् + द' },
      { id: 'samyuktakshara:ndha', letter: 'न्ध', transliteration: 'ndha', components: 'न् + ध' },
      { id: 'samyuktakshara:nna', letter: 'न्न', transliteration: 'nna', components: 'न् + न' },
      { id: 'samyuktakshara:mpa', letter: 'म्प', transliteration: 'mpa', components: 'म् + प' },
      { id: 'samyuktakshara:mba', letter: 'म्ब', transliteration: 'mba', components: 'म् + ब' },
      { id: 'samyuktakshara:mbha', letter: 'म्भ', transliteration: 'mbha', components: 'म् + भ' },
      { id: 'samyuktakshara:ṅka', letter: 'ङ्क', transliteration: 'ṅka', components: 'ङ् + क' },
      { id: 'samyuktakshara:ṅga', letter: 'ङ्ग', transliteration: 'ṅga', components: 'ङ् + ग' },
      { id: 'samyuktakshara:ñca', letter: 'ञ्च', transliteration: 'ñca', components: 'ञ् + च' },
    ],
  },
  {
    title: 'Conjuncts involving स, श and ष',
    characters: [
      { id: 'samyuktakshara:sta', letter: 'स्त', transliteration: 'sta', components: 'स् + त' },
      { id: 'samyuktakshara:stha', letter: 'स्थ', transliteration: 'stha', components: 'स् + थ' },
      { id: 'samyuktakshara:sna', letter: 'स्न', transliteration: 'sna', components: 'स् + न' },
      { id: 'samyuktakshara:sma', letter: 'स्म', transliteration: 'sma', components: 'स् + म' },
      { id: 'samyuktakshara:sva', letter: 'स्व', transliteration: 'sva', components: 'स् + व' },
      { id: 'samyuktakshara:ska', letter: 'स्क', transliteration: 'ska', components: 'स् + क' },
      { id: 'samyuktakshara:śca', letter: 'श्च', transliteration: 'śca', components: 'श् + च' },
      { id: 'samyuktakshara:śna', letter: 'श्न', transliteration: 'śna', components: 'श् + न' },
      { id: 'samyuktakshara:ṣṭa', letter: 'ष्ट', transliteration: 'ṣṭa', components: 'ष् + ट' },
      { id: 'samyuktakshara:ṣṭha', letter: 'ष्ठ', transliteration: 'ṣṭha', components: 'ष् + ठ' },
    ],
  },
  {
    title: 'Other useful conjuncts',
    characters: [
      { id: 'samyuktakshara:cca', letter: 'च्च', transliteration: 'cca', components: 'च् + च' },
      { id: 'samyuktakshara:ccha', letter: 'च्छ', transliteration: 'ccha', components: 'च् + छ' },
      { id: 'samyuktakshara:jja', letter: 'ज्ज', transliteration: 'jja', components: 'ज् + ज' },
      { id: 'samyuktakshara:tna', letter: 'त्न', transliteration: 'tna', components: 'त् + न' },
      { id: 'samyuktakshara:tma', letter: 'त्म', transliteration: 'tma', components: 'त् + म' },
      { id: 'samyuktakshara:tya', letter: 'त्य', transliteration: 'tya', components: 'त् + य' },
      { id: 'samyuktakshara:nya', letter: 'न्य', transliteration: 'nya', components: 'न् + य' },
      { id: 'samyuktakshara:pya', letter: 'प्य', transliteration: 'pya', components: 'प् + य' },
      { id: 'samyuktakshara:lla', letter: 'ल्ल', transliteration: 'lla', components: 'ल् + ल' },
      { id: 'samyuktakshara:stra', letter: 'स्त्र', transliteration: 'stra', components: 'स् + त् + र' },
    ],
  },
];
const WORD_GROUPS: CharacterGroup[] = [
  {
    title: 'Words 1–5',
    characters: [
      { id: 'words:ahiṃsā', letter: 'अहिंसा', transliteration: 'ahiṃsā' },
      { id: 'words:aṣṭāṅga', letter: 'अष्टाङ्ग', transliteration: 'aṣṭāṅga' },
      { id: 'words:avidyā', letter: 'अविद्या', transliteration: 'avidyā' },
      { id: 'words:bhakti', letter: 'भक्ति', transliteration: 'bhakti' },
      { id: 'words:devanāgarī', letter: 'देवनागरी', transliteration: 'devanāgarī' },
    ],
  },
  {
    title: 'Words 6–10',
    characters: [
      { id: 'words:dhana', letter: 'धन', transliteration: 'dhana' },
      { id: 'words:karma', letter: 'कर्म', transliteration: 'karma' },
      { id: 'words:mantra', letter: 'मन्त्र', transliteration: 'mantra' },
      { id: 'words:mudrā', letter: 'मुद्रा', transliteration: 'mudrā' },
      { id: 'words:niyama', letter: 'नियम', transliteration: 'niyama' },
    ],
  },
  {
    title: 'Words 11–15',
    characters: [
      { id: 'words:prakṛti', letter: 'प्रकृति', transliteration: 'prakṛti' },
      { id: 'words:prāṇāyāma', letter: 'प्राणायाम', transliteration: 'prāṇāyāma' },
      { id: 'words:pratyāhāra', letter: 'प्रत्याहार', transliteration: 'pratyāhāra' },
      { id: 'words:puruṣa', letter: 'पुरुष', transliteration: 'puruṣa' },
      { id: 'words:saṃskāra', letter: 'संस्कार', transliteration: 'saṃskāra' },
    ],
  },
  {
    title: 'Words 16–20',
    characters: [
      { id: 'words:saṅgha', letter: 'सङ्घ', transliteration: 'saṅgha' },
      { id: 'words:sūtra', letter: 'सूत्र', transliteration: 'sūtra' },
      { id: 'words:yama', letter: 'यम', transliteration: 'yama' },
      { id: 'words:yoga', letter: 'योग', transliteration: 'yoga' },
      { id: 'words:yogī', letter: 'योगी', transliteration: 'yogī' },
    ],
  },
];
export const CHARACTER_SOURCES: Record<
  CharacterSource,
  { title: string; groups: CharacterGroup[] }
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

export function getCharacterTemplate(id: string) {
  for (const { groups } of Object.values(CHARACTER_SOURCES)) {
    for (const { characters } of groups) {
      const template = characters.find((character) => character.id === id);
      if (template) return template;
    }
  }
}

export function getLessonGroups(source: CharacterSource) {
  return source === 'samyuktakshara' || source === 'words'
    ? CHARACTER_SOURCES[source].groups
    : [];
}

export function getActiveCharacterGroups(source: CharacterSource, lesson: number) {
  const lessons = getLessonGroups(source);
  return lessons.length > 0 ? [lessons[lesson]] : CHARACTER_SOURCES[source].groups;
}
