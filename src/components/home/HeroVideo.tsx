"use client";

import { useEffect, useRef, useState } from "react";

type NetworkInfo = EventTarget & { saveData?: boolean };
const poster = "/videos/tatsuwa-hero-poster.webp";

export function HeroVideo() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [showVideo, setShowVideo] = useState(false);

  useEffect(() => {
    const video = videoRef.current!;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const network = (navigator as Navigator & { connection?: NetworkInfo }).connection;
    // Lock the rendition for this mount, including after device rotation.
    const src = window.matchMedia("(max-width: 767px)").matches
      ? "/videos/tatsuwa-hero-sp.mp4"
      : "/videos/tatsuwa-hero.mp4";
    let inView = false;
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
      setShowVideo(false);
    }

    function sync() {
      if (failed) return;
      if (motion.matches || network?.saveData) {
        unload();
        setShowVideo(false);
        return;
      }
      if (!inView || document.hidden) {
        generation++;
        video.pause();
        return;
      }
      if (!video.hasAttribute("src")) video.src = src;
      const attempt = ++generation;
      video.play().then(
        () => { if (attempt === generation) setShowVideo(true); },
        () => { if (attempt === generation) fail(); },
      );
    }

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

  return (
    <div
      aria-hidden="true"
      className="absolute inset-0 bg-cover bg-position-[68%_center] md:bg-center"
      style={{ backgroundImage: `url(${poster})` }}
    >
      <video
        ref={videoRef}
        className="h-full w-full object-cover"
        style={{ opacity: showVideo ? 1 : 0 }}
        aria-hidden="true"
        preload="none"
        poster={poster}
        muted
        playsInline
        loop
      />
    </div>
  );
}
