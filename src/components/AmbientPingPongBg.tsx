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

  useEffect(() => {
    const video = videoRef.current;
    if (!video || videoError) return;

    video.defaultMuted = true;
    video.muted = true;
    video.playsInline = true;
    video.setAttribute("muted", "");
    video.setAttribute("playsinline", "");
    video.setAttribute("webkit-playsinline", "");

    const applySpeedAndPlay = () => {
      video.defaultPlaybackRate = playbackRate;
      video.playbackRate = playbackRate;
      if (video.paused) {
        video.play().catch(() => {});
      }
    };

    const handleVisibility = () => {
      if (document.visibilityState === "visible") {
        applySpeedAndPlay();
      }
    };

    applySpeedAndPlay();
    video.addEventListener("loadeddata", applySpeedAndPlay);
    video.addEventListener("canplay", applySpeedAndPlay);
    document.addEventListener("visibilitychange", handleVisibility);
    window.addEventListener("pointerdown", applySpeedAndPlay, { passive: true });
    window.addEventListener("touchstart", applySpeedAndPlay, { passive: true });

    return () => {
      video.removeEventListener("loadeddata", applySpeedAndPlay);
      video.removeEventListener("canplay", applySpeedAndPlay);
      document.removeEventListener("visibilitychange", handleVisibility);
      window.removeEventListener("pointerdown", applySpeedAndPlay);
      window.removeEventListener("touchstart", applySpeedAndPlay);
    };
  }, [playbackRate, src, videoError]);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-[#060607]"
    >
      {/* Fallback breathing glow while video buffers */}
      <div className="animate-ambient-breathe absolute -left-1/4 -top-1/4 h-[85vh] w-[85vw] rounded-full bg-[radial-gradient(circle,rgba(255,255,255,0.08)_0%,rgba(180,190,210,0.03)_42%,transparent_72%)] blur-3xl" />

      {/* Seamless pre-rendered ping-pong boomerang video */}
      {!videoError && (
        <video
          ref={videoRef}
          src={src}
          autoPlay
          loop
          muted
          playsInline
          preload="auto"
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
