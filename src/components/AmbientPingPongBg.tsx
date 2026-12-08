"use client";

import React, { useEffect, useRef, useState } from "react";

interface AmbientPingPongBgProps {
  /** Seamless pre-rendered ping-pong boomerang MP4 in /public */
  src?: string;
  /** Playback speed multiplier (default 0.55 for calm ambient motion) */
  playbackRate?: number;
}

/**
 * Full-bleed ambient background playing the seamless ping-pong boomerang video
 * (`public/bg-loop.mp4`) with hardware-accelerated native looping, calm slowed
 * playback, editorial vignette, and subtle 35mm film grain.
 */
export function AmbientPingPongBg({
  src = "/bg-loop.mp4",
  playbackRate = 0.55,
}: AmbientPingPongBgProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [videoError, setVideoError] = useState(false);
  const [reduceMotion, setReduceMotion] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReduceMotion(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setReduceMotion(e.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || videoError || reduceMotion) return;

    video.defaultMuted = true;
    video.muted = true;
    video.playsInline = true;
    video.setAttribute("muted", "");
    video.setAttribute("playsinline", "");
    video.setAttribute("webkit-playsinline", "");

    const tryPlay = () => {
      video.defaultMuted = true;
      video.muted = true;
      if (video.paused) {
        const playPromise = video.play();
        if (playPromise && typeof playPromise.then === "function") {
          playPromise
            .then(() => {
              video.defaultPlaybackRate = playbackRate;
              video.playbackRate = playbackRate;
            })
            .catch(() => {});
        } else {
          video.defaultPlaybackRate = playbackRate;
          video.playbackRate = playbackRate;
        }
      } else {
        video.defaultPlaybackRate = playbackRate;
        video.playbackRate = playbackRate;
      }
    };

    const handleVisibility = () => {
      if (document.visibilityState === "visible") {
        tryPlay();
      }
    };

    const handlePlaying = () => {
      video.playbackRate = playbackRate;
    };

    tryPlay();
    video.addEventListener("loadeddata", tryPlay);
    video.addEventListener("canplay", tryPlay);
    video.addEventListener("playing", handlePlaying);
    document.addEventListener("visibilitychange", handleVisibility);
    window.addEventListener("click", tryPlay);
    window.addEventListener("touchend", tryPlay);
    window.addEventListener("keydown", tryPlay);

    return () => {
      video.removeEventListener("loadeddata", tryPlay);
      video.removeEventListener("canplay", tryPlay);
      video.removeEventListener("playing", handlePlaying);
      document.removeEventListener("visibilitychange", handleVisibility);
      window.removeEventListener("click", tryPlay);
      window.removeEventListener("touchend", tryPlay);
      window.removeEventListener("keydown", tryPlay);
    };
  }, [playbackRate, src, videoError, reduceMotion]);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-[#060607]"
    >
      {/* Fallback breathing glow while video buffers */}
      <div className="animate-ambient-breathe absolute -left-1/4 -top-1/4 h-[85vh] w-[85vw] rounded-full bg-[radial-gradient(circle,rgba(255,255,255,0.08)_0%,rgba(180,190,210,0.03)_42%,transparent_72%)] blur-3xl" />

      {/* Seamless pre-rendered ping-pong boomerang video */}
      {!videoError && !reduceMotion && (
        <video
          ref={videoRef}
          src={src}
          autoPlay
          loop
          muted
          playsInline
          preload="metadata"
          onError={() => setVideoError(true)}
          className="h-full w-full scale-[1.03] object-cover opacity-65"
        />
      )}

      {/* Editorial vignette + subtle frosted darkening for crisp legibility */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(6,6,7,0.18)_0%,rgba(6,6,7,0.78)_100%)]" />
      <div className="bg-film-grain absolute inset-0 opacity-[0.045]" />
    </div>
  );
}
