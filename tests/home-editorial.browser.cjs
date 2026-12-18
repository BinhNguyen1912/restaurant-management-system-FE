const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { chromium } = require(
  process.env.PLAYWRIGHT_MODULE ||
    'D:/res-mana-system/.ux-probe/node_modules/playwright-core',
);
const base = process.env.TEST_BASE_URL || 'http://127.0.0.1:3102';
let browser;
before(async () => {
  browser = await chromium.launch({
    executablePath:
      process.env.CHROME_PATH ||
      'C:/Program Files/Google/Chrome/Application/chrome.exe',
    headless: true,
  });
});
after(async () => {
  await browser?.close();
});

for (const viewport of [
  { width: 360, height: 740 },
  { width: 390, height: 844 },
  { width: 768, height: 1024 },
  { width: 1440, height: 900 },
  { width: 1920, height: 1080 },
]) {
  test(
    `editorial layout and images fit ${viewport.width}x${viewport.height}`,
    { timeout: 90000 },
    async () => {
      const { page, context, errors } = await open(viewport);
      try {
        assert.equal(await page.locator('header:visible').count(), 1);
        assert.equal(await page.locator('footer:visible').count(), 1);
        for (const selector of [
          '#home',
          '#story',
          '#menu',
          '#philosophy',
          '#regions',
          '#gallery',
          '#workflow',
          '.closing',
        ]) {
          await page.locator(selector).scrollIntoViewIfNeeded();
          assert.ok(
            await page.evaluate(
              () => document.documentElement.scrollWidth <= innerWidth + 1,
            ),
            `horizontal overflow at ${selector}`,
          );
        }
        await page.locator('img').evaluateAll(async (images) => {
          await Promise.all(
            images.map(async (img) => {
              img.loading = 'eager';
              try {
                await img.decode();
              } catch {}
            }),
          );
        });
        const badImages = await page
          .locator('img')
          .evaluateAll((images) =>
            images
              .filter((img) => !img.complete || img.naturalWidth === 0)
              .map((img) => img.getAttribute('src')),
          );
        assert.deepEqual(badImages, []);
        const heroPixels = await page
          .locator('#home img')
          .evaluate(async (img) => {
            const decoded = new Image();
            decoded.src = img.currentSrc;
            await decoded.decode();
            return decoded.naturalWidth;
          });
        assert.ok(
          heroPixels >=
            Math.min(
              1672,
              Math.max(viewport.width, (viewport.height * 1672) / 941),
            ) *
              0.9,
          `hero image is undersized: ${heroPixels}px`,
        );
        assert.deepEqual(errors, []);
        await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }));
        await page.screenshot({
          path: `.t/home-current-${viewport.width}.png`,
        });
      } finally {
        await context.close();
      }
    },
  );
}

async function open(
  viewport = { width: 1440, height: 900 },
  reducedMotion = 'no-preference',
  waitIntro = true,
) {
  const context = await browser.newContext({
    viewport,
    reducedMotion,
    locale: 'vi-VN',
  });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.route('**/*', (route) => {
    const url = new URL(route.request().url());
    return url.origin === new URL(base).origin ||
      ['data:', 'blob:'].includes(url.protocol)
      ? route.continue()
      : route.abort();
  });
  await page.goto(base, { waitUntil: 'networkidle' });
  // Motion always plays (see home.css), and the intro keeps the page inert while
  // it runs; wait it out unless the caller is testing the intro itself.
  if (waitIntro)
    await page.waitForSelector('.editorial-intro', {
      state: 'detached',
      timeout: 8000,
    });
  return { page, context, errors };
}

test(
  'primary navigation is readable in full at every width',
  { timeout: 120000 },
  async () => {
    // Regression: an `overflow-x: auto` + `nowrap` nav clipped labels mid-word
    // between 360px and 1024px, and the hidden scrollbar left no way to read them.
    for (const width of [360, 390, 430, 768, 900, 1024, 1440]) {
      const { page, context, errors } = await open({ width, height: 900 });
      try {
        const nav = page.locator('.editorial-header nav');
        const box = await nav.evaluate((el) => ({
          clipped: el.scrollWidth > el.clientWidth + 1,
          links: el.querySelectorAll('a').length,
        }));
        assert.equal(box.clipped, false, `nav clipped at ${width}px`);
        assert.equal(box.links, 6, `nav lost a link at ${width}px`);
        // Every label must sit inside the viewport, not past its right edge.
        const offscreen = await nav.evaluate((el) =>
          [...el.querySelectorAll('a')]
            .filter((a) => {
              const r = a.getBoundingClientRect();
              return r.right > innerWidth + 1 || r.left < -1;
            })
            .map((a) => a.textContent),
        );
        assert.deepEqual(offscreen, [], `nav link offscreen at ${width}px`);
        assert.deepEqual(errors, []);
      } finally {
        await context.close();
      }
    }
  },
);

