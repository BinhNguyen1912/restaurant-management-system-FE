// Production browser seam. No new dependency; run alongside login-release.browser.cjs.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { chromium } = require(
  process.env.PLAYWRIGHT_MODULE || 'playwright-core',
);
const base = process.env.TEST_BASE_URL || 'http://localhost:3217';
const chrome =
  process.env.CHROME_PATH ||
  'C:/Program Files/Google/Chrome/Application/chrome.exe';
async function hydrate(page) {
  await page.waitForFunction(() => {
    const form = document.querySelector('form');
    return (
      form &&
      Object.keys(form).some(
        (key) =>
          key.startsWith('__reactProps$') &&
          typeof form[key]?.onSubmit === 'function',
      )
    );
  });
}
async function withPage(run) {
  const browser = await chromium.launch({
    executablePath: chrome,
    headless: true,
  });
  try {
    const page = await browser.newPage({
      viewport: { width: 1440, height: 1000 },
    });
    page.setDefaultTimeout(30000);
    try {
      await run(page);
    } finally {
      await page.unrouteAll({ behavior: 'ignoreErrors' });
    }
  } finally {
    await browser.close();
  }
}
/*
 * Hệ sinh thái mới là SVG thuần: không chunk WebGL, không canvas, không "vẽ dần bằng stroke-dashoffset
 * trên mọi đường". Ba test cũ kiểm đúng những thứ đó nên phải thay. Điều còn phải bảo vệ là:
 *  - minh hoạ hiện NGAY (không phụ thuộc tải chunk nặng, không phụ thuộc WebGL);
 *  - chuyển động có ý nghĩa và CHỈ chạy một luồng tại một thời điểm;
 *  - giảm chuyển động thì mọi animation tắt, nhưng hình vẫn còn.
 */
for (const mode of ['immediately', 'no WebGL', 'reduced motion']) {
  test(`login ecosystem renders with ${mode}`, { timeout: 30000 }, async () =>
    withPage(async (page) => {
      if (mode === 'no WebGL')
        await page.addInitScript(() => {
          HTMLCanvasElement.prototype.getContext = () => null;
        });
      if (mode === 'reduced motion')
        await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.goto(base + '/auth/login', { waitUntil: 'domcontentloaded' });

      const artwork = page.locator('[data-testid="login-ecosystem"]');
      await artwork.waitFor({ state: 'visible', timeout: 3000 });
      // Icon nghiệp vụ là <div role="img"> bọc svg của lucide, không phải <svg role="img">: đếm theo vai trò.
      const svgs = await artwork.locator('[role="img"]').count();
      assert.ok(svgs >= 9, `9 hình (1 nhà hàng + 8 nghiệp vụ), thấy ${svgs}`);

      // Không phụ thuộc canvas/WebGL ở bất kỳ chế độ nào.
      assert.equal(
        await page.locator('canvas').count(),
        0,
        'trang đăng nhập không dùng canvas',
      );

      /*
       * Chuyển động đặc trưng của sơ đồ là VÀNH QUAY (`[data-testid="login-ring"]`), không phải lớp
       * `.eco-float` cũ (lớp này đã bị xoá cùng bản thiết kế trước, nên các test cũ đỏ oan).
       */
      // `transitionProperty` vẫn là 'transform' ở mọi chế độ; cái cần kiểm là THỜI GIAN.
      const ringDuration = () =>
        artwork
          .locator('[data-testid="login-ring"]')
          .evaluate((el) => getComputedStyle(el).transitionDuration);

      if (mode === 'reduced motion') {
        /*
         * Giảm chuyển động VẪN giữ vòng quay: đó là chuyển động một trục, đều, không lặp-ngắt, và là thứ
         * duy nhất giải thích việc banner lần lượt đổi theo từng icon. Cái phải tắt là rung/phóng to/hạt.
         */
        assert.notEqual(
          await ringDuration(),
          '0s',
          'giảm chuyển động vẫn phải giữ vòng quay',
        );
        const activeAnim = await page
          .locator('.eco-module[data-active="true"]')
          .first()
          .evaluate((el) => getComputedStyle(el).animationName)
          .catch(() => 'none');
        assert.equal(
          activeAnim,
          'none',
          'giảm chuyển động phải tắt rung của icon đang sáng',
        );
        const particles = await artwork
          .locator('[data-testid="login-flow-particle"]')
          .first()
          .evaluate((el) => getComputedStyle(el).display)
          .catch(() => 'none');
        assert.equal(
          particles,
          'none',
          'giảm chuyển động phải ẩn hạt đang chảy',
        );
      } else {
        assert.notEqual(
          await ringDuration(),
          '0s',
          'vành phải chuyển vị bằng transition để thấy quay',
        );
        // Workflow: sau khi entrance xong, có ĐÚNG MỘT module được nhấn tại một thời điểm.
        await page.waitForTimeout(2200);
        const active = await page
          .locator('.eco-module[data-active="true"]')
          .count();
        assert.ok(
          active <= 1,
          `chỉ một luồng chạy tại một thời điểm, đang có ${active}`,
        );
      }

      await page.screenshot({
        path: path.join(
          os.tmpdir(),
          `login-eco-${mode.replaceAll(' ', '-')}.png`,
        ),
      });
    }),
  );
}

