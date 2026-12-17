import { expect, it, jest } from '@jest/globals';
import { ALPHABET_CHARACTERS, CHARACTER_SOURCES, getActiveCharacterGroups, getCharacterTemplate, getLessonGroups, resolveTemplateSelection } from '../characterCatalog';
import { getNextQuizCharacter } from '../WritingQuiz';
it.each(['alphabet', 'virama'] as const)('supplies a vector guide for every %s template', (source) => {
    const templates = getActiveCharacterGroups(source, 0)
        .flatMap(({ characters }) => characters);
    expect(templates.length).toBeGreaterThan(0);
    for (const { artwork } of templates) {
        expect(artwork).toMatchObject({
            kind: 'vector',
            outline: { path: expect.stringMatching(/^M/) },
        });
        expect(artwork.kind === 'vector' && artwork.outline.aspectRatio).toBeGreaterThan(0);
    }
});
it('assigns a unique template ID across every character set and lesson', () => {
    const templates = Object.values(CHARACTER_SOURCES).flatMap(({ groups }) => groups.flatMap(({ characters }) => characters));
    const ids = templates.map(({ id }) => id);
    expect(ids.every(Boolean)).toBe(true);
    expect(new Set(ids).size).toBe(templates.length);
});
it('finds the same template after changing its display text, outline, and lesson', () => {
    const [firstLesson, secondLesson] = getLessonGroups('samyuktakshara');
    const [original, ...remaining] = firstLesson.characters;
    const revised = {
        ...original,
        letter: 'क्ष्',
        artwork: { kind: 'vector' as const, outline: { aspectRatio: 1, path: 'M0 0 L10 10' } },
    };
    const first = jest.replaceProperty(firstLesson, 'characters', remaining);
    const second = jest.replaceProperty(secondLesson, 'characters', [...secondLesson.characters, revised]);
    try {
        expect(getCharacterTemplate(original.id)).toMatchObject({
            letter: 'क्ष्',
            artwork: { kind: 'vector' as const, outline: { aspectRatio: 1, path: 'M0 0 L10 10' } },
        });
        expect(resolveTemplateSelection(original.id)).toMatchObject({ source: 'samyuktakshara', lesson: 1 });
    }
    finally {
        second.restore();
        first.restore();
    }
});
it('chooses alphabet characters without immediately repeating the previous prompt', () => {
    const first = getNextQuizCharacter(undefined, () => 0);
    const next = getNextQuizCharacter(first.id, () => 0);
    expect(first).toMatchObject({ letter: 'अ', transliteration: 'a' });
    expect(next.letter).not.toBe(first.letter);
    expect(next.transliteration).toBeTruthy();
});
it('provides a fixed vector guide for every quiz character', () => {
    const templateCount = ALPHABET_CHARACTERS.length;
    for (let index = 0; index < templateCount; index += 1) {
        const character = getNextQuizCharacter(undefined, () => (index + 0.1) / templateCount);
        const template = character.artwork.outline;
        expect(template.path.startsWith('M')).toBe(true);
        expect(template.aspectRatio).toBeGreaterThan(0);
    }
});
