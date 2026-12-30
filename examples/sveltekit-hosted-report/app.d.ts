// Merge checkLatency into the existing App.Locals in src/app.d.ts.
declare global {
  namespace App {
    interface Locals {
      checkLatency(id: string): Promise<
        | { status: "matched"; requests: number; p95Ms: number; overBudget: number }
        | { status: "missing" | "pending" | "prepared" | "unknown" | "failed" | "different" | "unverified" }
      >;
    }
  }
}

export {};
