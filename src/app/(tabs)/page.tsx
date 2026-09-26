import raw from "../../../public/data/curriculum_arabe.json";
import quranRaw from "../../../public/data/quran/index.json";
import { parseCurriculum } from "@/features/curriculum/schema";
import { quranIndexSchema } from "@/features/quran/data";
import { HomeDashboard } from "@/features/progress/home-dashboard";

// Names and verse counts only, for the Quran goals summary.
const surahs = quranIndexSchema.parse(quranRaw).surahs.map(({ n, name, verses }) => ({ n, name, verses }));

export default function HomePage() {
  const curriculum = parseCurriculum(raw);
  return <HomeDashboard levels={curriculum.niveaux} surahs={surahs} />;
}
