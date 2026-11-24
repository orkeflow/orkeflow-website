"use client";

import Link from "next/link";
import { useRef, useState, useSyncExternalStore } from "react";
import { LIMITS, validateLead } from "@/lib/lead/schema";

const fieldClass =
  "w-full rounded-xl border border-white/10 bg-white/5 px-4 py-3.5 text-sm text-white placeholder:text-white/30 focus:border-[#E6531D] focus:outline-hidden transition-colors";

type ServiceOption = { value: string; label: string };

// CTAs on service pages link here as /?hizmet=<slug>#iletisim; the form opens with that service selected.
const subscribeToUrl = (onChange: () => void) => {
  window.addEventListener("popstate", onChange);
  return () => window.removeEventListener("popstate", onChange);
};
const hizmetFromUrl = () => new URLSearchParams(window.location.search).get("hizmet") ?? "";

/** `options` comes from the server page (serviceOptions) so the service catalogue stays out of the client bundle. */
export function LandingLeadForm({ options }: { options: ServiceOption[] }) {
  const isOption = (value: string) => options.some((o) => o.value === value);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [picked, setPicked] = useState<string | null>(null);
  const requested = useSyncExternalStore(subscribeToUrl, hizmetFromUrl, () => "");
  const service = picked ?? (options.some((o) => o.value === requested) ? requested : "");
  const setService = setPicked;
  const [kvkk, setKvkk] = useState(false);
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
    const errors = validateLead({ name, email, site: "", need: "" });
    if (Object.keys(errors).length) { setFailure(Object.values(errors)[0] ?? "Bilgileri kontrol edin."); return; }
    if (!isOption(service)) { setFailure("İlgilendiğiniz hizmeti seçin."); return; }
    if (!kvkk) { setFailure("Devam etmek için KVKK aydınlatma metnini onaylayın."); return; }
    const serviceLabel = options.find((o) => o.value === service)?.label ?? service;
    busy.current = true;
    setPending(true);
    setFailure("");
    if (!submissionId.current) submissionId.current = crypto.randomUUID();

    const formattedMsg = encodeURIComponent(
      `Yeni Danışmanlık Talebi\n` +
        `Ad: ${name}\n` +
        `Telefon: ${phone}\n` +
        (email ? `E-posta: ${email}\n` : "") +
        `Hizmet: ${serviceLabel}`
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
          need: "",
          service,
          kvkk,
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
          className={fieldClass}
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
          className={fieldClass}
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
          className={fieldClass}
        />
      </div>
      <div>
        <label htmlFor="lead-service" className="mb-2 block text-xs font-medium text-white/60">
          İlgilendiğiniz hizmet
        </label>
        <select
          id="lead-service"
          required
          value={service}
          onChange={(e) => setService(e.target.value)}
          className={`${fieldClass.replace("text-white ", service ? "text-white " : "text-white/40 ")} cursor-pointer appearance-none bg-[length:14px] bg-[right_1rem_center] bg-no-repeat pr-10 [color-scheme:dark]`}
          style={{ backgroundImage: "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%23ffffff99' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E\")" }}
        >
          <option value="" disabled className="bg-[#111111] text-white/40">
            Bir hizmet seçin
          </option>
          {options.map((o) => (
            <option key={o.value} value={o.value} className="bg-[#111111] text-white">
              {o.label}
            </option>
          ))}
        </select>
      </div>
      <label className="flex min-h-11 cursor-pointer items-start gap-3 py-1 text-xs leading-relaxed text-white/60">
        <input
          type="checkbox"
          required
          checked={kvkk}
          onChange={(e) => setKvkk(e.target.checked)}
          className="mt-0.5 size-4 shrink-0 cursor-pointer accent-[#E6531D]"
        />
        <span>
          <Link href="/gizlilik#kvkk" target="_blank" className="text-white underline decoration-[#E6531D] underline-offset-2">
            KVKK Aydınlatma Metni
          </Link>
          &apos;ni okudum; bu talep için benimle iletişime geçilmesini kabul ediyorum.
        </span>
      </label>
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

