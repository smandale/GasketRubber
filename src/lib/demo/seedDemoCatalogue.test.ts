import { describe, expect, it } from "vitest";
import { resolveDemoSeedEnv } from "./seedDemoCatalogue";

describe("resolveDemoSeedEnv", () => {
  const keys = [
    "DEMO_SUPABASE_URL",
    "DEMO_SUPABASE_SERVICE_ROLE_KEY",
    "DEMO_ALLOW_SAME_PROJECT",
    "SUPABASE_URL",
  ] as const;

  const snapshot: Record<string, string | undefined> = {};

  function clearDemoEnv() {
    for (const k of keys) {
      snapshot[k] = process.env[k];
      delete process.env[k];
    }
  }

  function restoreDemoEnv() {
    for (const k of keys) {
      const v = snapshot[k];
      if (v === undefined) delete process.env[k];
      else process.env[k] = v;
    }
  }

  it("refuses when DEMO names missing", () => {
    clearDemoEnv();
    try {
      expect(resolveDemoSeedEnv().error).toBe("missing_DEMO_SUPABASE_URL");
      process.env.DEMO_SUPABASE_URL = "https://example.supabase.co";
      expect(resolveDemoSeedEnv().error).toBe(
        "missing_DEMO_SUPABASE_SERVICE_ROLE_KEY",
      );
    } finally {
      restoreDemoEnv();
    }
  });

  it("API path requires DEMO_ALLOW_SAME_PROJECT=true", () => {
    clearDemoEnv();
    try {
      process.env.DEMO_SUPABASE_URL = "https://example.supabase.co";
      process.env.DEMO_SUPABASE_SERVICE_ROLE_KEY = "role-key-placeholder";
      expect(resolveDemoSeedEnv({ requireAllowSame: true }).error).toBe(
        "missing_DEMO_ALLOW_SAME_PROJECT",
      );
      process.env.DEMO_ALLOW_SAME_PROJECT = "true";
      const ok = resolveDemoSeedEnv({ requireAllowSame: true });
      expect(ok.ok).toBe(true);
    } finally {
      restoreDemoEnv();
    }
  });

  it("refuses live URL match without allow flag", () => {
    clearDemoEnv();
    try {
      process.env.DEMO_SUPABASE_URL = "https://same.supabase.co";
      process.env.SUPABASE_URL = "https://same.supabase.co";
      process.env.DEMO_SUPABASE_SERVICE_ROLE_KEY = "role-key-placeholder";
      expect(resolveDemoSeedEnv().error).toBe(
        "refusing_live_url_without_allow",
      );
    } finally {
      restoreDemoEnv();
    }
  });
});
