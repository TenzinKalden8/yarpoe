"use client";

import { useState } from "react";

export function CopyLink() {
  const [message, setMessage] = useState("");
  const [manualUrl, setManualUrl] = useState("");

  async function copyLink() {
    const url = new URL(window.location.pathname, window.location.origin).href;
    try {
      await navigator.clipboard.writeText(url);
      setManualUrl("");
      setMessage("Link copied.");
    } catch {
      setManualUrl(url);
      setMessage("Select and copy the link below.");
    }
  }

  return (
    <div>
      <button type="button" onClick={copyLink} className="rounded-lg border border-forest px-4 py-2 font-semibold text-forest hover:bg-tint">Copy link</button>
      <p role="status" className="mt-1 text-sm text-muted">{message}</p>
      {manualUrl && (
        <input aria-label="Opportunity link" readOnly value={manualUrl} onFocus={(event) => event.currentTarget.select()} className="mt-2 w-full rounded border border-line p-2" />
      )}
    </div>
  );
}
