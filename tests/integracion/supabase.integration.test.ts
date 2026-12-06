import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

const supabaseUrl = process.env.SUPABASE_TEST_URL ?? "";
const anonKey = process.env.SUPABASE_TEST_ANON_KEY ?? "";
const integrationEnabled = Boolean(supabaseUrl && anonKey);
const integrationDescribe = integrationEnabled ? describe : describe.skip;

let client: SupabaseClient;

integrationDescribe("Supabase local integration — read-only", () => {
  beforeAll(() => {
    const target = new URL(supabaseUrl);
    const isLoopback = ["127.0.0.1", "localhost", "[::1]"].includes(target.hostname);

    if (!isLoopback || target.port !== "54321") {
      throw new Error(
        "SUPABASE_TEST_URL must target the local Supabase API at localhost:54321. Hosted projects are forbidden.",
      );
    }

    client = createClient(supabaseUrl, anonKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
        detectSessionInUrl: false,
      },
      global: {
        headers: { "x-credi-test-suite": "local-readonly-integration" },
      },
    });
  });

  afterAll(() => {
    client?.auth.stopAutoRefresh();
  });

  it("reaches the local PostgREST API using the anonymous key", async () => {
    const { data, error } = await client
      .from("categories")
      .select("id")
      .eq("is_active", true)
      .limit(1);

    expect(error).toBeNull();
    expect(Array.isArray(data)).toBe(true);
  });

  it("does not expose KYC case records to an anonymous caller", async () => {
    const { data, error } = await client.from("kyc_cases").select("id").limit(1);

    expect(error !== null || (Array.isArray(data) && data.length === 0)).toBe(true);
  });

  it("does not expose wallet ledger rows to an anonymous caller", async () => {
    const { data, error } = await client.from("wallet_ledger").select("id").limit(1);

    expect(error !== null || (Array.isArray(data) && data.length === 0)).toBe(true);
  });
});

if (!integrationEnabled) {
  describe("Supabase local integration — read-only", () => {
    it.skip("requires SUPABASE_TEST_URL and SUPABASE_TEST_ANON_KEY for local Supabase only", () => {});
  });
}
