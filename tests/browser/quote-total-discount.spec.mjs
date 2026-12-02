import {test,expect} from '@playwright/test';

test('editable note dropdown and total-only reduction',async ({page})=>{
  await page.goto('quote.html');
  await expect(page.locator('#quote-form')).toBeVisible();
  const note='Hỗ trợ giao xe <img src=x onerror="window.noteXss=1">';
  await page.locator('#new-total-discount-note').fill(note);
  await page.locator('#add-total-discount-note').click();
  await expect(page.locator('#total-discount-note')).toHaveValue(note);
  await page.locator('#total-discount').fill('1000000');
  await expect(page.locator('.vehicle-cost .subtotal b')).toContainText('188,000,000');
  await expect(page.locator('.payment-card.cash > h3')).toContainText('192,325,000');
  await expect(page.locator('.payment-card.cash .fee-breakdown')).toContainText(note);
  await expect(page.locator('#quote-results img')).toHaveCount(1);
  await expect(page.locator('#quote-results img')).toHaveAttribute('src',/public\/cars\//);
  await expect(page.locator('#quote-results img[onerror]')).toHaveCount(0);
  expect(await page.evaluate(()=>window.noteXss)).toBeUndefined();
  await page.getByRole('tab',{name:'Trả góp',exact:true}).click();
  await expect(page.locator('.payment-card.loan')).toBeVisible();
  await expect(page.locator('.payment-card.loan > h3')).toContainText('37,025,000');
  await expect(page.locator('.loan-note > b')).toContainText('159,800,000');
  await expect(page.locator('#loan-down-payment')).toHaveValue('28,200,000');
  await expect(page.locator('.payment-card.loan .fee-breakdown')).toContainText('4,500,000');
  const data=await page.evaluate(async()=> (await import('/js/pages/quote.js?v=2026120203')).currentQuoteImageData());
  expect(data.paymentTotal).toContain('37,025,000');
  expect(data.paymentRows.some(row=>row.note===note && row.value.includes('1,000,000'))).toBe(true);
  const downloading=page.waitForEvent('download');
  await page.locator('#download-quote-image').click();
  const file=await downloading;
  expect(file.suggestedFilename()).toContain('Tra-gop');
  const chunks=[];for await (const chunk of await file.createReadStream()) chunks.push(chunk);
  expect(Buffer.concat(chunks).subarray(0,8).toString('hex')).toBe('89504e470d0a1a0a');
  await page.locator('#total-discount').fill('40000000');
  await expect(page.locator('#download-quote-image')).toBeDisabled();
  await expect(page.locator('#total-discount')).toHaveAttribute('aria-invalid','true');
  await page.getByRole('tab',{name:'Trả thẳng',exact:true}).click();
  await expect(page.locator('#download-quote-image')).toBeEnabled();
  await expect(page.locator('.payment-card.cash > h3')).toContainText('153,325,000');
  for (const value of ['-1','abc','99999999999999999999']) {
    await page.locator('#total-discount').fill(value);
    await expect(page.locator('#download-quote-image')).toBeDisabled();
  }
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
});

test('typing beyond 10000, formatting on blur and editing again',async ({page})=>{
  await page.goto('quote.html');
  const field=page.locator('#total-discount');
  await field.click();
  for (const digit of '1000000') {
    await field.pressSequentially(digit);
    await expect(page.locator('#total-discount-error')).toBeEmpty();
    await expect(field).toHaveAttribute('aria-invalid','false');
  }
  await expect(field).toHaveValue('1000000');
  await field.press('Tab');
  await expect(field).toHaveValue('1,000,000');
  await field.click();
  await expect(field).toHaveValue('1000000');
  await field.press('ArrowRight');
  await field.pressSequentially('0');
  await expect(field).toHaveValue('10000000');
  await expect(page.locator('#total-discount-error')).toBeEmpty();
  await field.press('Backspace');
  await field.press('Tab');
  await expect(field).toHaveValue('1,000,000');
  await page.getByRole('tab',{name:'Trả góp',exact:true}).click();
  await expect(page.locator('.payment-card.loan')).toBeVisible();
  await expect(page.locator('.payment-card.loan>h3')).toContainText('37,025,000');
  const gap=await page.evaluate(()=>document.querySelector('#add-total-discount-note').getBoundingClientRect().top-document.querySelector('#new-total-discount-note').getBoundingClientRect().bottom);
  expect(gap).toBeGreaterThanOrEqual(10);
});

test('note without discount, Vietnamese money and long PNG notes',async ({page})=>{
  await page.goto('quote.html');
  const note='Q'.repeat(80);
  await page.locator('#new-total-discount-note').fill(note);
  await page.locator('#add-total-discount-note').click();
  await expect(page.locator('.payment-card.cash .quote-note-row')).toContainText(note);
  await expect(page.locator('.payment-card.cash .fee-breakdown')).not.toContainText('-0');
  await expect(page.locator('.payment-card.cash>h3')).toContainText('193,325,000');
  const el=page.locator('.payment-card.cash .quote-note-row small');
  expect(await el.evaluate(e=>e.scrollWidth<=e.clientWidth+1)).toBe(true);
  await page.locator('#total-discount').fill('1.000.000');
  await expect(page.locator('#total-discount-error')).toBeEmpty();
  await expect(page.locator('.payment-card.cash>h3')).toContainText('192,325,000');
  await page.getByRole('tab',{name:'Trả góp',exact:true}).click();
  await expect(page.locator('.payment-card.loan')).toBeVisible();
  await expect(page.locator('.payment-card.loan>h3')).toContainText('37,025,000');
  expect(await page.locator('.payment-card.loan .fee-breakdown small').last().evaluate(e=>e.scrollWidth<=e.clientWidth+1)).toBe(true);
  await page.evaluate(()=>{
    window.drawnNoteLines=[];
    const original=CanvasRenderingContext2D.prototype.fillText;
    CanvasRenderingContext2D.prototype.fillText=function(text,...args){
      if (/^Q+$/.test(text)) window.drawnNoteLines.push({text,width:this.measureText(text).width});
      return original.call(this,text,...args);
    };
  });
  const waiting=page.waitForEvent('download');
  await page.locator('#download-quote-image').click();
  await waiting;
  const lines=await page.evaluate(()=>window.drawnNoteLines);
  expect(lines.length).toBeGreaterThan(1);
  expect(lines.map(line=>line.text).join('')).toBe(note);
  expect(lines.every(line=>line.width<=586)).toBe(true);
});
