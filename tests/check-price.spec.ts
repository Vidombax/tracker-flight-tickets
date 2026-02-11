import { test, expect } from '@playwright/test';

test('Находим цены', async ({ page}) => {
  const airports: Array<{ from: string; to: string }> = [];
  const dates: Array<{ from: string; to: string }> = [];
  const shortLinks: string[] = [];

  page.on('response', async (response) => {
    if (response.url().includes('/shorten') && response.status() === 200) {
      try {
        const json = await response.json();
        const shortUrl = json.shorturl || json.short_url || json.url || '';

        if (shortUrl) {
          shortLinks.push(shortUrl);
          console.log(`→ Получена ссылка: ${shortUrl}`);
        }
      } catch (err) {
        console.log('Ошибка парсинга JSON от /shorten');
      }
    }
  });

  await page.goto('https://www.aviasales.ru/search/SVX2002MOW27031', {
    waitUntil: 'domcontentloaded'
  });
  await page.waitForTimeout(12000);
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await page.waitForSelector('[data-test-id="price"]', { timeout: 15000 });

  const priceLocators = await page.locator('[data-test-id="price"]').all();
  const shareButtons = await page.locator('button.s__xTbFkBFZyBAINZxE.s__xQ1HLgn_xwmIN8uv.s__XsmUYZQtxJYdQBOo.s__x18IUVOhPRYBssUO.s__nR2Zm6L2aHsWU8vK.s__ub1VkMWThug52cOe.s__IoXtgNv8DGAI4ql_').all();

  console.log(`Найдено билетов: ${shareButtons.length}`);

  for (const button of shareButtons) {
    await button.click({ force: true });
    await page.waitForTimeout(750);
  }

  let lastCount = shortLinks.length;
  for (let i = 0; i < 8; i++) {
    await page.waitForTimeout(1000);
    if (shortLinks.length > lastCount) {
      console.log(`+ Ещё ${shortLinks.length - lastCount} ссылок`);
      lastCount = shortLinks.length;
    } else if (shortLinks.length >= shareButtons.length) {
      break;
    }
  }

  console.log(`Итого получено ссылок: ${shortLinks.length} из ${shareButtons.length}`);

  const tickets: Array<{ price: string; shortLink: string }> = [];
  let i = 0;

  console.log(priceLocators.length)
  for (const priceLocator of priceLocators) {
    const price = await priceLocator.textContent();
    tickets.push({ price, shortLink: shortLinks[i] || 'Не указано' });
    i++;
  }

  console.log(tickets);
});