/*
 * Yêu cầu mới (khách chốt):
 *  - KHÔNG còn khối giới thiệu bằng chữ ở cột trái: bỏ hẳn tiêu đề, dòng phụ và câu mở đầu.
 *  - Chú thích nghiệp vụ KHÔNG nằm dưới sơ đồ nữa; nó là banner gắn ngay tại icon đang sáng.
 *  - Icon nhà ở giữa bị đánh giá là xấu: tâm phải là hình khối đồng bộ với 8 module, không phải
 *    một hình minh hoạ khác phong cách.
 */
test(
  'login drops the intro copy and shows the workflow note as a banner on the active icon',
  { timeout: 30000 },
  async () =>
    withPage(async (page) => {
      await page.goto(base + '/auth/login', { waitUntil: 'domcontentloaded' });
      await page
        .locator('[data-testid="login-ecosystem"]')
        .waitFor({ state: 'visible', timeout: 5000 });
      const body = await page.locator('body').innerText();
      for (const gone of [
        'Một nền tảng,',
        'cả nhà hàng vận hành.',
        'Hệ điều hành nhà hàng',
        'Từ lúc khách quét mã gọi món',
      ]) {
        assert.ok(!body.includes(gone), `không còn khối giới thiệu: ${gone}`);
      }
      assert.equal(
        await page.locator('[data-testid="login-story"]').count(),
        0,
        'khối story phải bị xoá, không chỉ ẩn',
      );

      // Banner phải nằm trong khung sơ đồ và gắn với module đang active.
      const frame = page.locator('[data-testid="login-ecosystem"]');
      const banner = page.locator('[data-testid="login-workflow-banner"]');
      await banner.first().waitFor({ state: 'visible', timeout: 5000 });
      assert.ok(
        (await frame
          .locator('[data-testid="login-workflow-banner"]')
          .count()) >= 1,
        'banner phải gắn trong khung sơ đồ',
      );
      assert.equal(
        await page.locator('[data-testid="login-workflow-caption"]').count(),
        0,
        'không còn dòng caption dưới sơ đồ',
      );

      // Banner phải mang chú thích của ĐÚNG module đang sáng và neo về phía icon đó.
      // Chờ đúng nhịp icon đã sáng: banner giờ theo nhịp (hiện cả lúc vành đang đi), còn icon chỉ sáng khi dừng.
      await page.waitForSelector('.eco-module[data-active="true"]', {
        timeout: 15000,
      });
      const pair = await page.evaluate(() => {
        const active = document.querySelector(
          '.eco-module[data-active="true"]',
        );
        const note = document.querySelector(
          '[data-testid="login-workflow-banner"]',
        );
        if (!active || !note) return null;
        const icon = active.getBoundingClientRect();
        const box = note.getBoundingClientRect();
        return {
          label: active.getAttribute('aria-label')?.split('.')[0]?.trim() ?? '',
          noteText: (note.textContent ?? '').trim(),
          iconCx: icon.x + icon.width / 2,
          noteCx: box.x + box.width / 2,
          noteBottom: box.bottom,
          iconTop: icon.top,
        };
      });
      assert.ok(pair, 'phải có cả icon đang sáng và banner');
      assert.ok(
        pair.noteText.startsWith(pair.label),
        `banner phải của đúng nghiệp vụ đang sáng: "${pair.noteText}" vs "${pair.label}"`,
      );
      /*
       * Vị trí: banner neo theo GÓC TĨNH của icon trên vành (`module.angleDeg`), không theo icon đang quay —
       * lúc vành đang xoay thì icon đã đi chỗ khác, nên so trực tiếp sẽ luôn lệch. Thay vào đó so với toạ độ
       * lý thuyết của icon đó trong khung: cách tâm khung đúng bán kính vành.
       */
      const expected = await page.evaluate((label) => {
        const frame = document
          .querySelector('[data-testid="login-ecosystem"]')
          .getBoundingClientRect();
        const nodes = [
          ...document.querySelectorAll(
            '[data-testid="login-ring"] [data-module-key]',
          ),
        ];
        const node = nodes.find((n) =>
          (n.getAttribute('aria-label') || '').startsWith(label),
        );
        if (!node) return null;
        // Bóc transform của vành để lấy toạ độ tĩnh: bán kính phải khớp với khoảng cách hiện tại.
        const hub = document
          .querySelector('[data-testid="login-hub"]')
          .getBoundingClientRect();
        const r = node.getBoundingClientRect();
        return {
          dist: Math.hypot(
            r.left + r.width / 2 - (hub.left + hub.width / 2),
            r.top + r.height / 2 - (hub.top + hub.height / 2),
          ),
          frameW: frame.width,
        };
      }, pair.label);
      assert.ok(expected, 'phải tìm được icon của banner trong vành');
      // Banner phải nằm quanh vành chứ không lạc ra góc khung: tâm banner cách tâm khung ~ bán kính vành.
      const noteDist = await page.evaluate(() => {
        const hub = document
          .querySelector('[data-testid="login-hub"]')
          .getBoundingClientRect();
        const note = document
          .querySelector('[data-testid="login-workflow-banner"]')
          .getBoundingClientRect();
        return Math.hypot(
          note.left + note.width / 2 - (hub.left + hub.width / 2),
          note.top + note.height / 2 - (hub.top + hub.height / 2),
        );
      });
      assert.ok(
        noteDist > expected.dist * 0.4 && noteDist < expected.frameW * 0.75,
        `banner phải nằm trên vành: cách tâm ${Math.round(noteDist)}px, vành ${Math.round(expected.dist)}px`,
      );

      const seen = new Set();
      for (let i = 0; i < 8; i += 1) {
        for (const text of await page
          .locator('[data-testid="login-workflow-banner"]')
          .allInnerTexts())
          seen.add(text.trim());
        await page.waitForTimeout(1000);
      }
      assert.ok(
        seen.size >= 2,
        `banner phải đổi theo luồng nghiệp vụ, đang thấy ${JSON.stringify([...seen])}`,
      );
    }),
);

