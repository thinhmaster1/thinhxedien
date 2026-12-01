import { esc,money } from './core.js?v=2026091903';

export function decorateQuote(state) {
  const {car,listPrice,colorFee,promotionBase,discount,vehicleValue,registrationType,plate,downPayment,remainingLoan,loanPercentage,paymentMode,activeAdjustment,sevenSeats}=state;
  const root=document.querySelector('#quote-results');
  const head=root.querySelector('.quote-result-head');
  const copy=head.querySelector(':scope >div');
  const version=copy.querySelector(':scope >p').textContent;
  const customer=copy.querySelector(':scope >small')?.textContent || '';
  const date=new Intl.DateTimeFormat('vi-VN').format(new Date());
  const registration=registrationType==='city' ? 'Đăng ký thành phố' : 'Đăng ký tỉnh';
  const plateText=plate==='yellow' ? 'Biển vàng · kinh doanh' : 'Biển trắng · cá nhân';
  const seats=car.specs.seats || (sevenSeats ? '7 chỗ' : 'Tối đa 5 chỗ');
  const actions=head.querySelector('.quote-actions');
  actions.classList.add('quote-toolbar');root.prepend(actions);
  copy.innerHTML=`<div class="quote-cover-top"><span>VINFAST · BÁO GIÁ XE ĐIỆN</span><h3>BÁO GIÁ LĂN BÁNH</h3><p>Ngày báo giá ${esc(date)}</p></div><figure class="quote-cover-image"><img src="${esc(car.image)}" alt="${esc(car.name)}" decoding="async"><figcaption>Ảnh minh họa dòng xe</figcaption></figure><h2>${esc(car.name)}</h2><p>${esc(version)}</p><div class="quote-cover-tags"><span>${esc(seats)}</span><span>${esc(plateText)}</span><span>${esc(registration)}</span></div>${customer ? `<small>${esc(customer)}</small>` : ''}`;
  const summary=document.createElement('div');summary.className='quote-summary-cards';
  const baseLabel=colorFee ? 'GIÁ NIÊM YẾT + MÀU' : 'GIÁ NIÊM YẾT';
  summary.innerHTML=`<article><span>${baseLabel}</span><b>${money(promotionBase)}</b></article><article><span>ƯU ĐÃI TRÊN GIÁ XE</span><b>${discount ? '− ' : ''}${money(discount)}</b>${activeAdjustment.value ? `<small>Giảm thêm ${money(activeAdjustment.value)} trên tổng thanh toán</small>` : ''}</article><article><span>GIÁ XE SAU ƯU ĐÃI</span><b>${money(vehicleValue)}</b></article>`;
  head.after(summary);
  root.querySelector('.vehicle-cost h3').textContent='1 · GIÁ XE (ĐÃ GỒM PIN)';
  root.querySelectorAll('.payment-card').forEach(card=>{
    card.querySelector(':scope >span').textContent='2 · CHI PHÍ LĂN BÁNH (DỰ KIẾN)';
    card.querySelector(':scope >h3').dataset.caption=card.classList.contains('cash') ? 'TỔNG CỘNG LĂN BÁNH' : 'THANH TOÁN BAN ĐẦU';
  });
  const loanNote=root.querySelector('.loan-note');
  loanNote.insertAdjacentHTML('afterbegin',`<h4>3 · PHƯƠNG ÁN TRẢ GÓP</h4><div class="quote-loan-downpayment"><span>Trả trước trên giá xe</span><strong>${money(downPayment)}</strong></div>`);
  const advisor=document.createElement('p');advisor.className='quote-advisor';advisor.textContent='Tư vấn: Bùi Đắc Thịnh · 0352 978 519';root.append(advisor);
  root.quotePresentation={imageSrc:car.image,date,registration,plateText,seats,baseLabel,basePrice:money(promotionBase),vehicleDiscount:money(discount),vehiclePrice:money(vehicleValue),totalReduction:activeAdjustment.value ? money(activeAdjustment.value) : '',paymentMode,downPayment:money(downPayment),remainingLoan:money(remainingLoan),loanPercentage};
}

