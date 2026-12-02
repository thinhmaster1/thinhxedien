import {bindMoneyEditing} from '../money-editing.js?v=2026120204';
import { applySeo, mountSiteShell } from '../components.js?v=2026100501';
import { money } from '../core.js?v=2026091903';
import { calculateDecliningBalanceSchedule } from '../loan-calculator.js?v=2026120103';
import { createLoanImages } from '../loan-image.js?v=2026120102';
import { createLoanScheduleImages } from '../loan-schedule-image.js?v=2026120102';
import {loadBankLoans,bankById,offerById,bankOptions,offerOptions,bankGuidance,bankSourceLabel} from '../bank-loans.js?v=2026120102';

applySeo({ title:'Tính lãi vay dư nợ giảm dần | Thịnh Xe Điện', canonical:'https://thinhmaster1.github.io/thinhxedien/loan.html' });
mountSiteShell();
const form = document.querySelector('#loan-form');
const input = id => document.querySelector(`#loan-${id}`);
const amountInput = input('amount');
const printButton = document.querySelector('#print-loan');
const scheduleButton = document.querySelector('#download-loan-schedule');
const body = document.querySelector('#loan-schedule-body');
const exportStatus = document.querySelector('#loan-export-status');
const exportLinks = document.querySelector('#loan-export-links');
const bankSelect=document.querySelector('#loan-bank');
const offerSelect=document.querySelector('#loan-offer');
document.querySelector('.loan-totals').append(document.querySelector('#loan-fee-total'));
let bankData={banks:[]};
try {
  bankData=await loadBankLoans();
  bankSelect.innerHTML=bankOptions(bankData);
  document.querySelector('#loan-bank-source').textContent=bankSourceLabel(bankData);
}catch {
  document.querySelector('#loan-bank-source').textContent='Chưa tải được bảng ngân hàng. Bạn vẫn có thể tự nhập lãi suất.';
}
const chosenBank=()=>bankById(bankData,bankSelect.value);
const chosenOffer=()=>offerById(chosenBank(),offerSelect.value);
let currentPlan = null;
let revision = 0;
let urls = [];
function invalidateImages() {
  revision++;
  urls.forEach(url=>URL.revokeObjectURL(url)); urls=[];
  exportLinks.replaceChildren(); exportStatus.textContent='';
  printButton.textContent='Tải ảnh tóm tắt';
}
const set = (id,value) => { document.getElementById(id).textContent = value; };
const currency = value => money(Math.round(value));
const percent = value => new Intl.NumberFormat('vi-VN',{maximumFractionDigits:2}).format(value);
const params=new URLSearchParams(location.search);
const transferred = params.get('amount');
if (transferred !== null) amountInput.value = transferred;
if(params.has('years'))input('years').value=params.get('years');
const validAmountSyntax = value => /^(?:\d+|\d{1,3}(?:,\d{3})+|\d{1,3}(?:\.\d{3})+)$/.test(value.trim());
if(validAmountSyntax(amountInput.value)){
  const initialAmount=Number(amountInput.value.replace(/[.,]/g,''));
  if(Number.isSafeInteger(initialAmount))amountInput.value=new Intl.NumberFormat('en-US').format(initialAmount);
}
bindMoneyEditing(amountInput);

function clearResults(message) {
  currentPlan=null;
  for (const id of ['monthly-payment','floating-payment','loan-term-label','total-interest','total-payment','principal-total','total-service-fee']) set(id,'—');
  document.querySelector('#loan-fee-summary').hidden=true;
  document.querySelector('#loan-fee-total').hidden=true;
  set('floating-start-label','Nhập thông tin hợp lệ để xem kết quả.');
  set('loan-error',message);
  set('loan-print-summary','Chưa có dữ liệu hợp lệ để in.');
  body.innerHTML = `<tr><td colspan="${chosenOffer()?.serviceAnnualRate ? 8 : 7}" class="loan-empty-row">Chưa có lịch trả nợ hợp lệ.</td></tr>`;
  printButton.disabled = true;
  scheduleButton.disabled = true;
  return false;
}