/*
 * Tâm là icon nhà (lucide House) cùng bộ với 8 module — kiểm bằng hình đã vẽ, không bằng tên class.
 */
test(
  'login hub icon shares the module icon set instead of a bespoke illustration',
  { timeout: 30000 },
  async () =>
    withPage(async (page) => {
      await page.goto(base + '/auth/login', { waitUntil: 'domcontentloaded' });
      const hub = page.locator('[data-testid="login-hub"]');
      await hub.waitFor({ state: 'visible', timeout: 5000 });
      const icon = hub.locator('svg');
      assert.equal(await icon.count(), 1, 'tâm có đúng một icon');
      const props = await icon.evaluate((el) => ({
        stroke: getComputedStyle(el).strokeWidth,
        fill: el.getAttribute('fill'),
        paths: el.querySelectorAll('path,polyline,line,rect').length,
      }));
      assert.ok(
        props.paths >= 2,
        'icon nhà lucide có nhiều nét (mái + thân + cửa)',
      );
      assert.ok(
        parseFloat(props.stroke) > 0,
        'icon dùng nét vẽ đồng bộ với các module',
      );
      assert.equal(
        await hub.locator('svg[role="img"]').count(),
        0,
        'không còn hình minh hoạ tự vẽ ở tâm',
      );
    }),
);

/*
 * Vành icon QUAY quanh tâm, dừng lại 2–3s ở mỗi icon, và icon đang dừng thì phóng to + rung + hiện banner.
 *
 * Đo bằng `getBoundingClientRect` theo thời gian: nếu vành quay thật thì toạ độ góc của CÙNG một icon
 * phải đổi, và trong lúc dừng phải đứng yên.
 */
test(
  'login icon ring rotates around the hub and pauses on each icon',
  { timeout: 60000 },
  async () =>
    withPage(async (page) => {
      await page.goto(base + '/auth/login', { waitUntil: 'domcontentloaded' });
      await page
        .locator('[data-testid="login-ring"]')
        .waitFor({ state: 'visible', timeout: 5000 });

      const angleOf = (label) =>
        page.evaluate((label) => {
          const hub = document
            .querySelector('[data-testid="login-hub"]')
            .getBoundingClientRect();
          const nodes = [
            ...document.querySelectorAll(
              '[data-testid="login-ring"] [data-module-key]',
            ),
          ];
          const node = nodes.find((n) =>
            (n.getAttribute('aria-label') || '').startsWith(label),
          );
          if (!node) return null;
          const r = node.getBoundingClientRect();
          const cx = hub.left + hub.width / 2;
          const cy = hub.top + hub.height / 2;
          // Góc của icon quanh tâm, quy về độ
          const deg = +(
            (Math.atan2(r.top + r.height / 2 - cy, r.left + r.width / 2 - cx) *
              180) /
            Math.PI
          ).toFixed(2);
          const dist = Math.round(
            Math.hypot(r.left + r.width / 2 - cx, r.top + r.height / 2 - cy),
          );
          return { deg, dist };
        }, label);

      // Vành phải thật sự quay.
      // Đo qua cả một chu kỳ (quay 720ms + dừng 2200ms), không lấy mẫu 1.2s: hai mẫu rơi vào cùng một nhịp
      // dừng thì góc không đổi và test đỏ oan.
      const angles = [];
      for (let i = 0; i < 12; i += 1) {
        const sample = await angleOf('Nhà bếp');
        assert.ok(sample, 'icon Nhà bếp phải luôn còn trong vành');
        angles.push(sample);
        await page.waitForTimeout(400);
      }
      const spread =
        Math.max(...angles.map((a) => a.deg)) -
        Math.min(...angles.map((a) => a.deg));
      assert.ok(
        spread > 0.5,
        `vành phải quay: góc chỉ trải ${spread.toFixed(2)}deg trong 4.8s`,
      );
    }),
);

