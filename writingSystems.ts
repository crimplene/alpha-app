/** Content identity is independent of display text, lesson membership and app layout. */
export const LANGUAGES = {
  sanskrit: { name: 'Sanskrit' },
} as const;

export const SCRIPTS = {
  devanagari: { name: 'Devanāgarī', textDirection: 'ltr' },
} as const;

// Register delivered content only. Future Kana sets need separately reviewed catalogs.
export const LEARNING_SETS = {
  'sanskrit-devanagari': {
    name: 'Sanskrit · Devanāgarī',
    languageId: 'sanskrit',
    scriptId: 'devanagari',
    iconText: 'अ',
  },
} as const satisfies Record<string, {
  name: string;
  languageId: keyof typeof LANGUAGES;
  scriptId: keyof typeof SCRIPTS;
  iconText: string;
}>;

export type LearningSetId = keyof typeof LEARNING_SETS;
