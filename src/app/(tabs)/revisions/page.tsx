import { ReviewQueue } from "@/features/srs/review-queue";
import { PageIntro } from "@/components/ui/page-intro";

export default function ReviewsPage() {
  return (
    <div>
      <PageIntro
        eyebrow="Consolider"
        title="Révisions"
        description="Vos erreurs et les versets que vous voulez retenir reviennent ici, juste avant que vous ne les oubliiez."
        illustration="reviews"
        steps={[
          { title: "Lisez la carte", text: "Essayez de vous souvenir de la réponse avant de la retourner." },
          { title: "Soyez honnête", text: "« À revoir » la ramène vite ; « Facile » l’espace de plusieurs jours." },
          { title: "Revenez quand une carte est prête", text: "L’accueil vous indique la prochaine révision." },
        ]}
      />
      <ReviewQueue />
    </div>
  );
}
