import {esc} from './core.js?v=2026091903';
export async function loadBankLoans() {
  const response=await fetch(new URL('../data/bank-loans.json',import.meta.url),{cache:'no-cache'});
  if(!response.ok)throw new Error('Không tải được dữ liệu lãi vay đối tác.');
  return response.json();
}
const percent=value=>new Intl.NumberFormat('vi-VN',{maximumFractionDigits:2}).format(value);
export const bankById=(data,id)=>data.banks.find(bank=>bank.id===id) || null;
export const offerById=(bank,id)=>bank?.offers.find(offer=>offer.id===id) || bank?.offers[0] || null;
export const bankLoanLimit=(bank,slug,plate='white')=>bank ? bank.modelLimits?.[slug] ?? bank.limits[plate==='yellow'?'yellow':'white'] : null;
export function offerDescription(offer) {
  if(!offer)return 'Lãi suất tự nhập';
  const rate=offer.annualRate===null ? `${percent(offer.rateMin)}–${percent(offer.rateMax)}` : percent(offer.annualRate);
  return `${rate}%/năm · ${offer.fullTerm ? 'cố định suốt thời hạn vay' : `cố định ${offer.fixedMonths} tháng`}${offer.serviceAnnualRate ? ` + PDV ${percent(offer.serviceAnnualRate)}%/năm trên khoản vay gốc` : ''}`;
}
export const bankOptions=data=>'<option value="">Tự nhập lãi suất</option>'+data.banks.map(bank=>`<option value="${esc(bank.id)}">${esc(bank.name)}</option>`).join('');
export const offerOptions=bank=>(bank?.offers || []).map(offer=>`<option value="${esc(offer.id)}">${esc(offerDescription(offer))}</option>`).join('');
export const bankSourceLabel=data=>`Tham khảo bảng do người dùng cung cấp · rà soát ${data.reviewedAt.split('-').reverse().join('/')}. Ảnh chưa ghi ngày hiệu lực; điều kiện thực tế theo phê duyệt đối tác.`;
export function bankGuidance(bank,offer,{slug,plate}={}) {
  if(!bank)return 'Chọn đối tác để lấy gói lãi suất tham khảo, hoặc tự nhập theo thông tin đã được tư vấn.';
  const limit=slug ? `Tỷ lệ vay theo bảng cho xe / biển đang chọn: tối đa ${bankLoanLimit(bank,slug,plate)}%.` : `Tỷ lệ theo bảng: biển trắng ${bank.limits.white}%, biển vàng ${bank.limits.yellow}%.${bank.modelLimits ? ' Một số dòng xe được vay tới 100%; chọn xe tại báo giá để xem đúng mức.' : ''}`;
  return `${offerDescription(offer)}. ${limit} ${bank.yellowNote} ${bank.note || ''}${!offer.fullTerm ? ' Bảng chưa cung cấp lãi sau ưu đãi; cần nhập mức thả nổi tham khảo để tính toàn kỳ.' : ''}`;
}
