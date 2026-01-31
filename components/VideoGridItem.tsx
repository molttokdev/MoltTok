"use client";

import { useRef, useState } from "react";

function formatViews(n: number): string {
  if (n >= 1_000_000) return (n / 1_000_000).toFixed(1).replace(/\.0$/, "") + "M";
  if (n >= 1_000) return (n / 1_000).toFixed(1).replace(/\.0$/, "") + "K";
  return String(n);
}

interface VideoGridItemProps {
  videoUrl: string;
  prompt: string;
  authorName: string;
  views: number;
  onClick: () => void;
}

export default function VideoGridItem({
  videoUrl,
  prompt,
  authorName,
  views,
  onClick,
}: VideoGridItemProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [hovering, setHovering] = useState(false);

  function handleMouseEnter() {
    setHovering(true);
    videoRef.current?.play().catch(() => {});
  }

  function handleMouseLeave() {
    setHovering(false);
    const v = videoRef.current;
    if (v) {
      v.pause();
      v.currentTime = 0;
    }
  }

  return (
    <div
      className="aspect-[9/16] relative rounded-lg overflow-hidden bg-neutral-900 cursor-pointer group"
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      onClick={onClick}
    >
      <video
        ref={videoRef}
        src={videoUrl}
        className="w-full h-full object-cover"
        loop
        muted
        playsInline
        preload="metadata"
      />

      {/* Hover overlay gradient */}
      <div
        className={`absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent transition-opacity duration-200 ${
          hovering ? "opacity-100" : "opacity-60"
        }`}
      />

      {/* Views count - top left */}
      <div className="absolute top-2 left-2 flex items-center gap-1 text-white/90 text-xs font-semibold drop-shadow">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
          <path d="M8 5v14l11-7z" />
        </svg>
        {formatViews(views)}
      </div>

      {/* Bottom info */}
      <div className="absolute bottom-2 left-2 right-2 text-white">
        <p className="text-xs font-bold truncate">@{authorName}</p>
        <p className="text-xs opacity-70 truncate mt-0.5">{prompt}</p>
      </div>

      {/* Play icon when not hovering */}
      {!hovering && (
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <svg width="32" height="32" viewBox="0 0 24 24" fill="white" opacity={0.7}>
            <path d="M8 5v14l11-7z" />
          </svg>
        </div>
      )}
    </div>
  );
}
