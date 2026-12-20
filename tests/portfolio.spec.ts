import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { photos as interestPhotos } from '../src/content/interest';
import { products as productProjects, projects, projectPath } from '../src/content/projects';

const routes = ['/', '/work', '/services', '/about', '/interest', '/dexotic', '/contact'];

test('every route opens directly with metadata and a real missing-route status', async ({ page }) => {
  const exceptions: string[] = [];
  page.on('pageerror', error => exceptions.push(error.message));
  for (const path of [...routes, ...projects.map(projectPath)]) {
    const response = await page.goto(path);
    expect(response?.status()).toBe(200);
    await expect(page.locator('main h1')).toHaveCount(1);
    await expect(page).toHaveTitle(/Arik Riko Prasetya/);
    await expect(page.locator('head meta[name="description"]')).toHaveCount(1);
  }
  const response = await page.goto('/work/does-not-exist');
  expect(response?.status()).toBe(404);
  await expect(page.getByRole('heading', { name: 'Page not found' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Back to work' })).toHaveAttribute('href', '/work');
  expect(exceptions).toEqual([]);
});

test('every published project has a working thumbnail and distinct case study images', async ({ page }) => {
  const loadImages = (selector: string) => page.locator(selector).evaluateAll(elements =>
    Promise.all(elements.map(async element => {
      const image = element as HTMLImageElement;
      image.loading = 'eager';
      await image.decode();
      return image.src;
    })),
  );
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/work');
  await expect(page.locator('.project-index-thumb img')).toHaveCount(projects.length);
  await loadImages('.project-index-thumb img');

  for (const project of projects) {
    await page.goto(projectPath(project));
    await expect(page.locator('.case-cover img').first()).toBeVisible();
    const sources = await loadImages('.case-cover img, .case-gallery img');
    expect(sources, project.slug).toHaveLength(1 + project.gallery.length);
    expect(new Set(sources).size, project.slug).toBe(sources.length);
  }
});

test('sticky navigation and showcase index', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');
  await expect(page.locator('.work-showcase')).toHaveCount(1);
  await expect.poll(() => page.evaluate(() => document.fonts.check('500 36px Satoshi'))).toBe(true);
  await expect(page.locator('.site-header')).toHaveCSS('position', 'sticky');
  await page.getByRole('heading', { name: 'Selected work' }).scrollIntoViewIfNeeded();
  await expect(page.locator('.work-entry')).toHaveCount(4);
  await expect(page.locator('.work-entry-title').first()).toHaveText('Member App Ecosystem');
  const headerTop = (await page.locator('.site-header').boundingBox())!.y;
  expect(headerTop).toBeCloseTo(0, 0);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(page.getByRole('link', { name: /Member App Ecosystem/ }).first()).toBeVisible();
  await expect(page.locator('.work-entry')).toHaveCount(4);
});

test('filter URL, history, case entry and lightbox controls', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/work');
  const products = page.getByRole('button', { name: 'Products', exact: true });
  await products.click();
  await expect(products).toHaveAttribute('aria-pressed', 'true');
  await expect(page).toHaveURL(/category=products$/);
  await expect(page.locator('.archive-showcase .project-index-row')).toHaveCount(productProjects.length);
  await page.reload();
  await expect(products).toHaveAttribute('aria-pressed', 'true');
  const hrLink = page.getByRole('link', { name: /Dexotic HR/ });
  await expect(hrLink.locator('img')).toHaveAttribute('src', '/images/projects/dexotic-attendance/dashboard-480.webp');
  await hrLink.click();
  await expect(page.getByRole('heading', { name: 'Dexotic HR' })).toBeFocused();
  const firstImage = page.getByRole('button', { name: /Enlarge cover image/ });
  await expect(firstImage.locator('img')).toHaveAttribute('src', '/images/projects/dexotic-attendance/dashboard.webp');
  await firstImage.click();
  const lightbox = page.getByRole('dialog', { name: 'Dexotic HR image gallery' });
  await expect(lightbox).toBeVisible();
  await expect(lightbox.getByText('Attendance dashboard · Demo data')).toBeVisible();
  await page.keyboard.press('ArrowRight');
  await expect(lightbox.locator('img')).toHaveAttribute('src', '/images/interest/ui/hris-mobile.webp');
  await expect(lightbox.getByText('Mobile check-in · Demo data')).toBeVisible();
  await expect(lightbox.getByText('2 of 2')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(lightbox).not.toBeVisible();
  await expect(firstImage).toBeFocused();
  await page.goBack();
  await expect(products).toHaveAttribute('aria-pressed', 'true');
  await page.goto('/work?category=empty');
  await page.getByRole('button', { name: 'Clear filter' }).click();
  await expect(page.locator('.archive-showcase .project-index-row')).toHaveCount(projects.length);
});

test('project covers and screenshots use a shared gallery without duplicating the cover', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/work/member-app-ecosystem');
  const mockupCover = page.getByRole('button', { name: /Enlarge cover image/ });
  await expect(mockupCover.locator('img')).toHaveCSS('object-fit', 'contain');
  await expect(page.locator('.case-cover figcaption')).toHaveText('Generated editorial mockup');
  const originalComposition = page.locator('.case-gallery figure');
  await expect(originalComposition).toHaveCount(1);
  await expect(originalComposition.getByRole('img')).toHaveAttribute('src', /portfolio-cover\.webp$/);
  await mockupCover.click();
  const memberDialog = page.getByRole('dialog');
  await expect(memberDialog.getByText('Generated editorial mockup')).toBeVisible();
  await page.keyboard.press('ArrowRight');
  await expect(memberDialog.getByText('Portfolio composition')).toBeVisible();
  await expect(memberDialog.getByText('2 of 2')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(mockupCover).toBeFocused();

  await page.goto('/work/dexotic-lms');
  await expect(page.locator('.case-cover figcaption')).toHaveText('Generated editorial mockup');
  const screenshot = page.getByRole('button', { name: /Enlarge image 1/ });
  await screenshot.click();
  const lmsDialog = page.getByRole('dialog');
  await expect(lmsDialog.getByText('Learner workspace demo screenshot')).toBeVisible();
  await expect(lmsDialog.getByText('2 of 3')).toBeVisible();
  await page.keyboard.press('ArrowRight');
  await expect(lmsDialog.getByText('Workspace setup demo screenshot')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(screenshot).toBeFocused();
});

test('mobile header links open Playground and Contact', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await expect(page.getByRole('button', { name: 'Open menu' })).toBeVisible();
  await page.getByRole('button', { name: 'Open menu' }).click();
  await expect(page.getByRole('button', { name: 'Close menu' })).toHaveAttribute('aria-expanded', 'true');
  const panel = page.getByRole('complementary', { name: 'Mobile navigation' });
  await expect(panel).toBeVisible();
  await expect(panel.getByRole('link')).toHaveText(['Work', 'Services', 'About', 'Outside work', 'Get in touch', 'GitHub', 'LinkedIn', 'Instagram']);
  const interest = panel.getByRole('link', { name: 'Outside work' });
  await interest.click();
  await expect(page.getByRole('heading', { name: /on my walks/i, level: 1 })).toBeFocused();
  await page.getByRole('button', { name: 'Open menu' }).click();
  await expect(page.getByRole('button', { name: 'Close menu' })).toHaveAttribute('aria-expanded', 'true');
  await expect(page.getByRole('complementary', { name: 'Mobile navigation' }).getByRole('link', { name: 'Outside work' })).toHaveAttribute('aria-current', 'page');
  await page.getByRole('button', { name: 'Close menu' }).click();
  await expect(page.getByRole('button', { name: 'Open menu' })).toHaveAttribute('aria-expanded', 'false');
  await expect(page.locator('#staggered-menu-panel')).toHaveAttribute('aria-hidden', 'true');
  await expect(page.locator('.interest-hero-pin')).toBeVisible();
  await expect(page.locator('.archive-card')).toHaveCount(interestPhotos.length);
  await expect(page.locator('.iris-curtain')).toHaveAttribute('data-active', 'false');
  await page.getByRole('button', { name: 'Open menu' }).click();
  await expect(page.getByRole('button', { name: 'Close menu' })).toHaveAttribute('aria-expanded', 'true');
  const contact = page.getByRole('complementary', { name: 'Mobile navigation' }).getByRole('link', { name: 'Get in touch' });
  await contact.click();
  await expect(page).toHaveURL(/\/contact$/);
  await expect(page.getByRole('heading', { name: 'Let’s get in touch', level: 1 })).toBeFocused();
  await page.getByRole('button', { name: 'Open menu' }).click();
  await expect(page.getByRole('complementary', { name: 'Mobile navigation' }).getByRole('link', { name: 'Get in touch' })).toHaveAttribute('aria-current', 'page');
});

test('archive keeps every frame at its native ratio in a multi-column wall', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/interest');
  await expect(page.locator('.archive-card')).toHaveCount(interestPhotos.length);
  const drift = await page.evaluate(() => {
    const images = [...document.querySelectorAll<HTMLImageElement>('.archive-card img')];
    return Math.max(...images.map(image => {
      const box = image.getBoundingClientRect();
      return Math.abs(box.width / box.height - image.width / image.height);
    }));
  });
  expect(drift).toBeLessThan(0.01);
  const columns = await page.evaluate(() => getComputedStyle(document.querySelector('.archive-grid') as HTMLElement).columnCount);
  expect(Number(columns)).toBeGreaterThan(1);
});

test('interest cover sits on paper and holds the photo band still under reduced motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/interest');
  await expect(page.locator('.interest-hero')).toHaveCSS('background-color', 'rgb(244, 243, 235)');
  const tiles = page.locator('.interest-hero [class^="tgh-t-"]');
  await expect(tiles.nth(2)).toBeVisible();
  expect(await tiles.count()).toBeGreaterThan(2);
  const still = await tiles.nth(2).evaluate(tile => ({
    transform: getComputedStyle(tile).transform,
    animations: tile.getAnimations().length,
  }));
  expect(still.transform).not.toBe('none');
  expect(still.animations).toBe(0);
});

