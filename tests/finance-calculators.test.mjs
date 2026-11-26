import assert from "node:assert/strict";
import { applyTotalDiscount } from '../js/quote-calculator.js';
import { readFileSync } from "node:fs";
import { calculateDecliningBalanceSchedule } from "../js/loan-calculator.js";
import { FIXED_PHYSICAL_INSURANCE, downPaymentForLoanPercentage, manualDiscountLimit, percentagePromotionDiscount, physicalInsuranceQuote, rollingCostsTotal, roundUpToThousand, tieredPromotionRate, validateManualDiscount, vehiclePriceBeforePromotions } from "../js/quote-calculator.js";

const promotions = JSON.parse(readFileSync(new URL("../data/promotions.json", import.meta.url), "utf8"));
assert.deepEqual(applyTotalDiscount('1,000,000',193325000),{value:1000000,total:192325000,error:''});
assert.deepEqual(applyTotalDiscount('1.000.000',193325000),{value:1000000,total:192325000,error:''});
assert.equal(applyTotalDiscount('0',193325000).value,0);
assert.equal(applyTotalDiscount('',193325000).value,0);
for (const raw of ['1.5','1.00','1,000.000','1.000,000','-1.000','1.000.000.000']) assert.ok(applyTotalDiscount(raw,193325000).error);
assert.equal(applyTotalDiscount('1000000',38025000).total,37025000);
assert.equal(applyTotalDiscount('38025000',38025000).total,0);
for (const value of ['-1','abc','1e6','38025001']) assert.ok(applyTotalDiscount(value,38025000).error);
const cars = JSON.parse(readFileSync(new URL("../data/cars.json", import.meta.url), "utf8")).cars;

const schedule = calculateDecliningBalanceSchedule({
  principal: 500000000,
  annualRate: 8.5,
  floatingAnnualRate: 11.5,
  months: 60,
  fixedMonths: 12
});
assert.equal(schedule.rows.length,60);
assert.equal(Math.round(schedule.rows[0].principalPayment),8333333);
assert.equal(Math.round(schedule.rows[0].interest),3541667);
assert.equal(Math.round(schedule.rows[0].payment),11875000);
assert.equal(Math.round(schedule.balanceAfterFixed),400000000);
assert.equal(Math.round(schedule.rows[12].interest),3833333);
assert.equal(Math.round(schedule.floatingFirstPayment),12166667);
assert.equal(Math.round(schedule.rows.at(-1).balance),0);
assert.ok(schedule.rows[1].payment < schedule.rows[0].payment);
assert.ok(schedule.rows.at(-1).payment < schedule.rows[12].payment);

const zeroInterest = calculateDecliningBalanceSchedule({ principal:120000000,annualRate:0,floatingAnnualRate:0,months:12,fixedMonths:12 });
assert.equal(zeroInterest.totalInterest,0);
assert.equal(zeroInterest.totalPayment,120000000);
assert.equal(Math.round(zeroInterest.rows.at(-1).balance),0);

const baseLoan = {principal:500000000,annualRate:8.5,floatingAnnualRate:11.5,months:60,fixedMonths:12};
for (const [key,value] of [['principal',NaN],['principal',Infinity],['principal',-1],['principal',1e13],['annualRate',undefined],['annualRate',''],['floatingAnnualRate',Infinity],['months',1.5],['months',361],['months',NaN],['fixedMonths',-1],['fixedMonths',61],['fixedMonths',2.5]]) {
  assert.throws(()=>calculateDecliningBalanceSchedule({...baseLoan,[key]:value}),RangeError,`${key}=${value}`);
}
const noFixed = calculateDecliningBalanceSchedule({...baseLoan,fixedMonths:0});
assert.equal(noFixed.balanceAfterFixed,500000000);
assert.equal(noFixed.floatingFirstPayment,noFixed.rows[0].payment);
assert.equal(noFixed.rows[0].floating,true);
const fullFixed = calculateDecliningBalanceSchedule({...baseLoan,fixedMonths:60});
assert.equal(fullFixed.floatingFirstPayment,null);
for (const result of [schedule,noFixed,fullFixed,zeroInterest]) {
  assert.ok(Math.abs(result.rows.reduce((sum,row)=>sum+row.principalPayment,0)-result.rows[0].openingBalance)<.001);
  assert.ok(Math.abs(result.totalPayment-result.totalInterest-result.rows[0].openingBalance)<.001);
  assert.equal(result.rows.at(-1).balance,0);
}
const smallLoan = calculateDecliningBalanceSchedule({principal:100,annualRate:12,floatingAnnualRate:24,months:3,fixedMonths:1});
assert.ok(Math.abs(smallLoan.totalInterest-3)<1e-10); // 1 + 4/3 + 2/3.