for(const id of ['amount','rate','floating-rate','fixed-months','years']){
  const field=input(id);
  const message=document.createElement('small');
  message.className='loan-field-error';
  message.id=`${field.id}-error`;
  field.setAttribute('aria-describedby',message.id);
  field.closest('label').append(message);
}
function calculate() {
  invalidateImages();
  const bank=chosenBank(),offer=chosenOffer();
  const serviceAnnualRate=offer?.serviceAnnualRate || 0;
  document.querySelector('#total-payment').previousElementSibling.textContent=serviceAnnualRate ? 'Tổng gốc + lãi + PDV' : 'Tổng gốc + lãi';
  document.querySelector('#loan-bank-guidance').textContent=bankGuidance(bank,offer,{slug:params.get('car'),plate:params.get('plate')});
  set('loan-selected-bank',bank ? `Đối tác: ${bank.name} · tính theo mức lãi suất bạn đang nhập.` : 'Phương án tự nhập lãi suất');
  const table=document.querySelector('.loan-table thead tr');
  table.querySelector('.service-fee-heading')?.remove();
  if(serviceAnnualRate){const th=document.createElement('th');th.scope='col';th.className='service-fee-heading';th.textContent='Phí PDV';table.insertBefore(th,table.children[5]);}
  const fields = [amountInput,input('rate'),input('floating-rate'),input('fixed-months'),input('years')];
  fields.forEach(field => field.setAttribute('aria-invalid','false'));
  const principal = Number(amountInput.value.replace(/[.,]/g,''));
  document.body.classList.toggle('is-large-loan',Number.isFinite(principal) && principal>=1e10);
  const annualRate = Number(input('rate').value);
  let floatingAnnualRate = Number(input('floating-rate').value);
  const years = Number(input('years').value);
  const months = years * 12;
  const fixedMonths = Number(input('fixed-months').value);
  if(fixedMonths===months && !input('floating-rate').value.trim())floatingAnnualRate=annualRate;
  const invalid = [
    !validAmountSyntax(amountInput.value) || !Number.isSafeInteger(principal) || principal <= 0 || principal > 1e12,
    !input('rate').value.trim() || !Number.isFinite(annualRate) || annualRate < 0 || annualRate > 100 || (offer?.rateMin!=null && (annualRate<offer.rateMin || annualRate>offer.rateMax)),
    fixedMonths<months && (!input('floating-rate').value.trim() || !Number.isFinite(floatingAnnualRate) || floatingAnnualRate < 0 || floatingAnnualRate > 100),
    !input('fixed-months').value.trim() || !Number.isInteger(fixedMonths) || fixedMonths < 0 || fixedMonths > months,
    !input('years').value.trim() || !Number.isInteger(years) || years < 1 || years > 30
  ];
  const messages=['Nhập số tiền nguyên từ 1đ đến 1.000 tỷ.',offer?.rateMin!=null ? `Nhập mức ${offer.rateMin}–${offer.rateMax}% hoặc chọn tự nhập.` : 'Nhập lãi từ 0 đến 100%.','Nhập lãi thả nổi từ 0 đến 100%.','Số tháng ưu đãi phải nằm trong kỳ hạn vay.','Nhập kỳ hạn từ 1 đến 30 năm nguyên.'];
  invalid.forEach((bad,index) => {
    const field=fields[index];
    field.setAttribute('aria-invalid',String(bad));
    field.closest('label').querySelector('.loan-field-error').textContent=bad ? messages[index] : '';
  });
  if (invalid.some(Boolean)) return clearResults('Vui lòng kiểm tra ô đánh dấu: tiền vay từ 1đ đến 1.000 tỷ; lãi 0–100%; thời hạn 1–30 năm nguyên; ưu đãi từ 0 đến tổng số tháng vay.');
  let schedule;
  try { schedule = calculateDecliningBalanceSchedule({principal,annualRate,floatingAnnualRate,months,fixedMonths,serviceAnnualRate}); }
  catch { return clearResults('Không thể tính với dữ liệu hiện tại. Vui lòng kiểm tra lại.'); }
  const floating = fixedMonths < months;
  set('loan-error','');
  set('monthly-payment',fixedMonths ? currency(schedule.introductoryFirstPayment) : 'Không áp dụng');
  set('floating-payment',floating ? currency(schedule.floatingFirstPayment) : 'Không áp dụng');
  set('floating-start-label',floating ? `Lãi ${percent(floatingAnnualRate)}%/năm từ tháng ${fixedMonths+1}.` : `Ưu đãi suốt ${months} tháng; không có giai đoạn thả nổi.`);
  set('loan-term-label',`Gốc chia đều ${currency(schedule.regularPrincipal)}/tháng. Lãi kỳ = dư nợ đầu kỳ × lãi suất năm / 12.`);
  set('total-interest',currency(schedule.totalInterest));
  set('total-payment',currency(schedule.totalPayment));
  set('principal-total',currency(principal));
  const feeSummary=document.querySelector('#loan-fee-summary');feeSummary.hidden=!serviceAnnualRate;
  feeSummary.textContent=serviceAnnualRate ? `Đã gồm phí PDV ${percent(serviceAnnualRate)}%/năm trên khoản vay gốc, phân bổ ${currency(schedule.monthlyServiceFee)}/tháng. Lịch thu phí thực tế cần xác nhận theo hợp đồng.` : '';
  document.querySelector('#loan-fee-total').hidden=!serviceAnnualRate;
  set('total-service-fee',currency(schedule.totalServiceFee));
  body.innerHTML = schedule.rows.map(row => `<tr class="${row.month===fixedMonths+1 ? 'is-floating-start' : ''}"><td>${row.month}${row.month===fixedMonths+1 ? '<small>Bắt đầu thả nổi</small>' : ''}</td><td>${percent(row.appliedAnnualRate)}%/năm</td><td>${currency(row.openingBalance)}</td><td>${currency(row.principalPayment)}</td><td>${currency(row.interest)}</td>${serviceAnnualRate ? `<td>${currency(row.serviceFee)}</td>` : ''}<td><b>${currency(row.payment)}</b></td><td>${currency(row.balance)}</td></tr>`).join('');
  set('loan-print-summary',`Ngày lập ${new Intl.DateTimeFormat('vi-VN').format(new Date())} · Vay ${currency(principal)} · Thời hạn ${years} năm (${months} tháng) · Ưu đãi ${percent(annualRate)}%/năm trong ${fixedMonths} tháng · Thả nổi giả định ${percent(floatingAnnualRate)}%/năm ${floating ? `từ tháng ${fixedMonths+1}` : '(không áp dụng)'}. Phương pháp: gốc chia đều, lãi dư nợ giảm dần.`);
  const bankLabel=bank?.name || 'Tự nhập lãi suất';
  document.querySelector('#loan-print-summary').append(` Đối tác: ${bankLabel}.${serviceAnnualRate ? ` Phí PDV ${percent(serviceAnnualRate)}%/năm trên khoản vay gốc, phân bổ đều tháng: ${currency(schedule.totalServiceFee)} toàn kỳ; đã gồm trong tổng trả.` : ''}`);
  currentPlan={principal,annualRate,floatingAnnualRate,months,fixedMonths,serviceAnnualRate,bankLabel,schedule};
  printButton.disabled = false;
  scheduleButton.disabled = false;
  return true;
}

