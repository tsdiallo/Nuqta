import type { Lesson } from "./schema";

export type LessonSlide = {
  id: string;
  kind: "letter" | "concept";
  title: string;
  body: string;
  arabic?: string;
  example?: string;
  exampleMeaning?: string;
  forms?: Record<string, string>;
  audio?: string;
};

function conceptSlides(lesson: Lesson): LessonSlide[] {
  const seen = new Set<string>();
  const slides: LessonSlide[] = [];
  for (const exercise of lesson.exercices) {
    const answer = typeof exercise.reponse === "string" ? exercise.reponse : undefined;
    const body = exercise.explication?.trim() || exercise.consigne.trim() || (answer ? `À retenir : ${answer}.` : "Observez cet exemple avant de vous entraîner.");
    const key = body.toLocaleLowerCase("fr");
    if (seen.has(key)) continue;
    seen.add(key);
    const arabic = exercise.arabe || (answer && /\p{Script=Arabic}/u.test(answer) ? answer : undefined);
    const example = [arabic, exercise.francais, answer && answer !== arabic ? answer : undefined].filter(Boolean).join(" · ") || undefined;
    slides.push({ id: `concept-${exercise.id}`, kind: "concept", title: slides.length === 0 ? "La notion essentielle" : "Un exemple à retenir", body, arabic, example });
  }
  return slides.slice(0, 8);
}

export function buildLessonSlides(lesson: Lesson): LessonSlide[] {
  if (lesson.lettres.length > 0) {
    return lesson.lettres.map((letter) => {
      const example = letter.exemples[0];
      return {
        id: `letter-${letter.id}`,
        kind: "letter" as const,
        title: letter.nom,
        body: `Translittération : ${letter.translitteration}. Prononciation : ${letter.prononciation}. ${letter.attachable ? "Cette lettre s’attache aux lettres voisines." : "Cette lettre ne s’attache pas à la lettre suivante."}`,
        arabic: letter.lettre,
        example: example ? `${example.ar} · ${example.fr}` : undefined,
        exampleMeaning: example?.sens,
        forms: letter.formes,
        audio: letter.audio,
      };
    });
  }
  return conceptSlides(lesson);
}