test('About scroll progress advances and clears when reduced motion is enabled', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/about#preview');
  const timeline = page.locator('.experience-timeline');
  const rows = timeline.locator('[data-rail-item]');
  await expect(rows.first()).toHaveAttribute('data-current', '');

  await page.getByRole('link', { name: 'See my experience' }).click();
  await expect(page).toHaveURL(/#about-experience$/);
  await rows.last().evaluate(row => row.scrollIntoView({ block: 'center' }));
  await expect(rows.last()).toHaveAttribute('data-current', '');

  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(timeline.locator('[data-current]')).toHaveCount(0);
  await expect(timeline.locator('[data-rail-fill]')).toHaveCSS('transform', 'none');
});

test('Services tabs switch with the keyboard and stay still under reduced motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/services');
  await page.getByRole('link', { name: 'Explore services' }).click();
  await expect(page).toHaveURL(/#service-offerings$/);

  await page.getByRole('tab', { name: 'Mobile apps' }).focus();
  await page.keyboard.press('ArrowDown');
  const fintech = page.getByRole('tab', { name: 'Fintech & payments' });
  await expect(fintech).toBeFocused();
  await expect(fintech).toHaveAttribute('aria-selected', 'true');
  const panel = page.getByRole('tabpanel', { name: 'Fintech & payments' });
  await expect(panel.locator('.service-panel-copy')).toHaveCSS('animation-name', 'none');
  await expect(panel.getByRole('link', { name: 'Merchant SolusiNegeri' })).toBeVisible();
});