function applyBankOffer() {
  const offer=chosenOffer();
  if(offer){
    input('rate').value=offer.annualRate ?? '';
    input('rate').placeholder=offer.annualRate===null ? 'Nhập mức 10–10,2% đã được tư vấn' : '';
    input('fixed-months').value=offer.fullTerm ? Number(input('years').value)*12 : Math.min(offer.fixedMonths,Number(input('years').value)*12);
    input('fixed-months').dataset.fromOffer='true';
    input('floating-rate').value='';
    input('floating-rate').placeholder=offer.fullTerm ? 'Không áp dụng' : 'Nhập lãi sau ưu đãi để dự tính';
  }
  input('fixed-months').readOnly=Boolean(offer);
  input('rate').readOnly=Boolean(offer && offer.annualRate!==null);
  input('floating-rate').disabled=Boolean(offer?.fullTerm);
  calculate();
}
bankSelect.addEventListener('change',()=>{
  offerSelect.innerHTML=offerOptions(chosenBank());
  document.querySelector('#loan-offer-field').hidden=!chosenBank();
  applyBankOffer();
});
offerSelect.addEventListener('change',applyBankOffer);
form.addEventListener('input',event=>{
  if(event.target.matches('select'))return;
  if(event.target===input('fixed-months'))delete input('fixed-months').dataset.fromOffer;
  if(event.target===input('years') && chosenOffer() && (chosenOffer().fullTerm || input('fixed-months').dataset.fromOffer)) {
    input('fixed-months').value=chosenOffer().fullTerm ? Number(input('years').value)*12 : Math.min(chosenOffer().fixedMonths,Number(input('years').value)*12);
  }
  calculate();
});
form.addEventListener('submit',event=>event.preventDefault());
async function downloadImages(kind) {
  if (!calculate()) return;
  const version=revision;
  printButton.disabled=true; printButton.textContent='Đang tạo ảnh…';
  scheduleButton.disabled=true;
  exportStatus.textContent='Đang dựng toàn bộ lịch trả nợ thành PNG.';
  try {
    const pages = await (kind==='schedule' ? createLoanScheduleImages(currentPlan) : createLoanImages(currentPlan));
    if (version!==revision) return;
    pages.forEach((page,index)=>{
      const url=URL.createObjectURL(page.blob); urls.push(url);
      const link=document.createElement('a'); link.href=url; link.download=page.fileName;
      link.textContent=kind==='schedule' ? `Tải PNG ${index+1}/${pages.length} · tháng ${page.startMonth}–${page.endMonth}` : 'Tải lại ảnh tóm tắt (PNG)';
      link.className='loan-image-download'; exportLinks.append(link);
    });
    exportStatus.textContent=kind==='schedule' ? `Đã tạo ${pages.length} ảnh, đủ ${currentPlan.months} tháng. Bấm từng liên kết để tải.` : 'Đã tạo 1 ảnh tóm tắt.';
    if (pages.length===1) exportLinks.querySelector('a').click();
    exportLinks.scrollIntoView({behavior:'smooth',block:'nearest'});
  } catch { if (version===revision) exportStatus.textContent='Không thể tạo ảnh. Vui lòng thử lại.'; }
  finally { if (version===revision) {printButton.disabled=false;scheduleButton.disabled=false;printButton.textContent='Tải ảnh tóm tắt';} }
}
printButton.addEventListener('click',()=>downloadImages('summary'));
scheduleButton.addEventListener('click',()=>downloadImages('schedule'));
let detailsWereOpen=false;
window.addEventListener('beforeprint',()=>{calculate();const details=document.querySelector('#loan-details');detailsWereOpen=details.open;details.open=true;});
window.addEventListener('afterprint',()=>{document.querySelector('#loan-details').open=detailsWereOpen;});
if(bankById(bankData,params.get('bank'))){
  bankSelect.value=params.get('bank');offerSelect.innerHTML=offerOptions(chosenBank());
  if(chosenBank().offers.some(offer=>offer.id===params.get('offer')))offerSelect.value=params.get('offer');
  document.querySelector('#loan-offer-field').hidden=false;applyBankOffer();
}else calculate();
for(const [key,id] of [['rate','rate'],['fixed','fixed-months'],['floating','floating-rate']]) {
  if(params.has(key) && !input(id).readOnly && !input(id).disabled)input(id).value=params.get(key);
}
calculate();
