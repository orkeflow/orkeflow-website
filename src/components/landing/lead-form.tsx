"use client";

import { useRef, useState } from "react";
import { LIMITS, validateLead } from "@/lib/lead/schema";

export function LandingLeadForm() {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [waUrl, setWaUrl] = useState("");
  const [pending, setPending] = useState(false);
  const [failure, setFailure] = useState("");
  const startedAt = useRef(0);
  const submissionId = useRef("");
  const busy = useRef(false);
  const honeypot = useRef<HTMLInputElement>(null);
  const touch = () => { if (!startedAt.current) startedAt.current = Date.now(); };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy.current) return;
    const errors = validateLead({ name, email, site: "", need: message });
    if (Object.keys(errors).length) { setFailure(Object.values(errors)[0] ?? "Bilgileri kontrol edin."); return; }
    busy.current = true;
    setPending(true);
    setFailure("");
    if (!submissionId.current) submissionId.current = crypto.randomUUID();

    const formattedMsg = encodeURIComponent(
      `Yeni Danışmanlık Talebi\n` +
        `Ad: ${name}\n` +
        `Telefon: ${phone}\n` +
        (email ? `E-posta: ${email}\n` : "") +
        (message ? `Mesaj: ${message}` : "")
    );
    const number = process.env.NEXT_PUBLIC_CONTACT_WHATSAPP?.replace(/\D/g, "") ?? "";
    const link = /^\d{10,15}$/.test(number) ? `https://wa.me/${number}?text=${formattedMsg}` : "";

    // Optionally submit to internal API
    try {
      const response = await fetch("/api/lead", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          email,
          phone,
          site: "",
          need: message,
          source: "/landing",
          submissionId: submissionId.current,
          startedAt: startedAt.current,
          website: honeypot.current?.value ?? "",
        }),
      });
      const result = await response.json().catch(() => null);
      if (!response.ok || !result?.ok || !result?.requestId) {
        setFailure(result?.message || "Talebiniz kaydedilemedi. Bilgilerinizi koruduk; tekrar deneyin.");
        return;
      }
      setWaUrl(link);
      setSubmitted(true);
    } catch {
      setFailure("Bağlantı kurulamadı. Bilgilerinizi koruduk; tekrar deneyin.");
    } finally {
      busy.current = false;
      setPending(false);
    }
  };

  if (submitted) {
    return (
      <div className="flex flex-col items-center justify-center py-8 text-center">
        <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-emerald-500/20 text-emerald-400">
          <svg
            className="h-7 w-7"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={2}
          >
            <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
          </svg>
        </div>
        <h3 className="mb-2 font-semibold text-xl text-white">Talebiniz Alındı!</h3>
        <p className="mb-6 max-w-sm text-sm text-white/60">
          Talebiniz kaydedildi. Sizinle e-posta adresiniz üzerinden iletişime geçeceğiz.
        </p>
        {waUrl && <a
          href={waUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 rounded-xl bg-[#25D366] px-6 py-3.5 font-semibold text-sm text-white shadow-lg transition-transform hover:scale-105"
        >
          <span>WhatsApp ile Hemen Yazın</span>
          <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M14 5l7 7m0 0l-7 7m7-7H3"
            />
          </svg>
        </a>}
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} onFocusCapture={touch} onChangeCapture={() => { touch(); submissionId.current = ""; }} className="space-y-4" aria-busy={pending}>
      <div hidden aria-hidden="true"><input ref={honeypot} name="website" tabIndex={-1} autoComplete="off" /></div>
      {failure && <p role="alert" className="text-sm text-orange-200">{failure}</p>}
      <div>
        <input
          type="text"
          aria-label="Adınız Soyadınız"
          autoComplete="name"
          maxLength={LIMITS.name}
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Adınız Soyadınız"
          required
          className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-3.5 text-sm text-white placeholder:text-white/30 focus:border-[#E6531D] focus:outline-hidden transition-colors"
        />
      </div>
      <div>
        <input
          type="tel"
          aria-label="Telefon Numaranız"
          autoComplete="tel"
          maxLength={32}
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          placeholder="Telefon Numaranız"
          required
          className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-3.5 text-sm text-white placeholder:text-white/30 focus:border-[#E6531D] focus:outline-hidden transition-colors"
        />
      </div>
      <div>
        <input
          type="email"
          aria-label="E-posta Adresiniz"
          autoComplete="email"
          required
          maxLength={LIMITS.email}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="E-posta Adresiniz"
          className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-3.5 text-sm text-white placeholder:text-white/30 focus:border-[#E6531D] focus:outline-hidden transition-colors"
        />
      </div>
      <div>
        <textarea
          aria-label="Projeniz veya ihtiyacınız"
          required
          minLength={LIMITS.needMin}
          maxLength={LIMITS.need}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Projenizi veya otomatikleştirmek istediğiniz işi kısaca anlatın..."
          rows={3}
          className="w-full resize-none rounded-xl border border-white/10 bg-white/5 px-4 py-3.5 text-sm text-white placeholder:text-white/30 focus:border-[#E6531D] focus:outline-hidden transition-colors"
        />
      </div>
      <button
        type="submit"
        disabled={pending}
        className="w-full rounded-xl bg-[#E6531D] py-4 font-semibold text-sm text-white shadow-lg transition-transform hover:scale-[1.02]"
      >
        {pending ? "Talebiniz kaydediliyor…" : "Ücretsiz Danışmanlık Al →"}
      </button>
      <p className="mt-3 text-center font-medium text-xs text-white/30">
        Bilgileriniz güvende. Spam yapmıyoruz.
      </p>
    </form>
  );
}