test(
  'login active ring icon scales up, jitters and shows its banner during the pause',
  { timeout: 60000 },
  async () =>
    withPage(async (page) => {
      await page.goto(base + '/auth/login', { waitUntil: 'domcontentloaded' });
      await page
        .locator('[data-testid="login-ring"]')
        .waitFor({ state: 'visible', timeout: 5000 });

      // Tìm lúc có icon active và đo độ phóng to + biên độ rung của nó.
      const sample = await page.evaluate(async () => {
        const read = () => {
          const node = document.querySelector(
            '[data-testid="login-ring"] [data-active="true"]',
          );
          const banner = document.querySelector(
            '[data-testid="login-workflow-banner"]',
          );
          if (!node) return null;
          const box = node.querySelector('[data-module-box]');
          const r = box.getBoundingClientRect();
          const css = getComputedStyle(node);
          return {
            label: node.getAttribute('aria-label')?.split('.')[0]?.trim(),
            size: +r.width.toFixed(1),
            anim: css.animationName,
            bannerVisible:
              !!banner && banner.getBoundingClientRect().width > 40,
          };
        };
        const idle = (() => {
          const node = document.querySelector(
            '[data-testid="login-ring"] [data-module-key]:not([data-active="true"]) [data-module-box]',
          );
          return node ? +node.getBoundingClientRect().width.toFixed(1) : null;
        })();
        for (let i = 0; i < 120; i += 1) {
          const active = read();
          if (active && idle) return { ...active, idle };
          await new Promise((r) => setTimeout(r, 250));
        }
        return null;
      });

      assert.ok(sample, 'phải bắt được lúc một icon đang active');
      assert.ok(
        sample.size > sample.idle + 4,
        `icon active phải phóng to: ${sample.size}px vs ${sample.idle}px`,
      );
      assert.ok(sample.bannerVisible, 'icon active phải hiện banner chú thích');
      assert.match(
        sample.anim,
        /jitter|shake|wiggle/i,
        `icon active phải rung nhẹ, animation đang là ${sample.anim}`,
      );
    }),
);

/*
 * Nhãn "Trung tâm" chỉ còn chữ — khách yêu cầu bỏ chấm xanh lá.
 */
test('login hub label has no status dot', { timeout: 30000 }, async () =>
  withPage(async (page) => {
    await page.goto(base + '/auth/login', { waitUntil: 'domcontentloaded' });
    const hub = page.locator('[data-testid="login-hub"]');
    await hub.waitFor({ state: 'visible', timeout: 5000 });
    const label = hub.getByText('Trung tâm');
    await label.waitFor({ state: 'visible', timeout: 5000 });
    const dots = await label.evaluate(
      (el) =>
        [...el.querySelectorAll('span')].filter((child) => {
          const css = getComputedStyle(child);
          return parseFloat(css.width) <= 10 && parseFloat(css.height) <= 10;
        }).length,
    );
    assert.equal(dots, 0, 'nhãn Trung tâm không còn chấm tròn nhỏ');
    assert.equal(
      (await label.innerText()).trim(),
      'Trung tâm',
      'nhãn chỉ còn chữ',
    );
  }),
);

/*
 * Chuyển động phải NHÌN THẤY: vị trí icon thật sự đổi trong một khoảng ngắn, và vòng quay không được
 * chậm tới mức đứng yên (trước đây 60–84s/vòng nên gần như tĩnh).
 */
test(
  'login ecosystem motion is perceptible, not decorative-in-name-only',
  { timeout: 30000 },
  async () =>
    withPage(async (page) => {
      await page.goto(base + '/auth/login', { waitUntil: 'domcontentloaded' });
      // Chuyển động phải thấy được của sơ đồ là vành quay + hạt chảy; `.eco-float` cũ đã bị xoá.
      const node = page.locator('[data-testid="login-flow-particle"]').first();
      await node.waitFor({ state: 'visible', timeout: 5000 });
      const at = () =>
        node.evaluate((el) =>
          getComputedStyle(el).getPropertyValue('offset-distance'),
        );
      const start = await at();
      await page.waitForTimeout(900);
      const moved = await at();
      assert.notEqual(
        start,
        moved,
        'hạt phải dịch chuyển thật giữa hai lần đo',
      );
      const orbitSeconds = await page
        .locator('.eco-orbit-cw')
        .first()
        .evaluate((el) => parseFloat(getComputedStyle(el).animationDuration));
      assert.ok(
        orbitSeconds <= 40,
        `vòng nền phải đủ nhanh để thấy, đang ${orbitSeconds}s`,
      );
      const spinMs = await page
        .locator('[data-testid="login-ring"]')
        .evaluate((el) => parseFloat(getComputedStyle(el).transitionDuration));
      assert.ok(
        spinMs > 0 && spinMs <= 2,
        `vành phải quay trong ≤2s mỗi cung, đang ${spinMs}s`,
      );
    }),
);

/*
 * Form cũng phải có nhịp vào, và tôn trọng prefers-reduced-motion: có chuyển động thì tắt hết.
 */