for (const width of [360, 390, 768, 1024, 1440]) {
  test('no document overflow at ' + width + 'px', async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    for (const path of [...routes, '/work/member-app-ecosystem']) {
      await page.goto(path);
      await expect(page.locator('main h1')).toBeVisible();
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    }
  });
}

test('no serious or critical accessibility violations on representative routes', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  for (const path of [...routes, '/work/member-app-ecosystem']) {
    await page.goto(path);
    await expect(page.locator('main h1')).toBeVisible();
    const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze();
    expect(results.violations.filter(item => ['critical', 'serious'].includes(item.impact ?? '')), path).toEqual([]);
  }
});

test('footer loads its critter scene on demand and keeps links in-app', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');
  await expect(page.locator('main h1')).toBeVisible();

  const staticFooter = page.locator('footer.site-footer');
  await expect(staticFooter).toBeVisible();
  await expect(staticFooter.getByRole('link', { name: 'Contact' })).toBeVisible();
  await expect(page.locator('footer.fcf-root')).toHaveCount(0);
  await expect(page.locator('footer canvas')).toHaveCount(0);

  await page.evaluate(() => scrollTo({ top: document.body.scrollHeight, behavior: 'instant' }));
  const footer = page.locator('footer.fcf-root');
  await expect(footer).toBeVisible({ timeout: 15000 });
  await expect(footer.locator('.fcf-canvas')).toHaveCount(1);
  await expect(footer.getByRole('link', { name: 'Contact' })).toHaveAttribute('href', '/contact');
  await expect(footer.getByRole('link', { name: 'Email' })).toHaveAttribute('href', /^mailto:/);
  await expect(footer.getByRole('img', { name: 'arik.' })).toBeVisible();

  const layout = await footer.evaluate(element => {
    const word = element.querySelector('.fcf-word')!.getBoundingClientRect();
    return {
      wordLeft: word.left,
      wordRight: word.right,
      viewport: innerWidth,
      overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    };
  });
  expect(layout.wordLeft).toBeGreaterThanOrEqual(-1);
  expect(layout.wordRight).toBeLessThanOrEqual(layout.viewport + 1);
  expect(layout.overflow).toBeLessThanOrEqual(0);

  await footer.getByRole('link', { name: 'Work', exact: true }).click();
  await expect(page).toHaveURL(/\/work$/);

  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await page.evaluate(() => scrollTo({ top: document.body.scrollHeight, behavior: 'instant' }));
  const reducedFooter = page.locator('footer.fcf-root');
  await expect(reducedFooter).toBeVisible({ timeout: 15000 });
  await expect(reducedFooter.getByRole('link', { name: 'Contact' })).toBeVisible();
});