test(
  'homepage presents the source editorial story and retains the workflow',
  { timeout: 90000 },
  async () => {
    const { page, context, errors } = await open();
    try {
      assert.match(
        await page.locator('h1').innerText(),
        /Hương vị\s+của ký ức\./i,
      );
      const body = await page.locator('body').innerText();
      for (const phrase of [
        'Từ căn bếp',
        'Những vị',
        'Giữ vị.',
        'hương vị Việt',
        'Phở bò.',
        'Từng góc nhỏ',
        'Không chỉ là',
        'Chậm lại.',
        'Hẹn gặp bạn',
        'vận hành ra sao',
      ]) {
        assert.ok(
          body.toLowerCase().includes(phrase.toLowerCase()),
          `Missing editorial content: ${phrase}`,
        );
      }
      assert.equal(await page.locator('h1').count(), 1);
      assert.equal(
        await page.getByRole('tablist', { name: 'Các bước vận hành' }).count(),
        1,
      );
      assert.deepEqual(errors, []);
    } finally {
      await context.close();
    }
  },
);

test(
  'preserved workflow supports keyboard tabs and illustration hotspots',
  { timeout: 60000 },
  async () => {
    const { page, context, errors } = await open();
    try {
      const tabs = page
        .getByRole('tablist', { name: 'Các bước vận hành' })
        .getByRole('tab');
      await tabs.first().focus();
      await page.keyboard.press('End');
      assert.equal(await tabs.last().getAttribute('aria-selected'), 'true');
      await page.keyboard.press('ArrowRight');
      assert.equal(await tabs.first().getAttribute('aria-selected'), 'true');
      await page.locator('#workflow .zone').nth(1).click();
      assert.equal(await tabs.nth(1).getAttribute('aria-selected'), 'true');
      // The panel swap is animated, so the accessible panel count settles a beat later.
      await page
        .getByRole('tabpanel')
        .first()
        .waitFor({ state: 'visible', timeout: 5000 });
      assert.equal(await page.getByRole('tabpanel').count(), 1);
      assert.ok(
        await page
          .locator('#workflow img')
          .evaluate((img) => img.complete && img.naturalWidth > 0),
      );
      await page
        .locator('#workflow')
        .screenshot({ path: '.t/home-workflow-current.png' });
      assert.deepEqual(errors, []);
    } finally {
      await context.close();
    }
  },
);

