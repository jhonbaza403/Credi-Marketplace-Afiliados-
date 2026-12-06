import { expect, test } from "@playwright/test";

const expectedProjectRef = process.env.E2E_STAGING_SUPABASE_PROJECT_REF;
const email = process.env.E2E_USER_EMAIL;
const password = process.env.E2E_USER_PASSWORD;

test("verifies the Staging host and authenticated Supabase project before data journeys @staging @preflight", async ({ page, baseURL }) => {
  expect(expectedProjectRef, "E2E_STAGING_SUPABASE_PROJECT_REF is required").toMatch(/^[a-z0-9]{20}$/);
  expect(email, "The dedicated Staging E2E email is required").toBeTruthy();
  expect(password, "The dedicated Staging E2E password is required").toBeTruthy();
  expect(baseURL, "PLAYWRIGHT_BASE_URL is required").toBeTruthy();

  const expectedOrigin = new URL(baseURL!).origin;
  await page.goto("/login?next=%2F", { waitUntil: "domcontentloaded" });
  expect(new URL(page.url()).origin, "Preview redirected away from its configured Staging origin").toBe(expectedOrigin);

  await page.getByLabel("Correo electrónico").fill(email!);
  await page.getByLabel("Contraseña").fill(password!);
  await page.getByRole("button", { name: "Ingresar al portal" }).click();
  await page.waitForURL((url) => url.pathname === "/", { timeout: 20_000 });

  expect(new URL(page.url()).origin, "Authenticated session left the configured Staging origin").toBe(expectedOrigin);

  // @supabase/ssr names its default cookie sb-<project_ref>-auth-token.
  // Read only cookie names. Never capture, print or persist session values.
  const cookies = await page.context().cookies(expectedOrigin);
  const names = cookies.map((cookie) => cookie.name);
  const expectedCookiePrefix = `sb-${expectedProjectRef}-auth-token`;
  expect(
    names.some((name) => name.startsWith(expectedCookiePrefix)),
    "The authenticated Preview session does not belong to E2E_STAGING_SUPABASE_PROJECT_REF. Refusing to run Staging data journeys.",
  ).toBe(true);

  const otherSupabaseAuthCookies = names.filter(
    (name) => name.startsWith("sb-") && name.includes("-auth-token") && !name.startsWith(expectedCookiePrefix),
  );
  expect(
    otherSupabaseAuthCookies,
    "The browser session contains an auth cookie for a different Supabase project.",
  ).toHaveLength(0);
});
