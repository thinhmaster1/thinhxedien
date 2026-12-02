import {applyTotalDiscount} from './quote-calculator.js?v=2026120204';

const display = new Intl.NumberFormat('en-US');

export function bindMoneyEditing(field) {
  field.addEventListener('focus', () => {
    const parsed = applyTotalDiscount(field.value, Number.MAX_SAFE_INTEGER);
    if (parsed.error || !field.value.trim()) return;
    field.value = String(parsed.value);
    field.select();
  });
  field.addEventListener('blur', () => {
    const parsed = applyTotalDiscount(field.value, Number.MAX_SAFE_INTEGER);
    if (!parsed.error && field.value.trim()) field.value = display.format(parsed.value);
  });
}
