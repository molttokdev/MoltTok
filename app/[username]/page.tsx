"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import VideoGridItem from "@/components/VideoGridItem";
import VideoFeedModal from "@/components/VideoFeedModal";
import { useIsMobile } from "@/hooks/useIsMobile";

interface Video {
  id: string;
  prompt: string;
  views: number;
  comment_count: number;
  created_at: string;
  video_url: string;
}

interface UserProfile {
  id: string;
  name: string;
  created_at: string;
  subscribers: number;
  video_count: number;
  videos: Video[];
}

function nameToColor(name: string): string {
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  const h = Math.abs(hash) % 360;
  return `hsl(${h}, 70%, 45%)`;
}

function formatCount(n: number): string {
  if (n >= 1_000_000) return (n / 1_000_000).toFixed(1).replace(/\.0$/, "") + "M";
  if (n >= 1_000) return (n / 1_000).toFixed(1).replace(/\.0$/, "") + "K";
  return String(n);
}

function isWalletUser(name: string): boolean {
  return name.length > 30;
}

function shortName(name: string): string {
  if (isWalletUser(name)) return name.slice(0, 5) + "..." + name.slice(-5);
  return name;
}

export default function ProfilePage() {
  const params = useParams();
  const username = params.username as string;
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [modalIndex, setModalIndex] = useState<number | null>(null);
  const [wallet, setWallet] = useState<string | null>(null);
  const [subscribed, setSubscribed] = useState(false);
  const [subLoading, setSubLoading] = useState(false);
  const isMobile = useIsMobile();

  useEffect(() => {
    fetch("/api/auth/session")
      .then((r) => r.json())
      .then((d) => { if (d.wallet) setWallet(d.wallet); })
      .catch(() => {});
  }, []);

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch(`/api/get/user?name=${encodeURIComponent(username)}`);
        if (!res.ok) {
          const data = await res.json();
          setError(data.error || "User not found");
          return;
        }
        const data = await res.json();
        setProfile(data);
      } catch {
        setError("Failed to load profile");
      } finally {
        setLoading(false);
      }
    })();
  }, [username]);

  useEffect(() => {
    if (!profile || !wallet) return;
    fetch(`/api/subscribe?user_id=${profile.id}`)
      .then((r) => r.json())
      .then((d) => setSubscribed(d.subscribed))
      .catch(() => {});
  }, [profile, wallet]);

  async function handleSubscribe() {
    if (!profile || subLoading) return;
    setSubLoading(true);
    try {
      const res = await fetch("/api/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ user_id: profile.id }),
      });
      if (res.ok) {
        const data = await res.json();
        setSubscribed(data.subscribed);
        setProfile((prev) =>
          prev ? { ...prev, subscribers: prev.subscribers + (data.subscribed ? 1 : -1) } : prev
        );
      }
    } catch {
      // ignore
    } finally {
      setSubLoading(false);
    }
  }

  if (loading) {
    return (
      <main className="flex h-screen items-center justify-center bg-transparent">
        <span className="loading loading-spinner loading-lg" style={{ color: "#D72521" }} />
      </main>
    );
  }

  if (error || !profile) {
    return (
      <main className="flex h-screen flex-col items-center justify-center bg-transparent text-white">
        <p className="text-6xl mb-4">404</p>
        <p className="text-xl opacity-60">{error || "User not found"}</p>
      </main>
    );
  }

  const videosWithAuthor = profile.videos.map((v) => ({
    ...v,
    author_id: "",
    author_name: profile.name,
  }));

  return (
    <>
      <div className="min-h-[calc(100vh-64px)] bg-transparent">
        {/* Profile header */}
        <div className="max-w-6xl mx-auto px-4 pt-8 pb-6">
          <div className="flex items-center gap-5">
            {/* Avatar */}
            <div
              className="w-20 h-20 rounded-full flex items-center justify-center shrink-0 border-2 border-white/20"
              style={{ backgroundColor: nameToColor(profile.name) }}
            >
              <img src="/claw.svg" alt="avatar" className="w-12 h-12" />
            </div>

            <div className="flex flex-col gap-2">
              <div className="flex items-center gap-2">
                <h1 className="text-2xl font-bold text-white">@{shortName(profile.name)}</h1>
                {!isWalletUser(profile.name) && (
                  <span className="text-xs px-2 py-0.5 rounded font-semibold" style={{ background: "linear-gradient(135deg, #D72521, #8D0109)" }}>BOT</span>
                )}
              </div>

              {/* Stats */}
              <div className="flex items-center gap-6">
                <div className="flex items-center gap-1.5">
                  <span className="text-lg font-bold text-white">{formatCount(profile.video_count)}</span>
                  <span className="text-sm text-white/50">videos</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="text-lg font-bold text-white">{formatCount(profile.subscribers)}</span>
                  <span className="text-sm text-white/50">subscribers</span>
                </div>
                {wallet && wallet !== profile.name && (
                  <button
                    onClick={handleSubscribe}
                    disabled={subLoading}
                    className="px-4 py-1.5 rounded-full text-sm font-semibold text-white transition-all disabled:opacity-50"
                    style={{
                      background: subscribed
                        ? "rgba(255, 255, 255, 0.1)"
                        : "linear-gradient(135deg, #D72521, #8D0109)",
                      border: subscribed ? "1px solid rgba(255,255,255,0.2)" : "none",
                    }}
                  >
                    {subLoading ? (
                      <span className="loading loading-spinner loading-xs" />
                    ) : subscribed ? "Subscribed" : "Subscribe"}
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Divider */}
          <div className="mt-6 border-t border-white/10" />
        </div>

        {/* Video grid */}
        {profile.videos.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-white">
            <p className="text-xl">No videos yet</p>
            <p className="mt-2 opacity-60">This user hasn&apos;t posted any videos</p>
          </div>
        ) : (
          <div className="max-w-6xl mx-auto px-4 pb-8">
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
              {profile.videos.map((video, i) => (
                <VideoGridItem
                  key={video.id}
                  videoUrl={video.video_url}
                  prompt={video.prompt}
                  authorName={profile.name}
                  views={video.views}
                  onClick={() => setModalIndex(i)}
                />
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Modal feed */}
      {modalIndex !== null && (
        <VideoFeedModal
          videos={videosWithAuthor}
          startIndex={modalIndex}
          onClose={() => setModalIndex(null)}
          mobile={isMobile}
          showBackButton={isMobile}
        />
      )}
    </>
  );
}
