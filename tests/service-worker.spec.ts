import { test, expect } from '@playwright/test';
import { productionBuildURL } from './support/site';

// Only production builds register the service worker.
test.use({ baseURL: productionBuildURL });

test('pages and assets still load when the service worker cannot save them', async ({
    page,
    context,
    browserName,
}) => {
    test.skip(
        browserName !== 'chromium',
        'Only Chromium lets Playwright change the worker script.'
    );
    await context.route('**/sw.js', async route => {
        const response = await route.fetch();
        const fullStorage =
            "Cache.prototype.put = async () => { throw new DOMException('Full', 'QuotaExceededError'); };";
        await route.fulfill({ response, body: `${fullStorage}\n${await response.text()}` });
    });
    const failed: string[] = [];
    page.on('requestfailed', request => failed.push(request.url()));

    await page.goto('/');
    await page.waitForFunction(() => navigator.serviceWorker.controller?.state === 'activated');
    await page.goto('/privacy/');

    await expect(page.getByRole('heading', { level: 1, name: 'Privacy Statement' })).toBeVisible();
    expect(failed).toEqual([]);
});

test('the offline page keeps its styling after a single visit', async ({
    page,
    context,
    browserName,
}) => {
    test.skip(browserName !== 'chromium', 'Offline emulation is only reliable in Chromium.');
    await page.goto('/');
    await page.waitForFunction(() => navigator.serviceWorker.controller?.state === 'activated');

    const failed: string[] = [];
    page.on('requestfailed', request => failed.push(new URL(request.url()).pathname));
    await context.setOffline(true);
    await page.goto('/privacy/');

    await expect(page.getByRole('heading', { name: "You're Offline" })).toBeVisible();
    await expect(page.locator('main')).toHaveCSS('padding-left', '24px');
    expect(failed.filter(path => path.startsWith('/_assets/'))).toEqual([]);
});
