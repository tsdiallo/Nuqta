"use client";

import { useState } from "react";
import { Copy, Mail } from "lucide-react";
import { buildFeedbackBody, buildFeedbackMailto, feedbackCategories, type FeedbackCategory } from "@/features/feedback/mailto";

type Props = {
  page?: string;
  version: string;
  copyText?: (text: string) => Promise<void>;
};

export function FeedbackComposer({ page = "/profil", version, copyText = (text) => navigator.clipboard.writeText(text) }: Props) {
  const [category, setCategory] = useState<FeedbackCategory>("Autre");
  const [message, setMessage] = useState("");
  const [replyTo, setReplyTo] = useState("");
  const [prepared, setPrepared] = useState<{ href: string; body: string } | null>(null);
  const [copyStatus, setCopyStatus] = useState<"copied" | "failed" | null>(null);
  const [messageError, setMessageError] = useState<string | null>(null);

  const input = { category, message, replyTo, page, version };

  return (
    <section className="mt-9 border-t border-line pt-7">
      <h2 className="font-serif text-xl font-bold">Donner mon avis</h2>
      <p className="mt-2 text-sm leading-6 text-muted">Votre retour peut nous aider à améliorer Nuqta. Nuqta ne stocke pas votre message : votre application de messagerie effectuera l’envoi.</p>
      <form className="mt-5 grid gap-4" onSubmit={(event) => {
        event.preventDefault();
        if (!message.trim()) {
          setPrepared(null);
          setMessageError("Saisissez un message avant de préparer l’e-mail.");
          return;
        }
        setMessageError(null);
        const body = buildFeedbackBody(input);
        setPrepared({ href: buildFeedbackMailto(input), body });
        setCopyStatus(null);
      }}>
        <label className="grid gap-2 text-sm font-semibold">Catégorie
          <select value={category} onChange={(event) => { setCategory(event.target.value as FeedbackCategory); setPrepared(null); }} className="min-h-12 rounded-xl border border-line bg-surface px-3 text-base font-normal">
            {feedbackCategories.map((item) => <option key={item}>{item}</option>)}
          </select>
        </label>
        <label className="grid gap-2 text-sm font-semibold">Message
          <textarea required aria-describedby={messageError ? "feedback-message-error" : undefined} maxLength={2000} rows={6} value={message} onChange={(event) => { setMessage(event.target.value); setPrepared(null); setMessageError(null); }} className="rounded-xl border border-line bg-surface p-3 text-base font-normal leading-6" />
        </label>
        {messageError && <p id="feedback-message-error" role="alert" className="text-sm font-semibold text-danger">{messageError}</p>}
        <label className="grid gap-2 text-sm font-semibold">Adresse de réponse <span className="font-normal text-muted">(facultative)</span>
          <input type="email" value={replyTo} onChange={(event) => { setReplyTo(event.target.value); setPrepared(null); }} className="min-h-12 rounded-xl border border-line bg-surface px-3 text-base font-normal" />
        </label>
        <button type="submit" className="min-h-14 rounded-2xl bg-primary font-semibold text-on-primary">Préparer l’e-mail</button>
      </form>
      {prepared && <div className="mt-5 rounded-2xl border border-line bg-surface p-4">
        <p className="text-sm leading-6 text-muted">Vérifiez le message dans votre application de messagerie, puis envoyez-le.</p>
        <p className="mt-3 rounded-xl bg-paper p-3 text-sm">{message.trim()}</p>
        <div className="mt-4 grid gap-3">
          <a href={prepared.href} className="flex min-h-13 items-center justify-center gap-2 rounded-xl bg-saffron px-4 font-semibold text-ink"><Mail size={19} />Ouvrir mon application e-mail</a>
          <button type="button" onClick={async () => {
            try {
              await copyText(prepared.body);
              setCopyStatus("copied");
            } catch {
              setCopyStatus("failed");
            }
          }} className="flex min-h-13 items-center justify-center gap-2 rounded-xl border border-line px-4 font-semibold"><Copy size={19} />Copier le message</button>
        </div>
        {copyStatus && <p role="status" className="mt-3 text-sm font-semibold">{copyStatus === "copied" ? "Message copié" : "Impossible de copier automatiquement. Sélectionnez le texte ci-dessous."}</p>}
        {copyStatus === "failed" && <textarea readOnly aria-label="Message à copier manuellement" value={prepared.body} rows={8} className="mt-3 w-full rounded-xl border border-line bg-paper p-3 text-sm" />}
      </div>}
    </section>
  );
}
