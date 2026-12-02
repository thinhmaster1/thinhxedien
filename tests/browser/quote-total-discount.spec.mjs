import {test,expect} from '@playwright/test';

test('payment discount without notes stays separate from principal', async ({page})=>{
  await page.goto('quote.html');
  const field=page.locator('#total-discount');
  await expect(page.locator('#new-total-discount-note')).toHaveCount(0);
  await field.pressSequentially('1000000');
  await expect(field).toHaveValue('1000000');
  await field.press('Tab');
  await expect(field).toHaveValue('1,000,000');
  await expect(page.locator('.payment-card.cash > h3')).toContainText('192,325,000');
  await page.getByRole('tab',{name:'Trả thẳng',exact:true}).press('ArrowRight');
  await expect(page.getByRole('tab',{name:'Trả góp',exact:true})).toBeFocused();
  await expect(page.locator('.payment-card.loan > h3')).toContainText('37,025,000');
  await expect(page.locator('.loan-note > b')).toContainText('159,800,000');
  await field.fill('1.000.000');
  await expect(page.locator('#total-discount-error')).toBeEmpty();
  await page.locator('#loan-down-payment').fill('-10000000');
  await expect(page.locator('#download-quote-image')).toBeDisabled();
  await page.locator('#loan-down-payment').fill('28.200.000');
  await expect(page.locator('#download-quote-image')).toBeEnabled();
  await page.locator('#discount').fill('1e6');
  await expect(page.locator('#download-quote-image')).toBeDisabled();
});

test('money typing and bank presets validate before exporting loan images',async ({page})=>{
  await page.goto('loan.html');
  const amount=page.locator('#loan-amount');
  await amount.fill('');
  await amount.pressSequentially('10000');
  await expect(amount).toHaveValue('10000');
  await expect(page.locator('#print-loan')).toBeEnabled();
  await amount.fill('500.000.000');
  await expect(page.locator('#principal-total')).toContainText('500,000,000');
  await page.locator('#loan-bank').selectOption('bidv');
  await page.locator('#loan-rate').fill('20');
  await page.locator('#loan-floating-rate').fill('12');
  await expect(page.locator('#print-loan')).toBeDisabled();
  await page.locator('#loan-bank').selectOption('tima');
  await expect(page.locator('#loan-rate')).not.toBeEditable();
  await expect(page.locator('#print-loan')).toBeEnabled();
});

test('cash quote and manual financing work when offers fail to load',async ({page})=>{
  await page.route('**/data/bank-loans.json',route=>route.fulfill({status:503}));
  await page.goto('quote.html');
  await expect(page.locator('.payment-card.cash > h3')).toContainText('193,325,000');
  await page.getByRole('tab',{name:'Trả góp',exact:true}).click();
  await expect(page.locator('#quote-bank')).toHaveValue('');
  await page.locator('#quote-bank-rate').fill('9');
  await expect(page.locator('[data-quote-years]').first()).toBeVisible();
});
