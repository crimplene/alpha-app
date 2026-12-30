import { ALPHABET_CHARACTERS } from '../characterCatalog';
import { DEFAULT_RECOGNITION_SCOPE, defaultRecognitionKey } from '../recognitionIdentity';

/** Test-fixture convenience for named current Alphabet forms; never used to import learner data. */
export function alphabetIdentity(letter: string) {
  const template = ALPHABET_CHARACTERS.find((candidate) => candidate.letter === letter);
  if (!template) throw new Error(`Unknown Alphabet fixture: ${letter}`);
  return { ...DEFAULT_RECOGNITION_SCOPE, templateId: template.id };
}
export function alphabetStats<T>(byLetter: Record<string, T>): Record<string, T> {
  return Object.fromEntries(Object.entries(byLetter).map(([letter, stats]) =>
    [defaultRecognitionKey({ id: alphabetIdentity(letter).templateId }), stats]));
}
export const alphabetKey = (letter: string) => defaultRecognitionKey({ id: alphabetIdentity(letter).templateId });
