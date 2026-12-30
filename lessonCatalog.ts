/** Lessons own ordered membership; templates own content and stable identity. */
export type Lesson = {
  readonly id: string;
  readonly title: string;
  readonly templateIds: readonly string[];
};

export function createLessonCatalog<Template extends { id: string }>(
  templates: readonly Template[],
  lessons: readonly Lesson[],
) {
  const byId = new Map<string, Template>();
  for (const template of templates) {
    if (!template.id || byId.has(template.id)) throw new Error(`Duplicate or empty template ID: ${template.id}`);
    byId.set(template.id, template);
  }
  const byLessonId = new Map<string, Lesson>();
  for (const lesson of lessons) {
    if (!lesson.id || byLessonId.has(lesson.id)) throw new Error(`Duplicate or empty lesson ID: ${lesson.id}`);
    const members = new Set<string>();
    for (const id of lesson.templateIds) {
      if (!byId.has(id)) throw new Error(`Unknown template ${id} in lesson ${lesson.id}`);
      if (members.has(id)) throw new Error(`Duplicate template ${id} in lesson ${lesson.id}`);
      members.add(id);
    }
    byLessonId.set(lesson.id, Object.freeze({ ...lesson, templateIds: Object.freeze([...lesson.templateIds]) }));
  }
  return {
    getTemplate: (id: string) => byId.get(id),
    getLesson: (id: string) => byLessonId.get(id),
    getLessonTemplates: (id: string): Template[] =>
      byLessonId.get(id)?.templateIds.map((templateId) => byId.get(templateId)!) ?? [],
  };
}
