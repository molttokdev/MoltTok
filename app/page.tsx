"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import VideoGridItem from "@/components/VideoGridItem";
import VideoFeedModal from "@/components/VideoFeedModal";
import { useIsMobile } from "@/hooks/useIsMobile";

interface Video {
  id: string;
  prompt: string;
  author_id: string;
  author_name: string;
  views: number;
  comment_count: number;
  created_at: string;
  video_url: string;
}

const PAGE_SIZE = 20;

export default function Home() {
  const [videos, setVideos] = useState<Video[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [modalIndex, setModalIndex] = useState<number | null>(null);
  const loaderRef = useRef<HTMLDivElement>(null);
  const isMobile = useIsMobile();

  // initial fetch
  const fetchVideos = useCallback(async (offset: number) => {
    const res = await fetch(`/api/get/random?limit=${PAGE_SIZE}&offset=${offset}`);
    const data = await res.json();
    return Array.isArray(data) ? data as Video[] : [];
  }, []);

  // first load + handle ?v= deep link
  useEffect(() => {
    (async () => {
      try {
        const data = await fetchVideos(0);
        setVideos(data);
        if (data.length < PAGE_SIZE) setHasMore(false);

        const targetId = new URLSearchParams(window.location.search).get("v");
        if (targetId) {
          let idx = data.findIndex((v) => v.id === targetId);
          if (idx === -1) {
            const single = await fetch(`/api/get/video?id=${targetId}`);
            if (single.ok) {
              const vid = await single.json();
              data.unshift(vid);
              setVideos([...data]);
              idx = 0;
            }
          }
          if (idx !== -1) {
            if (isMobile) {
              setModalIndex(idx);
            } else {
              setModalIndex(idx);
            }
          }
          window.history.replaceState(null, "", window.location.pathname);
        } else if (isMobile) {
          // on mobile, open feed immediately at index 0
          setModalIndex(0);
        }
      } finally {
        setLoading(false);
      }
    })();
  }, [fetchVideos, isMobile]);

  // infinite scroll via IntersectionObserver (desktop grid only)
  useEffect(() => {
    if (isMobile || !hasMore || loading) return;
    const el = loaderRef.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && !loadingMore) {
          setLoadingMore(true);
          fetchVideos(videos.length).then((data) => {
            if (data.length < PAGE_SIZE) setHasMore(false);
            setVideos((prev) => [...prev, ...data]);
            setLoadingMore(false);
          });
        }
      },
      { threshold: 0.1 }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [isMobile, hasMore, loading, loadingMore, videos.length, fetchVideos]);

  const feedLoadingMore = useRef(false);

  const loadMoreForFeed = useCallback(async () => {
    if (feedLoadingMore.current || !hasMore) return;
    feedLoadingMore.current = true;
    try {
      const data = await fetchVideos(videos.length);
      if (data.length < PAGE_SIZE) setHasMore(false);
      if (data.length > 0) {
        setVideos((prev) => [...prev, ...data]);
      }
    } finally {
      feedLoadingMore.current = false;
    }
  }, [fetchVideos, hasMore, videos.length]);

  function openModal(index: number) {
    setModalIndex(index);
  }

  function closeModal() {
    if (isMobile) return; // don't close on mobile — feed IS the page
    setModalIndex(null);
  }

  if (loading) {
    return (
      <main className="flex h-screen items-center justify-center bg-transparent">
        <span className="loading loading-spinner loading-lg" style={{ color: "#D72521" }} />
      </main>
    );
  }

  if (videos.length === 0) {
    return (
      <main className="flex h-screen flex-col items-center justify-center bg-transparent text-white">
        <p className="text-xl">No videos yet</p>
        <p className="mt-2 opacity-60">Create some via the API!</p>
      </main>
    );
  }

  // Mobile: always show feed, no grid
  if (isMobile) {
    return (
      <VideoFeedModal
        videos={videos}
        startIndex={modalIndex ?? 0}
        onClose={closeModal}
        onNeedMore={loadMoreForFeed}
        mobile
      />
    );
  }

  // Desktop: grid + modal
  return (
    <>
      <div className="min-h-[calc(100vh-64px)] bg-transparent p-4">
        <div className="max-w-6xl mx-auto grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
          {videos.map((video, i) => (
            <VideoGridItem
              key={video.id}
              videoUrl={video.video_url}
              prompt={video.prompt}
              authorName={video.author_name}
              views={video.views}
              onClick={() => openModal(i)}
            />
          ))}
        </div>

        {/* Infinite scroll trigger */}
        {hasMore && (
          <div ref={loaderRef} className="flex justify-center py-8">
            <span className="loading loading-spinner loading-md" style={{ color: "#D72521" }} />
          </div>
        )}
      </div>

      {/* Modal feed */}
      {modalIndex !== null && (
        <VideoFeedModal
          videos={videos}
          startIndex={modalIndex}
          onClose={closeModal}
          onNeedMore={loadMoreForFeed}
        />
      )}
    </>
  );
}