for (const viewport of [
  { width: 1440, height: 900 },
  { width: 390, height: 844 },
]) {
  test(
    `intro, reversible story and header motion work at ${viewport.width}`,
    { timeout: 60000 },
    async () => {
      const { page, context, errors } = await open(
        viewport,
        'no-preference',
        false,
      );
      try {
        assert.equal(
          await page
            .locator('.editorial-content')
            .first()
            .evaluate((el) => el.inert),
          true,
        );
        await page.keyboard.press('Tab');
        assert.equal(
          await page.evaluate(() => document.activeElement?.className),
          'intro-skip',
        );
        await page.keyboard.press('Tab');
        await page.waitForSelector('.editorial-intro', {
          state: 'detached',
          timeout: 6000,
        });
        assert.equal(
          await page
            .locator('.editorial-content')
            .first()
            .evaluate((el) => el.inert),
          false,
        );
        const initialHero = await page
          .locator('.hero-photo')
          .evaluate((el) => getComputedStyle(el).transform);
        const story = await page.locator('#story').evaluate((el) => ({
          top: el.getBoundingClientRect().top + scrollY,
          distance: el.offsetHeight - innerHeight,
        }));
        const sample = async (progress) => {
          await page.evaluate(
            (y) => scrollTo({ top: y, behavior: 'instant' }),
            story.top + story.distance * progress,
          );
          await page.waitForTimeout(150);
          return page.locator('.story-picture').evaluate((el) => ({
            width: el.getBoundingClientRect().width,
            height: el.getBoundingClientRect().height,
            lines: [...el.querySelectorAll('.story-lines p')].map((p) =>
              Number(getComputedStyle(p).opacity),
            ),
          }));
        };
        const start = await sample(0);
        const end = await sample(0.95);
        assert.ok(end.width > start.width + viewport.width * 0.1);
        assert.ok(end.height > start.height + viewport.height * 0.2);
        assert.ok(
          end.lines.every((opacity) => opacity > 0.99),
          'all three story lines should resolve',
        );
        assert.ok(
          start.lines[2] < 0.05,
          'last line must not appear before its beat',
        );
        assert.equal(
          await page.locator('.editorial-header').evaluate((el) => el.inert),
          true,
        );
        assert.notEqual(
          await page
            .locator('.hero-photo')
            .evaluate((el) => getComputedStyle(el).transform),
          initialHero,
        );
        // Sticky pin is the whole point of the three-beat story: without it the frame
        // scrolls away and leaves a blank paper gap (body overflow-x:hidden used to
        // turn body into a scroll container and silently kill sticky).
        await page.evaluate(
          (y) => scrollTo({ top: y, behavior: 'instant' }),
          story.top + story.distance * 0.5,
        );
        await page.waitForTimeout(150);
        assert.ok(
          Math.abs(
            await page
              .locator('.story-frame')
              .evaluate((el) => el.getBoundingClientRect().top),
          ) < 2,
          'story frame must stay pinned while its section scrolls',
        );
        const reversed = await sample(0);
        assert.ok(
          Math.abs(reversed.width - start.width) < 2,
          'reverse scroll must restore picture frame',
        );
        await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }));
        await page.waitForTimeout(150);
        assert.equal(
          await page.locator('.editorial-header').evaluate((el) => el.inert),
          false,
        );
        await page.locator('#philosophy').scrollIntoViewIfNeeded();
        await page.waitForFunction(
          () =>
            Number(
              getComputedStyle(document.querySelector('#philosophy .reveal'))
                .opacity,
            ) > 0.99,
        );
        assert.deepEqual(errors, []);
      } finally {
        await context.close();
      }
    },
  );
}

test(
  'food rail and gallery respond to buttons, keyboard and dragging',
  { timeout: 60000 },
  async () => {
    const { page, context, errors } = await open({ width: 390, height: 844 });
    try {
      const food = page.getByRole('region', {
        name: 'Danh sách món — dùng phím mũi tên để cuộn',
      });
      await food.scrollIntoViewIfNeeded();
      await page.getByRole('button', { name: 'Món tiếp', exact: true }).click();
      await page.waitForFunction(
        () => document.querySelector('#menu .rail').scrollLeft > 50,
      );
      await food.focus();
      await page.keyboard.press('Home');
      await page.waitForFunction(
        () => document.querySelector('#menu .rail').scrollLeft < 2,
      );
      const gallery = page.getByRole('region', {
        name: 'Khoảnh khắc Qrder — ảnh minh họa',
      });
      await gallery.scrollIntoViewIfNeeded();
      await page.getByRole('button', { name: 'Ảnh tiếp theo' }).click();
      await page.waitForFunction(
        () =>
          document.querySelector('.gallery-caption').textContent ===
          'Bàn tay người đầu bếp',
      );
      await gallery.focus();
      await page.keyboard.press('End');
      await page.waitForFunction(
        () =>
          document.querySelector('.gallery-caption').textContent ===
          'Bánh xèo vàng giòn',
      );
      assert.equal(
        await page.getByRole('button', { name: 'Ảnh tiếp theo' }).isDisabled(),
        true,
      );
      await page
        .getByRole('button', { name: 'Xem Không gian bàn ăn', exact: true })
        .click();
      await page.waitForFunction(
        () =>
          document.querySelector('.gallery-caption').textContent ===
          'Không gian bàn ăn',
      );
      const rail = page.locator('.gallery-main');
      /*
       * Đưa rail vào giữa màn hình bằng cách cuộn TRANG, không dùng `scrollIntoViewIfNeeded`.
       *
       * `scrollIntoViewIfNeeded` trên một phần tử `overflow-x: auto` sẽ cuộn chính nó theo chiều
       * ngang để "lộ ra", tức là xoá luôn vị trí slide vừa chọn — sai hướng hoàn toàn. Ở đây chỉ
       * cần rail nằm trong tầm mắt để chuột kéo được.
       *
       * Vì sao phải làm: bấm `End` ở trên cuộn trang xuống đáy gallery, đẩy rail lên `y = -350`
       * (ngoài viewport). `page.mouse` vẫn gửi được sự kiện ở toạ độ âm nhưng trình duyệt không
       * cuộn phần tử không nhìn thấy, nên cú kéo không làm gì — đây là nguồn flaky đã đo được
       * (pass khi `y = 202`, fail khi `y = -350`).
       */
      await rail.evaluate((el) => {
        const rect = el.getBoundingClientRect();
        const target = rect.top + window.scrollY - (window.innerHeight - rect.height) / 2;
        window.scrollTo({ top: target, behavior: 'instant' });
      });
      const box = await rail.boundingBox();
      assert.ok(
        box && box.y > 0 && box.y + box.height <= 844,
        `rail phải nằm trong viewport để kéo được, nhận y=${box?.y}`,
      );
      await page.mouse.move(box.x + box.width - 15, box.y + 45);
      await page.mouse.down();
      await page.mouse.move(box.x + 10, box.y + 45, { steps: 12 });
      await page.mouse.up();
      await page.waitForFunction(
        () =>
          document.querySelector('.gallery-caption').textContent ===
          'Bàn tay người đầu bếp',
      );
      assert.equal(
        await page.locator('.gallery-thumb[aria-current="true"]').count(),
        1,
      );
      assert.equal(
        await page
          .locator('.gallery-thumbs')
          .evaluate((el) => getComputedStyle(el).touchAction),
        'auto',
      );
      assert.deepEqual(errors, []);
    } finally {
      await context.close();
    }
  },
);

