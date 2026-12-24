import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { resolve, extname, sep } from 'node:path';
import { chromium } from 'playwright-core';

const root = resolve('dist');
const types = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.xml': 'application/xml',
  '.wasm': 'application/wasm',
  '.png': 'image/png',
  '.webp': 'image/webp',
};

const server = createServer(async (request, response) => {
  try {
    const url = new URL(request.url, 'http://localhost');
    let file = resolve(root, '.' + decodeURIComponent(url.pathname));

    if (file !== root && !file.startsWith(root + sep)) {
      throw new Error('Invalid path');
    }

    if ((await stat(file)).isDirectory()) {
      file = resolve(file, 'index.html');
    }

    response.writeHead(200, {
      'Content-Type': types[extname(file)] ?? 'application/octet-stream',
    });
    response.end(await readFile(file));
  } catch {
    response.writeHead(404).end();
  }
});

async function checkArchive(page) {
  const groups = page.locator('main details');
  const links = groups.locator('li > a');
  const archivePaths = await links.evaluateAll((rows) =>
    rows.map((row) => row.pathname)
  );
  const feedPaths = await page.evaluate(async () => {
    const xml = await (await fetch('/rss.xml')).text();
    const feed = new DOMParser().parseFromString(xml, 'application/xml');
    return [...feed.querySelectorAll('item > link')].map(
      (link) => new URL(link.textContent).pathname
    );
  });
  assert.deepEqual(
    archivePaths,
    feedPaths,
    'Archive should list every published post in order'
  );
  assert.equal(new Set(archivePaths).size, archivePaths.length);
  let previousYear = Infinity;
  for (const [index, group] of (await groups.all()).entries()) {
    const year = Number(
      await group.locator('summary h2 span').first().textContent()
    );
    assert.ok(year < previousYear);
    previousYear = year;
    const dates = await group
      .locator('li time')
      .evaluateAll((nodes) => nodes.map((node) => node.dateTime));
    assert.ok(
      dates.length &&
        dates.every((date) => new Date(date).getFullYear() === year)
    );
    assert.equal(
      await group.locator('summary [aria-label]').getAttribute('aria-label'),
      `${dates.length}개의 글`
    );
    assert.equal((await group.getAttribute('open')) !== null, index === 0);
  }

  assert.ok(
    await links.evaluateAll((rows) =>
      rows.every(
        (row) => getComputedStyle(row.parentElement).borderBottomWidth === '0px'
      )
    ),
    'Archive rows should not have redundant separators'
  );
  const first = links.first();
  const date = first.locator('time');
  const title = first.locator('h3');
  for (const width of [390, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    const rowBox = await first.boundingBox();
    const dateBox = await date.boundingBox();
    const titleBox = await title.boundingBox();
    assert.equal(dateBox.x, rowBox.x, 'Archive rows must start with the date');
    assert.equal(titleBox.x - dateBox.x - dateBox.width, width < 768 ? 12 : 24);
  }
  const summary = groups.first().locator('summary');
  await summary.focus();
  await page.keyboard.press('Enter');
  assert.equal(await first.isVisible(), false);
  await page.keyboard.press('Space');
  await page.keyboard.press('Tab');
  assert.ok(await first.evaluate((row) => row.matches(':focus-visible')));
  await page.keyboard.press('Enter');
  await page.waitForURL(
    (url) => url.pathname.replace(/\/$/, '') === archivePaths[0]
  );
  console.log(
    'PASS archive: post coverage and order, year counts, two-column layout and keyboard navigation.'
  );
}

await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));

const origin = `http://127.0.0.1:${server.address().port}`;
let browser;