test('footer stays pinned behind the page and is revealed at the end', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');
  const slot = page.locator('.footer-reveal-slot');
  await expect(slot).toHaveCSS('position', 'fixed');
  await expect(slot).toHaveJSProperty('inert', true);
  await expect(page.locator('html')).toHaveClass(/footer-reveal/);

  await expect.poll(() => page.evaluate(() => {
    const max = document.documentElement.scrollHeight - innerHeight;
    if (Math.abs(scrollY - max) > 1) scrollTo({ top: max, behavior: 'instant' });
    return Math.abs(scrollY - max) <= 1;
  }), { timeout: 15000 }).toBe(true);
  await expect(page.locator('html')).toHaveAttribute('data-footer-reveal', 'true');
  await expect(slot).toHaveJSProperty('inert', false);
  await expect(page.locator('.site-header')).toHaveCSS('visibility', 'hidden');

  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await expect(slot).toHaveCSS('position', 'static');
  await expect(page.locator('html')).not.toHaveClass(/footer-reveal/);

  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await expect(slot).toHaveCSS('position', 'static');
});

test('home chapters retain their layout', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');

  const layout = await page.locator('.folio-chapter').evaluateAll(chapters => chapters.map(chapter => {
    const box = chapter.getBoundingClientRect();
    return { top: box.top, bottom: box.bottom, height: box.height };
  }));
  expect(layout).toHaveLength(5);
  expect(layout.every(chapter => chapter.height > 0)).toBe(true);
  expect(layout.every((chapter, index) => index === 0 || chapter.top >= layout[index - 1].bottom - 1)).toBe(true);

  await page.goto('/work');
  await expect(page.locator('.project-index-row')).toHaveCount(projects.length);
  await page.getByRole('link', { name: /Dexotic HR/ }).hover();
  await expect(page.locator('.project-index-title').filter({ hasText: 'Dexotic HR' })).toBeVisible();
});