test(
  'navigation hands the chrome over and back without leaving the page inert',
  { timeout: 90000 },
  async () => {
    // The homepage deliberately keeps its motion under `reduce` (see home.css), so
    // this asserts the route handoff: exactly one usable chrome on each side, and no
    // leftover inert/scroll state from the intro that runs on every route change.
    const { page, context, errors } = await open(
      { width: 1440, height: 900 },
      'reduce',
    );
    try {
      // Motion plays even under `reduce`, so the intro must finish before the page
      // behind it becomes reachable.
      await page.waitForSelector('.editorial-intro', {
        state: 'detached',
        timeout: 8000,
      });
      await page
        .getByRole('navigation', { name: 'Điều hướng chính' })
        .getByRole('link', { name: 'Giới thiệu', exact: true })
        .click();
      await page.waitForURL('**/about');
      // /about shares the editorial chrome, so it keeps that header rather than the
      // shared Tailwind one; what must hold is a single, reachable, non-inert chrome.
      assert.equal(await page.locator('header:visible').count(), 1);
      assert.equal(await page.locator('footer:visible').count(), 1);
      assert.equal(await page.locator('.editorial-header').count(), 1);
      assert.equal(
        await page.locator('header').evaluate((el) => el.inert),
        false,
      );
      assert.notEqual(
        await page
          .locator('body')
          .evaluate((el) => getComputedStyle(el).overflow),
        'hidden',
      );
      await page.goBack({ waitUntil: 'networkidle' });
      await page.waitForSelector('#hero-title');
      // Going back remounts the homepage, so the intro plays again; what must hold is
      // that it finishes on its own and leaves the content reachable.
      await page.waitForSelector('.editorial-intro', {
        state: 'detached',
        timeout: 8000,
      });
      assert.equal(await page.locator('header:visible').count(), 1);
      assert.equal(
        await page
          .locator('.editorial-content')
          .first()
          .evaluate((el) => el.inert),
        false,
      );
      assert.deepEqual(errors, []);
    } finally {
      await context.close();
    }
  },
);

