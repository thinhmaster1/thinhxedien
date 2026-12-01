import {esc,money} from './core.js?v=2026091903';
import {calculateLoanComparisons} from './loan-calculator.js?v=2026120103';

const cash=value=>money(Math.round(value));
export function showQuoteLoanPreview({bankName,description,principal,downPayment,initialPayment,rollingCosts,reduction,loanPercentage,annualRate,fixedMonths,floatingAnnualRate,serviceAnnualRate,fullTerm,selectedYears,onYears,onChangeBank}) {
  let terms=[],error='';
  if(principal>0)try{terms=calculateLoanComparisons({principal,annualRate,fixedMonths,floatingAnnualRate,serviceAnnualRate,fullTerm});}
  catch{error='Nhập lãi suất và thời gian cố định hợp lệ để xem dự tính theo kỳ hạn.';}
  const note=document.querySelector('.payment-card.loan .loan-note');
  note.querySelector('h4').textContent=`3 · DỰ TÍNH TRẢ GÓP · ${bankName}`;
  const down=note.querySelector('.quote-loan-downpayment');
  down.innerHTML=`<span>Số tiền cần trả ban đầu</span><strong>${cash(initialPayment)}</strong><small>Trả trước ${cash(downPayment)} + lăn bánh ${cash(rollingCosts)}${reduction ? ` − giảm trên tổng ${cash(reduction)}` : ''}</small>`;
  note.querySelector(':scope>span').textContent=`Số tiền vay (${new Intl.NumberFormat('vi-VN',{maximumFractionDigits:1}).format(loanPercentage)}%)`;
  note.querySelector(':scope>small').textContent=description;
  const preview=document.createElement('section');preview.className='quote-loan-preview';preview.setAttribute('aria-label','Dự tính trả góp theo kỳ hạn');
  const ownPercent=Math.max(0,Math.min(100,100-loanPercentage));
  const fmt=value=>new Intl.NumberFormat('vi-VN',{maximumFractionDigits:1}).format(value);
  const explanation=`Số tiền kỳ đầu theo dư nợ giảm dần (gốc + lãi${serviceAnnualRate ? ' + phí PDV phân bổ đều tháng' : ''}). ${fullTerm ? 'Lãi cố định suốt thời hạn vay.' : `“Sau ưu đãi” là kỳ đầu từ tháng ${Number(fixedMonths)+1}, theo lãi thả nổi tham khảo ${floatingAnnualRate===null ? 'chưa nhập' : `${fmt(floatingAnnualRate)}%/năm`}.`} Lãi và lịch thu phí thực tế theo hợp đồng của đối tác.`;
  preview.innerHTML=`<button type="button" class="change-quote-bank">Đổi bên cho vay / gói lãi</button><div class="quote-finance-bar" aria-label="Vốn tự có ${fmt(ownPercent)}%, khoản vay ${fmt(loanPercentage)}% giá xe"><span style="width:${ownPercent}%"></span></div><div class="quote-finance-legend"><span>Vốn tự có ${fmt(ownPercent)}% giá xe</span><span>Khoản vay ${fmt(loanPercentage)}% giá xe</span></div>${error ? `<p class="quote-terms-error" role="status">${esc(error)}</p>` : ''}${terms.length ? `<div class="quote-loan-terms" role="group" aria-label="Chọn kỳ hạn vay">${terms.map(term=>`<button type="button" data-quote-years="${term.years}" aria-pressed="${term.years===selectedYears}"><span>Vay ${term.years} năm</span><strong>${term.firstPayment===null ? 'Chưa nhập lãi' : cash(term.firstPayment)}</strong><small>mỗi tháng (tháng đầu)</small><small>${term.afterMonth===null ? 'Cố định toàn kỳ' : term.afterPayment===null ? 'Sau ưu đãi: chưa nhập lãi' : `Sau ưu đãi ~${cash(term.afterPayment)}`}</small></button>`).join('')}</div>` : ''}${principal ? `<p class="quote-terms-explanation">${esc(explanation)}</p>` : '<p class="quote-terms-explanation">Đã thanh toán toàn bộ giá xe, không phát sinh khoản vay.</p>'}`;
  document.querySelector('.payment-card.loan').append(preview);
  preview.querySelector('.change-quote-bank').addEventListener('click',onChangeBank);
  preview.querySelectorAll('[data-quote-years]').forEach(button=>button.addEventListener('click',()=>onYears(Number(button.dataset.quoteYears))));
  return {bankName,description,terms,error,explanation:principal ? explanation : 'Đã thanh toán toàn bộ giá xe, không phát sinh khoản vay.',selectedYears,initialPayment:cash(initialPayment),initialNote:down.querySelector('small').textContent,ownPercent,loanPercentage};
}
