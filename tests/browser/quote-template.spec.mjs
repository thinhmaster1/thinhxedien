import {test,expect} from '@playwright/test';

test('quote template follows current values and selected model',async({page})=>{
  await page.goto('quote.html');
  await expect(page.locator('.quote-cover-top h3')).toHaveText('BÁO GIÁ LĂN BÁNH');
  await expect(page.locator('.quote-summary-cards b').nth(0)).toContainText('188,000,000');
  await expect(page.locator('.quote-summary-cards b').nth(2)).toContainText('188,000,000');
  await page.locator('#car-select').selectOption('limo-green');
  await expect(page.locator('.quote-cover-image img')).toHaveAttribute('alt','Limo Green');
  await page.locator('.quote-cover-image img').evaluate(img=>img.decode());
  await page.locator('#discount').fill('35000000');
  await expect(page.locator('.quote-summary-cards b').nth(1)).toContainText('35,000,000');
  await expect(page.locator('.quote-summary-cards b').nth(2)).toContainText('664,000,000');
  await page.getByRole('tab',{name:'Trả góp',exact:true}).click();
  await expect(page.locator('.quote-loan-downpayment')).toBeVisible();
  await expect(page.locator('.payment-card.loan>h3')).toHaveAttribute('data-caption','THANH TOÁN BAN ĐẦU');
  const data=await page.evaluate(async()=> (await import('/js/pages/quote.js?v=2026120204')).currentQuoteImageData());
  expect(data.presentation.vehiclePrice).toContain('664,000,000');
  expect(data.presentation.paymentMode).toBe('loan');
  expect(data.presentation.imageSrc).toContain('public/cars/');
  const waiting=page.waitForEvent('download');
  await page.locator('#download-quote-image').click();
  const file=await waiting;
  expect(file.suggestedFilename()).toContain('Limo-Green-Tra-gop');
  const chunks=[];for await(const chunk of await file.createReadStream()) chunks.push(chunk);
  const png=Buffer.concat(chunks);expect(png.subarray(0,8).toString('hex')).toBe('89504e470d0a1a0a');
  expect(png.readUInt32BE(16)).toBe(1080);
  expect(png.readUInt32BE(20)).toBeLessThan(8192);
});
