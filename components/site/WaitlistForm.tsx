"use client";

import { useState } from "react";
import type { FormEvent } from "react";
import type { UiStrings } from "@/lib/ui-strings";

// The launch waitlist on the pricing page: an email, an unticked consent
// box, and one POST to the site's own Worker. Nothing is sold from here.
export default function WaitlistForm({ t, id }: { t: UiStrings; id: string }) {
  const [email, setEmail] = useState("");
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [note, setNote] = useState("");

  async function send(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    const value = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
      setDone(false);
      setNote(t.waitlistInvalid);
      return;
    }
    setBusy(true);
    setNote("");
    try {
      const res = await fetch("/api/waitlist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: value, consent: consent ? "yes" : "no", source: "pricing-page" }),
      });
      if (res.ok) {
        setDone(true);
        setNote(t.waitlistDone);
        setEmail("");
        setConsent(false);
      } else if (res.status === 429) {
        setDone(false);
        setNote(t.waitlistRateLimited);
      } else {
        setDone(false);
        setNote(t.waitlistError);
      }
    } catch {
      setDone(false);
      setNote(t.waitlistError);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="sr-form" id={id} onSubmit={send} noValidate>
      <div className="sr-form-field">
        <label className="sr-form-label" htmlFor={`${id}-email`}>{t.waitlistEmailLabel}</label>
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
      <div className="sr-form-check">
        <input
          className="sr-form-checkbox"
          id={`${id}-consent`}
          name="consent"
          type="checkbox"
          checked={consent}
          onChange={(e) => setConsent(e.target.checked)}
        />
        <label className="sr-form-checklabel" htmlFor={`${id}-consent`}>
          {t.waitlistConsent}
        </label>
      </div>
      <div className="sr-form-actions">
        <button className="sr-btn" type="submit" aria-busy={busy} disabled={busy}>
          {busy ? t.waitlistWorking : t.waitlistJoin}
        </button>
        <p className={done ? "sr-form-status sr-form-status-ok" : "sr-form-status"} role="status" aria-live="polite">
          {note}
        </p>
      </div>
    </form>
  );
}
