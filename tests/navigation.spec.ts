import { test, expect, type Page } from '@playwright/test';

async function openMobileMenu(page: Page, isMobile: boolean) {
    if (!isMobile) {
        return;
    }

    await page.getByRole('navigation').getByRole('button', { name: 'Menu', exact: true }).click();
}

test('navigation contains expected links', { tag: '@smoke' }, async ({ page, isMobile }) => {
    await page.goto('/');

    await openMobileMenu(page, isMobile);

    await expect(page.getByRole('link', { name: /expertise/i })).toBeVisible();
    await expect(page.getByRole('link', { name: /experience/i })).toBeVisible();
    await expect(page.getByRole('link', { name: /about/i })).toBeVisible();
});

test('theme toggle switches dark mode', { tag: '@smoke' }, async ({ page, isMobile }) => {
    await page.goto('/');
    const html = page.locator('html');

    await openMobileMenu(page, isMobile);

    const button = page.getByRole('button', { name: 'Dark theme' });
    const initialIsDark = (await html.getAttribute('class'))?.includes('theme-dark') ?? false;
    await button.click();

    if (initialIsDark) {
        await expect(html).not.toHaveClass(/theme-dark/);
    } else {
        await expect(html).toHaveClass(/theme-dark/);
    }
});

test('theme preference persists on navigation', { tag: '@smoke' }, async ({ page, isMobile }) => {
    await page.goto('/');

    await openMobileMenu(page, isMobile);

    // Enable dark mode if not already active
    const html = page.locator('html');
    const isDark = (await html.getAttribute('class'))?.includes('theme-dark') ?? false;
    if (!isDark) {
        await page.getByRole('button', { name: 'Dark theme' }).click();
        await expect(html).toHaveClass(/theme-dark/);
    }

    // Navigate to another page and verify theme persists via localStorage
    await page.goto('/engagements/transavia/freelance-ict-consultant');
    await expect(page.locator('html')).toHaveClass(/theme-dark/);
});

test('the system theme is used when the browser blocks storage', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'dark' });
    await page.addInitScript(() => {
        Object.defineProperty(window, 'localStorage', {
            get() {
                throw new DOMException('Blocked', 'SecurityError');
            },
        });
    });
    await page.goto('/');
    await expect(page.locator('html')).toHaveClass(/theme-dark/);
});

test('section links jump to the section and close the mobile menu', async ({ page, isMobile }) => {
    await page.goto('/');
    await openMobileMenu(page, isMobile);

    const link = page.getByRole('navigation').getByRole('link', { name: 'About', exact: true });
    await link.click();

    await expect(page).toHaveURL(/\/#about$/);
    await expect(page.getByRole('heading', { name: 'About Rob op den Kelder' })).toBeInViewport();
    if (isMobile) await expect(link).toBeHidden();
});

test('section links open in a new tab with Ctrl+click', async ({ page, context, browserName }) => {
    test.skip(
        browserName !== 'chromium',
        'Opening a tab with a modifier key is tested in Chromium.'
    );
    await page.goto('/');
    await openMobileMenu(page, test.info().project.name === 'mobile-chrome');

    const newTab = context.waitForEvent('page', { timeout: 5000 });
    await page
        .getByRole('navigation')
        .getByRole('link', { name: 'About', exact: true })
        .click({ modifiers: ['ControlOrMeta'] });

    await expect(await newTab).toHaveURL(/\/#about$/);
});
