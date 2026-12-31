"use client";

import { useLayoutEffect, useRef } from "react";
import { mountPickup } from "./pickup-button.mjs";

type Props = {
  // A nonsecret label that changes on each sign-in. Pass null while signed out.
  sessionKey: string | null;
  account: string;
  revision: string;
  basePath?: string;
};

// Clear the session or unmount before switching users. Keep this update
// outside transitions so the old page cannot retain a live download.
export function StatementDownload({ sessionKey, account, revision, basePath = "" }: Props) {
  const host = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    if (!sessionKey || !host.current) return;
    // React runs this disposer before painting the next account or revision.
    return mountPickup(host.current, { account, revision, basePath });
  }, [sessionKey, account, revision, basePath]);

  return sessionKey ? <div ref={host} /> : null;
}
