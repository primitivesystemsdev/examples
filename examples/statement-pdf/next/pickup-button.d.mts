export function mountPickup(
  host: HTMLElement,
  options: {
    account: string;
    revision: string;
    basePath?: string;
    fetchImpl?: typeof fetch;
  },
): () => void;
