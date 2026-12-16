import { FLASHCARD_CHARACTERS, type CharacterTemplate } from './characterCatalog';

export const chooseDifferentCharacter = <Character extends CharacterTemplate>(
  characters: readonly Character[],
  currentId?: string,
  random: () => number = Math.random,
) => {
  const options = characters.filter(({ id }) => id !== currentId);
  return options[Math.floor(random() * options.length)];
};

export const getNextFlashcardCharacter = (currentId?: string, random = Math.random) =>
  chooseDifferentCharacter(FLASHCARD_CHARACTERS, currentId, random);

export const getFlashcardOptions = (
  target: CharacterTemplate,
  random: () => number = Math.random,
) => {
  const distractors = FLASHCARD_CHARACTERS.filter(
    ({ letter }) => letter !== target.letter,
  );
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

