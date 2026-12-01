import {test,expect} from '@playwright/test';

test('VF 7 HUD quote estimates MIRAE and transfers the selected lender and term',async({page})=>{
  await page.goto('quote.html');
  await page.locator('#car-select').selectOption('vf-7');
  await page.locator('#version-select').selectOption({label:'Eco · Có HUD — 750,000,000 ₫'});
  await expect(page.locator('.quote-summary-cards b').first()).toContainText('750,000,000');
  await page.getByRole('tab',{name:'Trả góp',exact:true}).click();
  await expect(page.locator('#quote-bank')).toHaveValue('mirae');
  await expect(page.locator('.quote-loan-terms button')).toHaveCount(6);
  const sixYears=page.locator('[data-quote-years="6"]');
  await expect(sixYears).toContainText('13,582,292');
  await expect(sixYears).toContainText('chưa nhập lãi');
  await page.locator('.change-quote-bank').click();
  await expect(page.locator('#quote-bank')).toBeFocused();
  await page.locator('#quote-bank').selectOption('vpbank');
  await expect(page.locator('.loan-note h4')).toContainText('VPBank');
  await page.locator('#quote-floating-rate').fill('12');
  const sevenYears=page.locator('[data-quote-years="7"]');
  await sevenYears.click();
  await expect(sevenYears).toHaveAttribute('aria-pressed','true');
  await expect(sevenYears).toContainText('13,053,571');
  await expect(page.locator('.loan-note>a')).toHaveAttribute('href',/years=7.*bank=vpbank.*floating=12/);
  await page.locator('.loan-note>a').click();
  await expect(page.locator('#loan-bank')).toHaveValue('vpbank');
  await expect(page.locator('#loan-years')).toHaveValue('7');
  await expect(page.locator('#loan-floating-rate')).toHaveValue('12');
  await expect(page.locator('#floating-payment')).toContainText('13,053,571');
});
