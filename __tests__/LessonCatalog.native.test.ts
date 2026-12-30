import { expect, it } from '@jest/globals';
import { createLessonCatalog } from '../lessonCatalog';
import { CHARACTER_LESSON_CATALOG, CHARACTER_SOURCES, getActiveCharacterGroups, getAdjacentTemplateId, getDefaultTemplateId, resolveTemplateSelection } from '../characterCatalog';

it('keeps one template identity across repeated lesson membership, moves and content revisions', () => {
  const original = { id: 'set:a', letter: 'a', artwork: 'original' };
  const revised = { ...original, letter: 'ā', artwork: 'revised' };
  const first = { id: 'set:first', title: 'First', templateIds: [original.id] };
  const second = { id: 'set:second', title: 'Second', templateIds: [original.id] };
  const repeated = createLessonCatalog([original], [first, second]);
  expect(repeated.getLessonTemplates(first.id)[0]).toBe(original);
  expect(repeated.getLessonTemplates(second.id)[0]).toBe(original);
  const moved = createLessonCatalog([revised], [second, { ...first, title: 'Renamed', templateIds: [] }]);
  expect(moved.getLesson(first.id)).toMatchObject({ id: first.id, title: 'Renamed' });
  expect(moved.getLessonTemplates(first.id)).toEqual([]);
  expect(moved.getLessonTemplates(second.id)[0]).toBe(revised);
  expect(moved.getTemplate(original.id)).toBe(revised);
  // Membership never enters the key that will be used by the progress migration.
  expect(moved.getTemplate(original.id)?.id).toBe(repeated.getTemplate(original.id)?.id);
});

it('rejects ambiguous identities and broken membership without rejecting membership in another lesson', () => {
  const a = { id: 'a' };
  const lesson = { id: 'lesson', title: 'Lesson', templateIds: ['a'] };
  expect(() => createLessonCatalog([a, a], [lesson])).toThrow('Duplicate or empty template ID');
  expect(() => createLessonCatalog([a], [lesson, lesson])).toThrow('Duplicate or empty lesson ID');
  expect(() => createLessonCatalog([a], [{ ...lesson, templateIds: ['missing'] }])).toThrow('Unknown template');
  expect(() => createLessonCatalog([a], [{ ...lesson, templateIds: ['a', 'a'] }])).toThrow('Duplicate template');
  const catalog = createLessonCatalog([a], [lesson]);
  expect(catalog.getTemplate('missing')).toBeUndefined();
  expect(catalog.getLesson('missing')).toBeUndefined();
  expect(catalog.getLessonTemplates('missing')).toEqual([]);
});

it('preserves all existing lesson defaults, membership order and swipe wrapping through the numeric adapter', () => {
  for (const [source, definition] of Object.entries(CHARACTER_SOURCES)) {
    const sourceId = source as keyof typeof CHARACTER_SOURCES;
    for (const [index, group] of definition.groups.entries()) {
      expect(CHARACTER_LESSON_CATALOG.getLesson(group.id)?.templateIds).toEqual(group.characters.map(({ id }) => id));
      for (const template of group.characters) {
        expect(CHARACTER_LESSON_CATALOG.getTemplate(template.id)).toBe(template);
      }
      if (!definition.hasLessons) continue;
      expect(getActiveCharacterGroups(sourceId, group.id)).toEqual(getActiveCharacterGroups(sourceId, index));
      expect(getDefaultTemplateId(sourceId, group.id)).toBe(getDefaultTemplateId(sourceId, index));
      const first = group.characters[0].id;
      const last = group.characters.at(-1)!.id;
      expect(getAdjacentTemplateId(first, -1, group.id)).toBe(last);
      expect(getAdjacentTemplateId(last, 1, group.id)).toBe(first);
      expect(resolveTemplateSelection(first, group.id)).toMatchObject({ lesson: index, lessonId: group.id });
    }
  }
  expect(getDefaultTemplateId('words', 'unknown')).toBeUndefined();
  expect(getActiveCharacterGroups('words', -1)).toEqual([]);
  expect(resolveTemplateSelection('words:karma', 'words:group-1')).toBeUndefined();
  expect(getAdjacentTemplateId('words:karma', 1, 'words:group-1')).toBeUndefined();
  expect(resolveTemplateSelection('alphabet:a')?.lessonId).toBeUndefined();
});

it('preserves the known published lesson identities and defaults independently of titles', () => {
  expect(CHARACTER_SOURCES.words.groups.map(({ id }) => id)).toEqual([
    'words:group-1', 'words:group-2', 'words:group-3', 'words:group-4',
  ]);
  expect(getDefaultTemplateId('words', 'words:group-2')).toBe('words:dhana');
  expect(getDefaultTemplateId('samyuktakshara', 'samyuktakshara:common')).toBe('samyuktakshara:kṣa');
});

it('keeps non-lesson source navigation and empty selections compatible', () => {
  for (const source of ['alphabet', 'matras', 'virama'] as const) {
    const templates = CHARACTER_SOURCES[source].groups.flatMap(({ characters }) => characters);
    expect(getDefaultTemplateId(source)).toBe(templates[0].id);
    expect(getAdjacentTemplateId(templates[0].id, -1)).toBe(templates.at(-1)!.id);
    expect(getAdjacentTemplateId(templates.at(-1)!.id, 1)).toBe(templates[0].id);
    expect(getActiveCharacterGroups(source, 'unknown')).toEqual([]);
  }
  const empty = createLessonCatalog([], [{ id: 'empty', title: 'Empty', templateIds: [] }]);
  expect(empty.getLessonTemplates('empty')).toEqual([]);
  expect(empty.getTemplate('unknown')).toBeUndefined();
});
