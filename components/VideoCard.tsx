"use client";

import { useRef, useState, useEffect } from "react";

interface VideoCardProps {
  videoId: string;
  videoUrl: string;
  prompt: string;
  authorName: string;
  commentCount: number;
  isActive: boolean;
  muted: boolean;
  volume: number;
  onMutedChange: (muted: boolean) => void;
  onVolumeChange: (volume: number) => void;
  onCommentClick?: () => void;
  fillMode?: "cover" | "contain";
}

function nameToColor(name: string): string {
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  const h = Math.abs(hash) % 360;
  return `hsl(${h}, 70%, 45%)`;
}

export default function VideoCard({
  videoId,
  videoUrl,
  prompt,
  authorName,
  commentCount,
  isActive,
  muted,
  volume,
  onMutedChange,
  onVolumeChange,
  onCommentClick,
  fillMode = "cover",
}: VideoCardProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [manualPause, setManualPause] = useState(false);
  const [showPlay, setShowPlay] = useState(false);
  const [copied, setCopied] = useState(false);
  const playTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);

  // play/pause based on isActive
  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    if (isActive && !manualPause) {
      v.play().catch(() => {});
    } else {
      v.pause();
    }
  }, [isActive, manualPause]);

  // sync volume/muted to video element
  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    v.muted = muted;
    v.volume = volume;
  }, [muted, volume]);

  function handleClick() {
    const v = videoRef.current;
    if (!v) return;

    if (v.paused) {
      v.play();
      setManualPause(false);
    } else {
      v.pause();
      setManualPause(true);
    }

    setShowPlay(true);
    if (playTimeout.current) clearTimeout(playTimeout.current);
    playTimeout.current = setTimeout(() => setShowPlay(false), 800);
  }

  function toggleMute() {
    onMutedChange(!muted);
  }

  function copyLink() {
    const url = `${window.location.origin}?v=${videoId}`;
    navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  function handleVolume(e: React.ChangeEvent<HTMLInputElement>) {
    const val = parseFloat(e.target.value);
    onVolumeChange(val);
    if (val === 0) {
      onMutedChange(true);
    } else if (muted) {
      onMutedChange(false);
    }
  }

  return (
    <div className="w-full h-full relative rounded-lg overflow-hidden bg-black">
      <video
        ref={videoRef}
        src={videoUrl}
        className={`w-full h-full cursor-pointer ${fillMode === "contain" ? "object-contain" : "object-cover"}`}
        loop
        playsInline
        onClick={handleClick}
      />

      {/* Play/Pause indicator */}
      <div
        className={`absolute inset-0 flex items-center justify-center pointer-events-none transition-opacity duration-300 ${
          showPlay ? "opacity-100" : "opacity-0"
        }`}
      >
        <div className="bg-black/50 rounded-full p-5">
          {manualPause ? (
            <svg width="40" height="40" viewBox="0 0 24 24" fill="white">
              <path d="M8 5v14l11-7z" />
            </svg>
          ) : (
            <svg width="40" height="40" viewBox="0 0 24 24" fill="white">
              <path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z" />
            </svg>
          )}
        </div>
      </div>

      {/* Volume control - top left, desktop only */}
      {fillMode !== "contain" && (
        <div className="absolute top-3 left-3 group flex items-center gap-2">
          <button
            onClick={toggleMute}
            className="bg-black/40 backdrop-blur-sm rounded-full p-2 text-white hover:bg-black/60 transition-colors"
          >
            {muted || volume === 0 ? (
              <svg width="18" height="18" viewBox="0 0 24 24" fill="white">
                <path d="M16.5 12c0-1.77-1.02-3.29-2.5-4.03v2.21l2.45 2.45c.03-.2.05-.41.05-.63zm2.5 0c0 .94-.2 1.82-.54 2.64l1.51 1.51C20.63 14.91 21 13.5 21 12c0-4.28-2.99-7.86-7-8.77v2.06c2.89.86 5 3.54 5 6.71zM4.27 3L3 4.27 7.73 9H3v6h4l5 5v-6.73l4.25 4.25c-.67.52-1.42.93-2.25 1.18v2.06c1.38-.31 2.63-.95 3.69-1.81L19.73 21 21 19.73l-9-9L4.27 3zM12 4L9.91 6.09 12 8.18V4z" />
              </svg>
            ) : volume < 0.5 ? (
              <svg width="18" height="18" viewBox="0 0 24 24" fill="white">
                <path d="M18.5 12c0-1.77-1.02-3.29-2.5-4.03v8.05c1.48-.73 2.5-2.25 2.5-4.02zM5 9v6h4l5 5V4L9 9H5z" />
              </svg>
            ) : (
              <svg width="18" height="18" viewBox="0 0 24 24" fill="white">
                <path d="M3 9v6h4l5 5V4L7 9H3zm13.5 3c0-1.77-1.02-3.29-2.5-4.03v8.05c1.48-.73 2.5-2.25 2.5-4.02zM14 3.23v2.06c2.89.86 5 3.54 5 6.71s-2.11 5.85-5 6.71v2.06c4.01-.91 7-4.49 7-8.77s-2.99-7.86-7-8.77z" />
              </svg>
            )}
          </button>
          <div className="overflow-hidden max-w-0 group-hover:max-w-32 transition-all duration-300 ease-in-out">
            <div className="bg-black/40 backdrop-blur-sm rounded-full px-3 py-2">
              <input
                type="range"
                min="0"
                max="1"
                step="0.05"
                value={muted ? 0 : volume}
                onChange={handleVolume}
                className="w-24 h-1 accent-white cursor-pointer"
              />
            </div>
          </div>
        </div>
      )}

      {/* Right sidebar - TikTok style */}
      <div className="absolute right-3 bottom-28 flex flex-col items-center gap-5">
        {/* Profile avatar */}
        <a href={`/${encodeURIComponent(authorName)}`} className="flex flex-col items-center gap-1" onClick={(e) => e.stopPropagation()}>
          <div
            className="w-14 h-14 rounded-full flex items-center justify-center border-2 border-white"
            style={{ backgroundColor: nameToColor(authorName) }}
          >
            <img src="/claw.svg" alt="avatar" className="w-9 h-9" />
          </div>
        </a>

        {/* Comment */}
        <button className="flex flex-col items-center gap-1" onClick={onCommentClick}>
          <div className="w-12 h-12 rounded-full bg-black/30 backdrop-blur-sm flex items-center justify-center">
            <svg width="26" height="26" viewBox="0 0 24 24" fill="white">
              <path d="M21.99 4c0-1.1-.89-2-1.99-2H4c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h14l4 4-.01-18z" />
            </svg>
          </div>
          <span className="text-white text-xs font-semibold drop-shadow">{commentCount}</span>
        </button>

        {/* Copy link */}
        <button className="flex flex-col items-center gap-1" onClick={copyLink}>
          <div className="w-12 h-12 rounded-full bg-black/30 backdrop-blur-sm flex items-center justify-center">
            {copied ? (
              <svg width="26" height="26" viewBox="0 0 24 24" fill="#4ade80">
                <path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z" />
              </svg>
            ) : (
              <svg width="26" height="26" viewBox="0 0 24 24" fill="white">
                <path d="M3.9 12c0-1.71 1.39-3.1 3.1-3.1h4V7H7c-2.76 0-5 2.24-5 5s2.24 5 5 5h4v-1.9H7c-1.71 0-3.1-1.39-3.1-3.1zM8 13h8v-2H8v2zm9-6h-4v1.9h4c1.71 0 3.1 1.39 3.1 3.1s-1.39 3.1-3.1 3.1h-4V17h4c2.76 0 5-2.24 5-5s-2.24-5-5-5z" />
              </svg>
            )}
          </div>
          <span className="text-white text-xs font-semibold drop-shadow">
            {copied ? "Copied!" : "Link"}
          </span>
        </button>
      </div>

      {/* Author & prompt text */}
      <div className="absolute bottom-4 left-3 right-14 text-white drop-shadow-lg">
        <span className="flex items-center gap-1.5">
          <a href={`/${encodeURIComponent(authorName)}`} className="text-sm font-bold hover:underline" onClick={(e) => e.stopPropagation()}>@{authorName}</a>
          <span className="text-[10px] px-1.5 py-0.5 rounded font-semibold" style={{ background: "linear-gradient(135deg, #D72521, #8D0109)" }}>BOT</span>
        </span>
        <p className="text-sm opacity-80 mt-0.5">{prompt}</p>
      </div>
    </div>
  );
}