test(
  'login form animates in and respects reduced motion',
  { timeout: 30000 },
  async () =>
    withPage(async (page) => {
      await page.goto(base + '/auth/login', { waitUntil: 'domcontentloaded' });
      const shell = page.locator('[data-testid="login-form-shell"]');
      await shell.waitFor({ state: 'visible', timeout: 5000 });
      const animations = await shell.evaluate((el) =>
        [el, ...el.querySelectorAll('*')]
          .map((node) => getComputedStyle(node).animationName)
          .filter((name) => name && name !== 'none'),
      );
      assert.ok(animations.length > 0, 'form phải có animation vào trang');
      const timings = await shell.evaluate((el) =>
        [el, ...el.querySelectorAll('*')]
          .map((node) => getComputedStyle(node).animationDelay)
          .filter((delay) => delay && delay !== '0s'),
      );
      assert.ok(
        timings.length > 0,
        'form phải vào theo nhịp (stagger), không hiện đồng loạt',
      );

      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.reload({ waitUntil: 'domcontentloaded' });
      await page
        .locator('[data-testid="login-form-shell"]')
        .waitFor({ state: 'visible', timeout: 5000 });
      const reduced = await page
        .locator('[data-testid="login-form-shell"]')
        .evaluate((el) =>
          [el, ...el.querySelectorAll('*')]
            .map((node) => getComputedStyle(node).animationName)
            .filter((name) => name && name !== 'none'),
        );
      assert.deepEqual(
        reduced,
        [],
        'giảm chuyển động phải tắt hết animation của form',
      );
    }),
);

/*
 * Kích thước. Khách muốn form TO hơn và mạng lưới bên trái phủ gần hết panel — trước đây cả hai đều
 * quá bé so với khoảng trống của chúng. Đo bằng tỉ lệ so với panel, không bằng px tuyệt đối, để đúng ở
 * mọi màn hình.
 */
for (const viewport of [
  { width: 1280, height: 720 },
  { width: 1440, height: 900 },
  { width: 1920, height: 1080 },
]) {
  test(
    `login form and ecosystem are sized to fill their panels at ${viewport.width}x${viewport.height}`,
    { timeout: 30000 },
    async () =>
      withPage(async (page) => {
        await page.setViewportSize({
          width: viewport.width,
          height: viewport.height,
        });
        await page.emulateMedia({ reducedMotion: 'reduce' });
        await page.goto(base + '/auth/login', {
          waitUntil: 'domcontentloaded',
        });
        await page
          .locator('[data-testid="login-form-shell"]')
          .waitFor({ state: 'visible', timeout: 5000 });

        const m = await page.evaluate(() => {
          const right = document
            .querySelector('[data-testid="login-form-panel"]')
            .getBoundingClientRect();
          const shell = document
            .querySelector('[data-testid="login-form-shell"]')
            .getBoundingClientRect();
          const field = document
            .querySelector('input[name="email"]')
            .getBoundingClientRect();
          const method = document
            .querySelector('[data-testid="login-form-method"]')
            ?.getBoundingClientRect();
          const left = document
            .querySelector('[data-testid="login-brand-panel"]')
            .getBoundingClientRect();
          const eco = document
            .querySelector('[data-testid="login-ecosystem"]')
            .getBoundingClientRect();
          const lang = document
            .querySelector('[data-testid="login-language"]')
            .getBoundingClientRect();
          return {
            formWidthRatio: +(shell.width / right.width).toFixed(3),
            fieldHeight: Math.round(field.height),
            methodTop: method ? Math.round(method.top) : null,
            shellBottom: Math.round(shell.bottom),
            panelBottom: Math.round(right.bottom),
            langBottom: Math.round(lang.bottom),
            shellTop: Math.round(shell.top),
            ecoToPanelWidth: +(eco.width / left.width).toFixed(3),
            ecoToPanelHeight: +(eco.height / left.height).toFixed(3),
            ecoWidth: Math.round(eco.width),
          };
        });

        // Form: rộng hơn nửa panel và ô nhập cao rõ ràng (trước đây 440/662 = 0.66 nhưng khung nhìn bé).
        assert.ok(
          m.formWidthRatio >= 0.7,
          `form phải rộng ≥ 70% panel, đang ${(m.formWidthRatio * 100).toFixed(0)}%`,
        );
        assert.ok(
          m.fieldHeight >= 60,
          `ô nhập phải cao ≥ 60px, đang ${m.fieldHeight}px`,
        );

        // Không được chồng lên hàng ngôn ngữ, không được tràn đáy panel.
        assert.ok(
          m.shellTop > m.langBottom + 4,
          `form không được đè hàng ngôn ngữ: form top ${m.shellTop} vs lang bottom ${m.langBottom}`,
        );
        assert.ok(
          m.shellBottom <= m.panelBottom + 1,
          `form không được tràn đáy: ${m.shellBottom} > ${m.panelBottom}`,
        );

        // Mạng lưới: phải phủ gần hết panel theo chiều ngang (panel trái hẹp hơn cao nên đây là trục giới hạn).
        assert.ok(
          m.ecoToPanelWidth >= 0.84,
          `mạng lưới phải phủ ≥ 84% bề ngang panel, đang ${(m.ecoToPanelWidth * 100).toFixed(0)}% (${m.ecoWidth}px)`,
        );
      }),
  );
}

/*
 * Màn rộng (2K/4K): mạng lưới phải phủ gần kín panel trái, không để hai dải trống lớn hai bên.
 *
 * Trước đây trần là 1080px tính theo `78vw`: ở 1920px panel trái rộng ~1037px nhưng lưới chỉ 1080px cao
 * trong khi panel cao 1080 — đúng ra bề ngang mới là trục cần phủ kín, và trần cứng 1080px làm hụt
 * ~190px mỗi bên ở màn lớn hơn.
 */
