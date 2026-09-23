import { ReviewQueue } from "@/features/srs/review-queue";

export default function ReviewsPage() {
  return <div><p className="text-xs font-semibold uppercase tracking-[0.12em] text-saffron">Consolider</p><h1 className="mt-2 font-serif text-3xl font-bold">Révisions</h1><ReviewQueue /></div>;
}
