// Run against `pnpm preview` with:
// playwright-cli open http://127.0.0.1:4322
// playwright-cli run-code --filename scripts/verify-ui.playwright.js
async (page) => {
  const origin = page.url().split('/').slice(0, 3).join('/');
  const assert = (condition, message) => { if (!condition) throw new Error(message); };
  assert(await page.evaluate(() => !document.querySelector('script[src*="/@vite/client"]')), 'Run against the production preview, not the development server');
  // Keep local regression runs out of analytics.
  await page.route('https://www.googletagmanager.com/**', route => route.fulfill({ body: '' }));
  await page.addInitScript(() => Object.defineProperty(navigator, 'languages', { value: ['en'] }));
  await page.evaluate(() => localStorage.removeItem('codex-usage-language'));
  const locales = [
    ['', 'Close menu', 'Skip to main content'],
    ['/zh', '关闭菜单', '跳到主要内容'],
    ['/zh-tw', '關閉選單', '跳至主要內容'],
    ['/ja', 'メニューを閉じる', 'メインコンテンツへ移動'],
    ['/ko', '메뉴 닫기', '본문으로 바로가기'],
    ['/de', 'Menü schließen', 'Zum Hauptinhalt springen'],
  ];
  const go = async (prefix = '', section = '') => {
    await page.goto(`${origin}${prefix}/${section}`, { waitUntil: 'domcontentloaded' });
    await page.locator('.header-controls:not(.header-fallback)').waitFor();
  };
  const contrast = async (selector, surfaceSelector) => page.locator(selector).first().evaluate((el, surface) => {
    const channels = (color) => color.match(/[\d.]+/g).slice(0, 3).map(Number).map((n) => {
      n /= 255;
      return n <= .04045 ? n / 12.92 : ((n + .055) / 1.055) ** 2.4;
    });
    const luminance = (color) => channels(color).reduce((sum, n, i) => sum + n * [.2126, .7152, .0722][i], 0);
    const fg = luminance(getComputedStyle(el).color);
    const bg = luminance(getComputedStyle(document.querySelector(surface)).backgroundColor);
    return (Math.max(fg, bg) + .05) / (Math.min(fg, bg) + .05);
  }, surfaceSelector);
  const ratios = [];
  const priority = ['quota-consumption', 'usage-tracking', 'quota-monitoring', 'screen-edge', 'session-analysis', 'account-management'];

  const browser = page.context().browser();
  const languageContext = await browser.newContext({ locale: 'zh-HK' });
  try {
    await languageContext.route('https://www.googletagmanager.com/**', route => route.fulfill({ body: '' }));
    const languagePage = await languageContext.newPage();
    await languagePage.addInitScript(() => {
      const preferences = new URLSearchParams(location.search).get('test-languages');
      if (preferences) Object.defineProperty(navigator, 'languages', { value: preferences.split(',') });
    });
    for (const [preferences, prefix] of [
      ['zh-CN', '/zh'], ['zh-HK', '/zh-tw'], ['zh-Hans-TW', '/zh'],
      ['zh-Hant-CN', '/zh-tw'], ['ja-JP', '/ja'], ['ko-KR', '/ko'],
      ['fr-FR,de-CH', '/de'], ['en-GB,ja-JP', ''], ['fr-FR', ''],
    ]) {
      const suffix = `?test-languages=${preferences}#features`;
      await languagePage.goto(`${origin}/${suffix}`, { waitUntil: 'domcontentloaded' });
      await languagePage.waitForURL(`${origin}${prefix}/${suffix}`);
      await languagePage.locator('.header-controls:not(.header-fallback)').waitFor();
      assert(languagePage.url() === `${origin}${prefix}/${suffix}`, `Automatic homepage language: ${preferences}`);
    }
    await languagePage.goto(origin + '/ko/docs/quota/');
    assert(languagePage.url() === origin + '/ko/docs/quota/', 'An explicit guide URL retains its language');
    await languagePage.goto(origin + '/');
    await languagePage.waitForURL(origin + '/zh-tw/');
    await languagePage.locator('.header-controls:not(.header-fallback) .language-trigger').click();
    await languagePage.locator('.language-menu a[href="/"]').press('Enter');
    await languagePage.waitForURL(origin + '/');
    await languagePage.goto(origin + '/');
    await languagePage.locator('.header-controls:not(.header-fallback)').waitFor();
    assert(languagePage.url() === origin + '/', 'Manual English choice overrides browser preference');
    await languagePage.locator('.language-trigger').click();
    await languagePage.locator('.language-menu a[href="/de/"]').click();
    await languagePage.goto(origin + '/');
    await languagePage.waitForURL(origin + '/de/');
  } finally {
    await languageContext.close();
  }

  await page.setViewportSize({ width: 1440, height: 1000 });
  await go('/zh');
  const nav = page.locator('.feature-nav');
  const trigger = nav.locator('summary');
  const bounds = await nav.boundingBox();
  await page.mouse.move(bounds.x + 15, bounds.y + bounds.height / 2);
  for (let y = bounds.y + bounds.height / 2; y <= bounds.y + bounds.height + 25; y += 1) {
    await page.mouse.move(bounds.x + 15, y);
  }
  assert(await nav.locator('details').getAttribute('open') !== null, 'Slow hover closed feature disclosure');
  await page.keyboard.press('Escape');
  assert(await nav.locator('details').getAttribute('open') === null, 'Escape did not close hover disclosure');
  assert(await trigger.evaluate((el) => el === document.activeElement), 'Feature focus was lost');
  await page.mouse.move(1400, 800);
  await trigger.press('Enter');
  await page.keyboard.press('Tab');
  assert(await nav.locator('.feature-nav-popover a').first().evaluate((el) => el === document.activeElement), 'Feature links are not tabbable');
  await page.keyboard.press('Escape');
  await nav.locator('a').first().hover();
  const itemBox = await nav.locator('.feature-nav-popover a').first().boundingBox();
  const start = { x: bounds.x + bounds.width / 2, y: bounds.y + bounds.height / 2 };
  for (let step = 0; step <= 40; step++) {
    await page.mouse.move(start.x + (itemBox.x + itemBox.width / 2 - start.x) * step / 40, start.y + (itemBox.y + itemBox.height / 2 - start.y) * step / 40);
  }
  assert(await nav.locator('details').getAttribute('open') !== null, 'Diagonal hover closed feature disclosure');
  await nav.locator('.feature-nav-popover a').first().click();
  await page.waitForURL(origin + '/zh/#quota-consumption');
  assert(!await nav.locator('details').evaluate(el => el.open), 'Feature menu stayed open');
  const targets = await nav.locator('.feature-nav-popover a').evaluateAll(links => links.map(a => a.hash.slice(1)));
  assert(targets.join() === priority.join(), 'Homepage feature menu order');
  const quota = page.locator('#quota-consumption');
  assert((await quota.locator('.quota-entry:visible strong span').allTextContents()).join() === '模型,项目,会话', 'Missing quota dimensions in overview');
  await quota.getByRole('radio', { name: '模型' }).click();
  assert(await quota.locator('#quota-model').isVisible(), 'Model breakdown did not open');
  await page.keyboard.press('ArrowRight');
  assert(await quota.locator('#quota-project').isVisible(), 'Keyboard quota selection');
  await page.locator('#usage-tracking a').first().click();
  assert(page.url().slice(origin.length) === '/zh/usage-tracking/', 'Usage link did not navigate');

  for (const [prefix, closeLabel, skipLabel] of locales) {
    await page.setViewportSize({ width: 1440, height: 1000 });
    await go(prefix, 'docs/');
    const search = page.locator('.guide-search input');
    const title = await page.locator('.doc-card strong').first().textContent();
    await search.fill(title);
    assert(await page.locator('.doc-card').first().isVisible(), 'Guide title search: ' + prefix);
    assert(await page.locator('.doc-card:visible').count() < 12, 'Guide filtering: ' + prefix);
    await search.fill('Screen Edge');
    assert(await page.locator(`.doc-card[href="${prefix}/docs/quota/"]`).isVisible(), 'Screen Edge guide: ' + prefix);
    await search.fill('no-such-guide-0123');
    assert(await page.locator('.guide-empty').isVisible(), 'Guide empty state: ' + prefix);
    await search.clear();
    assert(await page.locator('.doc-card:visible').count() === 12, 'Reset guide search: ' + prefix);

    await go(prefix, 'usage-tracking/#quota-consumption');
    assert(await page.locator('#quota-overview .quota-entry').count() === 3, 'Quota walkthrough: ' + prefix);
    await page.locator('input[value="session"]').click();
    assert(await page.locator('#quota-session').isVisible(), 'Session quota walkthrough: ' + prefix);
    await go(prefix, 'quota-monitoring/#screen-edge');
    await page.locator('#screen-edge .scene.playing').waitFor();
    assert(await page.locator('.edge-panel').isVisible(), 'Screen Edge illustration: ' + prefix);
    await page.setViewportSize({ width: 375, height: 812 });
    await go(prefix, 'docs/quota/');
    await page.locator('.docs-mobile-nav summary').click();
    assert(await page.locator('.docs-sidebar nav a[aria-current]').isVisible(), 'Guide selector: ' + prefix);
    await page.setViewportSize({ width: 1440, height: 1000 });
    await go(prefix, 'docs/quota/');
    await page.locator('.language-trigger').click();
    for (const [target] of locales) {
      assert(await page.locator(`.language-menu a[href="${target}/docs/quota/"]`).isVisible(), `Language equivalent: ${prefix} → ${target}`);
    }
    const target = prefix === '/ko' ? '/de' : '/ko';
    await page.locator(`.language-menu a[href="${target}/docs/quota/"]`).click();
    assert(page.url().slice(origin.length) === `${target}/docs/quota/`, 'Language switch did not preserve guide');
    await page.evaluate(() => localStorage.removeItem('codex-usage-language'));
    await go(prefix, 'docs/getting-started/');
    await page.keyboard.press('Tab');
    assert(await page.locator('.skip-link').evaluate((el) => el === document.activeElement), 'Skip link was not first');
    assert(await page.locator('.skip-link').textContent() === skipLabel, 'Skip link is not localized');
    await page.keyboard.press('Enter');
    assert(await page.locator('article#main-content').evaluate((el) => el === document.activeElement), 'Skip did not focus article');
    await page.keyboard.press('Tab');
    assert(await page.locator('article').evaluate((el) => el.contains(document.activeElement)), 'Tab did not continue in article');

    for (const colorScheme of ['light', 'dark']) {
      await page.emulateMedia({ colorScheme });
      for (const width of [375, 1440]) {
        await page.setViewportSize({ width, height: 900 });
        await go(prefix, 'session-analysis/');
        for (const [selector, min] of [['.session-detail-section h2', 3], ['.session-detail-section .section-heading p', 4.5], ['.session-detail-section > .wrap > .visual-note', 4.5]]) {
          const ratio = await contrast(selector, '.session-detail-section');
          assert(ratio >= min, `${selector} contrast ${ratio} in ${colorScheme}`);
          if (!prefix && width === 1440) ratios.push({ selector, colorScheme, ratio: ratio.toFixed(2) });
        }
      }
      await go(prefix, 'docs/');
      for (const state of ['normal', 'hover', 'focus']) {
        const card = page.locator('.doc-card').first();
        if (state === 'hover') await card.hover();
        if (state === 'focus') await card.focus();
        assert(await contrast('.doc-card span', '.doc-card') >= 4.5, `Doc card contrast: ${state}/${colorScheme}`);
      }
      assert(await contrast('.footer-bottom', '.site-footer') >= 4.5, 'Footer contrast');
      await go(prefix, 'docs/getting-started/');
      assert(await contrast('.docs-sidebar h2', 'body') >= 4.5, 'Sidebar heading contrast');
    }

    for (const size of [{ width: 667, height: 320 }, { width: 375, height: 812 }]) {
      await page.setViewportSize(size);
      await go(prefix);
      for (const selector of ['.stage-head strong', '.stage-quota strong', '.stage-cost strong']) {
        const metric = page.locator(selector);
        assert(await metric.isVisible() && await metric.evaluate(el => parseFloat(getComputedStyle(el).fontSize)) >= 16, `Mobile metric: ${selector}`);
      }
      for (const selector of ['.language-trigger', '.mobile-trigger']) {
        const box = await page.locator(selector).boundingBox();
        assert(box.width >= 44 && box.height >= 44, `${selector} touch target`);
      }
      await page.locator('.mobile-trigger').click();
      const close = page.getByRole('button', { name: closeLabel, exact: true });
      const closeBox = await close.boundingBox();
      assert(closeBox.width >= 44 && closeBox.height >= 44, 'Close touch target');
      assert(await page.locator('body').evaluate((el) => getComputedStyle(el).overflow === 'hidden'), 'Background is not locked');
      await page.locator('.mobile-download').focus();
      const downloadBox = await page.locator('.mobile-download').boundingBox();
      assert(downloadBox.y >= 0 && downloadBox.y + downloadBox.height <= size.height, 'Download is clipped after focus scroll');
      await page.keyboard.press('Escape');
      await page.locator('.mobile-panel').waitFor({ state: 'detached' });
      // Radix restores focus after unmounting the dialog.
      await page.locator('.mobile-trigger:focus').waitFor({ timeout: 2000 });
      assert(await page.locator('.mobile-trigger').evaluate((el) => el === document.activeElement), 'Mobile focus did not return');
    }
  }

  await page.setViewportSize({ width: 1440, height: 1000 });
  await go();
  await page.locator('.stage.playing').waitFor();
  assert(await page.locator('.stage-window').evaluate(el => el.getAnimations().length > 0), 'Missing window entrance');
  for (const [left, right] of [[priority[0], priority[1]], [priority[2], priority[3]]]) {
    const a = await page.locator('#' + left).boundingBox();
    const b = await page.locator('#' + right).boundingBox();
    assert(a.y === b.y && Math.abs(a.width - b.width) < 1, 'Equal priority features must share a row');
  }
  const dials = page.locator('.gauges');
  await dials.evaluate(el => el.scrollIntoView({ behavior: 'instant', block: 'center' }));
  await page.locator('.scene.playing[data-counted] .gauges').waitFor();
  assert((await dials.locator('strong').allTextContents()).join() === '74%,48%', 'Ring counters did not finish');
  assert(await page.locator('.tour').evaluate(el => el.style.getPropertyValue('--tone') === el.querySelector('.gauges').closest('section').dataset.tone), 'Scroll did not update background');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.locator('.tour:not(.animated)').waitFor();
  assert(await page.locator('.tour').evaluate(el => el.getAnimations({ subtree: true }).length === 0), 'Motion still running');
  assert(await page.locator('.stage-head strong').textContent() === '42.6M', 'Static chart lost its total');
  assert(await page.locator('html').evaluate((el) => getComputedStyle(el).scrollBehavior) === 'auto', 'Reduced-motion scroll');
  for (const selector of ['.hero-actions .button', '.feature-card']) {
    const el = page.locator(selector).first();
    await el.hover();
    const style = await el.evaluate((el) => { const s = getComputedStyle(el); return { transition: s.transitionDuration, transform: s.transform, translate: s.translate }; });
    assert(style.transition === '0s' && style.transform === 'none' && style.translate === 'none', `Reduced-motion hover: ${selector}`);
  }
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  assert(await page.locator('html').evaluate((el) => getComputedStyle(el).scrollBehavior) === 'smooth', 'Normal smooth scrolling changed');

  for (const [width, height] of [[1366, 768], [390, 844], [667, 320]]) {
    await page.setViewportSize({ width, height });
    await go('/zh');
    const watch = page.locator('#app-intro button');
    const player = page.locator('#app-intro video');
    await player.evaluate(v => v.scrollIntoView({ behavior: 'instant', block: 'center' }));
    assert(await player.evaluate(v => v.poster && v.paused && v.readyState === 0), 'Missing poster or early playback');
    const before = await player.boundingBox();
    const home = page.url();
    if (width === 1366) await watch.press('Enter');
    else await watch.click();
    await page.waitForFunction(() => document.querySelector('#app-intro video').currentTime > 0);
    assert(await player.evaluate(v => v.duration === 30 && v.controls && v.playsInline && !v.closest('dialog, a')), 'Inline intro playback');
    const box = await player.boundingBox();
    assert(page.url() === home && box.x === before.x && box.y === before.y && box.width === before.width && box.height === before.height, 'Intro moved on play');
    const header = await page.locator('.site-header').boundingBox();
    assert(box.x >= 0 && box.x + box.width <= width && box.y >= header.height &&
      box.y + box.height <= height && !await watch.isVisible(), 'Intro clipped or obscured');
    await player.evaluate(v => v.pause());
  }

  const windows = await browser.newContext({ userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)', viewport: { width: 390, height: 844 } });
  const windowsPage = await windows.newPage();
  await windowsPage.goto(origin, { waitUntil: 'domcontentloaded' });
  await windowsPage.locator('.hero [data-primary-download][href$="windows-x64-setup.exe"]').waitFor();
  await windows.close();
  for (const [device, userAgent] of [
    ['iPhone', 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 Safari/604.1'],
    ['iPad', 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15) AppleWebKit/605.1.15 Version/18.0 Safari/605.1.15'],
  ]) {
    const mobile = await browser.newContext({ userAgent, hasTouch: true });
    await mobile.addInitScript(() => Object.defineProperty(navigator, 'maxTouchPoints', { value: 5 }));
    const mobilePage = await mobile.newPage();
    await mobilePage.goto(`${origin}/zh/`, { waitUntil: 'domcontentloaded' });
    await mobilePage.locator('.hero [data-primary-download]').click();
    assert(mobilePage.url() === `${origin}/zh/download/`, `${device} should see all installers`);
    await mobile.close();
  }
  const mac = await browser.newContext({ locale: 'en-US', userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 Chrome/130.0 Safari/537.36', viewport: { width: 1440, height: 1000 } });
  const macPage = await mac.newPage();
  for (const section of ['', 'session-analysis/']) {
    await macPage.goto(`${origin}/zh/${section}`, { waitUntil: 'domcontentloaded' });
    const widget = macPage.locator('[data-download-widget]').first();
    const button = widget.locator('button');
    await button.waitFor();
    assert((await button.textContent()).includes('macOS'), 'Mac CTA platform label');
    for (const key of ['Enter', 'Space']) {
      await button.press(key);
      assert(await button.getAttribute('aria-expanded') === 'true', `${key} did not open Mac options`);
      assert(await button.getAttribute('aria-controls') === await widget.locator('.mac-choices').getAttribute('id'), 'Mac disclosure association');
      await macPage.keyboard.press('Tab');
      assert(await widget.locator('.mac-choices a').first().evaluate((el) => el === document.activeElement), 'Mac links are not tabbable');
      await macPage.keyboard.press('Escape');
      assert(await button.getAttribute('aria-expanded') === 'false' && await button.evaluate((el) => el === document.activeElement), 'Mac Escape/focus');
    }
    await button.click();
    await macPage.locator('main h1').first().click();
    assert(await button.getAttribute('aria-expanded') === 'false', 'Mac outside click');
    await button.press('Enter');
    await macPage.keyboard.press('Tab');
    await macPage.keyboard.press('Tab');
    await macPage.keyboard.press('Tab');
    assert(await button.getAttribute('aria-expanded') === 'false', 'Mac tab-out left popover open');
  }
  for (const [prefix] of locales) {
    for (const [width, height] of [[1366, 768], [1280, 650], [390, 844]]) {
      await macPage.setViewportSize({ width, height });
      await macPage.goto(`${origin}${prefix}/`, { waitUntil: 'domcontentloaded' });
      await macPage.locator('.hero button[data-primary-download]').click();
      const menu = macPage.locator('.hero .mac-choices');
      const label = `Mac picker ${prefix} at ${width}x${height}`;
      assert(await menu.evaluate(el => {
        const box = el.getBoundingClientRect();
        const header = document.querySelector('.site-header').getBoundingClientRect();
        return box.top >= header.bottom && box.bottom <= innerHeight && box.left >= 0 &&
          box.right <= innerWidth && el.scrollHeight <= el.clientHeight;
      }), label + ' clipped');
      assert(await menu.evaluate(el => {
        const fontSize = selector => parseFloat(getComputedStyle(el.querySelector(selector)).fontSize);
        return fontSize('.chip-help') < fontSize('a');
      }), label + ' help text should be smaller than the options');
    }
  }
  await mac.close();

  const noJS = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 375, height: 812 } });
  const fallback = await noJS.newPage();
  for (const [prefix] of locales) {
    await fallback.goto(`${origin}${prefix}/docs/quota/`, { waitUntil: 'domcontentloaded' });
    await fallback.locator('.fallback-mobile summary').click();
    for (const suffix of ['/#features', '/docs/', '/download/']) {
      const link = fallback.locator(`.fallback-mobile a[href="${prefix}${suffix}"]`);
      assert(await link.isVisible(), `No-JS mobile link: ${prefix}${suffix}`);
    }
    await fallback.locator(`.fallback-mobile a[href="${prefix}/download/"]`).click();
    assert(fallback.url().slice(origin.length) === `${prefix}/download/`, 'No-JS mobile navigation');
    await fallback.goto(`${origin}${prefix}/docs/quota/`, { waitUntil: 'domcontentloaded' });
    await fallback.locator('.fallback-language summary').click();
    for (const [target] of locales) assert(await fallback.locator(`.fallback-language a[href="${target}/docs/quota/"]`).isVisible(), 'No-JS language equivalent');
    const target = prefix === '/ja' ? '/zh' : '/ja';
    await fallback.locator(`.fallback-language a[href="${target}/docs/quota/"]`).click();
    assert(fallback.url().slice(origin.length) === `${target}/docs/quota/`, 'No-JS language navigation');
    await fallback.goto(`${origin}${prefix}/`, { waitUntil: 'domcontentloaded' });
    assert(await fallback.locator('#app-intro video[controls][playsinline][src$=".mp4"]').isVisible(), 'Missing native no-JS player');
    assert(await fallback.locator('.stage-head strong').textContent() === '42.6M', 'Missing no-JS token total');
    const features = await fallback.locator('[data-feature]').evaluateAll(els => els.map(el => el.id));
    assert(features.join() === priority.join(), 'Feature order: ' + prefix);
    const overview = fallback.locator('#quota-overview');
    assert(await overview.isVisible(), 'Quota overview must be visible by default');
    const examples = await overview.locator('strong').evaluateAll(rows => rows.map(row => row.lastChild.textContent.trim()));
    for (const [i, view] of ['model', 'project', 'session'].entries()) {
      const control = fallback.locator(`input[name="quota-view"][value="${view}"]`);
      const panel = fallback.locator(`#quota-${view}`);
      await control.click();
      assert(await panel.isVisible() && !await overview.isVisible(), `No-JS quota switch: ${prefix}/${view}`);
      assert(await panel.locator('strong').first().textContent() === examples[i], `Quota example mismatch: ${view}`);
      assert(await panel.locator('.quota-entry b').count() === 6, `Both quota periods required: ${view}`);
    }
    assert(await fallback.locator('[data-feature] a, .privacy a').count() === 7, 'Missing feature or privacy link');
    await fallback.locator('#screen-edge summary').click();
    assert(await fallback.locator('#screen-edge details p').isVisible(), 'Screen Edge setup instructions');
    assert(await fallback.locator('[data-primary-download]').first().getAttribute('href') === `${prefix}/download/`, 'No-JS download fallback');
  }
  await fallback.goto(origin + '/docs/', { waitUntil: 'domcontentloaded' });
  assert(!await fallback.locator('.guide-search').isVisible(), 'No-JS search fallback');
  assert(await fallback.locator('.doc-card:visible').count() === 12, 'No-JS guide list');
  await noJS.close();

  // Check every language at the shared layout breakpoints.
  const sections = ['', 'download/', 'docs/', 'docs/getting-started/', 'session-analysis/', 'cost-analysis/', 'usage-tracking/', 'quota-monitoring/', 'account-management/'];
  for (const [prefix] of locales) {
    for (const width of [375, 700, 701, 768, 900, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      for (const section of sections) {
        await go(prefix, section);
        assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `Horizontal overflow: ${prefix}/${section} at ${width}`);
        assert(await page.locator('.site-header').evaluate((header) => [...header.querySelectorAll('a, button, summary')].every((el) => {
          const rect = el.getBoundingClientRect();
          return !rect.width || !el.getClientRects().length || (rect.left >= 0 && rect.right <= innerWidth);
        })), `Clipped header control: ${prefix}/${section} at ${width}`);
      }
    }
  }

  return { passed: `${locales.length * 6 * sections.length} layouts; automatic homepage language and saved choices; six-language switching, guide search, contrast, skip links and mobile dialogs; desktop disclosure; scroll animations and reduced motion; inline playback; Windows, Mac, iPhone and iPad download flows; no-JS navigation`, ratios };
}