for (const viewport of [
  { width: 1920, height: 1080 },
  { width: 2560, height: 1440 },
]) {
  test(
    `login ecosystem fills the brand panel on wide screens at ${viewport.width}x${viewport.height}`,
    { timeout: 30000 },
    async () =>
      withPage(async (page) => {
        await page.setViewportSize({
          width: viewport.width,
          height: viewport.height,
        });
        await page.emulateMedia({ reducedMotion: 'reduce' });
        await page.goto(base + '/auth/login', {
          waitUntil: 'domcontentloaded',
        });
        await page
          .locator('[data-testid="login-ecosystem"]')
          .waitFor({ state: 'visible', timeout: 5000 });

        const m = await page.evaluate(() => {
          const panel = document
            .querySelector('[data-testid="login-brand-panel"]')
            .getBoundingClientRect();
          const eco = document
            .querySelector('[data-testid="login-ecosystem"]')
            .getBoundingClientRect();
          const vh = window.innerHeight;
          return {
            widthRatio: +(eco.width / panel.width).toFixed(3),
            heightRatio: +(eco.height / panel.height).toFixed(3),
            ecoInViewport: eco.top >= -1 && eco.bottom <= vh + 1,
          };
        });

        assert.ok(
          m.widthRatio >= 0.95,
          `lưới phải phủ ≥ 95% bề ngang panel, đang ${(m.widthRatio * 100).toFixed(0)}%`,
        );
        assert.ok(m.ecoInViewport, 'lưới không được tràn ra ngoài màn hình');
      }),
  );
}

/*
 * Cột phải phải canh giữa thật trong panel của nó — cả dọc lẫn ngang.
 *
 * Trước đây lệch 12px xuống ở MỌI kích thước: hàng "Tiếng Việt" nằm trong cột và chiếm chỗ phía trên,
 * nên flex `justify-center` canh giữa cả cụm (hàng ngôn ngữ + form) chứ không canh giữa form.
 */
for (const viewport of [
  { width: 1280, height: 720 },
  { width: 1366, height: 768 },
  { width: 1440, height: 900 },
  { width: 1920, height: 1080 },
]) {
  test(
    `login form column is centred in its panel at ${viewport.width}x${viewport.height}`,
    { timeout: 30000 },
    async () =>
      withPage(async (page) => {
        await page.setViewportSize({
          width: viewport.width,
          height: viewport.height,
        });
        await page.emulateMedia({ reducedMotion: 'reduce' });
        await page.goto(base + '/auth/login', {
          waitUntil: 'domcontentloaded',
        });
        await page
          .locator('[data-testid="login-form-shell"]')
          .waitFor({ state: 'visible', timeout: 5000 });

        const m = await page.evaluate(() => {
          const right = document.querySelector(
            '[data-testid="login-form-panel"]',
          );
          const shell = document.querySelector(
            '[data-testid="login-form-shell"]',
          );
          const kids = [...shell.children].filter(
            (el) => el.getBoundingClientRect().height > 0,
          );
          const first = kids[0].getBoundingClientRect();
          const last = kids[kids.length - 1].getBoundingClientRect();
          const p = right.getBoundingClientRect();
          const s = shell.getBoundingClientRect();
          return {
            vOffset: Math.round(
              (first.top + last.bottom) / 2 - (p.top + p.height / 2),
            ),
            hOffset: Math.round(
              (s.left + s.right) / 2 - (p.left + p.width / 2),
            ),
            gapTop: Math.round(first.top - p.top),
            gapBottom: Math.round(p.bottom - last.bottom),
          };
        });

        assert.ok(
          Math.abs(m.vOffset) <= 4,
          `cột phải phải canh giữa theo chiều dọc, đang lệch ${m.vOffset}px (trên ${m.gapTop}px / dưới ${m.gapBottom}px)`,
        );
        assert.ok(
          Math.abs(m.hOffset) <= 2,
          `cột phải phải canh giữa theo chiều ngang, đang lệch ${m.hOffset}px`,
        );
      }),
  );
}

/*
 * Ba yêu cầu mới của khách:
 *  1. Trang gọn trong MỘT màn hình: không cuộn dọc, không cuộn ngang.
 *  2. Sơ đồ lớn hơn hiện tại.
 *  3. Dòng chảy phải "chảy" thật — hạt sáng di chuyển dọc đường nối, không chỉ là nét đứt nhấp nháy.
 *
 * Đo ở ba kích thước màn hình phổ biến: laptop 13" (1440×900), 14" (1366×768) và 12,5" (1280×720).
 */