for (const slug of ["vf-2", "vf-3", "ec-van"]) {
  assert.equal(physicalInsuranceQuote({ slug },999000000,"white").amount,FIXED_PHYSICAL_INSURANCE);
  assert.equal(physicalInsuranceQuote({ slug },999000000,"yellow").amount,FIXED_PHYSICAL_INSURANCE);
}
assert.deepEqual(physicalInsuranceQuote({ slug:"vf-5" },500000000,"white"),{ amount:6000000,note:"1,2% giá xe sau ưu đãi · làm tròn lên 1.000đ" });
assert.deepEqual(physicalInsuranceQuote({ slug:"vf-5" },500000000,"yellow"),{ amount:8000000,note:"1,6% giá xe sau ưu đãi · làm tròn lên 1.000đ" });
assert.deepEqual(physicalInsuranceQuote({ slug:"vf-7" },688200000,"white"),{ amount:8259000,note:"1,2% giá xe sau ưu đãi · làm tròn lên 1.000đ" });
assert.deepEqual(physicalInsuranceQuote({ slug:"limo-green" },636090000,"yellow"),{ amount:10178000,note:"1,6% giá xe sau ưu đãi · làm tròn lên 1.000đ" });
assert.equal(roundUpToThousand(7633080),7634000);
assert.equal(roundUpToThousand(4500000),4500000);
assert.equal(rollingCostsTotal(5675000,7634000),13309000);
assert.equal(rollingCostsTotal(5325000,0),5325000);
assert.equal(downPaymentForLoanPercentage(188000000,75),47000000);
assert.equal(downPaymentForLoanPercentage(188000000,80),37600000);
assert.equal(downPaymentForLoanPercentage(188000000,85),28200000);
assert.equal(downPaymentForLoanPercentage(188000000),28200000);

const futureGreen = promotions.futureGreen2;
for (const slug of ["vf-2", "vf-3"]) {
  assert.equal(tieredPromotionRate(futureGreen,"owner",slug),.03);
  assert.equal(tieredPromotionRate(futureGreen,"special",slug),.06);
}
for (const slug of ["vf-9", "vf-8-moi", "ec-van", "vf-wild-comfort"]) {
  assert.equal(tieredPromotionRate(futureGreen,"owner",slug),.05);
  assert.equal(tieredPromotionRate(futureGreen,"special",slug),.07);
}
for (const slug of ["herio-green", "vf-5", "vf-6", "vf-7", "vf-8", "limo-green", "mpv-7"]) {
  assert.equal(tieredPromotionRate(futureGreen,"owner",slug),.09);
  assert.equal(tieredPromotionRate(futureGreen,"special",slug),.09);
}
assert.equal(percentagePromotionDiscount(188000000,.03),5640000);
assert.equal(vehiclePriceBeforePromotions(188000000,8000000),196000000);
assert.equal(percentagePromotionDiscount(vehiclePriceBeforePromotions(188000000,8000000),.03),5880000);
assert.equal(percentagePromotionDiscount(699000000,.09),62910000);
assert.equal(tieredPromotionRate(futureGreen,"missing","vf-2"),0);
assert.deepEqual(validateManualDiscount("10,000,000",188000000),{ value:10000000,error:"" });
assert.deepEqual(validateManualDiscount("-10,000,000",188000000),{ value:0,error:"Giảm giá thêm không được là số âm." });
assert.match(validateManualDiscount("999,999,999",188000000).error,/không được vượt quá/);
assert.equal(manualDiscountLimit("vf-2"),6000000);
assert.equal(manualDiscountLimit("vf-5"),25000000);
assert.equal(validateManualDiscount("25,000,000",manualDiscountLimit("vf-5")).value,25000000);
assert.ok(validateManualDiscount("25,000,001",manualDiscountLimit("vf-5")).error);
assert.equal(manualDiscountLimit("vf-6"),42000000);
assert.equal(validateManualDiscount("42,000,000",manualDiscountLimit("vf-6")).value,42000000);
assert.ok(validateManualDiscount("42,000,001",manualDiscountLimit("vf-6")).error);
assert.equal(manualDiscountLimit("mpv-7"),25000000);
assert.equal(validateManualDiscount("25,000,000",manualDiscountLimit("mpv-7")).value,25000000);
assert.ok(validateManualDiscount("25,000,001",manualDiscountLimit("mpv-7")).error);
assert.equal(manualDiscountLimit("vf-8-moi"),20000000);
assert.equal(manualDiscountLimit("vf-9"),25000000);
assert.equal(manualDiscountLimit("vf-wild-comfort"),null);
assert.match(validateManualDiscount("7,000,000",manualDiscountLimit("vf-2")).error,/6,000,000/);

for (const [service,cashCosts,loanInitial] of [[0,2325000,35025000],[3000000,5325000,38025000],[5000000,7325000,40025000]]) {
  assert.equal(rollingCostsTotal(2325000 + service,0),cashCosts);
  assert.equal(downPaymentForLoanPercentage(188000000) + rollingCostsTotal(2325000 + service,4500000),loanInitial);
}
const vf7 = cars.find(car => car.slug === "vf-7");
for (const audience of ["owner","special"]) {
  assert.equal(percentagePromotionDiscount(vf7.price,tieredPromotionRate(futureGreen,audience,vf7.slug)),66600000);
}
const wild = cars.find(car => car.slug === "vf-wild-comfort");
const wildBase = vehiclePriceBeforePromotions(wild.price,wild.colorPrices["Xám Stealth Gray"]);
assert.equal(wildBase,872000000);
const wildDiscount = percentagePromotionDiscount(wildBase,tieredPromotionRate(futureGreen,"owner",wild.slug));
assert.equal(wildDiscount,43600000);
assert.equal(physicalInsuranceQuote(wild,wildBase - wildDiscount).amount,9941000);
console.log("PASS: loan schedule, fees 0/3/5 million, VF 7 9%, VF Wild gray surcharge, insurance and discounts.");
