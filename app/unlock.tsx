"use client";

import Link from "next/link";
import { useState } from "react";

/** Shown instead of any page until this browser has the family code. */
export function Unlock({ ready }: { ready: boolean }) {
  const [code, setCode] = useState("");
  const [problem, setProblem] = useState("");
  const [busy, setBusy] = useState(false);

  async function open() {
    setBusy(true);
    setProblem("");
    try {
      const res = await fetch("/api/unlock", { method: "POST", body: JSON.stringify({ code }) });
      if (res.ok) return location.reload();
      setProblem((await res.json().catch(() => null))?.error ?? `The server answered ${res.status}.`);
    } catch {
      setProblem("Could not reach the server. Try again.");
    }
    setBusy(false);
  }

  return (
    <main>
      <header>
        <h1>Kya Hua?</h1>
        <p>
          {ready
            ? "Enter the family code to use this app."
            : "This app is locked because it has no family code yet. Set FAMILY_CODE (8 characters or more) on the server, then restart it."}
        </p>
        <p>
          No code? <Link href="/sample">Try the sample dinner</Link>. It needs no code and no microphone.
        </p>
      </header>
      {ready && (
        <form
          className="setup"
          onSubmit={(e) => {
            e.preventDefault();
            void open();
          }}
        >
          <label>
            Family code
            <input type="password" value={code} onChange={(e) => setCode(e.target.value)} required autoComplete="current-password" />
          </label>
          <div className="add">
            <button disabled={busy}>{busy ? "Checking…" : "Open"}</button>
          </div>
        </form>
      )}
      {problem && <p className="problem" role="alert">{problem}</p>}
    </main>
  );
}