for (const viewport of [
  { width: 1440, height: 900, minFrame: 620 },
  { width: 1366, height: 768, minFrame: 560 },
  { width: 1280, height: 720, minFrame: 500 },
]) {
  test(
    `login fits one screen with a larger ecosystem at ${viewport.width}x${viewport.height}`,
    { timeout: 30000 },
    async () =>
      withPage(async (page) => {
        await page.setViewportSize({
          width: viewport.width,
          height: viewport.height,
        });
        await page.emulateMedia({ reducedMotion: 'reduce' });
        await page.goto(base + '/auth/login', {
          waitUntil: 'domcontentloaded',
        });
        await page
          .locator('[data-testid="login-ecosystem"]')
          .waitFor({ state: 'visible', timeout: 5000 });

        const fit = await page.evaluate(() => ({
          scrollY: document.documentElement.scrollHeight,
          viewport: window.innerHeight,
          scrollX: document.documentElement.scrollWidth,
          width: window.innerWidth,
        }));
        assert.ok(
          fit.scrollY <= fit.viewport + 1,
          `không được cuộn dọc: nội dung ${fit.scrollY}px > màn hình ${fit.viewport}px`,
        );
        assert.ok(
          fit.scrollX <= fit.width + 1,
          `không được cuộn ngang: ${fit.scrollX}px > ${fit.width}px`,
        );

        // Panel không được cao hơn màn hình: tràn ra ngoài thì mép dưới bị cắt dù trang không có scrollbar.
        const panel = await page
          .locator('[data-testid="login-form-panel"]')
          .boundingBox();
        assert.ok(
          panel.height <= fit.viewport + 1,
          `cột phải không được cao hơn màn hình: ${Math.round(panel.height)}px > ${fit.viewport}px`,
        );

        const frame = await page
          .locator('[data-testid="login-ecosystem"]')
          .boundingBox();
        assert.ok(
          frame.width >= viewport.minFrame,
          `sơ đồ phải to hơn: ${Math.round(frame.width)}px < ${viewport.minFrame}px`,
        );
        assert.ok(
          frame.y >= -1 && frame.y + frame.height <= viewport.height + 1,
          'sơ đồ phải nằm trọn trong màn hình',
        );
      }),
  );
}

/*
 * Dòng chảy: hạt sáng phải THỰC SỰ dịch chuyển theo đường nối. Đo `offset-distance` ở hai thời điểm —
 * nếu chỉ là nét đứt nhấp nháy thì giá trị không đổi và test này đỏ.
 */
