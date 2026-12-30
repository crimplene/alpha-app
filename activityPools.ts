import { getDistinctFlashcardAnswerCount } from './characterQuestions';
import { CHARACTER_SOURCES, getActiveCharacterGroups, type CharacterSource, type CharacterTemplate } from './characterCatalog';
import { type LearningSetId } from './writingSystems';

export type Activity = 'practice' | 'quiz' | 'flashcards';
export type ActivityItem = {
  template: CharacterTemplate;
  reviewedFor: readonly Activity[];
};
export type ContentSelection = {
  learningSetId: LearningSetId;
  source: CharacterSource;
  lessonId?: string;
};

const key = (text: string) => text.normalize('NFC').trim();
const hasGuide = ({ artwork }: CharacterTemplate) => artwork.kind === 'vector'
  ? Boolean(artwork.outline.path.trim()) && Number.isFinite(artwork.outline.aspectRatio) && artwork.outline.aspectRatio > 0
  : Boolean(artwork.text.trim()) && artwork.widthScale > 0 && artwork.heightScale > 0;

/** All colliding forms need reviewed disambiguation; none is chosen arbitrarily. */
function unambiguous(templates: CharacterTemplate[], fields: readonly ('letter' | 'transliteration')[]) {
  return templates.filter((template) => fields.every((field) =>
    templates.filter((other) => key(other[field]) === key(template[field])).length === 1));
}

function buildPools(items: readonly { template: CharacterTemplate; eligibleFor: readonly Activity[] }[]) {
  const distinct = items.filter(({ template }, index) => items.findIndex((item) => item.template.id === template.id) === index);
  const eligible = (activity: Activity) => distinct
    .filter(({ template, eligibleFor }) => eligibleFor.includes(activity) && hasGuide(template))
    .map(({ template }) => template);
  const practice = eligible('practice');
  const prompted = (activity: Activity) => eligible(activity).filter((template) => key(template.letter) && key(template.transliteration));
  return {
    practice,
    quiz: unambiguous(prompted('quiz'), ['transliteration']),
    flashcards: unambiguous(prompted('flashcards'), ['letter']),
  };
}

export function createActivityPools(items: readonly ActivityItem[]) {
  return buildPools(items.map(({ template, reviewedFor }) => ({ template, eligibleFor: reviewedFor })));
}

/** Publication policy for reviewed lessons; runtime subsets may be smaller. */
export function validateLessonPublication(items: readonly ActivityItem[], advertised: readonly Activity[]) {
  const pools = createActivityPools(items);
  return advertised.filter((activity) => pools[activity].length < 3 || activity === 'flashcards' && getDistinctFlashcardAnswerCount(pools.flashcards) < 3)
    .map((activity) => `${activity} requires at least three distinct reviewed eligible items.`);
}

// Existing activity support is grandfathered, not a new linguistic content review.
// Other sources remain tracing-only until their prompts/recognition content are reviewed.
const existingSupport: Record<CharacterSource, readonly Activity[]> = {
  alphabet: ['practice', 'quiz', 'flashcards'],
  matras: ['practice'], virama: ['practice'], samyuktakshara: ['practice'], words: ['practice'],
};
export const DEFAULT_CONTENT_SELECTION: ContentSelection = {
  learningSetId: 'sanskrit-devanagari', source: 'alphabet',
};

export function getSelectedActivityPools(selection: ContentSelection) {
  const source = CHARACTER_SOURCES[selection.source];
  if (source.learningSetId !== selection.learningSetId || (source.hasLessons && !selection.lessonId)) {
    return createActivityPools([]);
  }
  const templates = getActiveCharacterGroups(selection.source, selection.lessonId ?? 0).flatMap(({ characters }) => characters);
  return buildPools(templates.map((template) => ({ template, eligibleFor: existingSupport[selection.source] })));
}
