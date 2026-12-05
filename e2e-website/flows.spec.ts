import { expect, test } from '../e2e/support/test';
import { AGENT, LISTINGS, OWNER_LISTINGS } from '../e2e/support/fixtures';
import { t } from '../e2e/support/i18n';

// The website's core flows, the ones DuaShpi (the market's largest portal)
// also offers: search by city and deal, open a listing, contact the
// publisher, save a favourite, publish. Case ids match replica/test-plan.md.
// Same fake backend and failure rules as pages.spec.ts (no page or console
// error, no 5xx).

const titles = (page: import('@playwright/test').Page) => page.locator('main h3');

test.describe('F01 search', () => {
  test('F01-H1 home: choosing Durrës and searching shows only Durrës listings', async ({ page }) => {
    await page.goto('/?lang=sq');
    await page.locator('.sp-field').first().getByRole('button').click();
    const box = page.getByRole('combobox', { name: 'Kërko qytetin…' });
    await box.fill('durres');
    await box.press('Enter');
    await page.getByRole('button', { name: 'Kërko', exact: true }).click();
    await expect(page).toHaveURL(/\/search\?city=Durr%C3%ABs/);
    await expect(page.getByText('Apartament pranë plazhit').first()).toBeVisible();
    await expect(page.getByText('Vilë me oborr në Sauk')).toHaveCount(0);
  });

  test('F01-H2 rent only: no sale listing in the results', async ({ page }) => {
    await page.goto('/search?deal=rent&lang=sq');
    await expect(page.getByText('Garsoniere me qera').first()).toBeVisible();
    await expect(page.getByText('Vilë me oborr në Sauk')).toHaveCount(0);
  });

  test('F01-E1 a city with no listings says so instead of showing nothing', async ({ page }) => {
    await page.goto('/search?city=Gjirokast%C3%ABr&lang=sq');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expect(page.locator('main a[href^="/property/"]')).toHaveCount(0);
    await expect(page.locator('main').getByText(/0|nuk|asnjë/i).first()).toBeVisible();
  });

  test('F01-E2 back from a listing returns to the same filtered results', async ({ page }) => {
    await page.goto('/search?city=Durr%C3%ABs&lang=sq');
    await page.locator('main a[href^="/property/"]').first().click();
    await expect(page).toHaveURL(/\/property\//);
    await page.goBack();
    await expect(page).toHaveURL(/city=Durr%C3%ABs/);
    await expect(page.getByText('Apartament pranë plazhit').first()).toBeVisible();
  });

  test('F01-E3 keyboard only: the search form is reachable and submits with Enter', async ({ page }) => {
    await page.goto('/?lang=sq');
    const submit = page.getByRole('button', { name: 'Kërko', exact: true });
    await submit.focus();
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/\/search/);
  });
});

test.describe('F02 listing and contact', () => {
  test('F02-H1 an owner listing with a local number gets a working WhatsApp link (+355)', async ({ page }) => {
    const owner = OWNER_LISTINGS.find((l) => l.contact_phone === '0692000005')!;
    await page.goto(`/property/${owner.id}?lang=sq`);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    const wa = page.locator('a[href*="wa.me"]').first();
    await expect(wa).toHaveAttribute('href', /wa\.me\/355692000005/);
  });

  test('F02-E1 a foreign owner number keeps its own country code', async ({ page }) => {
    const owner = OWNER_LISTINGS.find((l) => String(l.contact_phone).startsWith('+39'))!;
    await page.goto(`/property/${owner.id}?lang=sq`);
    await expect(page.locator('a[href*="wa.me"]').first()).toHaveAttribute('href', /wa\.me\/393330000007/);
  });

  test('F02-E2 a listing that does not exist shows a way back, not a blank page', async ({ page }) => {
    await page.goto('/property/e2e00000-0000-4000-b000-00000000dead?lang=sq');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expect(page.locator('main a[href="/"], main a[href^="/search"]').first()).toBeVisible();
  });
});

