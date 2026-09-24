export const FEEDBACK_EMAIL = "diallo.tsadou08@gmail.com";

export const feedbackCategories = ["Contenu", "Exercice", "Audio", "Tracé", "Problème technique", "Autre"] as const;
export type FeedbackCategory = (typeof feedbackCategories)[number];

export type FeedbackInput = {
  category: FeedbackCategory;
  message: string;
  replyTo?: string;
  page: string;
  version: string;
};

export function buildFeedbackBody(input: FeedbackInput): string {
  return [
    `Catégorie : ${input.category}`,
    `Message :\n${input.message.trim()}`,
    input.replyTo?.trim() ? `Réponse : ${input.replyTo.trim()}` : null,
    `Page : ${input.page}`,
    `Version : ${input.version}`,
  ].filter((line): line is string => Boolean(line)).join("\n\n");
}

export function buildFeedbackMailto(input: FeedbackInput): string {
  const query = new URLSearchParams({ subject: `[Nuqta] ${input.category}`, body: buildFeedbackBody(input) });
  return `mailto:${FEEDBACK_EMAIL}?${query.toString()}`;
}
