/** Identity excludes lesson membership, editable glyphs and prompt aliases. */
export type RecognitionIdentity = {
  languageId: string;
  learningSetId: string;
  templateId: string;
};

export function recognitionProgressKey(identity: RecognitionIdentity) {
  const parts = [identity.languageId, identity.learningSetId, identity.templateId];
  if (parts.some((part) => typeof part !== 'string' || !part.trim())) {
    throw new Error('Recognition identity requires language, learning set and template IDs.');
  }
  return JSON.stringify(['recognition', ...parts]);
}

export type RecognitionScope = Omit<RecognitionIdentity, 'templateId'>;

export const DEFAULT_RECOGNITION_SCOPE: RecognitionScope = {
  languageId: 'sanskrit', learningSetId: 'sanskrit-devanagari',
};

export const defaultRecognitionKey = (template: { id: string }) =>
  recognitionProgressKey({ ...DEFAULT_RECOGNITION_SCOPE, templateId: template.id });
