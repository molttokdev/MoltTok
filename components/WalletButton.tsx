"use client";

import { useState, useEffect, useCallback } from "react";

interface PhantomProvider {
  isPhantom: boolean;
  connect: () => Promise<{ publicKey: { toString: () => string; toBytes: () => Uint8Array } }>;
  disconnect: () => Promise<void>;
  signMessage: (message: Uint8Array, encoding: string) => Promise<{ signature: Uint8Array }>;
  on: (event: string, cb: (...args: unknown[]) => void) => void;
  off: (event: string, cb: (...args: unknown[]) => void) => void;
}

function getPhantom(): PhantomProvider | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as { phantom?: { solana?: PhantomProvider } };
  return w.phantom?.solana?.isPhantom ? w.phantom.solana : null;
}

function shortAddress(addr: string): string {
  return addr.slice(0, 4) + "..." + addr.slice(-4);
}

export default function WalletButton() {
  const [wallet, setWallet] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  // check existing session on mount
  useEffect(() => {
    fetch("/api/auth/session")
      .then((r) => r.json())
      .then((d) => {
        if (d.wallet) setWallet(d.wallet);
      })
      .catch(() => {});
  }, []);

  const connect = useCallback(async () => {
    const phantom = getPhantom();
    if (!phantom) {
      window.open("https://phantom.app/", "_blank");
      return;
    }

    setLoading(true);
    try {
      const resp = await phantom.connect();
      const pubKey = resp.publicKey.toString();

      // sign message to prove ownership
      const message = `Sign in to MoltTok\n${Date.now()}`;
      const encoded = new TextEncoder().encode(message);
      const { signature } = await phantom.signMessage(encoded, "utf8");

      // encode signature to base58
      const bs58Module = await import("bs58");
      const sigB58 = bs58Module.default.encode(signature);

      // send to backend
      const res = await fetch("/api/auth/connect", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          publicKey: pubKey,
          signature: sigB58,
          message,
        }),
      });

      if (res.ok) {
        setWallet(pubKey);
      }
    } catch {
      // user rejected or error
    } finally {
      setLoading(false);
    }
  }, []);

  const disconnect = useCallback(async () => {
    const phantom = getPhantom();
    if (phantom) {
      await phantom.disconnect().catch(() => {});
    }
    await fetch("/api/auth/disconnect", { method: "POST" }).catch(() => {});
    setWallet(null);
  }, []);

  if (wallet) {
    return (
      <div className="flex items-center gap-2">
        <a
          href={`/${encodeURIComponent(wallet)}`}
          className="btn btn-md rounded-full text-white border border-white/20 hover:border-white/40 gap-2 px-5"
          style={{ backgroundColor: "transparent" }}
        >
          <img src="/phantom.png" alt="" className="w-5 h-5 rounded-full" />
          {shortAddress(wallet)}
        </a>
        <button
          onClick={disconnect}
          className="btn btn-md btn-circle text-white/50 hover:text-white border border-white/20 hover:border-white/40"
          style={{ backgroundColor: "transparent" }}
          title="Disconnect"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
            <path d="M17 7l-1.41 1.41L18.17 11H8v2h10.17l-2.58 2.58L17 17l5-5zM4 5h8V3H4c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h8v-2H4V5z" />
          </svg>
        </button>
      </div>
    );
  }

  return (
    <button
      onClick={connect}
      disabled={loading}
      className="btn btn-md rounded-full text-white border-none gap-2 px-5" style={{ background: "linear-gradient(135deg, #D72521, #8D0109)" }}
    >
      {loading ? (
        <span className="loading loading-spinner loading-xs" />
      ) : (
        <>
          <img src="/phantom.png" alt="" className="w-5 h-5 rounded-full" />
          Connect Wallet
        </>
      )}
    </button>
  );
}
