import { expect } from 'playwright/test';
import { chromium } from 'playwright';
import path from 'node:path';

export async function launchExtension() {
    const extensionPath = path.resolve('dist/build');
    const context = await chromium.launchPersistentContext('', {
        args: [
            `--disable-extensions-except=${extensionPath}`,
            `--load-extension=${extensionPath}`,
        ],
        headless: false,
    });
    const browserErrors: string[] = [];
    context.on('weberror', error => browserErrors.push(error.error().message));
    const serviceWorker =
        context.serviceWorkers()[0] ?? (await context.waitForEvent('serviceworker'));
    const extensionId = new URL(serviceWorker.url()).host;
    // Worker startup resets state to configured services only; wait for that
    // write so tests that seed storage directly are not wiped by it.
    await expect
        .poll(() =>
            serviceWorker.evaluate(
                async () => (await chrome.storage.local.get('state')).state !== undefined,
            ),
        )
        .toBe(true);
    return { browserErrors, context, extensionId };
}
