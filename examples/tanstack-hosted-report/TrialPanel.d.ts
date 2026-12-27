import type { ReactElement } from "react";

// The operator's public review from prepareReport. Never pass its stored receipt.
export type TrialReview = {
  baseUrl: "https://primitivesystems.dev";
  backend: "aws";
  environment: "development";
  name: string;
  workspaceId: string;
  projectId: string;
  versionId: string;
  digest: string;
  inputSha256: string;
  resultSha256: string;
  reviewSha256: string;
  inputEnvelope?: "items";
  timeoutSeconds: number;
  maxAttempts: 1;
  reservedSeconds: number;
  maxCreditMicroUsd: number;
};

export default function TrialPanel(props: {
  id: string;
  viewKey: string | null;
  review?: TrialReview | null;
}): ReactElement | null;