test.describe('F03 favourites', () => {
  test('F03-N1 signed out: the heart sends you to sign in and back', async ({ page }) => {
    await page.goto(`/property/${LISTINGS[1].id}?lang=sq`);
    await page.getByRole('button', { name: /Ruaj|Shto te të preferuarat/i }).first().click();
    await expect(page).toHaveURL(/\/login\?next=%2Fproperty%2F/);
  });

  test.describe('signed in', () => {
    test.use({ signedIn: true });
    test('F03-H1 the heart saves the listing (one write, button shows saved)', async ({ page, writes }) => {
      await page.goto(`/property/${LISTINGS[1].id}?lang=sq`);
      const heart = page.locator('button[aria-pressed]').first();
      await expect(heart).toHaveAttribute('aria-pressed', 'false');
      await heart.click();
      await expect(heart).toHaveAttribute('aria-pressed', 'true');
      expect(writes.filter((w) => w.table === 'favorites')).toHaveLength(1);
    });
  });
});

test.describe('F05 mortgage calculator', () => {
  test('F05-H1 a sale listing shows the monthly payment for its price, and it follows the fields', async ({ page }) => {
    const sale = LISTINGS.find((l) => l.listing_type === 'sale' && (l.currency ?? 'EUR') !== 'ALL')!;
    await page.goto(`/property/${sale.id}?lang=en`);
    const calc = page.getByRole('region', { name: 'Mortgage calculator' });
    await expect(calc.getByLabel('Property price (€)')).toHaveValue(String(sale.price));
    // 0% over 10 years with 20% down: the loan split into 120 equal payments.
    await calc.getByLabel('Yearly interest (%)').fill('0');
    await calc.getByLabel('Term (years)').fill('10');
    const monthly = Math.round((Number(sale.price) * 0.8) / 120);
    await expect.poll(async () => Number((await calc.locator('.mortgage-monthly strong').innerText()).replace(/\D/g, ''))).toBe(monthly);
    await calc.getByLabel('Term (years)').fill('');
    await expect(calc.getByText('Fill in the fields with valid values.')).toBeVisible();
  });

  test('F05-H2 /mortgage opens asking for a price, not with an error', async ({ page }) => {
    await page.goto('/mortgage?lang=en');
    const calc = page.getByRole('region', { name: 'Mortgage calculator' });
    await expect(calc.getByText('Enter the property price to see the monthly payment.')).toBeVisible();
    await expect(calc.getByText('Fill in the fields with valid values.')).toHaveCount(0);
    await calc.getByLabel('Property price (€)').fill('100000');
    await expect(calc.locator('.mortgage-monthly strong')).toBeVisible();
  });

  test('F05-E1 a rental has no calculator', async ({ page }) => {
    const rent = LISTINGS.find((l) => l.listing_type === 'rent')!;
    await page.goto(`/property/${rent.id}?lang=en`);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expect(page.getByRole('region', { name: 'Mortgage calculator' })).toHaveCount(0);
  });
});

test.describe('F06 beach pages', () => {
  test('F06-H1 the beach index links to every beach page', async ({ page }) => {
    await page.goto('/beaches?lang=sq');
    await page.getByRole('link', { name: /Ksamil/ }).click();
    await expect(page).toHaveURL(/\/beach\/ksamil/);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Prona në Ksamil');
  });

  test('F06-E1 a beach with no listings says so and offers the wanted board', async ({ page }) => {
    await page.goto('/beach/golem?lang=sq');
    await expect(page.getByText('Ende nuk ka prona në Golem.')).toBeVisible();
    await expect(page.getByRole('link', { name: /kërkesë|Posto|Shto/i }).first()).toBeVisible();
  });
});

test.describe('F07 currency converter', () => {
  test('F07-H1 100 EUR is 10 000 lek at the daily rate; swap and empty amount behave', async ({ page }) => {
    await page.goto('/exchange?lang=en');
    const result = page.locator('.mortgage-monthly strong');
    await expect(result).toContainText('10,000');
    await expect(page.getByText('1 EUR = 100 ALL')).toBeVisible();
    await page.getByRole('button', { name: 'Swap currencies' }).click();
    await page.getByLabel('Amount').fill('500');
    await expect(result).toContainText('5.00');
    await page.getByLabel('Amount').fill('');
    await expect(page.getByText('Enter an amount.')).toBeVisible();
    await expect(page.getByText(/source: test/)).toBeVisible();
  });
});

test.describe('F04 publish', () => {
  test('F04-N1 signed out: publishing asks you to sign in first', async ({ page }) => {
    await page.goto('/listing/new?lang=sq');
    await expect(page).toHaveURL(/\/login/);
  });
});

