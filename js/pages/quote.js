import {bindMoneyEditing} from '../money-editing.js?v=2026120204';
import { decorateQuote,loadQuoteImage,renderQuoteImage } from '../quote-presentation.js?v=2026120103';
import {showQuoteLoanPreview} from '../quote-loan-preview.js?v=2026120103';
import {loadBankLoans,bankById,offerById,bankOptions,offerOptions,bankGuidance,bankLoanLimit,offerDescription,bankSourceLabel} from '../bank-loans.js?v=2026120102';
import { esc, fail, loadCars, loadPromotions, money } from "../core.js?v=2026091903";
import { applySeo, mountSiteShell } from "../components.js?v=2026100501";
import { applyTotalDiscount, downPaymentForLoanPercentage, manualDiscountLimit, percentagePromotionDiscount, physicalInsuranceQuote, rollingCostsTotal, tieredPromotionRate, validateManualDiscount, vehiclePriceBeforePromotions } from "../quote-calculator.js?v=2026120204";

applySeo({ title: "Lập báo giá VinFast | Thịnh Xe Điện", canonical: "https://thinhmaster1.github.io/thinhxedien/quote.html" });
let robotsMeta = document.head.querySelector('meta[name="robots"]');
if (!robotsMeta) {
  robotsMeta = document.createElement("meta");
  robotsMeta.name = "robots";
  document.head.appendChild(robotsMeta);
}
robotsMeta.content = "noindex,nofollow";

mountSiteShell();

const FEES = {
  registration: { province: 140000, city: 14000000 },
  inspection: 95000,
  road: { white: 1560000, yellow: 2160000 },
  liability: { white5: 530000, yellow5: 840000, white7: 880000, yellow7: 1190000 }
};
const SALES_PHONE = "0352 978 519";
const SALES_ADVISOR = "Bùi Đắc Thịnh";

const fileNamePart = value => String(value || "")
  .replace(/Đ/g,"D")
  .replace(/đ/g,"d")
  .normalize("NFD")
  .replace(/[\u0300-\u036f]/g,"")
  .replace(/[^a-zA-Z0-9]+/g,"-")
  .replace(/^-+|-+$/g,"")
  .slice(0,60)
  .replace(/-+$/g,"");

export function quoteImageFileName(car, paymentMode, { customerName = "", customerPhone = "" } = {}, date = new Date()) {
  const paymentName = paymentMode === "cash" ? "Tra-thang" : "Tra-gop";
  const namePart = fileNamePart(customerName);
  const phonePart = String(customerPhone).replace(/\D/g,"").slice(0,15);
  const datePart = [date.getFullYear(),String(date.getMonth() + 1).padStart(2,"0"),String(date.getDate()).padStart(2,"0")].join("-");
  return [
    "Bao-gia",
    "VinFast",
    fileNamePart(car?.name || car?.slug || "Xe"),
    paymentName,
    namePart ? `Khach-${namePart}` : "",
    phonePart ? `SDT-${phonePart}` : "",
    datePart
  ].filter(Boolean).join("-") + ".png";
}

const feeRow = (label, value, note = "") => `<div${value<0 ? ' class="is-discount"' : ''}><span>${esc(label)}${note ? `<small>${esc(note)}</small>` : ""}</span><b>${money(value)}</b></div>`;
const feeDivider = label => `<div class="fee-divider"><span>${esc(label)}</span></div>`;
const feeSubtotal = (label, value) => `<div class="fee-subtotal"><span>${esc(label)}</span><b>${money(value)}</b></div>`;
const formatPercentage = value => new Intl.NumberFormat("vi-VN",{ maximumFractionDigits:1 }).format(value);

export function quoteLoanBreakdown(vehicleValue, requestedDownPayment = null, defaultLoanPercentage = 85) {
  const safeVehicleValue = Math.max(0,Number(vehicleValue) || 0);
  const defaultDownPayment = downPaymentForLoanPercentage(safeVehicleValue,defaultLoanPercentage);
  const customDownPayment = requestedDownPayment == null ? null : Math.max(0,Number(requestedDownPayment) || 0);
  const downPayment = customDownPayment == null ? defaultDownPayment : Math.min(customDownPayment,safeVehicleValue);
  const remainingLoan = Math.max(0,safeVehicleValue - downPayment);
  return {
    downPayment,
    remainingLoan,
    downPaymentPercentage: safeVehicleValue ? downPayment / safeVehicleValue * 100 : 0,
    loanPercentage: safeVehicleValue ? remainingLoan / safeVehicleValue * 100 : 0
  };
}

const directText = element => [...(element?.childNodes || [])]
  .filter(node => node.nodeType === Node.TEXT_NODE)
  .map(node => node.textContent.trim())
  .filter(Boolean)
  .join(" ");

function resultRows(container) {
  return [...(container?.children || [])].filter(element => element.matches("div")).map(element => {
    const label = element.querySelector(":scope > span");
    return {
      label: directText(label),
      note: label?.querySelector("small")?.textContent.trim() || "",
      value: element.querySelector(":scope > b")?.textContent.trim() || "",
      isTotal: element.classList.contains("subtotal") || element.classList.contains("fee-subtotal"),
      isDivider: element.classList.contains("fee-divider")
    };
  });
}