// The text pages linked from the homepage share its editorial chrome. They used to
// render a second Tailwind header from the public layout, and their first line sat
// under the fixed pill on short/mobile viewports.
for (const path of ['/about', '/privacy-policy', '/term-of-service']) {
  test(
    `${path} uses the shared editorial chrome`,
    { timeout: 90000 },
    async () => {
      for (const viewport of [
        { width: 360, height: 740 },
        { width: 390, height: 667 },
        { width: 1440, height: 900 },
      ]) {
        const context = await browser.newContext({
          viewport,
          locale: 'vi-VN',
        });
        const page = await context.newPage();
        const errors = [];
        page.on('pageerror', (error) => errors.push(error.message));
        try {
          await page.route('**/*', (route) => {
            const url = new URL(route.request().url());
            return url.origin === new URL(base).origin ||
              ['data:', 'blob:'].includes(url.protocol)
              ? route.continue()
              : route.abort();
          });
          const response = await page.goto(`${base}${path}`, {
            waitUntil: 'networkidle',
          });
          assert.equal(response.status(), 200);
          // Exactly one chrome: neither the shared layout nor this page may double up.
          assert.equal(await page.locator('header').count(), 1, 'header count');
          assert.equal(await page.locator('footer').count(), 1, 'footer count');
          assert.equal(
            await page.locator('.editorial-header').count(),
            1,
            'editorial header missing',
          );
          assert.equal(
            await page.evaluate(
              () => document.documentElement.scrollWidth <= innerWidth + 1,
            ),
            true,
            'horizontal overflow',
          );
          // The fixed pill must not cover the first line of reading matter.
          const overlap = await page.evaluate(() => {
            const header = document.querySelector('.editorial-header');
            const first = document.querySelector('.prose h1, .prose > small');
            if (!header || !first) return 'missing content';
            return (
              header.getBoundingClientRect().bottom -
              first.getBoundingClientRect().top
            );
          });
          assert.ok(
            typeof overlap === 'number' && overlap <= 0,
            `content starts under the header: ${overlap}`,
          );
          assert.equal(await page.locator('h1').count(), 1, 'h1 count');
          assert.deepEqual(errors, []);
        } finally {
          await context.close();
        }
      }
    },
  );
}

/*
 * The header is one design across every editorial route, so it must resolve to one
 * typeface everywhere.
 *
 * Regression: the Lora stack was scoped to `.qrder-homepage`, while the editorial root
 * declared Onest. `/` therefore looked right, but `/about`, `/privacy-policy`,
 * `/term-of-service` and `/booking` rendered the brand in Lora italic (its own rule) next
 * to a nav, search field and button still inheriting Onest — measured as Lora: 2 /
 * Onest: 10 inside a single header bar.
 */