export function loadQuoteImage(src) {
  return new Promise(resolve=>{
    const img=new Image();img.crossOrigin='anonymous';
    const timer=setTimeout(()=>resolve(null),5000);
    img.onload=()=>{clearTimeout(timer);resolve(img);};
    img.onerror=()=>{clearTimeout(timer);resolve(null);};img.src=src;
  });
}

const FONT='Arial,sans-serif';
function font(ctx,size,weight=400){ctx.font=`${weight} ${size}px ${FONT}`;}
function lines(ctx,text,width) {
  const result=[];let line='';
  for (const word of String(text || '').split(/\s+/).filter(Boolean)) {
    if (line && ctx.measureText(`${line} ${word}`).width<=width) {line+=` ${word}`;continue;}
    if(line){result.push(line);line='';}
    for(const character of word){if(line && ctx.measureText(line+character).width>width){result.push(line);line='';}line+=character;}
  }
  if(line)result.push(line);return result;
}
function rowSize(ctx,row) {
  font(ctx,22,600);const label=lines(ctx,row.label,550);
  font(ctx,17);const note=lines(ctx,row.note,550);
  return {label,note,height:Math.max(58,22+label.length*29+note.length*23)};
}

export function renderQuoteImage(data) {
  const measure=document.createElement('canvas').getContext('2d');
  if(!measure)throw new Error('Trình duyệt không hỗ trợ tạo ảnh.');
  const detail=data.presentation || {};
  const paymentRows=data.paymentRows.filter((row,index)=>index!==0 && !row.isDivider);
  const vehicleRows=data.vehicleRows.filter(row=>!row.isDivider);
  const rowHeights=rows=>rows.reduce((sum,row)=>sum+rowSize(measure,row).height,0);
  font(measure,20);const customerLines=lines(measure,data.customer,984);
  font(measure,24);const versionLines=lines(measure,data.version,480);
  font(measure,38,700);const nameLines=lines(measure,data.car,480);
  const headerHeight=Math.max(500,370+nameLines.length*48+versionLines.length*32)+customerLines.length*28;
  font(measure,19);const disclaimer=lines(measure,data.disclaimer,984);
  const vehicleHeight=rowHeights(vehicleRows);
  const paymentHeight=rowHeights(paymentRows);
  font(measure,19);const bankLines=lines(measure,data.loan?.bank,984);
  const preview=data.loan?.preview;
  font(measure,17);const initialLines=lines(measure,preview?.initialNote,460);
  const descriptionLines=lines(measure,preview?.description,460);
  const financeCardHeight=preview ? 102+Math.max(initialLines.length,descriptionLines.length)*23 : 94;
  font(measure,19);const explanationLines=lines(measure,preview?.explanation,984);
  const gridHeight=preview?.terms.length ? 264 : 0;
  const loanHeight=data.loan ? (preview ? 58+financeCardHeight+80+gridHeight+explanationLines.length*24+40+(preview.error ? 34 : 0) : 220)+bankLines.length*26 : 0;
  const height=headerHeight+190+90+vehicleHeight+90+paymentHeight+155+loanHeight+130+disclaimer.length*26;
  const canvas=document.createElement('canvas');canvas.width=1080;canvas.height=height;
  const ctx=canvas.getContext('2d');ctx.textBaseline='top';ctx.fillStyle='#fff';ctx.fillRect(0,0,1080,height);
  const text=(value,x,y,size=22,color='#15263e',weight=400,align='left',maxWidth)=>{
    font(ctx,size,weight);ctx.fillStyle=color;ctx.textAlign=align;
    if(maxWidth)ctx.fillText(String(value),x,y,maxWidth);else ctx.fillText(String(value),x,y);
  };
  const gradient=ctx.createLinearGradient(0,0,1080,headerHeight);gradient.addColorStop(0,'#0b1934');gradient.addColorStop(1,'#1d4586');
  ctx.fillStyle=gradient;ctx.fillRect(0,0,1080,headerHeight);
  text('VINFAST · BÁO GIÁ XE ĐIỆN',48,40,21,'#d8b76d',700);
  text('BÁO GIÁ LĂN BÁNH',48,79,38,'#fff',700);
  text(`Ngày báo giá ${detail.date || new Intl.DateTimeFormat('vi-VN').format(new Date())}`,48,136,21,'#c6d3e9');
  ctx.fillStyle='#ffffff26';ctx.fillRect(48,182,984,1);
  if(data.vehicleImage) {
    const img=data.vehicleImage;const scale=Math.min(450/img.naturalWidth,230/img.naturalHeight);
    const w=img.naturalWidth*scale,h=img.naturalHeight*scale;ctx.drawImage(img,48+(450-w)/2,214+(230-h)/2,w,h);
  } else text('VINFAST',170,290,40,'#fff',700);
  text('Ảnh minh họa dòng xe',95,448,15,'#b7c9e5');
  let headerY=210;
  nameLines.forEach(line=>{text(line,550,headerY,38,'#fff',700);headerY+=48;});
  versionLines.forEach(line=>{text(line,550,headerY,24,'#e1eaf9');headerY+=32;});
  for(const info of [detail.seats,detail.plateText,detail.registration])if(info){text(info,550,headerY+10,20,'#d2dff1',500,'left',480);headerY+=34;}
  customerLines.forEach((line,index)=>text(line,48,headerHeight-32-customerLines.length*28+index*28,20,'#fff',600));
  ctx.fillStyle='#caab64';ctx.fillRect(0,headerHeight-5,1080,5);
  let y=headerHeight+26;
  const summary=[[detail.baseLabel || 'GIÁ NIÊM YẾT',detail.basePrice],['ƯU ĐÃI TRÊN GIÁ XE',detail.vehicleDiscount],['GIÁ XE SAU ƯU ĐÃI',detail.vehiclePrice]];
  summary.forEach(([label,value],i)=>{
    const x=34+i*340;ctx.fillStyle=i===1 ? '#edf9f3' : i===2 ? '#fbf5e5' : '#f5f7fb';ctx.fillRect(x,y,326,130);
    text(label,x+163,y+20,18,'#697484',700,'center');
    text(`${i===1 && value && !value.startsWith('0 ') ? '− ' : ''}${value || '—'}`,x+163,y+57,27,i===1 ? '#17754b' : '#10213a',700,'center',304);
    if(i===1 && detail.totalReduction)text(`Giảm ${detail.totalReduction} trên tổng`,x+163,y+100,15,'#17754b',400,'center',304);
  });y+=158;
  const heading=(number,label)=>{
    ctx.fillStyle='#c9a758';ctx.beginPath();ctx.arc(60,y+18,18,0,Math.PI*2);ctx.fill();text(number,60,y+5,23,'#fff',700,'center');
    text(label,94,y+4,24,'#15263e',700);y+=58;
  };
  const drawRows=rows=>rows.forEach(row=>{
    const layout=rowSize(ctx,row);
    if(row.isTotal){ctx.fillStyle='#f1f4f9';ctx.fillRect(34,y-3,1012,layout.height-1);}
    layout.label.forEach((line,i)=>text(line,48,y+12+i*29,22,'#374557',600));
    layout.note.forEach((line,i)=>text(line,48,y+13+layout.label.length*29+i*23,17,'#6d7785'));
    text(row.value,1032,y+12,24,row.value.startsWith('-') ? '#18774a' : '#15263e',700,'right',410);
    y+=layout.height;ctx.fillStyle='#edf0f5';ctx.fillRect(48,y-1,984,1);
  });
  heading('1','GIÁ XE (ĐÃ GỒM PIN)');drawRows(vehicleRows);y+=22;
  heading('2','CHI PHÍ LĂN BÁNH (DỰ KIẾN)');drawRows(paymentRows);y+=22;
  ctx.fillStyle=gradient;ctx.fillRect(34,y,1012,118);
  text(detail.paymentMode==='loan' ? 'THANH TOÁN BAN ĐẦU' : 'TỔNG CỘNG LĂN BÁNH',54,y+20,22,'#e0c785',700);
  text(data.paymentTotal,1024,y+56,47,'#fff',700,'right',950);y+=145;
  if(data.loan) {
    heading('3',preview ? `DỰ TÍNH TRẢ GÓP · ${preview.bankName}` : 'PHƯƠNG ÁN TRẢ GÓP');
    for(const [i,label,value] of [[0,preview ? 'Số tiền cần trả ban đầu' : 'Trả trước trên giá xe',preview?.initialPayment || detail.downPayment],[1,data.loan.label,data.loan.value]]) {
      const x=34+i*516;ctx.fillStyle='#f5f7fb';ctx.fillRect(x,y,496,financeCardHeight);
      text(label,x+248,y+17,20,'#687488',500,'center',460);text(value || '—',x+248,y+50,29,'#132440',700,'center',460);
      if(preview)(i===0 ? initialLines : descriptionLines).forEach((line,n)=>text(line,x+248,y+94+n*23,17,'#52627b',400,'center',460));
    }y+=financeCardHeight+14;
    if(preview){
      ctx.fillStyle='#173964';ctx.fillRect(34,y,1012,12);ctx.fillStyle='#c5a052';ctx.fillRect(34,y,1012*preview.ownPercent/100,12);y+=22;
      text(`Vốn tự có ${Math.round(preview.ownPercent*10)/10}% giá xe`,34,y,18,'#52627b');
      text(`Khoản vay ${Math.round(preview.loanPercentage*10)/10}% giá xe`,1046,y,18,'#52627b',400,'right');y+=36;
      if(preview.error){text(preview.error,48,y,19,'#9c2929',400,'left',984);y+=34;}
      preview.terms.forEach((term,index)=>{
        const x=34+(index%3)*342,top=y+Math.floor(index/3)*132;
        ctx.fillStyle=term.years===preview.selectedYears ? '#fcf8ed' : '#fff';ctx.fillRect(x,top,328,120);
        ctx.strokeStyle=term.years===preview.selectedYears ? '#c5a052' : '#e0e5ed';ctx.strokeRect(x,top,328,120);
        text(`Vay ${term.years} năm`,x+164,top+14,21,'#142440',700,'center');
        text(term.firstPayment===null ? 'Chưa nhập lãi' : money(Math.round(term.firstPayment)),x+164,top+44,27,'#142440',700,'center',304);
        text('mỗi tháng (tháng đầu)',x+164,top+79,17,'#52627b',400,'center');
        text(term.afterMonth===null ? 'Cố định toàn kỳ' : term.afterPayment===null ? 'Sau ưu đãi: chưa nhập lãi' : `Sau ưu đãi ~${money(Math.round(term.afterPayment))}`,x+164,top+100,16,'#52627b',400,'center',304);
      });y+=gridHeight;
      explanationLines.forEach(line=>{text(line,48,y+8,19,'#52627b');y+=24;});y+=24;
    }else{text(data.loan.note,48,y,18,'#6d7785',400,'left',984);y+=24;}
    bankLines.forEach(line=>{text(line,48,y,19,'#52627b');y+=26;});
  }
  text('Tư vấn: Bùi Đắc Thịnh · 0352 978 519',48,y+10,22,'#173964',700);y+=52;
  disclaimer.forEach((line,i)=>text(line,48,y+i*26,19,'#748092'));
  return canvas.toDataURL('image/png');
}