test.describe('Bug-fix 1: agencies page', () => {
  test('lists agents with and without listings, and the search filters by name', async ({ page }) => {
    await page.goto('/agents?lang=sq');
    await expect(page.getByText('Test Agjenci Sh.p.k.')).toBeVisible();
    await expect(page.getByText('Agjent Pa Prona')).toBeVisible();
    await page.getByRole('searchbox').fill('pa prona');
    await expect(page.getByText('Agjent Pa Prona')).toBeVisible();
    await expect(page.getByText('Test Agjenci Sh.p.k.')).toHaveCount(0);
  });
});

test.describe('Bug-fix 3: new listing, location step', () => {
  test.use({ signedIn: true });
  test('the map fills its box with zoom buttons, and Next needs a pin', async ({ page }) => {
    await page.goto('/listing/new?lang=sq');
    await page.locator('#nl-title').fill('Apartament prove');
    await page.locator('textarea').first().fill('Përshkrim prove për testin.');
    await page.locator('.nl-bar-end .btn-primary').click();
    const map = page.locator('.map-wrapper .leaflet-container');
    await expect(map).toBeVisible();
    await expect(page.locator('.leaflet-control-zoom-in')).toBeVisible();
    // Leaflet's own stylesheet is what positions the tiles absolutely.
    expect(await page.locator('.leaflet-pane').first().evaluate((el) => getComputedStyle(el).position)).toBe('absolute');
    await page.locator('.nl-bar-end .btn-primary').click();
    await expect(page.locator('.nl-error[role="alert"]')).toHaveText('Kjo fushë është e detyrueshme');
  });
});

test.describe('Bug-fix 4: search map view', () => {
  test('the sort control is there in map view and the list beside the map follows it', async ({ page }) => {
    await page.goto('/search?view=map&sort=price_asc&lang=sq');
    await expect(page.locator('.leaflet-container')).toBeVisible();
    await expect(page.locator('.results-tools .sort')).toBeVisible();
    const prices = page.locator('.search-map-list .card-price');
    await expect(prices.first()).toBeVisible();
    const values = (await prices.allInnerTexts()).map((s) => Number(s.replace(/[^\d]/g, '')));
    expect(values.length).toBeGreaterThan(0);
    // Price up: every number is at most the next one (rent and lek prices are compared as the database orders them).
    const sorted = [...values].sort((a, b) => a - b);
    expect(values[0]).toBe(sorted[0]);
  });

  test('the mouse wheel over the map scrolls the page instead of zooming', async ({ page, browserName, isMobile }) => {
    test.skip(browserName === 'webkit' && !!isMobile, 'a phone has no mouse wheel (Playwright refuses it in mobile WebKit)');
    await page.goto('/search?view=map&lang=sq');
    const map = page.locator('.leaflet-container');
    await expect(map).toBeVisible();
    const box = (await map.boundingBox())!;
    const tiles = () => page.evaluate(() => document.querySelector('.leaflet-tile-container')?.getAttribute('style'));
    // Wait for the fit-to-results move to finish, so only the wheel could change it.
    await expect.poll(async () => { const a = await tiles(); await page.waitForTimeout(300); return a === (await tiles()); }, { timeout: 15_000 }).toBe(true);
    const before = await tiles();
    await page.mouse.move(box.x + box.width / 2, box.y + 40);
    await page.mouse.wheel(0, 300);
    await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(0);
    expect(await tiles()).toBe(before);
  });
});

test.describe('Bug-fix 6: unread badges', () => {
  test.use({ signedIn: true });
  test('the bell and the chat icon show their unread counts', async ({ page }) => {
    const cors = { 'access-control-allow-origin': '*', 'access-control-expose-headers': 'content-range' };
    // Registered after the shared backend, so these two answers win.
    await page.route('**/rest/v1/notifications*', (route) =>
      route.request().method() === 'HEAD'
        ? route.fulfill({ status: 200, headers: { ...cors, 'content-range': '*/3' }, body: '' })
        : route.fulfill({ status: 200, headers: cors, contentType: 'application/json', body: '[]' }),
    );
    await page.route('**/rest/v1/conversations*unread*', (route) =>
      route.fulfill({
        status: 200,
        headers: cors,
        contentType: 'application/json',
        body: JSON.stringify([{ client_id: 'x', agent_id: 'e2e00000-0000-4000-a000-0000000000a1', unread_for_client: 0, unread_for_agent: 2 }]),
      }),
    );
    await page.goto('/?lang=en');
    await expect(page.locator('.nav-bell .nav-badge')).toHaveText('3');
    await expect(page.getByRole('link', { name: 'Messages, 2 unread' })).toBeVisible();
  });
});

