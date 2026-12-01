const WIDTH = 1400;
export const LOAN_IMAGE_ROWS = 36;
const number = value => new Intl.NumberFormat('vi-VN').format(Math.round(value));
const percent = value => new Intl.NumberFormat('vi-VN',{maximumFractionDigits:2}).format(value);
const dateKey = date => [date.getFullYear(),String(date.getMonth()+1).padStart(2,'0'),String(date.getDate()).padStart(2,'0')].join('-');

// Fixed-size pages keep every month readable and stay below mobile canvas limits.
export async function createLoanScheduleImages(plan, date = new Date()) {
  const {principal,annualRate,floatingAnnualRate,months,fixedMonths,schedule} = plan;
  const count = Math.ceil(schedule.rows.length / LOAN_IMAGE_ROWS);
  const pages = [];
  for (let index=0;index<count;index++) {
    const rows = schedule.rows.slice(index*LOAN_IMAGE_ROWS,(index+1)*LOAN_IMAGE_ROWS);
    const canvas = document.createElement('canvas');
    canvas.width = WIDTH;
    canvas.height = 610 + rows.length * 46;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Trình duyệt không hỗ trợ tạo ảnh.');
    ctx.fillStyle='#fff'; ctx.fillRect(0,0,WIDTH,canvas.height);
    ctx.textBaseline='top';
    const text = (value,x,y,size=22,color='#1d2939',weight=500,align='left',maxWidth) => {
      ctx.font=`${weight} ${size}px Arial,sans-serif`; ctx.fillStyle=color; ctx.textAlign=align;
      if (maxWidth) ctx.fillText(String(value),x,y,maxWidth); else ctx.fillText(String(value),x,y);
    };
    const header=ctx.createLinearGradient(0,0,WIDTH,125);
    header.addColorStop(0,'#0c1c39'); header.addColorStop(1,'#1c447b');
    ctx.fillStyle=header; ctx.fillRect(0,0,WIDTH,125);
    text(`VINFAST · ${plan.bankLabel || 'THỊNH XE ĐIỆN'}`,44,16,18,'#e2bd6f',700);
    text('KẾ HOẠCH TRẢ NỢ HÀNG THÁNG',44,46,32,'#fff',700);
    text(`Ngày lập ${new Intl.DateTimeFormat('vi-VN').format(date)} · Ảnh ${index+1}/${count} · Tháng ${rows[0].month}–${rows.at(-1).month}`,44,94,19,'#dce5f4');
    ctx.fillStyle='#c5a052'; ctx.fillRect(0,125,WIDTH,4);
    text(`Khoản vay: ${number(principal)} đ`,44,151,27,'#172b4d',700);
    text(`Thời hạn: ${months} tháng · Gốc chia đều: ${number(schedule.regularPrincipal)} đ/tháng`,44,192,22);
    text(fixedMonths===months ? `Lãi cố định ${percent(annualRate)}%/năm suốt ${months} tháng · Không áp dụng lãi thả nổi` : `Ưu đãi: ${percent(annualRate)}%/năm trong ${fixedMonths} tháng · Thả nổi giả định: ${percent(floatingAnnualRate)}%/năm`,44,228,22);
    const summaries = [
      ['Kỳ đầu ưu đãi',fixedMonths ? `${number(schedule.introductoryFirstPayment)} đ` : 'Không áp dụng'],
      ['Kỳ đầu thả nổi',schedule.floatingFirstPayment===null ? 'Không áp dụng' : `${number(schedule.floatingFirstPayment)} đ`]
    ];
    summaries.forEach(([label,value],i)=>{
      const x=44+i*667; ctx.fillStyle=i===0 ? '#fbf5e5' : '#f5f7fb'; ctx.fillRect(x,277,645,86);
      text(label,x+16,290,20,'#51647d'); text(value,x+16,322,26,'#122442',700,'left',613);
    });
    ctx.fillStyle='#122b50'; ctx.fillRect(44,377,1312,44);
    text(`Gốc: ${number(principal)} đ · Lãi: ${number(schedule.totalInterest)} đ${schedule.totalServiceFee ? ` · PDV: ${number(schedule.totalServiceFee)} đ` : ''} · Tổng: ${number(schedule.totalPayment)} đ`,60,389,22,'#fff',700,'left',1280);
    const columns = schedule.totalServiceFee ? [
      ['Kỳ',44,80],['Lãi/năm',124,120],['Dư nợ đầu kỳ',244,204],['Gốc',448,180],['Lãi',628,165],['PDV',793,165],['Thanh toán',958,195],['Dư nợ cuối kỳ',1153,203]
    ] : [
      ['Kỳ',44,100],['Lãi/năm',144,145],['Dư nợ đầu kỳ',289,238],['Gốc',527,200],['Lãi',727,190],['Thanh toán',917,220],['Dư nợ cuối kỳ',1137,219]
    ];
    ctx.fillStyle='#132b4a'; ctx.fillRect(44,436,1312,48);
    columns.forEach(([label,x,width])=>text(label,x+width-10,451,19,'#fff',700,'right'));
    let y=484;
    rows.forEach(row=>{
      ctx.fillStyle=row.month===fixedMonths+1 ? '#fbf0d8' : row.month%2 ? '#f5f7fa' : '#fff';
      ctx.fillRect(44,y,1312,46);
      const values=[row.month,`${percent(row.appliedAnnualRate)}%`,number(row.openingBalance),number(row.principalPayment),number(row.interest),number(row.payment),number(row.balance)];
      if(schedule.totalServiceFee)values.splice(5,0,number(row.serviceFee));
      columns.forEach(([,x,width],i)=>text(values[i],x+width-10,y+13,19,'#26364a',i===(schedule.totalServiceFee ? 6 : 5) ? 700 : 500,'right',width-18));
      y+=46;
    });
    text('Tham khảo, không phải cam kết cấp tín dụng. Lãi kỳ = dư nợ đầu kỳ × lãi suất năm / 12.',44,y+24,19,'#51647d');
    text(fixedMonths===months ? 'Lãi cố định trong toàn kỳ mô phỏng; điều kiện giải ngân, lịch thu phí và cách làm tròn theo hợp đồng.' : 'Lãi thả nổi giả định; thực tế phụ thuộc ngân hàng, ngày giải ngân, phí và cách làm tròn.',44,y+53,19,'#51647d',500,'left',1312);
    text(schedule.totalServiceFee ? `PDV ${percent(plan.serviceAnnualRate)}%/năm trên khoản vay gốc, phân bổ đều tháng để dự tính; lịch thu thực tế theo hợp đồng. Đơn vị: đồng.` : 'Các số hiển thị làm tròn độc lập đến đồng. Đơn vị tiền trong bảng: đồng.',44,y+82,19,'#51647d',500,'left',1312);
    const blob = await new Promise((resolve,reject)=>canvas.toBlob(value=>value ? resolve(value) : reject(new Error('Không thể tạo PNG.')),'image/png'));
    pages.push({blob,fileName:`Lich-tra-no-VinFast-${principal}VND-${months}thang-${dateKey(date)}-${String(index+1).padStart(2,'0')}.png`,startMonth:rows[0].month,endMonth:rows.at(-1).month});
    canvas.width=0; canvas.height=0;
  }
  return pages;
}
