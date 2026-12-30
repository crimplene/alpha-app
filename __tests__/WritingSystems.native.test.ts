import { expect, it } from '@jest/globals';
import { CHARACTER_SOURCES, getActiveCharacterGroups, resolveTemplateSelection } from '../characterCatalog';
import { LANGUAGES, LEARNING_SETS, SCRIPTS } from '../writingSystems';

it('resolves every existing template to its language and script without changing its identity', () => {
  const ids = new Set<string>();
  for (const source of Object.values(CHARACTER_SOURCES)) {
    for (const group of source.groups) {
      for (const template of group.characters) {
        expect(ids.has(template.id)).toBe(false);
        ids.add(template.id);
        const selection = resolveTemplateSelection(template.id)!;
        expect(selection.template).toBe(template);
        expect(getActiveCharacterGroups(selection.source, selection.lesson)
          .some(({ characters }) => characters.some(({ id }) => id === template.id))).toBe(true);
        const set = LEARNING_SETS[selection.learningSetId];
        expect(LANGUAGES[set.languageId].name).toBe('Sanskrit');
        expect(SCRIPTS[set.scriptId].name).toBe('Devanāgarī');
      }
    }
  }
  expect(resolveTemplateSelection('hiragana:a')).toBeUndefined();
  expect(resolveTemplateSelection('unknown')).toBeUndefined();
});

it('preserves existing template IDs and selection coordinates at the metadata migration seam', () => {
  expect(resolveTemplateSelection('alphabet:a')).toMatchObject({
    source: 'alphabet', lesson: 0, learningSetId: 'sanskrit-devanagari',
    template: { id: 'alphabet:a', letter: 'अ' },
  });
  expect(resolveTemplateSelection('words:karma')).toMatchObject({
    source: 'words', lesson: 1, learningSetId: 'sanskrit-devanagari',
    template: { id: 'words:karma', letter: 'कर्म' },
  });
});