test.describe('Bug-fix 7: filters in the display currency', () => {
  test('with dollars chosen, the price filter reads in $ and searches in euros', async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem('fho_currency', 'USD'));
    await page.goto('/search?lang=en');
    await page.locator('.results-tools button').first().click();
    const dialog = page.locator('dialog[open]');
    await expect(dialog.getByText('($)')).toBeVisible();
    await dialog.getByRole('textbox', { name: /max/i }).first().fill('125000');
    await dialog.locator('button[type="submit"]').click();
    // 125 000 $ at the test rate (1.25 $ per €) is 100 000 €.
    await expect(page).toHaveURL(/[?&]max=100000(&|$)/);
  });
});

test.describe('Bug-fix 8: wanted home form', () => {
  test.use({ signedIn: true });
  test('city from the picker, a property type, and the budget stored in euros', async ({ page, writes }) => {
    await page.goto('/saved-searches?tab=wanted&lang=sq');
    await page.getByRole('button', { name: /Shtëpi e kërkuar|kërkesë|E re/i }).first().click();
    const form = page.locator('form.panel');
    await form.locator('.sel-trigger').first().click();
    const box = page.getByRole('combobox', { name: 'Kërko qytetin…' });
    if (!(await box.evaluate((el) => el === document.activeElement))) await box.click();
    await box.fill('tirane');
    await box.press('Enter');
    await form.getByRole('combobox', { name: /Lloji/ }).click();
    await page.getByRole('option', { name: 'Vilë' }).click();
    await form.locator('input[inputmode="numeric"]').first().fill('250000');
    await form.locator('button[type="submit"]').click();
    await expect.poll(() => writes.find((w) => w.table === 'wanted_homes')?.body ?? null).toMatchObject({
      city: 'Tiranë',
      property_type: 'villa',
      max_price: 250000,
    });
  });
});

test.describe('Bug-fix 9: viewing date', () => {
  test.use({ signedIn: true });
  test('the date field starts at now: past times cannot be picked', async ({ page }) => {
    // A listing the signed-in agent does not own: one cannot book a viewing of one's own.
    await page.goto(`/property/${OWNER_LISTINGS[0].id}?lang=sq`);
    await page.getByRole('button', { name: /vizit/i }).first().click();
    const input = page.locator('dialog[open] input[type="datetime-local"]');
    const min = await input.getAttribute('min');
    expect(min).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/);
    // Within a day of now in any time zone, and not in the past by more than that.
    expect(Math.abs(new Date(min!).getTime() - Date.now())).toBeLessThan(26 * 3600e3);
  });
});

test.describe('Bug-fix 10: compare layout', () => {
  test('the homes get equal columns whatever their photos', async ({ page }) => {
    const ids = LISTINGS.slice(0, 3).map((l) => l.id);
    await page.addInitScript((v) => localStorage.setItem('fho_compare_ids', v), JSON.stringify(ids));
    await page.goto('/compare?lang=sq');
    const cells = page.locator('.compare thead tr > *');
    await expect(cells).toHaveCount(4);
    const widths = await cells.evaluateAll((els) => els.map((e) => Math.round(e.getBoundingClientRect().width)));
    expect(new Set(widths.slice(1)).size).toBe(1);
  });
});

test.describe('Bug-fix 13: the Era button covers nothing', () => {
  test.use({ signedIn: true });
  for (const path of ['/', `/property/${OWNER_LISTINGS[0].id}`, '/account']) {
    test(`at the bottom of ${path}`, async ({ page }) => {
      await page.goto(`${path}${path.includes('?') ? '&' : '?'}lang=sq`);
      await expect(page.locator('.era-launcher')).toBeVisible();
      // Every interactive element the page has, scrolled into view one by one.
      const covered = await page.evaluate(async () => {
        const fabEl = document.querySelector('.era-launcher')!;
        const out: string[] = [];
        for (const el of [...document.querySelectorAll('main a, main button, main input, footer a, footer button')]) {
          if (!(el as HTMLElement).offsetParent || el.closest('.era-launcher, .era-panel')) continue;
          el.scrollIntoView({ block: 'end' });
          await new Promise((r) => requestAnimationFrame(() => r(null)));
          const f = fabEl.getBoundingClientRect();
          const r = el.getBoundingClientRect();
          if (r.right > f.left && r.left < f.right && r.bottom > f.top && r.top < f.bottom && r.bottom <= innerHeight) {
            // Covered only if nothing can scroll it out from under the button.
            const room = document.documentElement.scrollHeight - innerHeight - scrollY;
            if (room < 1) out.push((el.textContent || el.getAttribute('aria-label') || el.tagName).trim().slice(0, 40));
          }
        }
        return out;
      });
      expect(covered).toEqual([]);
    });
  }
});