try {
  browser = await chromium.launch({
    headless: true,
    executablePath:
      process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH || undefined,
    args: ['--no-sandbox', '--disable-dev-shm-usage'],
  });

  const context = async (options = {}) => {
    const ctx = await browser.newContext({
      reducedMotion: 'reduce',
      ...options,
    });

    ctx.setDefaultTimeout(10000);

    await ctx.route('**/*', (route) =>
      new URL(route.request().url()).origin === origin
        ? route.continue()
        : route.abort()
    );

    return ctx;
  };

  /* ── Shared header and footer ── */

  for (const theme of ['light', 'dark']) {
    const ctx = await context({ colorScheme: theme });
    const page = await ctx.newPage();
    await page.goto(origin);
    const header = page.locator('body > header');
    const footer = page.locator('body > footer');
    const about = footer.getByRole('link', { name: 'About · 소개' });

    assert.equal(await header.locator('a[href="/about"]').count(), 0);
    assert.equal(await header.locator('a[href="/archive"]').count(), 1);
    assert.equal(await header.locator('[data-search-open]').count(), 1);
    assert.equal(await about.getAttribute('href'), '/about');
    assert.equal(await about.getAttribute('target'), null);
    assert.equal(await about.getAttribute('aria-current'), null);

    for (const width of [320, 390, 768, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      const chrome = await page.evaluate(() => {
        const header = getComputedStyle(
          document.querySelector('body > header')
        );
        const footer = getComputedStyle(
          document.querySelector('body > footer')
        );
        return {
          headerBackground: header.backgroundColor,
          footerBackground: footer.backgroundColor,
          bodyBackground: getComputedStyle(document.body).backgroundColor,
          headerBorder: header.borderBottomWidth,
          footerBorder: footer.borderTopWidth,
          overflow: document.documentElement.scrollWidth > innerWidth,
        };
      });
      assert.equal(chrome.headerBackground, chrome.footerBackground);
      assert.notEqual(chrome.headerBackground, chrome.bodyBackground);
      assert.equal(chrome.headerBorder, '0px');
      assert.equal(chrome.footerBorder, '0px');
      assert.equal(chrome.overflow, false);
      assert.ok(await about.isVisible());
    }

    await page.setViewportSize({ width: 320, height: 900 });
    await about.focus();
    assert.ok(await about.evaluate((link) => link.matches(':focus-visible')));
    await page.keyboard.press('Enter');
    await page.waitForURL(
      (url) => url.pathname.replace(/\/$/, '') === '/about'
    );
    assert.equal(await about.getAttribute('aria-current'), 'page');
    assert.ok(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth
      )
    );
    console.log(
      `PASS ${theme}: shared surface, mobile/desktop overflow, About navigation and focus.`
    );
    await ctx.close();
  }

  const homeCtx = await context();
  const home = await homeCtx.newPage();
  await home.goto(origin);
  const rows = home.locator('main li > a');
  assert.equal(await rows.count(), 10);
  const first = rows.first();
  await first.locator('h2').evaluate((title) => {
    title.textContent = '긴 제목 '.repeat(8) + 'unbroken'.repeat(20);
  });
  for (const width of [320, 390, 768, 1440]) {
    await home.setViewportSize({ width, height: 900 });
    const row = await first.boundingBox();
    const title = await first.locator('h2').boundingBox();
    const nextTitle = await rows.nth(1).locator('h2').boundingBox();
    assert.equal(title.x, row.x);
    assert.ok((await rows.nth(1).boundingBox()).height >= 44);
    assert.equal(await rows.locator('time').count(), 0);
    assert.equal(
      await first.evaluate(
        (el) => getComputedStyle(el.parentElement).borderBottomWidth
      ),
      '0px'
    );
    assert.equal(title.x, nextTitle.x);
    const lineHeight = await first
      .locator('h2')
      .evaluate((element) => parseFloat(getComputedStyle(element).lineHeight));
    assert.ok(title.height > lineHeight, 'Long titles should wrap');
    assert.ok(
      await home.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth
      )
    );
  }
  await home.getByRole('link', { name: 'More →' }).click();
  assert.equal(new URL(home.url()).pathname.replace(/\/$/, ''), '/archive');
  console.log(
    'PASS home: four viewports, title-only rows and touch targets, title wrapping, overflow, archive link.'
  );
  await checkArchive(home);
  await homeCtx.close();

  const themeColors = new Map();

  /* ── Responsive / Shiki / Search ── */

  for (const width of [1440, 390]) {
    for (const theme of ['light', 'dark']) {
      const ctx = await context({
        viewport: { width, height: 900 },
        hasTouch: width === 390,
        colorScheme: theme,
      });

      const page = await ctx.newPage();
      const errors = [];

      page.on('pageerror', (error) => errors.push(error.message));

      const response = await page.goto(`${origin}/responsive-sidebar-design`);

      assert.equal(
        response?.status(),
        200,
        `Post page returned HTTP ${response?.status()}`
      );

      await page.waitForSelector('pre.astro-code');

      assert.equal(
        await page
          .locator('html')
          .evaluate((el) => getComputedStyle(el).colorScheme),
        theme
      );

      /* ── Code title ── */

      const titles = page.locator(
        '[data-post-body] figure.code-figure > figcaption.code-title'
      );

      assert.ok(await titles.count(), 'Code title should exist');
      assert.ok((await titles.first().textContent())?.trim());

      /* ── Shiki syntax highlighting ── */

      const pre = page.locator('[data-post-body] pre.astro-code').first();

      assert.ok(
        await pre.locator('code .line').count(),
        'Shiki lines should exist'
      );

      assert.ok(
        await pre.locator('code span[style]').count(),
        'Shiki tokens should exist'
      );

      const colors = await pre.evaluate((element) => {
        const token = element.querySelector('code span[style]');

        return {
          body: getComputedStyle(element.closest('.prose')).color,
          bg: getComputedStyle(element).backgroundColor,
          fg: token ? getComputedStyle(token).color : null,
        };
      });

      assert.notEqual(colors.bg, 'rgba(0, 0, 0, 0)');
      assert.ok(colors.fg, 'Shiki token color should exist');

      themeColors.set(`${width}-${theme}`, colors);

      /* ── Code overflow / keyboard ── */

      await pre.locator('code').evaluate((code) => {
        code.textContent = 'x'.repeat(500);
      });

      assert.ok(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth
        ),
        'Code should not overflow the page'
      );

      assert.ok(
        await pre.evaluate(
          (element) => element.scrollWidth > element.clientWidth
        ),
        'Long code should scroll horizontally'
      );

      await pre.focus();

      assert.ok(
        await pre.evaluate((element) => element === document.activeElement),
        'Code block should be keyboard-focusable'
      );

      await page.keyboard.press('ArrowRight');

      await page.waitForFunction(
        () =>
          document.querySelector('[data-post-body] pre.astro-code')
            ?.scrollLeft > 0
      );

      /* ── Search modal ── */

      const opener = page.locator('[data-search-open]').first();

      await opener.click();

      const input = page.locator('[data-search-input]');

      assert.ok(
        await input.evaluate((element) => element === document.activeElement)
      );

      await input.fill('astro');

      await page.waitForFunction(() =>
        document
          .querySelector('[data-search-status]')
          .textContent.includes('검색 결과')
      );

      assert.ok(await page.locator('[data-search-result]').count());
      assert.ok((await page.locator('[data-search-result]').count()) <= 10);

      /* ── Focus trap ── */

      for (let i = 0; i < 15; i++) {
        await page.keyboard.press('Tab');

        assert.ok(
          await page.evaluate(() =>
            document
              .querySelector('[data-search-modal]')
              .contains(document.activeElement)
          )
        );
      }

      /* ── Arrow navigation ── */

      await input.focus();
      await input.press('ArrowDown');

      assert.ok(
        await page
          .locator('[data-search-result]')
          .first()
          .evaluate((element) => element === document.activeElement)
      );

      await page.keyboard.press('ArrowUp');

      assert.ok(
        await page
          .locator('[data-search-result]')
          .last()
          .evaluate((element) => element === document.activeElement)
      );

      /* ── Escape / focus restore ── */

      await page.keyboard.press('Escape');

      await page.waitForFunction(
        () => !document.querySelector('[data-search-modal]').open
      );

      assert.ok(
        await opener.evaluate((element) => element === document.activeElement)
      );

      /* ── Ctrl+K / empty result ── */

      await page.keyboard.press('Control+k');
      await input.fill('qzxwvqqq');

      await page.waitForFunction(
        () => !document.querySelector('[data-empty]').hidden
      );

      assert.equal(
        await page.locator('[data-search-error]').isVisible(),
        false
      );

      if (width === 390) {
        await page
          .locator('[data-search-modal] button[aria-label="닫기"]')
          .tap();
      } else {
        await page.keyboard.press('Escape');
      }

      await opener.click();
      await page.mouse.click(4, 4);
      await page.waitForFunction(
        () => !document.querySelector('[data-search-modal]').open
      );
      assert.ok(await opener.evaluate((el) => el === document.activeElement));

      /* ── Meta+K / search navigation ── */

      await page.keyboard.press('Meta+k');

      assert.ok(
        await input.evaluate((element) => element === document.activeElement)
      );

      await input.fill('react');

      await page.waitForFunction(() =>
        document.querySelector('[data-search-result]')
      );

      const target = await page
        .locator('[data-search-result]')
        .first()
        .getAttribute('href');

      await input.press('ArrowDown');
      await page.keyboard.press('Enter');

      await page.waitForURL(
        (url) =>
          url.pathname.replace(/\/$/, '') ===
          new URL(target, origin).pathname.replace(/\/$/, '')
      );

      await page.waitForLoadState('domcontentloaded');

      assert.deepEqual(errors, []);

      console.log(
        `PASS ${width}px ${theme}: Shiki, code title, theme, overflow, Pagefind, focus trap/restore, Ctrl+K/Meta+K.`
      );

      await ctx.close();
    }
  }

  /* ── Light / dark theme comparison ── */

  const lightColors = themeColors.get('390-light');
  const darkColors = themeColors.get('390-dark');

  assert.notDeepEqual(lightColors, darkColors);
  assert.notEqual(lightColors.bg, darkColors.bg);
  assert.notEqual(lightColors.body, darkColors.body);
  assert.notEqual(lightColors.fg, darkColors.fg);

  /* ── Highlighted lines ── */

  for (const theme of ['light', 'dark']) {
    const highlightCtx = await context({ colorScheme: theme });
    const highlightPage = await highlightCtx.newPage();
    const response = await highlightPage.goto(`${origin}/astro-mdx-blog-setup`);

    assert.equal(
      response?.status(),
      200,
      `Highlight page returned HTTP ${response?.status()}`
    );

    const highlightedLines = highlightPage.locator(
      'pre.astro-code .line.highlighted'
    );

    assert.ok(await highlightedLines.count(), 'Highlighted lines should exist');

    const background = await highlightedLines
      .first()
      .evaluate((line) => getComputedStyle(line).backgroundColor);

    assert.notEqual(
      background,
      'rgba(0, 0, 0, 0)',
      'Highlighted line should have a background'
    );

    console.log(`PASS ${theme}: highlighted lines and background.`);

    const nextTheme = theme === 'dark' ? 'light' : 'dark';
    await highlightPage.emulateMedia({ colorScheme: nextTheme });
    await highlightPage.waitForFunction(
      (next) => getComputedStyle(document.documentElement).colorScheme === next,
      nextTheme
    );
    assert.notEqual(
      await highlightedLines
        .first()
        .evaluate((line) => getComputedStyle(line).backgroundColor),
      background
    );

    await highlightCtx.close();
  }

  /* ── Search error / retry / stale responses ── */

  const ctx = await context();
  const page = await ctx.newPage();

  await page.route('**/pagefind/pagefind.js', (route) =>
    route.fulfill({
      contentType: 'text/javascript',
      body: `let fail=true; export async function search(q) { if(q==='retry' && fail){fail=false;throw Error('offline')}; await new Promise(r=>setTimeout(r,q==='old'?300:20)); return {results:[{data:async()=>({url:'/about',meta:{title:q},excerpt:'result'})}]}; }`,
    })
  );

  await page.goto(origin);
  await page.locator('[data-search-open]').first().click();

  const input = page.locator('[data-search-input]');

  await input.fill('retry');

  await page.waitForFunction(
    () => !document.querySelector('[data-search-error]').hidden
  );

  assert.equal(await page.locator('[data-empty]').isVisible(), false);

  await page.locator('[data-search-retry]').click();

  await page.waitForFunction(() =>
    document.querySelector('[data-search-result]')
  );

  assert.equal(await page.locator('[data-search-error]').isVisible(), false);

  /* ── Response ordering ── */

  await input.fill('old');
  await page.waitForTimeout(200);
  await input.fill('new');
  await page.waitForTimeout(500);

  assert.equal(
    await page.locator('[data-search-result] span').first().textContent(),
    'new'
  );

  /* ── Close while a request is pending ── */

  await input.fill('old');
  await page.waitForTimeout(180);

  await page.keyboard.press('Escape');
  await page.keyboard.press('Control+k');
  await page.waitForTimeout(350);

  assert.equal(await page.locator('[data-search-result]').count(), 0);
  assert.equal(await input.inputValue(), '');

  console.log(
    'PASS search error/retry recovery, response ordering, close during pending request.'
  );

  await ctx.close();
} finally {
  await browser?.close();
  await new Promise((resolve) => server.close(resolve));
}
