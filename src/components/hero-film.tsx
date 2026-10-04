"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { External, Refresh } from "./icons";

// Version both URLs together so the previous week-cached film and poster
// cannot mask the newly rendered 60 fps assets.
const VIDEO_SRC = "/media/orkeflow-hero-1080p.mp4?v=20261004-hq";
const POSTER_SRC = "/media/orkeflow-hero-poster.jpg?v=20261004-hq";

type FilmState = "idle" | "loading" | "playing" | "paused" | "error";

/**
 * The brand film in its own 16:9 frame (prd.md §4.4).
 * - Nothing is drawn on the picture and there is no play/pause control.
 * - The film autoplays (muted, looping) as soon as it can; the optimised
 *   poster holds the frame until the first frame plays.
 * - Leaving the viewport or the tab pauses the film; coming back resumes it.
 */
export function HeroFilm() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const autoPaused = useRef(false);
  const started = useRef(false);
  const [state, setState] = useState<FilmState>("idle");
  const [revealed, setRevealed] = useState(false);

  async function start() {
    const video = videoRef.current;
    if (!video) return;
    started.current = true;
    autoPaused.current = false;
    setState("loading");
    try {
      await video.play();
    } catch (error) {
      // AbortError happens when a pause interrupts play(); not a failure.
      if (error instanceof DOMException && error.name === "AbortError") return;
      // The browser refused autoplay; the poster stays in the frame until the
      // visitor's first interaction, which browsers accept as permission.
      if (error instanceof DOMException && error.name === "NotAllowedError") {
        setState("idle");
        started.current = false;
        const retryOnGesture = () => void start();
        for (const type of ["pointerdown", "keydown", "touchstart", "scroll"]) {
          window.addEventListener(type, retryOnGesture, { once: true, passive: true });
        }
        return;
      }
      setState("error");
    }
  }

  function retry() {
    const video = videoRef.current;
    if (!video) return;
    video.load();
    void start();
  }

  useEffect(() => {
    const video = videoRef.current;
    const frame = frameRef.current;
    if (!video || !frame) return;

    const pauseForContext = () => {
      if (!video.paused) {
        autoPaused.current = true;
        video.pause();
      }
    };
    const resumeForContext = () => {
      if (!started.current) {
        if (document.visibilityState === "visible") void start();
        return;
      }
      if (autoPaused.current) {
        autoPaused.current = false;
        void video.play().catch(() => undefined);
      }
    };

    const observer = new IntersectionObserver(
      ([entry]) => (entry.isIntersecting ? resumeForContext() : pauseForContext()),
      { threshold: 0.25 },
    );
    observer.observe(frame);

    const onVisibility = () =>
      document.visibilityState === "hidden" ? pauseForContext() : resumeForContext();
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      observer.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
      video.pause();
    };
  }, []);

  return (
    <figure className="m-0">
      <div
        ref={frameRef}
        className="relative aspect-video w-full overflow-hidden rounded-[8px] border border-rule bg-night"
      >
        <Image
          src={POSTER_SRC}
          alt=""
          fill
          loading="eager"
          fetchPriority="high"
          sizes="(min-width: 1024px) 66vw, 100vw"
          className="object-contain"
        />
        <video
          ref={videoRef}
          src={VIDEO_SRC}
          autoPlay
          muted
          loop
          playsInline
          preload="auto"
          width={1920}
          height={1080}
          aria-label="Orkeflow tanıtım filmi"
          aria-describedby="film-aciklama"
          className={`absolute inset-0 h-full w-full object-contain transition-opacity duration-500 ${
            revealed ? "opacity-100" : "opacity-0"
          }`}
          onPlaying={() => {
            setRevealed(true);
            setState("playing");
          }}
          onWaiting={() => setState((s) => (s === "playing" ? "loading" : s))}
          onPause={() => {
            if (!autoPaused.current) setState((s) => (s === "error" ? s : "paused"));
          }}
          onError={() => setState("error")}
        />
      </div>

      <figcaption className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 border-b border-rule pb-3">
        {state === "error" && (
          <div role="alert" className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <span className="text-[0.98rem] text-ink">Film yüklenemedi. Poster gösteriliyor.</span>
            <button type="button" className="btn btn-ghost btn-sm" onClick={retry}>
              <Refresh size={18} />
              Tekrar dene
            </button>
            <a
              href={VIDEO_SRC}
              target="_blank"
              rel="noopener"
              className="link-quiet inline-flex min-h-11 items-center gap-1.5 text-[0.98rem]"
            >
              Video dosyasını aç
              <External size={16} />
            </a>
          </div>
        )}
        <span className="t-label">Tanıtım filmi, 12 saniye, sessiz</span>
        <p id="film-aciklama" className="sr-only">
          Film, Orkeflow logosu ve “İş süreçleri, akıllı akışlara dönüşür.” mesajıyla açılır. Veri,
          işlemler ve talepler adlı üç akış ortadaki yapay zekâ ajanına bağlanır; ajan bunları analiz,
          aksiyon ve sonuç akışlarına dağıtır.
        </p>
      </figcaption>
    </figure>
  );
}
