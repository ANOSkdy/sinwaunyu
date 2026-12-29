"use client";

import { useEffect, useRef, useState } from "react";

type NetworkInfo = EventTarget & { saveData?: boolean };
const poster = "/videos/tatsuwa-hero-poster.webp";

export function HeroVideo() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const toggle = useRef<() => void>(() => {});
  const [control, setControl] = useState<"hidden" | "playing" | "paused">("hidden");

  useEffect(() => {
    const video = videoRef.current!;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const network = (navigator as Navigator & { connection?: NetworkInfo }).connection;
    // Lock the rendition for this mount, including after device rotation.
    const src = window.matchMedia("(max-width: 767px)").matches
      ? "/videos/tatsuwa-hero-sp.mp4"
      : "/videos/tatsuwa-hero.mp4";
    let inView = false;
    let pausedByUser = false;
    let failed = false;
    let generation = 0;

    function unload() {
      generation++;
      video.pause();
      if (video.hasAttribute("src")) {
        video.removeAttribute("src");
        video.load();
      }
    }

    function fail() {
      failed = true;
      unload();
      setControl("hidden");
    }

    function sync() {
      if (failed) return;
      if (motion.matches || network?.saveData) {
        unload();
        setControl("hidden");
        return;
      }
      if (!inView || document.hidden || pausedByUser) {
        generation++;
        video.pause();
        if (pausedByUser) setControl("paused");
        return;
      }
      if (!video.hasAttribute("src")) video.src = src;
      const attempt = ++generation;
      video.play().then(
        () => { if (attempt === generation) setControl("playing"); },
        () => { if (attempt === generation) fail(); },
      );
    }

    toggle.current = () => {
      pausedByUser = !pausedByUser;
      if (pausedByUser) setControl("paused");
      sync();
    };
    const observer = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      sync();
    });
    observer.observe(video);
    document.addEventListener("visibilitychange", sync);
    motion.addEventListener("change", sync);
    network?.addEventListener?.("change", sync);
    video.addEventListener("error", fail);

    return () => {
      observer.disconnect();
      document.removeEventListener("visibilitychange", sync);
      motion.removeEventListener("change", sync);
      network?.removeEventListener?.("change", sync);
      video.removeEventListener("error", fail);
      unload();
    };
  }, []);

  const paused = control === "paused";
  return (
    <>
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-cover bg-position-[68%_center] md:bg-center"
        style={{ backgroundImage: `url(${poster})` }}
      >
        <video
          ref={videoRef}
          className="h-full w-full object-cover"
          style={{ opacity: control === "hidden" ? 0 : 1 }}
          aria-hidden="true"
          preload="none"
          poster={poster}
          muted
          playsInline
          loop
        />
      </div>
      {control !== "hidden" && (
        <button
          type="button"
          aria-label={paused ? "背景動画を再生" : "背景動画を一時停止"}
          className="absolute right-4 bottom-4 z-20 grid size-11 place-items-center rounded-full border border-white/70 bg-black/50 text-white hover:bg-black/70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          onClick={() => toggle.current()}
        >
          <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5 fill-current">
            <path d={paused ? "M6 4v16l14-8z" : "M5 4h5v16H5zM14 4h5v16h-5z"} />
          </svg>
        </button>
      )}
    </>
  );
}