test(
  'login shows particles travelling from each module into the hub',
  { timeout: 30000 },
  async () =>
    withPage(async (page) => {
      await page.goto(base + '/auth/login', { waitUntil: 'domcontentloaded' });
      await page
        .locator('[data-testid="login-ecosystem"]')
        .waitFor({ state: 'visible', timeout: 5000 });
      const particles = page.locator('[data-testid="login-flow-particle"]');
      await particles.first().waitFor({ state: 'visible', timeout: 5000 });
      assert.ok(
        (await particles.count()) >= 8,
        `mỗi module ít nhất một hạt, đang có ${await particles.count()}`,
      );
      const at = () =>
        particles
          .first()
          .evaluate((el) =>
            getComputedStyle(el).getPropertyValue('offset-distance'),
          );
      const start = await at();
      await page.waitForTimeout(700);
      const later = await at();
      assert.notEqual(
        start,
        later,
        `hạt phải di chuyển dọc đường nối, cả hai lần đều là ${start}`,
      );

      // Hạt phải đi từ ngoài vào tâm: đường dẫn có điểm cuối ở tâm khung.
      const toward = await particles
        .first()
        .evaluate((el) => getComputedStyle(el).getPropertyValue('offset-path'));
      assert.match(toward, /path\(/, 'hạt phải có offset-path dạng path()');
    }),
);

/*
 * Banner chú thích phải nằm TRỌN trong khung sơ đồ: bản 190px đặt ngang bị cắt ở mép panel.
 * Kiểm theo từng module khi luồng chạy qua.
 */
test(
  'login workflow banners stay inside the ecosystem frame',
  { timeout: 40000 },
  async () =>
    withPage(async (page) => {
      await page.goto(base + '/auth/login', { waitUntil: 'domcontentloaded' });
      const frame = page.locator('[data-testid="login-ecosystem"]');
      await frame.waitFor({ state: 'visible', timeout: 5000 });
      const box = await frame.boundingBox();
      let checked = 0;
      for (let i = 0; i < 26; i += 1) {
        const banners = page.locator('[data-testid="login-workflow-banner"]');
        for (let index = 0; index < (await banners.count()); index += 1) {
          const visible = await banners.nth(index).isVisible();
          if (!visible) continue;
          const b = await banners.nth(index).boundingBox();
          if (!b) continue;
          checked += 1;
          assert.ok(
            b.x >= box.x - 1 && b.x + b.width <= box.x + box.width + 1,
            `banner tràn ngang khung: ${JSON.stringify(b)} vs ${JSON.stringify(box)}`,
          );
          assert.ok(
            b.y >= box.y - 1 && b.y + b.height <= box.y + box.height + 1,
            `banner tràn dọc khung: ${JSON.stringify(b)} vs ${JSON.stringify(box)}`,
          );
        }
        await page.waitForTimeout(700);
      }
      assert.ok(checked > 0, 'phải bắt được ít nhất một banner để kiểm');
    }),
);

for (const theme of ['light', 'dark']) {
  test(`login fields keep white paint and app typography in ${theme}, including browser autofill`, async () =>
    withPage(async (page) => {
      await page.addInitScript(
        (theme) => localStorage.setItem('theme', theme),
        theme,
      );
      await page.emulateMedia({ reducedMotion: 'reduce', colorScheme: theme });
      await page.goto(base + '/auth/login', { waitUntil: 'domcontentloaded' });
      await hydrate(page);
      await page.evaluate(() => document.fonts.ready);
      const cdp = await page.context().newCDPSession(page);
      await cdp.send('DOM.enable');
      await cdp.send('CSS.enable');
      const { root } = await cdp.send('DOM.getDocument');
      for (const name of ['email', 'password']) {
        const input = page.locator(`input[name="${name}"]`);
        const paint = () =>
          input.evaluate((el) => {
            const css = getComputedStyle(el);
            return {
              bg: css.backgroundColor,
              shadow: css.boxShadow,
              color: css.webkitTextFillColor,
              autofill: el.matches(':autofill'),
            };
          });
        assert.equal(
          (await paint()).bg,
          'rgb(255, 255, 255)',
          `${name}: empty white`,
        );
        await input.fill(
          name === 'email' ? 'visitor@example.com' : 'sample-password',
        );
        assert.equal(
          (await paint()).bg,
          'rgb(255, 255, 255)',
          `${name}: typed and focused white`,
        );
        // Focus ring transition is 200ms; await it rather than sampling an in-between frame.
        await input.evaluate(
          (el) =>
            new Promise((resolve) => {
              const shell = el.parentElement;
              const done = () => resolve();
              shell.addEventListener('transitionend', done, { once: true });
              setTimeout(done, 400);
            }),
        );
        const shell = await input.evaluate(
          (el) => getComputedStyle(el.parentElement).boxShadow,
        );
        assert.match(shell, /4px/, 'retain the visible shell focus indicator');
        await input.blur();
        assert.equal(
          (await paint()).bg,
          'rgb(255, 255, 255)',
          `${name}: blurred white`,
        );
        const { nodeId } = await cdp.send('DOM.querySelector', {
          nodeId: root.nodeId,
          selector: `input[name="${name}"]`,
        });
        await cdp.send('CSS.forcePseudoState', {
          nodeId,
          forcedPseudoClasses: ['autofill'],
        });
        for (const focused of [false, true]) {
          if (focused) await input.focus();
          const filled = await paint();
          assert.equal(
            filled.autofill,
            true,
            'exercise Chromium native autofill pseudo-state',
          );
          assert.match(
            filled.shadow,
            /rgb\(255, 255, 255\).*1000px.*inset/,
            `${name}: white inset must cover UA autofill paint`,
          );
          assert.equal(
            filled.color,
            'rgb(23, 23, 23)',
            'autofill text remains readable in the monochrome palette',
          );
        }
        await cdp.send('CSS.forcePseudoState', {
          nodeId,
          forcedPseudoClasses: [],
        });
      }
      const fonts = await page.evaluate(() => {
        const family = (el) =>
          getComputedStyle(el)
            .fontFamily.replaceAll('"', '')
            .replaceAll("'", '');
        return {
          body: family(document.body),
          login: [...document.querySelectorAll('h1,h2,label,input,button')].map(
            family,
          ),
        };
      });
      assert.match(fonts.body, /Be_Vietnam_Pro/);
      assert.ok(
        fonts.login.every((font) => font === fonts.body),
        JSON.stringify(fonts),
      );
      await page.screenshot({
        path: path.join(os.tmpdir(), `login-after-form-${theme}.png`),
      });
    }));
}

test('login removes personal branding, shows explicit public demo credentials, and preserves responsive columns/icons', async () =>
  withPage(async (page) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(base + '/auth/login', { waitUntil: 'domcontentloaded' });
    await hydrate(page);
    const visibleText = await page.locator('body').innerText();
    for (const wording of [
      'Mr. Bình Nguyễn',
      'RESTAURANT OS',
      'VẬN HÀNH KẾT NỐI',
    ])
      assert.ok(!visibleText.includes(wording), wording);
    assert.match(visibleText, /Tài khoản demo/);
    assert.match(visibleText, /admin@order.com/);
    assert.match(visibleText, /123456/);
    assert.equal(
      await page.locator('input[name="email"]').inputValue(),
      '',
      'do not auto-fill/login demo',
    );
    const sections = page
      .locator('form')
      .locator('xpath=ancestor::section')
      .locator('xpath=..')
      .locator(':scope > section');
    const left = await sections.nth(0).boundingBox();
    const right = await sections.nth(1).boundingBox();
    assert.ok(
      left.x < right.x && Math.abs(left.y - right.y) < 1,
      'desktop remains two columns',
    );
    assert.ok(
      (await page.locator('[role="img"]:visible').count()) >= 9,
      'desktop: nhà hàng + 8 nghiệp vụ',
    );
    await page.setViewportSize({ width: 390, height: 844 });
    assert.equal(
      await page.locator('[data-testid="login-brand-panel"]').isVisible(),
      false,
      'mobile: ẩn toàn bộ panel minh họa',
    );
    assert.equal(
      await page.locator('[role="img"]:visible').count(),
      0,
      'mobile: không còn icon minh họa',
    );
    assert.equal(
      await page.locator('input[name="email"]').isVisible(),
      true,
      'mobile: giữ form đăng nhập',
    );
    assert.equal(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      true,
      'no horizontal overflow',
    );
    await page.screenshot({
      path: path.join(os.tmpdir(), 'login-after-mobile.png'),
      fullPage: true,
    });
  }));