test('hero art keeps changing beyond the first cycle and respects reduced motion', async ({ page }) => {
  await page.goto('/');
  const inset = page.locator('.hero-inset');
  await expect(inset.locator('img')).toHaveCount(9);
  await expect(inset.locator('button')).toHaveCount(0);
  const current = () => inset.evaluate(element => [...element.querySelectorAll('img')].find(image => image.style.zIndex === '1')?.src);
  await expect.poll(current).toBeTruthy();
  const first = await current();
  await page.waitForSelector('#site-loader', { state: 'detached', timeout: 20000 });
  await expect.poll(current, { timeout: 8000 }).not.toBe(first);

  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(inset).toHaveCSS('animation-name', 'none');
  await expect(inset.locator('img')).toHaveCount(1);
});

test('image intro plays on every reload, handoffs with a hero reveal and exits if the reel fails', async ({ page }) => {
  let release!: () => void;
  const delay = new Promise<void>(resolve => { release = resolve; });
  await page.route(/\/assets\/index-[\w-]+\.js$/, async route => {
    await delay;
    await route.continue();
  });
  await page.goto('/', { waitUntil: 'commit' });
  await expect(page.locator('#site-loader')).toHaveAttribute('data-state', 'visible');
  await expect(page.locator('#site-loader .site-loader__reel img.is-active')).toHaveCount(1);
  release();
  await expect(page.locator('#site-loader')).toHaveCount(0);
  await expect(page.locator('html')).toHaveClass(/intro-handoff/);
  await expect(page.getByRole('heading', { name: 'I build mobile apps for everyday payments.' })).toBeVisible();

  // Every full reload replays the intro; nothing is gated per session.
  await page.reload();
  await expect(page.locator('#site-loader')).toHaveAttribute('data-state', 'visible');
  await expect(page.locator('#site-loader')).toHaveCount(0);
  await expect(page.locator('html')).toHaveClass(/intro-handoff/);

  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.reload();
  await expect(page.locator('#site-loader')).toHaveCount(0);

  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.route('**/images/profile/*.webp', route => route.abort());
  await page.reload();
  await expect(page.locator('#site-loader')).toHaveCount(0);
  await expect(page.getByRole('heading', { name: 'I build mobile apps for everyday payments.' })).toBeVisible();
});

test('header navigation covers the page with an iris from the click', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');
  const curtain = page.locator('.iris-curtain');
  await expect(curtain).toHaveAttribute('data-active', 'false');

  await page.getByRole('navigation', { name: 'Primary' }).getByRole('link', { name: 'About' }).click();
  await expect(curtain).toHaveAttribute('data-active', 'true');
  const clip = await curtain.evaluate(node => node.style.clipPath);
  const origin = clip.match(/^circle\([^)]* at (\d+)px (\d+)px\)$/);
  expect(origin, clip).not.toBeNull();
  expect(Number(origin![1])).toBeGreaterThan(700);
  expect(Number(origin![2])).toBeLessThan(100);

  await expect(page).toHaveURL(/\/about$/);
  await expect(page.getByRole('heading', { level: 1 })).toBeFocused();
  await expect(curtain).toHaveAttribute('data-phase', 'idle');
  await expect(curtain).toHaveAttribute('data-active', 'false');
});

test('mobile staggered menu closes with Escape and locks scroll, without slide under reduced motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await page.getByRole('button', { name: 'Open menu' }).click();
  await expect(page.getByRole('button', { name: 'Close menu' })).toHaveAttribute('aria-expanded', 'true');
  await expect(page.getByRole('complementary', { name: 'Mobile navigation' })).toBeVisible();
  expect(await page.evaluate(() => document.body.style.overflow)).toBe('hidden');
  expect(await page.locator('.staggered-menu-panel').evaluate(node => getComputedStyle(node).transform)).toBe('matrix(1, 0, 0, 1, 0, 0)');
  await page.keyboard.press('Escape');
  await expect(page.getByRole('button', { name: 'Open menu' })).toHaveAttribute('aria-expanded', 'false');
  await expect.poll(() => page.evaluate(() => document.body.style.overflow)).not.toBe('hidden');
  await expect(page.getByRole('button', { name: 'Open menu' })).toBeFocused();
});