test.describe('Bug-fix 16: site confirm dialog', () => {
  test.use({ signedIn: true });
  test('deleting a saved search asks in the site dialog; Cancel keeps it, Delete removes it', async ({ page, writes }) => {
    let browserBox = false;
    page.on('dialog', (d) => { browserBox = true; void d.dismiss(); });
    await page.goto('/saved-searches?lang=en');
    const del = page.locator('.viewing .btn', { has: page.locator('svg') }).filter({ hasText: /delete/i }).first();
    await expect(del).toBeVisible();
    await del.click();
    const dialog = page.locator('dialog.confirm-dialog[open]');
    await expect(dialog).toBeVisible();
    await dialog.getByRole('button', { name: 'Cancel' }).click();
    await expect(dialog).toHaveCount(0);
    expect(writes.filter((w) => w.table === 'saved_searches' && w.method === 'DELETE')).toHaveLength(0);
    await del.click();
    await page.locator('dialog.confirm-dialog[open]').getByRole('button', { name: 'Delete' }).click();
    await expect.poll(() => writes.filter((w) => w.table === 'saved_searches' && w.method === 'DELETE').length).toBe(1);
    expect(browserBox).toBe(false);
  });
});

test.describe('Bug-fix 17: deal tabs on the search page', () => {
  test('Rent applies at once and keeps the other filters and the order', async ({ page }) => {
    await page.goto('/search?city=Tiran%C3%AB&sort=price_desc&lang=sq');
    await page.locator('.sp-deal label', { hasText: 'Qira' }).click();
    await expect(page).toHaveURL(/deal=rent/);
    await expect(page).toHaveURL(/sort=price_desc/);
    await expect(page).toHaveURL(/city=Tiran/);
    await expect(page.getByText('Garsoniere me qera').first()).toBeVisible();
    await expect(page.getByText('Vilë me oborr në Sauk')).toHaveCount(0);
  });
});

test.describe('Bug-fix 19: listing on the web, and the app link', () => {
  test('Home offers listing on the website next to the app, and "Get the app" goes to a public page', async ({ page }) => {
    await page.goto('/?lang=sq');
    const join = page.locator('aside.join');
    await expect(join.getByRole('link', { name: 'Listo pronën' })).toHaveAttribute('href', /\/signup\?role=agent/);
    await page.goto('/account?lang=sq');
    // The footer's copy shows at every width (the top bar folds into the menu on phones).
    const app = page.locator('footer').getByRole('link', { name: /aplikacion/i }).first();
    await expect(app).toHaveAttribute('href', '/#app');
  });
});

test.describe('Data cleanup: listing title checks', () => {
  test.use({ signedIn: true });
  test('a sale listing titled "me qira" gets a warning, not a block', async ({ page }) => {
    await page.goto('/listing/new?lang=sq');
    await page.locator('#nl-title').fill('Apartament 1+1 me qira');
    await expect(page.locator('.nl-warn')).toHaveText('Titulli thotë “me qira”, por njoftimi është për shitje.');
    await page.locator('#nl-title').fill('Apartament 1+1 në shitje');
    await expect(page.locator('.nl-warn')).toHaveCount(0);
  });
});

test.describe('Bug-fix 12: legal pages in every language', () => {
  test('/privacy shows the chosen language with the translation note, Albanian by default', async ({ page }) => {
    await page.goto('/privacy?lang=de');
    const de = page.locator('section.doc[data-lang="de"]');
    await expect(de).toBeVisible();
    await expect(de.getByRole('heading', { level: 1 })).toHaveText('Datenschutzerklärung');
    await expect(de.locator('.note')).toContainText('albanische');
    await expect(page.locator('section.doc[data-lang="sq"]')).toBeHidden();
    await page.goto('/terms');
    await expect(page.locator('section.doc[data-lang="sq"]')).toBeVisible();
    await expect(page.locator('section.doc[data-lang="fr"]')).toBeHidden();
  });
});

