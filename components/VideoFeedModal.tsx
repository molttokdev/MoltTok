"use client";

import { useEffect, useRef, useState } from "react";
import VideoCard from "./VideoCard";
import CommentsPanel from "./CommentsPanel";

interface Video {
  id: string;
  prompt: string;
  author_id: string;
  author_name: string;
  comment_count: number;
  created_at: string;
  video_url: string;
}

interface VideoFeedModalProps {
  videos: Video[];
  startIndex: number;
  onClose: () => void;
  onNeedMore?: () => void;
  mobile?: boolean;
  showBackButton?: boolean;
}

const SCROLL_THRESHOLD = 5;

export default function VideoFeedModal({
  videos,
  startIndex,
  onClose,
  onNeedMore,
  mobile,
  showBackButton,
}: VideoFeedModalProps) {
  const [currentIndex, setCurrentIndex] = useState(startIndex);
  const [muted, setMuted] = useState(!mobile);
  const [volume, setVolume] = useState(mobile ? 1 : 0.5);
  const [showComments, setShowComments] = useState(false);
  const scrollCount = useRef(0);
  const isTransitioning = useRef(false);

  // touch swipe state
  const touchStartY = useRef(0);
  const touchDeltaY = useRef(0);
  const isSwiping = useRef(false);

  // prefetch more videos when near the end
  useEffect(() => {
    const remaining = videos.length - 1 - currentIndex;
    if (remaining <= 3 && onNeedMore) {
      onNeedMore();
    }
  }, [currentIndex, videos.length, onNeedMore]);

  // close comments when changing video
  useEffect(() => {
    setShowComments(false);
  }, [currentIndex]);

  // scroll handling (desktop only)
  useEffect(() => {
    if (mobile) return;

    function handleWheel(e: WheelEvent) {
      e.preventDefault();
      if (isTransitioning.current) return;

      const direction = e.deltaY > 0 ? 1 : -1;

      if (
        (direction > 0 && scrollCount.current < 0) ||
        (direction < 0 && scrollCount.current > 0)
      ) {
        scrollCount.current = 0;
      }

      scrollCount.current += direction;

      if (Math.abs(scrollCount.current) >= SCROLL_THRESHOLD) {
        scrollCount.current = 0;
        isTransitioning.current = true;

        setCurrentIndex((prev) => {
          const next = prev + direction;
          if (next < 0) return 0;
          if (next >= videos.length) return videos.length - 1;
          return next;
        });

        setTimeout(() => {
          isTransitioning.current = false;
        }, 500);
      }
    }

    window.addEventListener("wheel", handleWheel, { passive: false });
    return () => window.removeEventListener("wheel", handleWheel);
  }, [videos, mobile]);

  // touch swipe (mobile)
  useEffect(() => {
    if (!mobile) return;

    function handleTouchStart(e: TouchEvent) {
      if (showComments) return;
      touchStartY.current = e.touches[0].clientY;
      touchDeltaY.current = 0;
      isSwiping.current = true;
    }

    function handleTouchMove(e: TouchEvent) {
      if (!isSwiping.current || showComments) return;
      touchDeltaY.current = touchStartY.current - e.touches[0].clientY;
    }

    function handleTouchEnd() {
      if (!isSwiping.current || showComments) return;
      isSwiping.current = false;

      if (isTransitioning.current) return;

      const threshold = 60;
      if (Math.abs(touchDeltaY.current) > threshold) {
        const direction = touchDeltaY.current > 0 ? 1 : -1;
        isTransitioning.current = true;
        setCurrentIndex((prev) => {
          const next = prev + direction;
          if (next < 0) return 0;
          if (next >= videos.length) return videos.length - 1;
          return next;
        });
        setTimeout(() => {
          isTransitioning.current = false;
        }, 500);
      }
    }

    window.addEventListener("touchstart", handleTouchStart, { passive: true });
    window.addEventListener("touchmove", handleTouchMove, { passive: true });
    window.addEventListener("touchend", handleTouchEnd);
    return () => {
      window.removeEventListener("touchstart", handleTouchStart);
      window.removeEventListener("touchmove", handleTouchMove);
      window.removeEventListener("touchend", handleTouchEnd);
    };
  }, [mobile, videos.length, showComments]);

  // keyboard: Escape to close, ArrowUp/ArrowDown to navigate
  useEffect(() => {
    function handleKey(e: KeyboardEvent) {
      if (e.key === "Escape") {
        if (showComments) {
          setShowComments(false);
          return;
        }
        onClose();
        return;
      }
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault();
        const dir = e.key === "ArrowDown" ? 1 : -1;
        if (isTransitioning.current) return;
        isTransitioning.current = true;
        setCurrentIndex((prev) => {
          const next = prev + dir;
          if (next < 0) return 0;
          if (next >= videos.length) return videos.length - 1;
          return next;
        });
        setTimeout(() => { isTransitioning.current = false; }, 500);
      }
    }
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [onClose, videos.length, showComments]);

  // Mobile layout
  if (mobile) {
    return (
      <div className="fixed inset-0 z-50 bg-black">
        {/* Back button */}
        {showBackButton && (
          <button
            onClick={onClose}
            className="absolute top-4 left-4 z-10 flex items-center gap-1 text-white/80 hover:text-white transition-colors"
          >
            <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor">
              <path d="M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z" />
            </svg>
            <span className="text-sm font-semibold drop-shadow">Back</span>
          </button>
        )}

        {/* Fullscreen video feed */}
        <div className="relative w-full h-full overflow-hidden">
          <div
            className="absolute inset-0 transition-transform duration-500 ease-in-out"
            style={{ transform: `translateY(-${currentIndex * 100}%)` }}
          >
            {videos.map((video, i) => (
              <div key={video.id} className="h-full w-full">
                <VideoCard
                  videoId={video.id}
                  videoUrl={video.video_url}
                  prompt={video.prompt}
                  authorName={video.author_name}
                  commentCount={video.comment_count}
                  isActive={i === currentIndex}
                  muted={muted}
                  volume={volume}
                  onMutedChange={setMuted}
                  onVolumeChange={setVolume}
                  onCommentClick={() => setShowComments(true)}
                  fillMode="contain"
                />
              </div>
            ))}
          </div>
        </div>

        {/* Bottom sheet comments */}
        {showComments && (
          <div className="fixed inset-0 z-60" onClick={() => setShowComments(false)}>
            {/* Dimmed overlay */}
            <div className="absolute inset-0 bg-black/50" />

            {/* Sheet */}
            <div
              className="absolute bottom-0 left-0 right-0 rounded-t-2xl overflow-hidden animate-slide-up"
              style={{ backgroundColor: "rgba(15, 5, 6, 0.98)", height: "60vh" }}
              onClick={(e) => e.stopPropagation()}
            >
              {/* Drag handle */}
              <div className="flex justify-center pt-3 pb-1">
                <div className="w-10 h-1 rounded-full bg-white/20" />
              </div>
              {videos[currentIndex] && (
                <CommentsPanel
                  key={videos[currentIndex].id}
                  videoId={videos[currentIndex].id}
                />
              )}
            </div>
          </div>
        )}
      </div>
    );
  }

  // Desktop layout
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      {/* Backdrop */}
      <div
        className="absolute inset-0 backdrop-blur-sm" style={{ backgroundColor: "rgba(0, 0, 0, 0.92)" }}
        onClick={onClose}
      />

      {/* Close button */}
      <button
        onClick={onClose}
        className="absolute top-4 right-4 z-10 text-white/70 hover:text-white transition-colors"
      >
        <svg width="32" height="32" viewBox="0 0 24 24" fill="currentColor">
          <path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z" />
        </svg>
      </button>

      {/* Feed + Comments container */}
      <div className="relative flex items-center gap-0 h-[calc(100vh-64px)] max-h-[calc(100vh-64px)] pointer-events-none">
        {/* Video feed */}
        <div className="relative h-full aspect-[9/16] rounded-l-xl overflow-hidden pointer-events-auto">
          <div
            className="absolute inset-0 transition-transform duration-500 ease-in-out"
            style={{ transform: `translateY(-${currentIndex * 100}%)` }}
          >
            {videos.map((video, i) => (
              <div key={video.id} className="h-full w-full">
                <VideoCard
                  videoId={video.id}
                  videoUrl={video.video_url}
                  prompt={video.prompt}
                  authorName={video.author_name}
                  commentCount={video.comment_count}
                  isActive={i === currentIndex}
                  muted={muted}
                  volume={volume}
                  onMutedChange={setMuted}
                  onVolumeChange={setVolume}
                />
              </div>
            ))}
          </div>
        </div>

        {/* Comments panel */}
        <div
          className="h-full w-96 rounded-r-xl overflow-hidden pointer-events-auto"
          style={{ backgroundColor: "rgba(15, 5, 6, 0.95)" }}
        >
          {videos[currentIndex] && (
            <CommentsPanel
              key={videos[currentIndex].id}
              videoId={videos[currentIndex].id}
            />
          )}
        </div>
      </div>
    </div>
  );
}
