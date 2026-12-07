/** Official Shruti model sources (udgamlabs). Checksums from udgamlabs/shruti SHA256SUMS. */

export type ShrutiModelSpec = {
  id: "hi" | "mr";
  label: string;
  url: string;
  sha256: string;
  bytes: number;
};

export const SHRUTI_MODELS: ShrutiModelSpec[] = [
  {
    id: "hi",
    label: "Shruti Hindi",
    url: "https://huggingface.co/udgamlabs/Shruti/resolve/main/shruti.cact",
    sha256: "b189e954aaed4a9fd41acbad3ac05e486381e96325b22a4c695b9ea5153d7065",
    bytes: 29_546_527,
  },
  {
    id: "mr",
    label: "Shruti Marathi",
    url: "https://huggingface.co/udgamlabs/shruti-marathi/resolve/main/shruti-marathi.cact",
    sha256: "f51a92944cc25515e703518cfef5ec9c52bf0db4cf91741530ebdded1df5bb05",
    bytes: 29_659_445,
  },
];

export const SHRUTI_TOTAL_BYTES = SHRUTI_MODELS.reduce((n, m) => n + m.bytes, 0);

export const SHRUTI_WORKER_URL = "/shruti/shruti-worker.js";
export const SHRUTI_CAPTURE_WORKLET_URL = "/shruti/capture-worklet.js";
export const SHRUTI_CACHE_NAME = "gasket-shruti-v1";

/** Clear cached .cact files so testers can re-run first-load behaviour. */
export async function clearShrutiModelCache(): Promise<boolean> {
  if (typeof caches === "undefined") return false;
  try {
    return await caches.delete(SHRUTI_CACHE_NAME);
  } catch {
    return false;
  }
}

export async function shrutiCacheHasModels(): Promise<boolean> {
  if (typeof caches === "undefined") return false;
  try {
    const cache = await caches.open(SHRUTI_CACHE_NAME);
    const keys = await Promise.all(SHRUTI_MODELS.map((m) => cache.match(m.url)));
    return keys.every(Boolean);
  } catch {
    return false;
  }
}
