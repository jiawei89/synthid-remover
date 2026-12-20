"use client";

import { useState } from "react";
import type { FormEvent } from "react";
import type { UiStrings } from "@/lib/ui-strings";

// The contact form every visitor can reach: three fields, a status line, and
// one POST to the site's own Worker, which stores the message and answers.
export default function ContactForm({ t, id }: { t: UiStrings; id: string }) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [note, setNote] = useState("");

  async function send(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    if (!name.trim() || !email.trim() || !message.trim()) {
      setSent(false);
      setNote(t.contactFillAll);
      return;
    }
    setBusy(true);
    setNote("");
    try {
      const res = await fetch("/api/_site/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: name.trim(), email: email.trim(), message: message.trim() }),
      });
      if (res.ok) {
        setSent(true);
        setNote(t.contactSent);
        setMessage("");
      } else if (res.status === 429) {
        setSent(false);
        setNote(t.contactRateLimited);
      } else {
        setSent(false);
        setNote(t.contactError);
      }
    } catch {
      setSent(false);
      setNote(t.contactError);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="sr-form" id={id} onSubmit={send} noValidate data-shipsite-contact>
      <div className="sr-form-field">
        <label className="sr-form-label" htmlFor={`${id}-name`}>{t.contactName}</label>
        <input
          className="sr-form-input"
          id={`${id}-name`}
          name="name"
          type="text"
          autoComplete="name"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
      </div>
      <div className="sr-form-field">
        <label className="sr-form-label" htmlFor={`${id}-email`}>{t.contactEmail}</label>
        <input
          className="sr-form-input"
          id={`${id}-email`}
          name="email"
          type="email"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
      </div>
      <div className="sr-form-field">
        <label className="sr-form-label" htmlFor={`${id}-message`}>{t.contactMessage}</label>
        <textarea
          className="sr-form-input sr-form-textarea"
          id={`${id}-message`}
          name="message"
          rows={6}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
        />
      </div>
      <div className="sr-form-actions">
        <button className="sr-btn" type="submit" aria-busy={busy} disabled={busy}>
          {busy ? t.contactSending : t.contactSend}
        </button>
        <p className={sent ? "sr-form-status sr-form-status-ok" : "sr-form-status"} data-shipsite-status role="status" aria-live="polite">
          {note}
        </p>
      </div>
    </form>
  );
}
