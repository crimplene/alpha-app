import { FLASHCARD_CHARACTERS, type CharacterTemplate } from './characterCatalog';

export const chooseDifferentCharacter = <Character extends CharacterTemplate>(
  characters: readonly Character[],
  currentId?: string,
  random: () => number = Math.random,
) => {
  const options = characters.filter(({ id }) => id !== currentId);
  return options[Math.floor(random() * options.length)];
};

export const getFlashcardAnswerKey = (character: CharacterTemplate) => character.transliteration.normalize('NFC').trim();
export const getDistinctFlashcardAnswerCount = (characters: readonly CharacterTemplate[]) =>
  new Set(characters.map(getFlashcardAnswerKey).filter(Boolean)).size;

export const getNextFlashcardCharacter = (currentId?: string, random = Math.random, characters: readonly CharacterTemplate[] = FLASHCARD_CHARACTERS) =>
  chooseDifferentCharacter(characters, currentId, random);

export const getFlashcardOptions = (
  target: CharacterTemplate,
  random: () => number = Math.random,
  characters: readonly CharacterTemplate[] = FLASHCARD_CHARACTERS,
) => {
  if (!characters.some(({ id }) => id === target.id) || getDistinctFlashcardAnswerCount(characters) < 2) return [];
  const answerKeys = new Set([getFlashcardAnswerKey(target)]);
  const distractors = characters.filter((character) => {
    const answer = getFlashcardAnswerKey(character);
    if (!answer || character.letter === target.letter || answerKeys.has(answer)) return false;
    answerKeys.add(answer);
    return true;
  });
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

