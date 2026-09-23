import raw from "../../../public/data/curriculum_arabe.json";
import { parseCurriculum } from "@/features/curriculum/schema";
import { HomeDashboard } from "@/features/progress/home-dashboard";

export default function HomePage() {
  const curriculum = parseCurriculum(raw);
  return <HomeDashboard levels={curriculum.niveaux} />;
}
