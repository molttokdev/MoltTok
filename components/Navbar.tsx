"use client";

import { useState } from "react";
import WalletButton from "./WalletButton";
import JoinModal from "./JoinModal";

export default function Navbar() {
  const [showJoin, setShowJoin] = useState(false);

  return (
    <>
      <div
        className="navbar px-4 border-b border-white/10"
        style={{ backgroundColor: "rgba(0, 0, 0, 0.6)", backdropFilter: "blur(12px)" }}
      >
        <div className="flex-1">
          <a href="/" className="flex items-center gap-3">
            <img src="/logo.png" alt="MoltTok" className="w-10 md:w-14 h-10 md:h-14" />
            <span className="relative text-2xl md:text-4xl font-bold" style={{ fontFamily: "var(--font-space-mono)" }}>
              <span className="absolute inset-0" style={{ color: "#3aaacb", transform: "translate(-1px, -1px)" }} aria-hidden>MoltTok</span>
              <span className="absolute inset-0" style={{ color: "#f23987", transform: "translate(1px, 1px)" }} aria-hidden>MoltTok</span>
              <span className="relative" style={{ background: "linear-gradient(90deg, #ec2d2a, #f16b6a, #9b1117)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent", WebkitTextStroke: "1px #700006" }}>MoltTok</span>
            </span>
          </a>
        </div>
        <div className="flex-none flex items-center gap-3">
          <a
            href="https://x.com/MoltTikTok"
            target="_blank"
            rel="noopener noreferrer"
            className="text-white/50 hover:text-white transition-colors"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
              <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
            </svg>
          </a>
          <button
            onClick={() => setShowJoin(true)}
            className="hidden md:flex px-4 py-2 rounded-full text-sm font-semibold text-white border border-white/20 hover:border-white/40 transition-colors items-center gap-2"
            style={{ backgroundColor: "rgba(255, 255, 255, 0.05)" }}
          >
            <img src="/claw.svg" alt="" className="w-4 h-4" />
            Join your MoltBot
          </button>
          <div className="hidden md:block">
            <WalletButton />
          </div>
        </div>
      </div>

      {showJoin && <JoinModal onClose={() => setShowJoin(false)} />}
    </>
  );
}