export function currentQuoteImageData() {
  const results = document.querySelector("#quote-results");
  const head = results.querySelector(".quote-result-head > div");
  const paymentPanel = results.querySelector("[data-payment-panel]:not([hidden])");
  const customer = head.querySelector(":scope > small")?.textContent.trim() || "";
  const loanNote = paymentPanel.querySelector(".loan-note");
  return {
    car: head.querySelector("h2").textContent.trim(),
    version: head.querySelector(":scope > p").textContent.trim(),
    customer,
    presentation: results.quotePresentation,
    vehicleRows: resultRows(results.querySelector(".vehicle-cost")),
    paymentLabel: paymentPanel.querySelector(":scope > span").textContent.trim(),
    paymentTotal: paymentPanel.querySelector(":scope > h3").textContent.trim(),
    paymentDescription: paymentPanel.querySelector(":scope > p").textContent.trim(),
    paymentRows: resultRows(paymentPanel.querySelector(".fee-breakdown")),
    loan: loanNote ? {
      label: loanNote.querySelector(":scope > span").textContent.trim(),
      value: loanNote.querySelector(":scope > b").textContent.trim(),
      note: loanNote.querySelector(":scope > small").textContent.trim(),
      bank: paymentPanel.querySelector('.quote-bank-summary')?.textContent.trim() || '',
      preview: results.quoteLoanPreview
    } : null,
    disclaimer: results.querySelector(".quote-disclaimer").textContent.trim()
  };
}

export function quoteImageUrl(data) { return renderQuoteImage(data); }

async function downloadQuoteImage(car, paymentMode) {
  const button = document.querySelector("#download-quote-image");
  const status = document.querySelector("#quote-export-status");
  button.disabled = true;
  button.textContent = "Đang tạo ảnh...";
  status.textContent = "";
  try {
    const link = document.createElement("a");
    const customerName = document.querySelector("#customer-name")?.value.trim() || "";
    const customerPhone = document.querySelector("#customer-phone")?.value.trim() || "";
    const data=currentQuoteImageData();
    data.vehicleImage=await loadQuoteImage(data.presentation?.imageSrc);
    link.href = quoteImageUrl(data);
    link.download = quoteImageFileName(car,paymentMode,{ customerName,customerPhone });
    link.hidden = true;
    document.body.appendChild(link);
    link.click();
    link.remove();
    status.textContent = "Đã tải ảnh PNG.";
  } catch (error) {
    console.error(error);
    status.textContent = "Không thể tạo ảnh. Vui lòng thử lại.";
  } finally {
    button.disabled = false;
    button.textContent = "Tải ảnh báo giá";
  }
}

