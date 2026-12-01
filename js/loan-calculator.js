const asFiniteNumber = value => Number.isFinite(Number(value)) ? Number(value) : NaN;

// Only expose payments for stages whose rate is known; never infer a floating rate.
export function calculateLoanComparisons({principal,annualRate,fixedMonths,floatingAnnualRate=null,serviceAnnualRate=0,fullTerm=false}) {
  if(fixedMonths===null || String(fixedMonths).trim()==='' || !Number.isInteger(Number(fixedMonths)) || Number(fixedMonths)<0 || Number(fixedMonths)>360)throw new RangeError('Thời gian cố định không hợp lệ.');
  const floatingKnown=floatingAnnualRate!==null && floatingAnnualRate!==undefined && String(floatingAnnualRate).trim()!=='';
  return [3,4,5,6,7,8].map(years=>{
    const months=years*12;
    const fixed=fullTerm ? months : Math.min(Number(fixedMonths),months);
    const schedule=calculateDecliningBalanceSchedule({principal,annualRate,months,fixedMonths:fixed,floatingAnnualRate:floatingKnown ? floatingAnnualRate : annualRate,serviceAnnualRate});
    return {years,firstPayment:fixed || floatingKnown ? schedule.introductoryFirstPayment : null,afterPayment:fixed<months && floatingKnown ? schedule.floatingFirstPayment : null,afterMonth:fixed<months ? fixed+1 : null};
  });
}

export function calculateDecliningBalanceSchedule({ principal, annualRate, floatingAnnualRate, months, fixedMonths, serviceAnnualRate=0 }) {
  const safePrincipal = asFiniteNumber(principal);
  const safeAnnualRate = asFiniteNumber(annualRate);
  const safeFloatingRate = asFiniteNumber(floatingAnnualRate);
  const safeMonths = asFiniteNumber(months);
  const safeFixedMonths = asFiniteNumber(fixedMonths);
  const safeServiceRate = asFiniteNumber(serviceAnnualRate);
  if (![principal,annualRate,floatingAnnualRate,months,fixedMonths].every(value => value !== null && value !== undefined && String(value).trim() !== '') ||
      serviceAnnualRate === null || String(serviceAnnualRate).trim() === '' ||
      ![safePrincipal,safeAnnualRate,safeFloatingRate,safeMonths,safeFixedMonths,safeServiceRate].every(Number.isFinite) ||
      safeServiceRate < 0 || safeServiceRate > 100 ||
      !Number.isSafeInteger(safePrincipal) || safePrincipal <= 0 || safePrincipal > 1e12 ||
      safeAnnualRate < 0 || safeAnnualRate > 100 || safeFloatingRate < 0 || safeFloatingRate > 100 ||
      !Number.isInteger(safeMonths) || safeMonths < 1 || safeMonths > 360 ||
      !Number.isInteger(safeFixedMonths) || safeFixedMonths < 0 || safeFixedMonths > safeMonths) {
    throw new RangeError("Thông tin khoản vay không hợp lệ.");
  }

  const regularPrincipal = safePrincipal / safeMonths;
  const monthlyServiceFee = safePrincipal * safeServiceRate / 100 / 12;
  let balance = safePrincipal;
  let totalInterest = 0;
  let totalPayment = 0;
  let balanceAfterFixed = safePrincipal;
  const rows = [];

  for (let month = 1; month <= safeMonths; month += 1) {
    const floating = month > safeFixedMonths;
    const appliedAnnualRate = floating ? safeFloatingRate : safeAnnualRate;
    const openingBalance = balance;
    const principalPayment = month === safeMonths ? openingBalance : Math.min(regularPrincipal,openingBalance);
    const interest = openingBalance * (appliedAnnualRate / 100 / 12);
    const payment = principalPayment + interest + monthlyServiceFee;
    balance = Math.max(0,openingBalance - principalPayment);
    if (month === safeFixedMonths) balanceAfterFixed = balance;
    totalInterest += interest;
    totalPayment += payment;
    rows.push({ month, floating, appliedAnnualRate, openingBalance, principalPayment, interest, serviceFee:monthlyServiceFee, payment, balance });
  }

  return {
    rows,
    regularPrincipal,
    totalInterest,
    monthlyServiceFee,
    totalServiceFee: monthlyServiceFee * safeMonths,
    totalPayment,
    balanceAfterFixed,
    introductoryFirstPayment: rows[0].payment,
    floatingFirstPayment: safeFixedMonths < safeMonths ? rows[safeFixedMonths].payment : null,
    finalPayment: rows.at(-1).payment
  };
}