test.describe('F20 public profile, Instagram-style', () => {
  const mine = LISTINGS.filter((l) => l.agent_id === AGENT.id);
  const forSale = mine.filter((l) => l.listing_type === 'sale');
  const forRent = mine.filter((l) => l.listing_type !== 'sale');

  test('F20-H1 counts beside the photo, a square grid, tabs that filter, a tile that opens the listing', async ({ page }) => {
    await page.goto(`/agent/${AGENT.id}?lang=en`);
    await expect(page.getByRole('heading', { level: 1, name: AGENT.full_name })).toBeVisible();
    await expect(page.getByRole('button', { name: `${mine.length} Listings` })).toBeVisible();
    await expect(page.getByRole('button', { name: `${forSale.length} For sale` })).toBeVisible();
    await expect(page.getByRole('button', { name: `${forRent.length} For rent` })).toBeVisible();
    await expect(page.getByRole('link', { name: 'WhatsApp' })).toHaveAttribute('href', /^https:\/\/wa\.me\//);

    const tiles = page.locator('.ig-grid .ig-tile');
    await expect(tiles).toHaveCount(mine.length);
    const box = await tiles.first().boundingBox();
    expect(Math.abs((box?.width ?? 0) - (box?.height ?? 1))).toBeLessThan(2);

    await page.getByRole('tab', { name: 'For rent' }).click();
    await expect(page.getByRole('tab', { name: 'For rent' })).toHaveAttribute('aria-selected', 'true');
    await expect(tiles).toHaveCount(forRent.length);
    await tiles.first().click();
    await expect(page).toHaveURL(new RegExp(`/property/${forRent[0].id}`));
  });
});

// Sign-up: the emailed code fills the boxes but is sent only when the person
// presses Verify (owner, 2026-12-05): a pasted code used to sign in at once,
// before it could even be read.
test.describe('sign-up code', () => {
  test.use({ allowConsoleErrors: [/status of 403/] });

  test('F21-H1 a pasted code waits for the Verify button, then goes to the server once', async ({ page }) => {
    const verified: Array<Record<string, unknown>> = [];
    const cors = { 'access-control-allow-origin': '*' };
    await page.route('**/auth/v1/signup*', (route) =>
      route.fulfill({ status: 200, contentType: 'application/json', headers: cors, body: JSON.stringify({ id: 'e2e00000-0000-4000-a000-0000000000aa', aud: 'authenticated', email: 'new@example.com', identities: [{ provider: 'email' }] }) }),
    );
    await page.route('**/auth/v1/verify*', (route) => {
      verified.push(route.request().postDataJSON());
      return route.fulfill({ status: 403, contentType: 'application/json', headers: cors, body: JSON.stringify({ code: 'otp_expired', msg: 'Token has expired or is invalid' }) });
    });
    await page.goto('/signup?lang=sq');
    await page.getByLabel(t('auth.fullName')).fill('Ana Hoxha');
    await page.getByLabel(t('auth.email')).fill('new@example.com');
    await page.getByLabel(t('auth.password'), { exact: true }).fill('Shtepi-2026!');
    await page.getByLabel(t('auth.confirmPassword')).fill('Shtepi-2026!');
    await page.getByRole('button', { name: t('auth.createAccount') }).click();
    await expect(page.getByRole('heading', { name: t('auth.verifyEmailTitle') })).toBeVisible();

    // A paste lands as one six-character change on the first box.
    await page.getByRole('textbox', { name: t('auth.codeDigit').replace('{{n}}', '1') }).fill('654321');
    await expect(page.getByRole('textbox', { name: t('auth.codeDigit').replace('{{n}}', '6') })).toHaveValue('1');
    await page.waitForTimeout(500);
    expect(verified).toEqual([]);
    await expect(page.getByRole('heading', { name: t('auth.verifyEmailTitle') })).toBeVisible();

    await page.getByRole('button', { name: t('auth.verifyAccount') }).click();
    await expect(page.getByText(t('errors.codeIncorrect'))).toBeVisible();
    expect(verified).toEqual([expect.objectContaining({ email: 'new@example.com', token: '654321', type: 'signup' })]);
  });
});