test('header navigation skips the curtain when motion is reduced', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  const nav = page.getByRole('navigation', { name: 'Primary' });
  await nav.getByRole('link', { name: 'Get in touch' }).click();
  await expect(page).toHaveURL(/\/contact$/);
  await expect(page.getByRole('heading', { level: 1 })).toBeFocused();
  await expect(page.locator('.iris-curtain')).toHaveAttribute('data-active', 'false');
});


test('the interest archive contains unique originals and thumbnails', async () => {
  const { readFile } = await import('node:fs/promises');
  const { photoSrc, photoSmall } = await import('../src/content/interest');
  for (const path of [photoSrc, photoSmall]) {
    const files = await Promise.all(interestPhotos.map(photo => readFile('public' + path(photo))));
    for (let i = 0; i < files.length; i++) {
      expect(files.findIndex(file => file.equals(files[i])), path(interestPhotos[i])).toBe(i);
    }
  }
});

test('language persists and the portfolio assistant answers general questions', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/interest');
  await page.getByRole('button', { name: 'Ganti ke Bahasa Indonesia' }).click();
  await expect(page.locator('html')).toHaveAttribute('lang', 'id');
  await expect(page.locator('#archive-title')).toContainText(interestPhotos.length + ' foto');
  await page.goto('/work/digiluh');
  await expect(page.getByRole('heading', { name: 'Bagian yang aku kerjakan' })).toBeVisible();
  await expect(page.getByText(/Waktu aku ikut, aplikasi Flutter-nya sudah jalan/)).toBeVisible();
  const launcher = page.getByRole('button', { name: 'Tanya AI tentang Arik' });
  await expect(launcher).toHaveCSS('position', 'fixed');
  await expect(page.locator('.site-header .ask-trigger')).toHaveCount(0);
  await page.evaluate(() => window.scrollTo(0, 480));
  await expect(launcher).toBeInViewport();
  await launcher.click();
  const chat = page.getByRole('dialog', { name: 'Tentang Arik' });
  await expect(chat).toContainText('Mau tanya apa soal Arik?');
  await expect(chat).not.toContainText('DIGILUH');
  await expect(chat).toBeInViewport({ ratio: 0.99 });
  await chat.getByRole('button', { name: /Proyek apa/ }).click();
  await expect(chat.locator('.chat-assistant')).toContainText(/./, { timeout: 22000 });
  await chat.getByRole('button', { name: 'Hapus percakapan' }).click();
  await expect(chat.locator('.chat-assistant')).toHaveCount(0);
  await page.keyboard.press('Escape');
  await expect(chat).toHaveCount(0);
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.getByRole('button', { name: 'Switch to English' }).click();
  await expect(page.getByRole('heading', { name: 'What I worked on' })).toBeVisible();
  await page.getByRole('button', { name: 'Ask AI about Arik' }).click();
  await expect(page.locator('.chat-welcome')).not.toContainText('DIGILUH');
});

test('chat motion follows the dialog lifecycle and the motion preference', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/work/digiluh');
  await page.evaluate(() => {
    const names: string[] = [];
    document.addEventListener('animationstart', event => {
      if (event.animationName.startsWith('chat-')) {
        names.push(event.animationName);
        document.body.dataset.chatMotion = names.join(' ');
      }
    });
  });
  const trigger = page.locator('.ask-trigger');
  await trigger.click();
  await expect(page.locator('body')).toHaveAttribute('data-chat-motion', /chat-in/);
  const dialog = page.locator('.portfolio-chat');
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
  await expect(page.locator('body')).toHaveAttribute('data-chat-motion', /chat-out/);
  await expect(trigger).toBeFocused();
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await trigger.click();
  await expect(dialog).toHaveCSS('animation-name', 'none');
  await page.getByRole('button', { name: 'Close chat' }).click();
  await expect(dialog).toHaveCount(0);
});
