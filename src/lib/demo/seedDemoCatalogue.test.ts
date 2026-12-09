import { describe, expect, it } from "vitest";
import { resolveDemoSeedEnv } from "./seedDemoCatalogue";

describe("resolveDemoSeedEnv", () => {
  const keys = [
    "SUPABASE_URL",
    "SUPABASE_SERVICE_ROLE_KEY",
    "DEMO_SUPABASE_URL",
    "DEMO_SUPABASE_SERVICE_ROLE_KEY",
    "DEMO_ALLOW_SAME_PROJECT",
  ] as const;

  const snapshot: Record<string, string | undefined> = {};

  function clearEnv() {
    for (const k of keys) {
      snapshot[k] = process.env[k];
      delete process.env[k];
    }
  }

  function restoreEnv() {
    for (const k of keys) {
      const v = snapshot[k];
      if (v === undefined) delete process.env[k];
      else process.env[k] = v;
    }
  }

  it("prefers SUPABASE_* names", () => {
    clearEnv();
    try {
      const missingUrl = resolveDemoSeedEnv();
      expect(missingUrl.ok).toBe(false);
      if (!missingUrl.ok) {
        expect(missingUrl.error).toBe("missing_SUPABASE_URL");
      }

      process.env.SUPABASE_URL = "https://example.supabase.co";
      const missingKey = resolveDemoSeedEnv();
      expect(missingKey.ok).toBe(false);
      if (!missingKey.ok) {
        expect(missingKey.error).toBe("missing_SUPABASE_SERVICE_ROLE_KEY");
      }

      process.env.SUPABASE_SERVICE_ROLE_KEY = "role-key-placeholder";
      const ok = resolveDemoSeedEnv();
      expect(ok.ok).toBe(true);
      if (ok.ok) expect(ok.env.url).toBe("https://example.supabase.co");
    } finally {
      restoreEnv();
    }
  });

  it("accepts DEMO_* as aliases", () => {
    clearEnv();
    try {
      process.env.DEMO_SUPABASE_URL = "https://alias.supabase.co";
      process.env.DEMO_SUPABASE_SERVICE_ROLE_KEY = "alias-key";
      const ok = resolveDemoSeedEnv();
      expect(ok.ok).toBe(true);
      if (ok.ok) expect(ok.env.url).toBe("https://alias.supabase.co");
    } finally {
      restoreEnv();
    }
  });

  it("does not require DEMO_ALLOW_SAME_PROJECT", () => {
    clearEnv();
    try {
      process.env.SUPABASE_URL = "https://example.supabase.co";
      process.env.SUPABASE_SERVICE_ROLE_KEY = "role-key-placeholder";
      expect(resolveDemoSeedEnv().ok).toBe(true);
    } finally {
      restoreEnv();
    }
  });
});
