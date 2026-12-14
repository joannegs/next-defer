import { expect, test } from '@playwright/test';

test('the "immediate" trigger downloads its chunk after hydration, outside the initial HTML', async ({
  page,
}) => {
  const jsResponses: string[] = [];
  page.on('response', (response) => {
    if (response.url().endsWith('.js')) {
      jsResponses.push(response.url());
    }
  });

  const response = await page.goto('/e2e/immediate-chunk');
  const initialHtml = await response!.text();

  expect(initialHtml).not.toContain('Loaded on e2e');

  const chunksOnInitialLoad = [...jsResponses];

  await expect(page.getByText('Loaded on e2e')).toBeVisible();

  const chunksAfterHydration = jsResponses.filter((url) => !chunksOnInitialLoad.includes(url));
  expect(chunksAfterHydration.length).toBeGreaterThan(0);
});