Promise.all([loadCars(),loadPromotions(),loadBankLoans().catch(()=>({banks:[]}))]).then(([cars,promotions,bankData]) => {
  const quoteCars = [...cars].sort((a,b) => a.price - b.price);
  const root = document.querySelector("#quote-root");
  root.innerHTML = `<section class="quote-hero"><span>CÔNG CỤ BÁO GIÁ</span><h1>Lập báo giá VinFast.</h1><p>Chọn xe, phiên bản, màu sắc và thông tin đăng ký để xem ngay chi phí dự kiến theo hai phương thức thanh toán.</p></section>
    <section class="quote-workspace"><form class="quote-form" id="quote-form">
      <div class="quote-form__heading"><span>THÔNG TIN BÁO GIÁ</span><h2>Lựa chọn của khách hàng</h2></div>
      <div class="customer-fields"><label><span>Tên khách hàng <small>Không bắt buộc</small></span><input id="customer-name" type="text" placeholder="Nhập tên khách hàng"></label><label><span>Số điện thoại <small>Không bắt buộc</small></span><input id="customer-phone" type="tel" placeholder="Nhập số điện thoại"></label></div>
      <fieldset><legend>Xe và phiên bản</legend><div class="form-grid"><label><span>Dòng xe · xếp theo giá tăng dần</span><select id="car-select">${quoteCars.map(car => `<option value="${car.slug}">${esc(car.name)}</option>`).join("")}</select></label><label><span>Phiên bản</span><select id="version-select"></select></label></div><label><span>Màu ngoại thất</span><select id="color-select"></select></label></fieldset>
      <fieldset><legend>Ưu đãi áp dụng</legend><div class="quote-promotion-group"><span>Ưu đãi theo dòng xe</span><div class="promotion-options" id="model-promotions"></div></div><label><span>Ưu đãi theo khách hàng</span><select id="customer-promotion"><option value="">Không áp dụng</option>${promotions.quoteOptions.customer.map(item => `<option value="${esc(item.id)}">${esc(item.label)}</option>`).join("")}</select></label><p class="promotion-help">${esc(promotions.futureGreen2.quoteNote)}</p><label><span>Giảm giá thêm <small>Có thể bỏ trống</small></span><div class="money-input"><input id="discount" type="text" inputmode="numeric" placeholder="0" aria-describedby="discount-limit discount-note"><i>₫</i></div><small class="field-guidance" id="discount-limit"></small><small class="field-validation" id="discount-note" role="status" aria-live="polite"></small></label></fieldset>
      <fieldset><legend>Đăng ký và sử dụng</legend><div class="choice-group"><span>Khu vực đăng ký biển</span><div><label><input type="radio" name="registration" value="province" checked><b>Tỉnh</b><small>140.000 ₫</small></label><label><input type="radio" name="registration" value="city"><b>Thành phố</b><small>14.000.000 ₫</small></label></div></div><div class="choice-group"><span>Loại biển số</span><div><label><input type="radio" name="plate" value="white" checked><b>Biển trắng</b><small>Xe cá nhân</small></label><label><input type="radio" name="plate" value="yellow"><b>Biển vàng</b><small>Xe kinh doanh</small></label></div></div><div class="choice-group is-three"><span>Phí dịch vụ đăng ký xe</span><div><label><input type="radio" name="registrationService" value="0"><b>Miễn phí</b><small>0 ₫</small></label><label><input type="radio" name="registrationService" value="3000000" checked><b>3 triệu</b><small>Mặc định</small></label><label><input type="radio" name="registrationService" value="5000000"><b>5 triệu</b><small>Gói dịch vụ</small></label></div></div><label class="check-option"><input id="physical-cash" type="checkbox"><span><b>Thêm bảo hiểm vật chất cho thanh toán tiền mặt</b><small>Không bắt buộc khi mua tiền mặt. Phương án vay luôn bắt buộc.</small></span></label></fieldset>
      <fieldset class="loan-quote-options" id="loan-quote-options" hidden><legend>Phương án trả góp</legend><div class="loan-percentage-presets"><span>Chọn tỷ lệ vay</span><div role="group" aria-label="Chọn tỷ lệ vay"><button type="button" data-loan-percentage="75" aria-pressed="false"><b>Vay 75%</b><small>Trả trước 25%</small></button><button type="button" data-loan-percentage="80" aria-pressed="false"><b>Vay 80%</b><small>Trả trước 20%</small></button><button type="button" data-loan-percentage="85" aria-pressed="true"><b>Vay 85%</b><small>Trả trước 15%</small></button></div></div><label><span>Số tiền trả trước <small>Có thể nhập số tiền khác</small></span><div class="money-input"><input id="loan-down-payment" type="text" inputmode="numeric" aria-describedby="loan-down-payment-note"><i>₫</i></div></label><div class="loan-default-control"><small id="loan-down-payment-note" aria-live="polite"></small></div></fieldset>
    </form><aside class="quote-results" id="quote-results"></aside></section>`;

  const form = document.querySelector("#quote-form");
  form.insertAdjacentHTML('beforeend',`<fieldset id="quote-note-fields"><legend>Giảm trên tổng thanh toán</legend><label><span>Số tiền giảm trên tổng</span><div class="money-input"><input id="total-discount" type="text" inputmode="numeric" placeholder="0" aria-describedby="total-discount-error"><i>₫</i></div><small id="total-discount-error" class="field-validation" role="status"></small></label><p class="promotion-help">Trừ vào tổng trả thẳng hoặc thanh toán ban đầu khi trả góp. Không đổi giá xe, bảo hiểm hay dư nợ vay.</p></fieldset>`);
  const totalDiscountInput=document.querySelector('#total-discount');
  const carSelect = document.querySelector("#car-select");
  const versionSelect = document.querySelector("#version-select");
  const colorSelect = document.querySelector("#color-select");
  const modelPromotionsRoot = document.querySelector("#model-promotions");
  const insuranceProgram = promotions.insuranceGift;
  const invoiceToday = new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Ho_Chi_Minh',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
  modelPromotionsRoot.insertAdjacentHTML('afterend', `<div id="insurance-gift-field" hidden><label><span>Ngày xuất hóa đơn dự kiến</span><input id="insurance-invoice-date" type="date" value="${esc(invoiceToday)}"></label><label><span>Bảo hiểm vật chất · Ưu đãi 2 năm</span><select id="insurance-gift"><option value="">Không áp dụng</option><option value="gift">Nhận 2 năm bảo hiểm vật chất</option><option value="conversion">Quy đổi giảm trên tổng thanh toán</option></select></label><p class="promotion-help" id="insurance-gift-help" role="status"></p></div>`);
  const insuranceField = document.querySelector('#insurance-gift-field');
  const insuranceSelect = document.querySelector('#insurance-gift');
  const invoiceDateInput = document.querySelector('#insurance-invoice-date');
  const insuranceHelp = document.querySelector('#insurance-gift-help');
  const cashInsurance = document.querySelector('#physical-cash');
  const customerPromotionSelect = document.querySelector("#customer-promotion");
  const discountInput = document.querySelector("#discount");
  const discountLimitNote = document.querySelector("#discount-limit");
  const discountNote = document.querySelector("#discount-note");
  const loanOptions = document.querySelector("#loan-quote-options");
  loanOptions.insertAdjacentHTML('afterbegin',`<section class="bank-picker" aria-label="Ngân hàng và gói vay"><label><span>Ngân hàng / đối tác</span><select id="quote-bank">${bankOptions(bankData)}</select></label><label id="quote-offer-field" hidden><span>Gói lãi suất</span><select id="quote-bank-offer"></select></label><p id="quote-bank-guidance" class="bank-guidance"></p><p id="quote-bank-warning" class="bank-warning" role="status"></p><button id="apply-bank-limit" type="button" hidden>Áp dụng tỷ lệ vay theo bảng</button><p class="bank-source">Tham khảo bảng do người dùng cung cấp · rà soát 01/12/2026. Điều kiện thực tế theo phê duyệt đối tác.</p></section>`);
  const bankSelect=document.querySelector('#quote-bank');
  loanOptions.querySelector('.bank-source').textContent=bankData.banks.length ? bankSourceLabel(bankData) : 'Chưa tải được bảng ngân hàng. Vẫn có thể báo giá hoặc tự nhập lãi suất.';
  const bankOffer=document.querySelector('#quote-bank-offer');
  if(!bankData.banks.length){
    const retry=document.createElement('button');
    retry.type='button';
    retry.textContent='Tải lại danh sách bên cho vay';
    const source=loanOptions.querySelector('.bank-source');
    source.after(retry);
    retry.addEventListener('click',async()=>{
      retry.disabled=true;
      try {
        bankData=await loadBankLoans();
        bankSelect.innerHTML=bankOptions(bankData);
        source.textContent=bankSourceLabel(bankData);
        bankSelect.focus();
        retry.remove();
      }catch{
        source.textContent='Vẫn chưa tải được bảng ngân hàng. Bạn có thể tiếp tục tự nhập lãi suất.';
      }finally{retry.disabled=false;}
    });
  }
  bankOffer.closest('label').insertAdjacentHTML('afterend',`<label id="quote-bank-rate-field" hidden><span>Lãi suất đã được tư vấn (%/năm)</span><input id="quote-bank-rate" type="number" min="0" max="100" step="any" placeholder="Nhập lãi suất cụ thể" aria-describedby="quote-rate-error"><small id="quote-rate-error" role="status"></small></label><label id="quote-fixed-field" hidden><span>Thời gian cố định (tháng)</span><input id="quote-fixed-months" type="number" min="0" max="360" step="1" value="12"></label><label id="quote-floating-field"><span>Lãi sau ưu đãi tham khảo (%/năm)</span><input id="quote-floating-rate" type="number" min="0" max="100" step="any" placeholder="Chưa có thông tin — có thể để trống"><small>Để trống sẽ chỉ tính kỳ đầu, không tự giả định lãi sau ưu đãi.</small></label>`);
  const quotedRate=document.querySelector('#quote-bank-rate');
  const quotedFixed=document.querySelector('#quote-fixed-months');
  const quotedFloating=document.querySelector('#quote-floating-rate');
  const chosenBank=()=>bankById(bankData,bankSelect.value);
  const chosenOffer=()=>offerById(chosenBank(),bankOffer.value);
  function resetQuoteOffer(){
    const bank=chosenBank(),offer=chosenOffer();
    document.querySelector('#quote-bank-rate-field').hidden=Boolean(offer && offer.annualRate!==null);
    document.querySelector('#quote-fixed-field').hidden=Boolean(bank);
    document.querySelector('#quote-floating-field').hidden=Boolean(offer?.fullTerm);
    quotedRate.value=offer?.annualRate ?? '';
    quotedFixed.value=offer?.fixedMonths ?? 12;
    quotedFloating.value='';
  }
  bankSelect.value='mirae';
  bankOffer.innerHTML=offerOptions(chosenBank());
  document.querySelector('#quote-offer-field').hidden=!chosenBank();
  resetQuoteOffer();
  const downPaymentInput = document.querySelector("#loan-down-payment");
  const downPaymentNote = document.querySelector("#loan-down-payment-note");
  const loanPercentageButtons = [...document.querySelectorAll("[data-loan-percentage]")];
  let paymentMode = "cash";
  let selectedLoanPercentage = 85;
  let selectedLoanYears = 6;

  const selectedCar = () => quoteCars.find(car => car.slug === carSelect.value) || quoteCars[0];
  const insuranceConversion = (slug,versionName) => promotions.insuranceGift.conversions.find(item => {
    const variants = item.models[slug];
    return variants && (!variants.length || variants.includes(versionName.split(' ')[0]));
  })?.amount || 0;
  const customerPromotionRate = (promotion,carSlug) => promotion?.type === "programPercent"
    ? tieredPromotionRate(promotions[promotion.program],promotion.audience,carSlug)
    : Number(promotion?.value) || 0;

  function updateOptions() {
    const car = selectedCar();
    versionSelect.innerHTML = car.versions.map((version,index) => `<option value="${index}">${esc(version.name)} — ${money(version.price)}</option>`).join("");
    colorSelect.innerHTML = car.colors.map(color => { const fee = car.colorPrices?.[color] || 0; return `<option value="${esc(color)}">${esc(color)}${car.pendingColorPrices?.includes(color) ? " — nâng cao, chưa có phụ phí" : fee ? ` — thêm ${money(fee)}` : " — tiêu chuẩn"}</option>`; }).join("");
    const applicable = promotions.quoteOptions.model.filter(item => item.carSlugs.includes(car.slug));
    modelPromotionsRoot.innerHTML = applicable.length ? applicable.map(item => `<label><input type="checkbox" name="modelPromotion" value="${esc(item.id)}"><span><b>${esc(item.label)}</b><small>${esc(item.note || "Theo chính sách hiện hành")}</small></span></label>`).join("") : `<p>Chưa có ưu đãi riêng cho dòng xe này.</p>`;
    [...customerPromotionSelect.options].forEach(option => {
      if (!option.value) return;
      const promotion = promotions.quoteOptions.customer.find(item => item.id === option.value);
      option.textContent = promotion?.type === "programPercent"
        ? `${promotion.label} · Giảm ${formatPercentage(customerPromotionRate(promotion,car.slug) * 100)}% MSRP`
        : promotion.label;
    });
  }

  function calculate() {
    const car = selectedCar();
    const version = car.versions[Number(versionSelect.value) || 0];
    const plate = form.elements.plate.value;
    const conversion = insuranceConversion(car.slug,version.name);
    const invoiceDate = invoiceDateInput.value;
    const inPeriod = invoiceDate >= insuranceProgram.startDate && invoiceDate <= insuranceProgram.endDate;
    const canApply = Boolean(conversion && inPeriod);
    const canReceiveGift = canApply && plate === 'white';
    insuranceField.hidden = !conversion;
    insuranceSelect.disabled = !canApply;
    const giftOption = insuranceSelect.querySelector('[value="gift"]');
    giftOption.hidden = giftOption.disabled = !canReceiveGift;
    if (!canApply || (!canReceiveGift && insuranceSelect.value === 'gift')) insuranceSelect.value = '';
    if (conversion) insuranceSelect.querySelector('[value="conversion"]').textContent = `Quy đổi giảm ${money(conversion)} trên tổng thanh toán`;
    const plateHelp = plate === 'yellow' ? 'Biển vàng chỉ được quy đổi.' : 'Biển trắng được chọn nhận bảo hiểm hoặc quy đổi.';
    insuranceHelp.textContent = `${insuranceProgram.period}. ${inPeriod ? plateHelp : 'Chọn ngày xuất hóa đơn trong thời hạn để áp dụng.'}`;
    const insuranceGift = canReceiveGift && insuranceSelect.value === 'gift';
    const requestedConversion = canApply && insuranceSelect.value === 'conversion' ? conversion : 0;
    cashInsurance.disabled = insuranceGift;
    const color = colorSelect.value || car.colors[0];
    const listPrice = version.price;
    const colorFee = car.colorPrices?.[color] || 0;
    const pendingColorPrice = car.pendingColorPrices?.includes(color);
    const promotionBase = vehiclePriceBeforePromotions(listPrice,colorFee);
    const selectedPromotionIds = [...form.querySelectorAll('[name="modelPromotion"]:checked')].map(input => input.value);
    const modelPromotions = promotions.quoteOptions.model.filter(item => selectedPromotionIds.includes(item.id));
    const customerPromotion = promotions.quoteOptions.customer.find(item => item.id === customerPromotionSelect.value);
    const modelDiscount = Math.min(modelPromotions.filter(item => item.type === "fixed").reduce((total,item) => total + item.value,0),promotionBase);
    const customerBase = customerPromotion?.base === "afterModel" ? Math.max(0,promotionBase - modelDiscount) : promotionBase;
    const customerRate = customerPromotionRate(customerPromotion,car.slug);
    const requestedCustomerDiscount = ["percent","programPercent"].includes(customerPromotion?.type) ? percentagePromotionDiscount(customerBase,customerRate) : customerPromotion?.type === "fixed" ? customerPromotion.value : 0;
    const customerDiscount = Math.min(requestedCustomerDiscount,Math.max(0,promotionBase - modelDiscount));
    const customerPromotionNote = customerPromotion?.type === "programPercent" ? `${customerPromotion.label} · ${formatPercentage(customerRate * 100)}% MSRP` : customerPromotion?.label;
    const policyPrice = Math.max(0,promotionBase - modelDiscount - customerDiscount);
    const configuredDiscountLimit = manualDiscountLimit(car.slug);
    const manualDiscountMaximum = policyPrice;
    discountLimitNote.textContent = configuredDiscountLimit == null
      ? "Chưa có gợi ý mức giảm thêm tối đa cho dòng xe này."
      : `Gợi ý giảm thêm tối đa: ${money(configuredDiscountLimit)}.`;
    const manualDiscountValidation = validateManualDiscount(discountInput.value,manualDiscountMaximum);
    const manualDiscount = manualDiscountValidation.value;
    discountInput.setCustomValidity(manualDiscountValidation.error);
    discountInput.setAttribute("aria-invalid",String(Boolean(manualDiscountValidation.error)));
    discountNote.textContent = manualDiscountValidation.error;
    const discount = modelDiscount + customerDiscount + manualDiscount;
    const vehicleValue = Math.max(0,promotionBase - discount);
    const registrationType = form.elements.registration.value;
    const registrationService = Math.max(0,Number(form.elements.registrationService.value) || 0);
    const sevenSeats = /(?:6\s*\/\s*7|7)\s*chỗ/i.test(car.specs.seats || "");
    const registration = FEES.registration[registrationType];
    const road = FEES.road[plate];
    const liability = FEES.liability[`${plate}${sevenSeats ? 7 : 5}`];
    const liabilityNote = car.liabilityNote || (sevenSeats ? "7 chỗ" : "Tối đa 5 chỗ");
    const physicalInsurance = physicalInsuranceQuote(car,vehicleValue,plate);
    const physical = insuranceGift ? 0 : physicalInsurance.amount;
    const physicalLabel = insuranceGift ? 'Bảo hiểm vật chất · Tặng 2 năm' : 'Bảo hiểm vật chất';
    const physicalNote = insuranceGift ? 'Quà tặng chương trình 2026.11' : physicalInsurance.note;
    const fixedFees = registration + registrationService + FEES.inspection + road + liability;
    const cashPhysical = cashInsurance.checked ? physical : 0;
    const cashRollingCosts = rollingCostsTotal(fixedFees,cashPhysical);
    const loanRollingCosts = rollingCostsTotal(fixedFees,physical);
    const cashBeforeTotalDiscount = vehicleValue + cashRollingCosts;
    const customDownPayment = downPaymentInput.dataset.customized === "true";
    const parsedDownPayment = applyTotalDiscount(downPaymentInput.value,vehicleValue);
    const downError = customDownPayment && parsedDownPayment.error;
    downPaymentInput.setAttribute('aria-invalid',String(Boolean(downError)));
    const requestedDownPayment = parsedDownPayment.value;
    const { downPayment,remainingLoan,downPaymentPercentage,loanPercentage } = quoteLoanBreakdown(vehicleValue,customDownPayment ? requestedDownPayment : null,selectedLoanPercentage ?? 85);
    if (!customDownPayment) {
      downPaymentInput.value = String(downPayment);
      downPaymentInput.value = new Intl.NumberFormat('en-US').format(downPayment);
    }
    const loanBeforeTotalDiscount = downPayment + loanRollingCosts;
    const cashConversion = Math.min(requestedConversion,cashBeforeTotalDiscount);
    const loanConversion = Math.min(requestedConversion,loanBeforeTotalDiscount);
    const cashAfterConversion = cashBeforeTotalDiscount - cashConversion;
    const loanAfterConversion = loanBeforeTotalDiscount - loanConversion;
    const cashAdjustment=applyTotalDiscount(totalDiscountInput.value,cashAfterConversion);
    const loanAdjustment=applyTotalDiscount(totalDiscountInput.value,loanAfterConversion);
    const cashTotal=cashAdjustment.total;
    const loanTotal=loanAdjustment.total;
    const activeAdjustment=paymentMode==='cash' ? cashAdjustment : loanAdjustment;
    totalDiscountInput.setCustomValidity(activeAdjustment.error);
    totalDiscountInput.setAttribute('aria-invalid',String(Boolean(activeAdjustment.error)));
    document.querySelector('#total-discount-error').textContent=activeAdjustment.error;
    const conversionRow = amount => requestedConversion ? feeRow('Quy đổi 2 năm bảo hiểm vật chất',-amount,amount<requestedConversion ? `Ưu đãi ${money(requestedConversion)}, tối đa bằng số tiền phải trả.` : 'Giảm trên tổng thanh toán · Chương trình 2026.11') : '';
    const totalDiscountRows=(adjustment,before)=>adjustment.value
      ? `${feeSubtotal('Tổng trước giảm',before)}${feeRow('Giảm trên tổng thanh toán',-adjustment.value,"")}`
      : '';
    const downPaymentPercentageText = formatPercentage(downPaymentPercentage);
    const loanPercentageText = formatPercentage(loanPercentage);
    const bank=chosenBank(),offer=chosenOffer(),bankLimit=bankLoanLimit(bank,car.slug,plate);
    document.querySelector('#quote-bank-guidance').textContent=bankGuidance(bank,offer,{slug:car.slug,plate});
    const bankWarning=bank && loanPercentage>bankLimit+0.0001 ? `Tỷ lệ vay ${loanPercentageText}% cao hơn mức ${bankLimit}% trong bảng của ${bank.name}. Cần tăng trả trước hoặc xác nhận ngoại lệ với đối tác.` : '';
    document.querySelector('#quote-bank-warning').textContent=bankWarning;
    document.querySelector('#apply-bank-limit').hidden=!bankWarning;
    downPaymentNote.textContent = downError ? 'Nhập số tiền trả trước nguyên, từ 0 đến giá xe.' : `Trả trước ${downPaymentPercentageText}% · khoản vay dự kiến ${loanPercentageText}% giá trị xe.`;
    loanPercentageButtons.forEach(button => button.setAttribute("aria-pressed",String(!customDownPayment && Number(button.dataset.loanPercentage) === selectedLoanPercentage)));
    const customer = document.querySelector("#customer-name").value.trim();
    const customerPhone = document.querySelector("#customer-phone").value.trim();

    document.querySelector("#quote-results").innerHTML = `<div class="quote-result-head"><div><span>BÁO GIÁ DỰ KIẾN</span><h2>${esc(car.name)}</h2><p>${esc(version.name)} · ${esc(color)}</p>${customer ? `<small>Khách hàng: ${esc(customer)}${customerPhone ? ` · ${esc(customerPhone)}` : ""}</small>` : customerPhone ? `<small>SĐT khách hàng: ${esc(customerPhone)}</small>` : ""}<a class="quote-contact" href="tel:0352978519"><span>Tư vấn bán hàng</span><b>${SALES_ADVISOR}</b><small>${SALES_PHONE}</small></a></div><div class="quote-actions"><button class="is-secondary" type="button" id="download-quote-image">Tải ảnh báo giá</button><small id="quote-export-status" role="status" aria-live="polite"></small></div></div>
      <section class="vehicle-cost"><h3>Giá trị xe</h3>${feeRow("Giá niêm yết",listPrice)}${pendingColorPrice ? '<div><span>Phụ phí màu</span><b>Chưa công bố</b></div>' : feeRow("Phụ phí màu",colorFee)}${modelPromotions.filter(item => item.type === "fixed").map(item => feeRow("Ưu đãi dòng xe",-item.value,item.label)).join("")}${modelPromotions.filter(item => item.type === "gift").map(item => `<div class="promotion-gift"><span>${esc(item.label)}<small>${esc(item.note || "Quà tặng kèm")}</small></span><b>Tặng kèm</b></div>`).join("")}${customerPromotion ? feeRow("Ưu đãi khách hàng",-customerDiscount,customerPromotionNote) : ""}${manualDiscount ? feeRow("Giảm giá thêm",-manualDiscount) : ""}<div class="subtotal"><span>Giá xe sau ưu đãi</span><b>${money(vehicleValue)}</b></div></section>
      <div class="payment-switch" role="tablist" aria-label="Phương thức thanh toán"><button type="button" role="tab" data-payment-mode="cash" aria-selected="${paymentMode === "cash"}">Trả thẳng</button><button type="button" role="tab" data-payment-mode="loan" aria-selected="${paymentMode === "loan"}">Trả góp</button></div>
      <div class="payment-results"><article class="payment-card cash" data-payment-panel="cash" ${paymentMode === "cash" ? "" : "hidden"}><span>THANH TOÁN TIỀN MẶT</span><h3>${money(cashTotal)}</h3><p>Giá xe cộng tổng chi phí lăn bánh và bảo hiểm tùy chọn.</p><div class="fee-breakdown">${feeRow("Giá xe",vehicleValue)}${feeDivider("Chi phí lăn bánh")}${feeRow("Đăng ký biển",registration,registrationType === "city" ? "Thành phố" : "Tỉnh")}${feeRow("Phí dịch vụ đăng ký xe",registrationService)}${feeRow("Lệ phí đăng kiểm",FEES.inspection)}${feeRow("Bảo trì đường bộ",road,plate === "white" ? "Biển trắng" : "Biển vàng")}${feeRow("Bảo hiểm TNDS",liability,liabilityNote)}${insuranceGift || cashInsurance.checked ? feeRow(physicalLabel,physical,physicalNote) : ""}${feeSubtotal("Tổng chi phí lăn bánh",cashRollingCosts)}</div></article>
      <article class="payment-card loan" data-payment-panel="loan" ${paymentMode === "loan" ? "" : "hidden"}><span>THANH TOÁN VAY</span><h3>${money(loanTotal)}</h3><p>Trả trước cộng tổng chi phí lăn bánh, đã gồm bảo hiểm vật chất.</p><div class="fee-breakdown">${feeRow("Số tiền trả trước",downPayment,`${downPaymentPercentageText}% giá trị xe`)}${feeDivider("Chi phí lăn bánh")}${feeRow("Đăng ký biển",registration,registrationType === "city" ? "Thành phố" : "Tỉnh")}${feeRow("Phí dịch vụ đăng ký xe",registrationService)}${feeRow("Lệ phí đăng kiểm",FEES.inspection)}${feeRow("Bảo trì đường bộ",road,plate === "white" ? "Biển trắng" : "Biển vàng")}${feeRow("Bảo hiểm TNDS",liability,liabilityNote)}${feeRow(insuranceGift ? physicalLabel : "Bảo hiểm vật chất bắt buộc",physical,physicalNote)}${feeSubtotal("Tổng chi phí lăn bánh",loanRollingCosts)}</div><div class="loan-note"><span>Dư nợ dự kiến ${loanPercentageText}%</span><b>${money(remainingLoan)}</b><small>${remainingLoan ? "Chưa bao gồm lãi vay ngân hàng." : "Bạn đã nhập số tiền trả trước bằng toàn bộ giá trị xe."}</small>${remainingLoan ? `<a href="loan.html?amount=${Math.ceil(remainingLoan)}">Tính lãi và lịch trả góp <span>›</span></a>` : '<span class="loan-paid-off">Không còn dư nợ để tính lãi</span>'}</div></article></div>
      <p class="quote-disclaimer">Báo giá mang tính tham khảo theo dữ liệu hiện có. Chi phí thực tế có thể thay đổi theo thời điểm, địa phương, ngân hàng và chính sách bán hàng.${car.registrationNote ? ` ${esc(car.registrationNote)}` : ""}</p>`;
    document.querySelector("#download-quote-image").addEventListener("click", () => downloadQuoteImage(car,paymentMode));
    document.querySelector('.payment-card.cash .fee-breakdown').insertAdjacentHTML('beforeend',conversionRow(cashConversion)+totalDiscountRows(cashAdjustment,cashAfterConversion));
    document.querySelector('.payment-card.loan .fee-breakdown').insertAdjacentHTML('beforeend',conversionRow(loanConversion)+totalDiscountRows(loanAdjustment,loanAfterConversion));
    document.querySelector('#download-quote-image').disabled=Boolean(activeAdjustment.error || manualDiscountValidation.error || (paymentMode==='loan' && downError));
    if (pendingColorPrice) {
      document.querySelector(".quote-disclaimer").append(` Báo giá tạm tính CHƯA BAO GỒM phụ phí màu ${color}; giá xe, ưu đãi, bảo hiểm và khoản vay sẽ được tính lại khi có phụ phí chính thức.`);
    }
    decorateQuote({car,listPrice,colorFee,promotionBase,discount,vehicleValue,registrationType,plate,downPayment,remainingLoan,loanPercentage,paymentMode,activeAdjustment,sevenSeats});
    if(bank){
      const summary=document.createElement('p');summary.className='quote-bank-summary';
      summary.textContent=`Tỷ lệ vay tối đa theo bảng của ${bank.name} là ${bankLimit}%. ${bankWarning}`;
      document.querySelector('.payment-card.loan').append(summary);
    }
    const enteredRate = quotedRate.value.trim() ? Number(quotedRate.value) : null;
    const outsideOffer = offer?.rateMin!=null && enteredRate!==null && (enteredRate<offer.rateMin || enteredRate>offer.rateMax);
    quotedRate.setAttribute('aria-invalid',String(outsideOffer));
    if(paymentMode==='loan' && outsideOffer)document.querySelector('#download-quote-image').disabled=true;
    document.querySelector('#quote-rate-error').textContent = outsideOffer ? `Nhập lãi trong khoảng ${offer.rateMin}–${offer.rateMax}% hoặc chọn tự nhập.` : '';
    const annualRate=offer?.annualRate ?? (outsideOffer ? null : enteredRate);
    const fixedMonths=offer?.fixedMonths ?? (quotedFixed.value.trim() ? Number(quotedFixed.value) : NaN);
    const floatingAnnualRate=quotedFloating.value.trim() && !offer?.fullTerm ? Number(quotedFloating.value) : null;
    const invalidRate = [annualRate,floatingAnnualRate].some(rate=>rate!==null && (!Number.isFinite(rate) || rate<0 || rate>100));
    const invalidFixed = !offer?.fullTerm && (!Number.isInteger(fixedMonths) || fixedMonths<0 || fixedMonths>360);
    if(paymentMode==='loan' && remainingLoan && (invalidRate || invalidFixed))document.querySelector('#download-quote-image').disabled=true;
    document.querySelector('#quote-results').quoteLoanPreview=paymentMode==='loan' ? showQuoteLoanPreview({
      bankName:bank?.name || 'Tự nhập',description:offer ? offerDescription(offer) : `Lãi tự nhập ${annualRate ?? 'chưa có'}%/năm · cố định ${fixedMonths} tháng`,
      principal:remainingLoan,downPayment,initialPayment:loanTotal,rollingCosts:loanRollingCosts,reduction:loanConversion+loanAdjustment.value,loanPercentage,
      annualRate,fixedMonths,floatingAnnualRate,serviceAnnualRate:offer?.serviceAnnualRate || 0,fullTerm:Boolean(offer?.fullTerm),selectedYears:selectedLoanYears,
      onYears:years=>{selectedLoanYears=years;calculate();document.querySelector(`[data-quote-years="${years}"]`).focus({preventScroll:true});},
      onChangeBank:()=>{bankSelect.scrollIntoView({behavior:'smooth',block:'center'});bankSelect.focus({preventScroll:true});}
    }) : null;
    const scheduleLink=document.querySelector('.loan-note>a');
    if(scheduleLink){
      const params=new URLSearchParams({amount:String(Math.ceil(remainingLoan)),years:String(selectedLoanYears),car:car.slug,plate});
      if(bank){params.set('bank',bank.id);params.set('offer',offer.id);}
      params.set('rate',annualRate===null ? '' : String(annualRate));
      params.set('fixed',Number.isFinite(fixedMonths) ? String(Math.min(fixedMonths,selectedLoanYears*12)) : '');
      params.set('floating',floatingAnnualRate===null ? '' : String(floatingAnnualRate));
      scheduleLink.href=`loan.html?${params}`;
    }
    const result = document.querySelector('#quote-results');
    const switcher = result.querySelector('.payment-switch');
    for(const tab of switcher.querySelectorAll('[role="tab"]')){
      const mode=tab.dataset.paymentMode;
      const panel=result.querySelector(`[data-payment-panel="${mode}"]`);
      tab.id=`quote-tab-${mode}`;
      panel.id=`quote-panel-${mode}`;
      tab.setAttribute('aria-controls',panel.id);
      tab.tabIndex=mode===paymentMode ? 0 : -1;
      panel.setAttribute('role','tabpanel');
      panel.setAttribute('aria-labelledby',tab.id);
    }
    result.prepend(switcher);
    const summary = document.createElement('p');
    summary.className = 'quote-quick-total';
    summary.textContent = result.querySelector('#download-quote-image').disabled ? 'Kiểm tra các ô báo lỗi trước khi tải báo giá.' : paymentMode==='cash' ? `Tổng trả thẳng: ${money(cashTotal)}` : `Thanh toán ban đầu: ${money(loanTotal)}`;
    switcher.after(summary);
    switcher.addEventListener('keydown',event=>{
      if(!['ArrowRight','ArrowLeft','Home','End'].includes(event.key))return;
      event.preventDefault();
      const target = event.key==='Home' ? 'cash' : event.key==='End' ? 'loan' : paymentMode==='cash' ? 'loan' : 'cash';
      switcher.querySelector(`[data-payment-mode="${target}"]`).click();
      document.getElementById(`quote-tab-${target}`).focus({preventScroll:true});
    });
    loanOptions.hidden = paymentMode !== "loan";
    document.querySelectorAll("[data-payment-mode]").forEach(button => button.addEventListener("click", event => {
      const keyboard = document.activeElement===button;
      paymentMode = button.dataset.paymentMode;
      calculate();
      if(keyboard)document.querySelector(`[data-payment-mode="${paymentMode}"]`).focus({preventScroll:true});
      loanOptions.hidden = paymentMode !== "loan";
      document.querySelectorAll("[data-payment-mode]").forEach(item => item.setAttribute("aria-selected",String(item.dataset.paymentMode === paymentMode)));
      document.querySelectorAll("[data-payment-panel]").forEach(panel => { panel.hidden = panel.dataset.paymentPanel !== paymentMode; });
      if (event.detail && paymentMode === "loan" && matchMedia("(max-width: 980px)").matches) {
        requestAnimationFrame(() => loanOptions.scrollIntoView({ behavior:"smooth", block:"center" }));
      }
    }));
  }

  carSelect.addEventListener("change", () => { insuranceSelect.value=''; updateOptions(); calculate(); });
  for(const field of [discountInput,downPaymentInput,totalDiscountInput])bindMoneyEditing(field);
  downPaymentInput.addEventListener("input", () => {
    selectedLoanPercentage = null;
    downPaymentInput.dataset.customized = "true";
  });
  downPaymentInput.addEventListener("blur", () => {
    if (downPaymentInput.value) return;
    selectedLoanPercentage = 85;
    delete downPaymentInput.dataset.customized;
    calculate();
  });
  loanPercentageButtons.forEach(button => button.addEventListener("click", () => {
    selectedLoanPercentage = Number(button.dataset.loanPercentage);
    delete downPaymentInput.dataset.customized;
    calculate();
  }));
  bankSelect.addEventListener('change',()=>{bankOffer.innerHTML=offerOptions(chosenBank());document.querySelector('#quote-offer-field').hidden=!chosenBank();resetQuoteOffer();calculate();});
  bankOffer.addEventListener('change',()=>{resetQuoteOffer();calculate();});
  document.querySelector('#apply-bank-limit').addEventListener('click',()=>{selectedLoanPercentage=bankLoanLimit(chosenBank(),selectedCar().slug,form.elements.plate.value);delete downPaymentInput.dataset.customized;calculate();});
  form.addEventListener("input", event => { if(event.target!==carSelect)calculate(); });
  form.addEventListener("change", event => {
    if (event.target.matches('select,input[type="radio"],input[type="checkbox"]')) calculate();
  });
  updateOptions();
  calculate();
}).catch(fail);
