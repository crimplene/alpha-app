export type CharacterSource = 'alphabet' | 'matras' | 'virama' | 'samyuktakshara' | 'words';
export type CharacterTemplate = {
  letter: string;
  transliteration: string;
  components?: string;
};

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

export const FLASHCARD_CHARACTERS = CHARACTER_GROUPS.flatMap(({ characters }) => characters);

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
export const CHARACTER_SOURCES: Record<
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

export function getLessonGroups(source: CharacterSource) {
  return source === 'samyuktakshara' || source === 'words'
    ? CHARACTER_SOURCES[source].groups
    : [];
}

export function getActiveCharacterGroups(source: CharacterSource, lesson: number) {
  const lessons = getLessonGroups(source);
  return lessons.length > 0 ? [lessons[lesson]] : CHARACTER_SOURCES[source].groups;
}
