import { ArabicText } from "@/components/arabic/arabic-text";

export function MasterySummary({ mastery, weakIds }: { mastery: number; weakIds: string[] }) {
  const percent = Math.round(mastery * 100);
  return <section className="mt-7 rounded-[1.5rem] border border-line bg-surface p-5"><div className="flex items-center gap-5"><div className="grid size-20 shrink-0 place-items-center rounded-full border-[7px] border-mastery/70 font-serif text-lg font-bold">{percent}%</div><div><h2 className="font-serif text-xl font-bold">Maîtrise globale</h2><p className="mt-1 text-sm leading-5 text-muted">Une vue calme de ce qui est vraiment acquis.</p></div></div>{weakIds.length > 0 ? <div className="mt-5 border-t border-line pt-4"><p className="text-sm font-semibold">À renforcer</p><div className="mt-3 flex flex-wrap gap-2">{weakIds.slice(0, 6).map((id) => <ArabicText as="span" key={id} className="rounded-xl bg-paper px-3 py-2 text-sm">{id.replace(/^lettre_/, "")}</ArabicText>)}</div></div> : <p className="mt-5 border-t border-line pt-4 text-sm text-muted">Commencez une leçon pour faire apparaître votre maîtrise.</p>}</section>;
}
