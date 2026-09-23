import { buildCurriculumIndex, type CurriculumIndex } from "./indexer";
import { parseCurriculum, type Curriculum } from "./schema";

export type CurriculumLoadResult =
  | { ok: true; curriculum: Curriculum; index: CurriculumIndex }
  | { ok: false; issues: string[] };

export async function loadCurriculum(fetcher: typeof fetch = fetch): Promise<CurriculumLoadResult> {
  try {
    const response = await fetcher("/data/curriculum_arabe.json");
    if (!response.ok) return { ok: false, issues: [`Chargement impossible (${response.status}).`] };
    const curriculum = parseCurriculum(await response.json());
    return { ok: true, curriculum, index: buildCurriculumIndex(curriculum) };
  } catch (error) {
    return { ok: false, issues: [error instanceof Error ? error.message : "Curriculum invalide."] };
  }
}
