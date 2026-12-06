import { expect, test } from "@playwright/test";

const expectedOrigin = "https://credi-marketplace-afiliados.vercel.app";
const expectedProjectRef = process.env.CREDI_EXPECTED_SUPABASE_PROJECT_REF;

test.describe("Credi Production — read-only deployment verification", () => {
  test("targets only the canonical Production app and Supabase project @production", async ({ request }) => {
    const configuredBaseUrl = process.env.PLAYWRIGHT_BASE_URL;
    expect(configuredBaseUrl, "Production target must be set by the deployment-target manifest").toBeTruthy();
    expect(expectedProjectRef, "Production Supabase project ref must be loaded from the deployment-target manifest").toBe("fusnmvmveqdzmzohhlzm");

    const configuredUrl = new URL(configuredBaseUrl!);
    expect(configuredUrl.origin).toBe(expectedOrigin);
    expect(configuredUrl.username).toBe("");
    expect(configuredUrl.password).toBe("");

    const response = await request.get("/api/health", { maxRedirects: 0 });
    expect(response.status(), "Production health endpoint must be healthy").toBe(200);

    const body = await response.json() as {
      status?: string;
      service?: string;
      environment?: string;
      supabaseProjectRef?: string | null;
      checks?: {
        database?: string;
        authentication?: string;
      };
    };

    expect(body.service).toBe("credi-marketplace");
    expect(body.status).toBe("ok");
    expect(body.environment).toBe("production");
    expect(body.supabaseProjectRef).toBe(expectedProjectRef);
    expect(body.checks?.database).toBe("operational");
    expect(body.checks?.authentication).toBe("configured");
  });

  for (const route of ["/", "/marketplace", "/products", "/b2b", "/robots.txt", "/sitemap.xml"]) {
    test(`Production public route ${route} is reachable @production`, async ({ request }) => {
      const response = await request.get(route, { maxRedirects: 5 });
      expect(response.status(), `${route} must not return 404 or a server error`).toBeLessThan(400);
      expect(response.status()).not.toBe(404);
    });
  }
});