for (const path of ['/', '/about', '/privacy-policy', '/term-of-service']) {
  test(
    `${path} renders the header in a single typeface`,
    { timeout: 90000 },
    async () => {
      for (const width of [390, 1440]) {
        const context = await browser.newContext({
          viewport: { width, height: 900 },
          locale: 'vi-VN',
        });
        const page = await context.newPage();
        try {
          await page.route('**/*', (route) => {
            const url = new URL(route.request().url());
            return url.origin === new URL(base).origin ||
              ['data:', 'blob:'].includes(url.protocol)
              ? route.continue()
              : route.abort();
          });
          await page.goto(`${base}${path}`, { waitUntil: 'networkidle' });
          await page.waitForSelector('.editorial-intro', {
            state: 'detached',
            timeout: 8000,
          });
          const families = await page.evaluate(() => {
            const sets = new Set();
            document
              .querySelectorAll('.editorial-header, .editorial-header *')
              .forEach((el) => {
                const style = getComputedStyle(el);
                if (style.display === 'none' || !el.textContent.trim()) return;
                sets.add(style.fontFamily.split(',')[0].replace(/["']/g, ''));
              });
            return [...sets];
          });
          assert.deepEqual(
            families,
            ['Lora'],
            `header mixes typefaces at ${width}px: ${JSON.stringify(families)}`,
          );
        } finally {
          await context.close();
        }
      }
    },
  );
}

for (const width of [390, 1440])
  test(
    `the intro is the first thing on screen at ${width}`,
    { timeout: 60000 },
    async () => {
      /*
       * Regression: the homepage started with `useState<boolean|null>(null)` and only
       * turned the intro on in an effect after hydration, so the server shipped no intro
       * at all. Measured on a cold load: hero in the DOM at 297ms, first paint 628ms,
       * intro appearing at 926ms — the visitor saw the finished homepage for roughly a
       * second and then the intro slammed down over it.
       *
       * The property that matters is "the intro is in the HTML the server sends", so this
       * asserts exactly that on the raw response. It used to sample a requestAnimationFrame
       * callback instead, which raced the streaming document: the callback can fire against
       * a not-yet-parsed body and read `null` even though the intro is on its way. Checking
       * the response has no such race and fails for the right reason.
       */
      const context = await browser.newContext({
        viewport: { width, height: 900 },
        locale: 'vi-VN',
      });
      try {
        const response = await context.request.get(base);
        assert.equal(response.status(), 200);
        const html = await response.text();
        assert.match(
          html,
          /class="[^"]*editorial-intro/,
          'the server must render the intro, otherwise it can only appear after hydration',
        );
      } finally {
        await context.close();
      }
    },
  );

test(
  'the intro plays once per page load, and not again on client navigation',
  { timeout: 90000 },
  async () => {
    /*
     * "Once" means once per VISIT, not once per tab.
     *
     * Regression: the flag lived in `sessionStorage`, which lasts as long as the tab does.
     * Anyone who had seen the intro once never saw it again in that tab — not on reload,
     * not the next day — with no way to reset it short of closing the tab. Reported as
     * "sao giờ không thấy chạy intro".
     *
     * The flag is now a module variable: it survives client-side navigation (leaving `/`
     * and coming back does not replay the intro) but resets on every reload, so arriving
     * at the site always plays it once.
     */
    const context = await browser.newContext({
      viewport: { width: 1440, height: 900 },
      locale: 'vi-VN',
    });
    const page = await context.newPage();
    try {
      await page.route('**/*', (route) => {
        const url = new URL(route.request().url());
        return url.origin === new URL(base).origin ||
          ['data:', 'blob:'].includes(url.protocol)
          ? route.continue()
          : route.abort();
      });

      // 1) First arrival: the intro plays and closes itself.
      await page.goto(base, { waitUntil: 'load' });
      await page.waitForSelector('.editorial-intro', {
        state: 'detached',
        timeout: 20000,
      });

      // 2) Same session, client-side navigation away and back: no replay.
      await page
        .getByRole('navigation', { name: 'Điều hướng chính' })
        .getByRole('link', { name: 'Giới thiệu', exact: true })
        .click();
      await page.waitForURL('**/about');
      await page.goBack({ waitUntil: 'load' });
      await page.waitForSelector('#hero-title');
      assert.equal(
        await page.locator('.editorial-intro').count(),
        0,
        'client navigation back to / replayed the intro',
      );

      // 3) Reload: the flag resets, so arriving at the site plays it once again.
      await page.reload({ waitUntil: 'commit' });
      await page.waitForSelector('.editorial-intro', { timeout: 20000 });
      assert.equal(
        await page.locator('.editorial-intro').count(),
        1,
        'a reload must replay the intro — it is once per visit, not once per tab',
      );
    } finally {
      await context.close();
    }
  },
);

for (const width of [390, 1440])
  test(
    `the pill header hides on downward scroll and returns on upward scroll at ${width}`,
    { timeout: 90000 },
    async () => {
      // Regression: the header used to hide on the story boundary and never come back, because the
      // exit blend was computed from the story's position instead of the scroll direction — once the
      // story scrolled fully past, the header stayed translated out for the rest of the page.
      const { page, context, errors } = await open({ width, height: 900 });
      try {
        const read = () =>
          page.evaluate(() => {
            const header = document.querySelector('.editorial-header');
            const style = getComputedStyle(header);
            return {
              y: Math.round(window.scrollY),
              opacity: Number(style.opacity),
              inert: header.inert,
            };
          });

        assert.equal(
          (await read()).opacity,
          1,
          'header hidden at the top of the page',
        );

        for (let step = 0; step < 12; step += 1) {
          await page.mouse.wheel(0, 300);
          await page.waitForTimeout(50);
        }
        await page.waitForTimeout(350);
        const scrolledDown = await read();
        assert.ok(
          scrolledDown.y > 1000,
          'did not scroll far enough to test hiding',
        );
        assert.equal(
          scrolledDown.opacity,
          0,
          'header still visible after scrolling down',
        );
        assert.equal(
          scrolledDown.inert,
          true,
          'hidden header still reachable by keyboard',
        );

        // A small upward scroll must reveal navigation here, not only near the hero.
        for (let step = 0; step < 2; step += 1) {
          await page.mouse.wheel(0, -300);
          await page.waitForTimeout(50);
        }
        await page.waitForTimeout(350);
        const scrolledUp = await read();
        assert.ok(scrolledUp.y < scrolledDown.y, 'did not scroll back up');
        assert.ok(scrolledUp.y > 1500, 'must still be well below the hero');
        assert.equal(
          scrolledUp.opacity,
          1,
          'header did not return after scrolling up',
        );
        assert.equal(scrolledUp.inert, false, 'returned header is still inert');

        assert.deepEqual(errors, []);
      } finally {
        await context.close();
      }
    },
  );

/*
 * The whole landing page is a full-bleed editorial scroll.
 *
 * It used to wrap every layer from the menu down in a `min(1200px, ...)` frame so they lined up.
 * That frame is gone: the dark bands (.values, .commitment, .closing) were being cut into panels
 * stuck on a paper background, and .spotlight/.feature photos floated in from the screen edge.
 * Now every layer and the footer reach the viewport edge, and each section owns its own padding.
 *
 * What must still hold is the part the frame was really protecting: content never runs flush to
 * the screen edge, and nothing overflows horizontally.
 */
test(
  'homepage layers are full bleed while their content keeps a gutter',
  { timeout: 90000 },
  async () => {
    for (const width of [390, 1440, 1920]) {
      const { page, context } = await open({ width, height: 900 });
      try {
        for (const selector of [
          '#home',
          '#story',
          '#menu',
          '#philosophy',
          '#regions',
          '.spotlight',
          '#gallery',
          '.commitment',
          '.qrder-home',
          '#space',
          '.closing',
          'footer',
        ]) {
          const box = await page.locator(selector).boundingBox();
          assert.ok(box, `missing ${selector}`);
          assert.ok(box.x <= 1, `${selector} is not flush left at ${width}`);
          assert.ok(
            Math.abs(box.width - width) < 2,
            `${selector} is not full bleed at ${width} (${box.width}px)`,
          );
        }

        /*
         * Full bleed is the band, not the text. Each layer's own padding must keep reading matter
         * off the edges — the old frame satisfied this implicitly by being narrower.
         */
        const insets = await page.evaluate(() => {
          const read = (selector) => {
            const box = document
              .querySelector(selector)
              ?.getBoundingClientRect();
            return box
              ? {
                  left: Math.round(box.x),
                  right: Math.round(innerWidth - box.right),
                }
              : null;
          };
          return [
            '#menu .section-heading',
            '.values .values-intro',
            '.commitment p',
            '#space article h2',
            'footer .footer-top',
          ].map((selector) => ({ selector, box: read(selector) }));
        });
        for (const { selector, box } of insets) {
          assert.ok(box, `missing content in ${selector}`);
          assert.ok(
            box.left >= 12,
            `${selector} needs a left gutter at ${width} (${box.left}px)`,
          );
          assert.ok(
            box.right >= 12,
            `${selector} needs a right gutter at ${width} (${box.right}px)`,
          );
        }

        /*
         * On very wide screens the gutter is `max(6%, (100% - 1480px) / 2)`, so the reading measure
         * stops growing instead of stretching a paragraph across a 2560px monitor.
         */
        for (const wide of [1920]) {
          if (width !== wide) continue;
          const heading = await page
            .locator('#menu .section-heading')
            .boundingBox();
          assert.ok(
            heading.width <= 1481,
            `reading measure exceeds 1480px at ${width} (${heading.width}px)`,
          );
        }

        assert.equal(
          await page.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth + 1,
          ),
          true,
          `horizontal overflow at ${width}`,
        );
      } finally {
        await context.close();
      }
    }
  },
);

/*
 * The footer is a real second navigation, not a copy of the header's.
 *
 * Regression: the narrow-width rule that drops the header's last nav link to make room for the
 * search box was written as an unscoped `nav a:last-child`. Once the footer grew a `<nav>` of its
 * own, that rule deleted the last link of every group — "Cách gọi món", "Đăng nhập", "Điều khoản
 * dịch vụ" vanished at 390px, and the surviving links measured 0x0 in a collapsed grid column.
 */
for (const width of [390, 1440])
  test(
    `the footer keeps every grouped link readable at ${width}`,
    { timeout: 90000 },
    async () => {
      const { page, context, errors } = await open({ width, height: 900 });
      try {
        const groups = await page.locator('footer .footer-group').count();
        assert.ok(groups >= 3, `expected 3 footer groups, got ${groups}`);
        const links = await page
          .locator('footer .footer-group a')
          .evaluateAll((nodes) =>
            nodes.map((node) => {
              const box = node.getBoundingClientRect();
              return {
                label: node.textContent.trim(),
                width: Math.round(box.width),
                height: Math.round(box.height),
                display: getComputedStyle(node).display,
              };
            }),
          );
        assert.equal(links.length, 9, 'footer lost a grouped link');
        for (const link of links) {
          assert.notEqual(
            link.display,
            'none',
            `${link.label} is display:none`,
          );
          assert.ok(
            link.width > 0 && link.height > 0,
            `${link.label} collapsed to ${link.width}x${link.height} at ${width}`,
          );
        }
        /*
         * Header và footer đều là `<nav>`, và bản sửa này không được phép làm mất link của bên
         * nào. Footer là chỗ dễ vỡ: luật `nav a:last-child` không phạm vi từng xoá sạch cả 9 link
         * footer ở 390px vì mỗi link nằm cuối một `<li>`. Header thì luôn đủ 6 link ở mọi bề
         * ngang — thanh điều hướng xuống hàng riêng dưới 1500px nên không phải nhường chỗ nữa.
         */
        const headerLinks = await page
          .locator('.editorial-header nav a')
          .evaluateAll(
            (nodes) =>
              nodes.filter((node) => getComputedStyle(node).display !== 'none')
                .length,
          );
        assert.equal(
          headerLinks,
          6,
          `header nav kept the wrong number of links at ${width}`,
        );
        assert.deepEqual(errors, []);
      } finally {
        await context.close();
      }
    },
  );

const BOOKING_PATHS = ['/booking'];

for (const path of BOOKING_PATHS) {
  test(
    `${path} renders the public booking form without auth`,
    { timeout: 90000 },
    async () => {
      for (const viewport of [
        { width: 390, height: 844 },
        { width: 1440, height: 900 },
      ]) {
        const context = await browser.newContext({ viewport, locale: 'vi-VN' });
        const page = await context.newPage();
        const errors = [];
        page.on('pageerror', (error) => errors.push(error.message));
        try {
          /*
           * `/booking` cannot run the homepage suite's "same-origin only" route mock: branches and
           * availability come from the Nest API on another origin (`NEXT_PUBLIC_API_ENDPOINT`), so
           * aborting cross-origin requests leaves the form empty and the test would be asserting on
           * a page that never loaded its data. Allow the configured API origin, keep blocking the
           * rest (third-party scripts, analytics).
           */
          const apiOrigin = new URL(
            process.env.TEST_API_URL || 'http://localhost:4000',
          ).origin;
          await page.route('**/*', (route) => {
            const url = new URL(route.request().url());
            return url.origin === new URL(base).origin ||
              url.origin === apiOrigin ||
              ['data:', 'blob:'].includes(url.protocol)
              ? route.continue()
              : route.abort();
          });
          const response = await page.goto(`${base}${path}`, {
            waitUntil: 'networkidle',
          });
          // A guest must never be bounced to the login page from the booking flow.
          assert.equal(response.status(), 200);
          assert.equal(
            page.url().includes('/auth/login'),
            false,
            'redirected to login',
          );
          assert.equal(await page.locator('header').count(), 1, 'header count');
          assert.equal(await page.locator('footer').count(), 1, 'footer count');
          assert.equal(
            await page.evaluate(
              () => document.documentElement.scrollWidth <= innerWidth + 1,
            ),
            true,
            'horizontal overflow',
          );
          // Branches come from the public API, so the select must be populated.
          const branches = await page.locator('#branch option').count();
          assert.ok(branches > 0, 'no branch options rendered');
          /*
           * Khung giờ phụ thuộc GIỜ CHẠY THẬT: quán nghỉ lúc 23:00 và khung cuối bắt đầu 21:00, nên
           * chạy test sau 21:00 thì hôm nay không còn khung nào và trang (đúng) báo hết giờ. Chọn
           * ngày mai để test không đỏ vì đồng hồ, không phải vì code.
           */
          const tomorrow = await page.evaluate(() => {
            const d = new Date();
            d.setDate(d.getDate() + 1);
            const y = d.getFullYear();
            const m = String(d.getMonth() + 1).padStart(2, '0');
            const day = String(d.getDate()).padStart(2, '0');
            return `${y}-${m}-${day}`;
          });
          await page.fill('#date', tomorrow);
          await page
            .locator('.booking-slot')
            .first()
            .waitFor({ state: 'visible', timeout: 20000 });
          const slots = await page.locator('.booking-slot').count();
          assert.ok(slots > 0, 'no time slots rendered');
          // Submitting is blocked until a slot and the contact fields are filled.
          assert.equal(
            await page
              .locator('.booking-form button[type=submit]')
              .isDisabled(),
            true,
            'submit enabled before the form is complete',
          );
          await page.locator('.booking-slot').first().click();
          await page.fill('#name', 'Khách Kiểm Thử');
          await page.fill('#phone', '0901234567');
          assert.equal(
            await page
              .locator('.booking-form button[type=submit]')
              .isDisabled(),
            false,
            'submit still disabled after filling the form',
          );
          assert.deepEqual(errors, []);
        } finally {
          await context.close();
        }
      }
    },
  );
}
