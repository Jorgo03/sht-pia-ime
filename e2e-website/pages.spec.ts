import { axeViolations, expect, test } from '../e2e/support/test';
import { AGENT_LISTING, CONVERSATIONS, MISSING_ID } from '../e2e/support/fixtures';

// Every page of the website, signed out and signed in as the fixtures' agent:
// it opens without a page or console error (the shared guard), shows a main
// heading, never scrolls sideways, and has no serious accessibility issue.

const PUBLIC = ['/', '/search', '/search?deal=rent', '/agents', '/city/tirane', '/city/fier', '/wanted', '/guide', '/pricing', '/compare',
  '/mortgage', '/exchange', '/credits', '/beaches', '/beach/golem', '/beach/ksamil',
  '/login', '/signup', '/forgot-password', `/property/${AGENT_LISTING.id}`, `/agent/${AGENT_LISTING.agent_id}`, `/property/${MISSING_ID}`, '/no-such-page'];

const SIGNED_IN = ['/account', '/favorites', '/messages', `/messages/${CONVERSATIONS[0].id}`, '/viewings', '/saved-searches',
  '/notifications', '/my-listings', '/listing/new', `/listing/${AGENT_LISTING.id}/edit`, `/listing/${AGENT_LISTING.id}/analytics`,
  '/agent-dashboard', '/leads', '/performance', '/blocked-users', '/listing/import', '/wanted', '/compare', `/agent/${AGENT_LISTING.agent_id}`, '/matches'];

async function checkPage(page: import('@playwright/test').Page, path: string) {
  await page.goto(path);
  await expect(page.locator('h1').first()).toBeVisible({ timeout: 15_000 });
  // No skeleton left behind once the page has settled.
  await page.waitForLoadState('networkidle');
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow, `${path} scrolls sideways`).toBeLessThanOrEqual(0);
  // The sign-in screens draw their dusk sky as an image, which axe cannot
  // read, so it measures their light text against white. Their contrast is
  // checked directly in the test below instead.
  const known = AUTH.includes(path) ? ['color-contrast'] : [];
  expect(await axeViolations(page, { known }), `${path} accessibility`).toEqual([]);
}

const AUTH = ['/login', '/signup', '/forgot-password'];

test.describe('signed out', () => {
  for (const path of PUBLIC.filter((p) => p !== '/no-such-page')) test(`opens ${path}`, async ({ page }) => checkPage(page, path));
});

test.describe('an address that does not exist', () => {
  // The server answers 404 on purpose (404.html), and Chrome logs that.
  test.use({ allowConsoleErrors: [/status of 404/] });
  test('shows the site not-found page', async ({ page }) => {
    const res = await page.goto('/no-such-page');
    expect(res?.status()).toBe(404);
    await checkPage(page, '/no-such-page');
  });  // A listing address that cannot be a listing: api/meta.js answers 404 with
  // "noindex", and the page still shows its own not-found screen.
  test('a malformed listing address is a 404 that still renders', async ({ page }) => {
    const res = await page.goto('/property/not-a-uuid');
    expect(res?.status()).toBe(404);
    expect(await page.locator('meta[name="robots"]').getAttribute('content')).toContain('noindex');
    await checkPage(page, '/property/not-a-uuid');
  });
});

test.describe('signed in as an agent', () => {
  test.use({ signedIn: true });
  for (const path of SIGNED_IN) test(`opens ${path}`, async ({ page }) => checkPage(page, path));
});

test('sign-in: dark text on the orange button and the chosen role', async ({ page }) => {
  await page.goto('/login');
  const ink = 'rgb(20, 20, 20)';
  await expect(page.locator('.a-cta').first()).toHaveCSS('color', ink);
  await expect(page.locator('.a-roles button.is-on')).toHaveCSS('color', ink);
});

test.describe('listing form on a phone', () => {
  test.use({ signedIn: true, viewport: { width: 360, height: 740 } });
  test('the action bar is not covered by the Era button', async ({ page }) => {
    await page.goto('/listing/new');
    const bar = page.locator('.nl-bar');
    await expect(bar).toBeVisible();
    for (const button of await bar.locator('button:visible').all()) {
      const box = (await button.boundingBox())!;
      const hit = await page.evaluate(([x, y]) => {
        const el = document.elementFromPoint(x, y);
        return el?.closest('.nl-bar') ? 'bar' : el?.className?.toString() ?? 'nothing';
      }, [box.x + box.width / 2, box.y + box.height / 2] as const);
      expect(hit, `${await button.innerText()} is covered`).toBe('bar');
    }
  });
});

test.describe('the logo and a way home', () => {
  for (const path of ['/', '/search', '/login', '/signup', '/forgot-password']) {
    test(`${path} shows the logo, door and name, linking home`, async ({ page }) => {
      await page.goto(path);
      const logo = page.locator('header .nav-logo');
      await expect(logo).toHaveAttribute('href', '/');
      await expect(logo.locator('svg')).toBeVisible();
      const box = (await logo.locator('svg').boundingBox())!;
      expect(box.width).toBeGreaterThan(100); // the lockup, not the door alone
    });
  }

  test('sign-in has a home link that leads to the home page', async ({ page }) => {
    // Opened directly: there is no browser history to go back to.
    await page.goto('/login');
    await page.locator('.a-home').click();
    await expect(page).toHaveURL(/\/$/);
    await expect(page.locator('h1').first()).toBeVisible();
  });
});

test.describe('matching', () => {
  test.use({ signedIn: true });
  test('a request that fits your listing: send the listing as a message, in one click', async ({ page, writes }) => {
    await page.goto('/matches');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expect(page.getByText('Familje me dy fëmijë, pranë shkollës')).toBeVisible();
    await page.getByRole('button', { name: /Dërgoja këtë pronë/ }).click();
    await expect(page.getByRole('link', { name: /Hape bisedën/ })).toHaveAttribute('href', `/messages/${CONVERSATIONS[0].id}`);
    const sent = writes.find((w) => w.table === 'rpc/offer_wanted_match');
    expect(sent?.body).toMatchObject({ p_wanted: 'e2e00000-0000-4000-c000-000000000001', p_property: AGENT_LISTING.id });
    expect(String(sent?.body.p_body)).toContain(`/property/${AGENT_LISTING.id}`);
  });
});

test.describe('home search: location', () => {
  test('the main cities come first, and typing without accents finds a city', async ({ page }) => {
    await page.goto('/?lang=sq');
    await page.locator('.sp-field').first().locator('.sel-trigger').click();
    const box = page.getByRole('combobox', { name: 'Kërko qytetin…' });
    // Focused at once with a mouse; on a touch screen the list shows first
    // (no phone keyboard over it) and a tap on the box searches.
    if (await page.evaluate(() => matchMedia('(pointer: fine)').matches)) await expect(box).toBeFocused();
    else await box.click();
    const options = page.getByRole('option');
    await expect(options.nth(1)).toHaveText('Tiranë');
    await expect(options.nth(2)).toHaveText('Durrës');
    await expect(page.locator('.sel-heading').first()).toHaveText('Qytetet kryesore');
    expect(await axeViolations(page)).toEqual([]);
    await box.fill('korce');
    await expect(options).toHaveCount(1);
    await box.press('Enter');
    await expect(page.locator('.sp-field').first().locator('.sel-value')).toHaveText('Korçë');
    await page.getByRole('button', { name: 'Kërko', exact: true }).click();
    await expect(page).toHaveURL(/\/search\?city=Kor%C3%A7%C3%AB/);
  });
});
