"use client";

import { useState } from "react";

export function LandingLeadForm() {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [waUrl, setWaUrl] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const formattedMsg = encodeURIComponent(
      `Yeni Danışmanlık Talebi\n` +
        `Ad: ${name}\n` +
        `Telefon: ${phone}\n` +
        (email ? `E-posta: ${email}\n` : "") +
        (message ? `Mesaj: ${message}` : "")
    );
    const link = `https://wa.me/90XXXXXXXXXX?text=${formattedMsg}`;
    setWaUrl(link);
    setSubmitted(true);

    // Optionally submit to internal API
    try {
      await fetch("/api/lead", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          email: email || `${phone}@placeholder.test`,
          need: `Telefon: ${phone}\nMesaj: ${message}`,
          source: "/landing",
          submissionId: crypto.randomUUID(),
        }),
      });
    } catch {
      // Offline or error safe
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
          En geç 48 saat içinde sizinle iletişime geçeceğiz. Dilerseniz hemen WhatsApp üzerinden de yazabilirsiniz:
        </p>
        <a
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
        </a>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <input
          type="text"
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
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="E-posta Adresiniz (İsteğe bağlı)"
          className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-3.5 text-sm text-white placeholder:text-white/30 focus:border-[#E6531D] focus:outline-hidden transition-colors"
        />
      </div>
      <div>
        <textarea
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Projenizi veya otomatikleştirmek istediğiniz işi kısaca anlatın..."
          rows={3}
          className="w-full resize-none rounded-xl border border-white/10 bg-white/5 px-4 py-3.5 text-sm text-white placeholder:text-white/30 focus:border-[#E6531D] focus:outline-hidden transition-colors"
        />
      </div>
      <button
        type="submit"
        className="w-full rounded-xl bg-[#E6531D] py-4 font-semibold text-sm text-white shadow-lg transition-transform hover:scale-[1.02]"
      >
        Ücretsiz Danışmanlık Al →
      </button>
      <p className="mt-3 text-center font-medium text-xs text-white/30">
        Bilgileriniz güvende. Spam yapmıyoruz.
      </p>
    </form>
  );
}

