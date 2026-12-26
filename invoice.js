// إعدادات المطبخ والفاتورة الأسبوعية. تُحفظ الإعدادات على هذا الهاتف فقط، بمفتاح مستقل عن بيانات النشاط.
(function(){
const KEY='zad_kitchen_v1',FIELDS=['name','owner','address','phone','amqi','basiri'];
const load=()=>{try{return JSON.parse(localStorage.getItem(KEY))||{}}catch(e){return{}}};
let kitchen=load();
function store(next){try{localStorage.setItem(KEY,JSON.stringify(next));kitchen=next;return true}catch(e){alert('تعذر الحفظ: مساحة التخزين ممتلئة.');return false}}

// ---- الإعدادات ----
function fillForm(){FIELDS.forEach(f=>$('kitchen_'+f).value=kitchen[f]||'');showLogo()}
function showLogo(){const has=!!kitchen.logo;$('kitchenLogoPreview').style.display=has?'block':'none';if(has)$('kitchenLogoPreview').src=kitchen.logo;else $('kitchenLogoPreview').removeAttribute('src');$('removeLogo').style.display=has?'inline-block':'none';$('pickLogo').textContent=has?'تغيير الشعار':'اختيار شعار من المعرض'}
$('saveKitchen').onclick=()=>{const next={...kitchen};FIELDS.forEach(f=>next[f]=$('kitchen_'+f).value.trim());if(store(next))alert('تم حفظ بيانات المطبخ.')};
$('pickLogo').onclick=()=>$('logoFile').click();
$('removeLogo').onclick=()=>{if(!confirm('هل تريد حذف شعار المطبخ؟'))return;const next={...kitchen};delete next.logo;if(store(next))showLogo()};
const loadImage=src=>new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=no;i.src=src});
$('logoFile').onchange=async()=>{const file=$('logoFile').files[0];$('logoFile').value='';if(!file)return;const url=URL.createObjectURL(file);
 try{const img=await loadImage(url),k=Math.min(1,320/Math.max(img.width,img.height)),c=document.createElement('canvas');c.width=Math.max(1,Math.round(img.width*k));c.height=Math.max(1,Math.round(img.height*k));const x=c.getContext('2d');x.drawImage(img,0,0,c.width,c.height);
  let data=c.toDataURL('image/png');if(data.length>150000){x.globalCompositeOperation='destination-over';x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);data=c.toDataURL('image/jpeg',.88)}
  if(store({...kitchen,logo:data}))showLogo()
 }catch(e){alert('تعذر قراءة الصورة. اختر صورة بصيغة JPG أو PNG.')}finally{URL.revokeObjectURL(url)}};
fillForm();

// ---- الفاتورة الأسبوعية ----
const DAYS=['السبت','الأحد','الاثنين','الثلاثاء','الأربعاء','الخميس'],dayMs=86400000;
const toDay=s=>Date.parse(s+'T00:00:00Z')/dayMs,fromDay=n=>new Date(n*dayMs).toISOString().slice(0,10);
const saturdayOf=date=>fromDay(toDay(date)-(new Date(date+'T00:00:00Z').getUTCDay()+1)%7);
function weekData(accountId,date){
 const sat=toDay(saturdayOf(date)),meals=db.meals.filter(m=>m.accountId===accountId);
 const day=(offset,name)=>{const list=meals.filter(m=>m.date===fromDay(sat+offset)),rates=[...new Set(list.map(m=>m.rate))];return{name,count:list.reduce((s,m)=>s+m.count,0),rate:rates.length===1?rates[0]:null,total:list.reduce((s,m)=>s+m.total,0)}};
 const rows=DAYS.map((n,i)=>day(i,n)),friday=day(6,'الجمعة');if(friday.count)rows.push(friday);
 return{from:fromDay(sat),to:fromDay(sat+(friday.count?6:5)),rows,count:rows.reduce((s,r)=>s+r.count,0),total:rows.reduce((s,r)=>s+r.total,0)};
}
function printDates(){const now=new Date(),f=loc=>new Intl.DateTimeFormat(loc,{day:'numeric',month:'long',year:'numeric'}).format(now);return{hijri:f('ar-SA-u-ca-islamic-umalqura'),greg:f('ar-YE-u-ca-gregory').replace(/\s*م$/,'')+' م'}}
const contactLines=()=>[kitchen.address&&'العنوان: '+kitchen.address,kitchen.phone&&'الهاتف: '+kitchen.phone,kitchen.amqi&&'حساب العمقي: '+kitchen.amqi,kitchen.basiri&&'حساب البُسيري: '+kitchen.basiri].filter(Boolean);
const rate=r=>r.rate===null?'—':money(r.rate);

function draw(canvas,a,w,logo){
 const W=1240,H=1754,M=50,NAVY='#14284b',GOLD='#c99a3b',MINT='#e3f3e8',GREEN='#2f6f55',x=canvas.getContext('2d');canvas.width=W;canvas.height=H;x.direction='rtl';x.textBaseline='middle';
 const box=(l,t,wd,h,c)=>{x.fillStyle=c;x.fillRect(l,t,wd,h)},frame=(l,t,wd,h,c,lw)=>{x.strokeStyle=c;x.lineWidth=lw;x.strokeRect(l,t,wd,h)};
 const font=(size,bold)=>{x.font=(bold?'700 ':'500 ')+size+'px system-ui,Tahoma,Arial,sans-serif'};
 // يصغّر الخط حتى يتسع النص دون أن ينضغط.
 const text=(s,px,py,size,color,align,max,bold)=>{font(size,bold);while(max&&size>22&&x.measureText(s).width>max){size-=2;font(size,bold)}x.fillStyle=color;x.textAlign=align||'right';x.fillText(s,px,py,max)};
 const lines=(s,size,max,bold)=>{font(size,bold);const out=[''];String(s).split(/\s+/).forEach(word=>{const next=(out[out.length-1]+' '+word).trim();if(x.measureText(next).width<=max||!out[out.length-1])out[out.length-1]=next;else out.push(word)});return out.length>2?[out[0],out.slice(1).join(' ')]:out};
 box(0,0,W,H,'#ffffff');frame(18,18,W-36,H-36,NAVY,6);frame(30,30,W-60,H-60,GOLD,2);
 // ---- الكليشة: اليمين بيانات المطبخ، الوسط الشعار، اليسار الحسابات ----
 const top=M,hh=360,side=420,mid=W-2*M-2*side,rightC=W-M-side/2,leftC=M+side/2;
 box(M,top,W-2*M,hh,MINT);box(M+side,top,mid,hh,'#ffffff');frame(M,top,W-2*M,hh,NAVY,4);
 [M+side,W-M-side].forEach(v=>box(v-2,top,4,hh,GOLD));
 const block=items=>{const total=items.reduce((n,i)=>n+i.h,0);let y=top+(hh-total)/2;items.forEach(i=>{text(i.s,i.x,y+i.h/2,i.size,i.color,'center',side-30,i.bold);y+=i.h})};
 const right=[];lines(kitchen.name||'اسم المطبخ',52,side-30,true).forEach(s=>right.push({s,x:rightC,h:66,size:52,color:NAVY,bold:true}));
 if(kitchen.address)lines(kitchen.address,34,side-30).forEach(s=>right.push({s,x:rightC,h:48,size:34,color:'#1f2f45'}));
 if(kitchen.phone)right.push({s:'هاتف: '+kitchen.phone,x:rightC,h:64,size:38,color:GREEN,bold:true});
 block(right);
 const left=[];[['حساب العمقي',kitchen.amqi],['حساب البُسيري',kitchen.basiri]].forEach(([label,value])=>{if(value)left.push({s:label,x:leftC,h:52,size:34,color:GREEN,bold:true},{s:value,x:leftC,h:76,size:46,color:NAVY,bold:true})});
 block(left);
 const cx=W/2,cy=top+hh/2,size=mid-40;
 if(logo){const k=Math.min(size/logo.width,size/logo.height);x.drawImage(logo,cx-logo.width*k/2,cy-logo.height*k/2,logo.width*k,logo.height*k)}
 // ---- العنوان والبيانات ----
 box(M,440,W-2*M,100,NAVY);box(M,540,W-2*M,8,GOLD);text('فاتورة الصبوح الأسبوعية',cx,492,58,'#ffffff','center',W-200,true);
 const d=printDates();box(M,570,W-2*M,170,MINT);frame(M,570,W-2*M,170,GOLD,3);
 text('المقاول: '+a.contractor,W-M-25,618,42,NAVY,'right',600,true);text('الموقع: '+a.area+' — '+a.homeowner,W-M-25,692,34,'#1f2f45','right',600);
 text('تاريخ الطباعة',M+25,602,30,GREEN,'left',440,true);text(d.hijri,M+25,655,36,NAVY,'left',440,true);text(d.greg,M+25,706,36,NAVY,'left',440,true);
 // ---- الجدول ----
 const inner=W-2*M,cols=[270,250,280,inner-800],head=['اليوم','عدد الأشخاص','المبلغ','المجموع'],rowH=w.rows.length>6?84:92;let y=765;
 const line=(cells,bg,color,fs,bold)=>{box(M,y,inner,rowH,bg);let r=W-M;cells.forEach((c,i)=>{frame(r-cols[i],y,cols[i],rowH,'#9fb3a8',2);text(c,r-cols[i]/2,y+rowH/2,fs,color,'center',cols[i]-20,bold||i===0);r-=cols[i]});y+=rowH};
 line(head,NAVY,'#ffffff',38,true);
 w.rows.forEach((r,i)=>line([r.name,r.count?new Intl.NumberFormat('ar-YE').format(r.count):'—',r.count?rate(r):'—',r.count?money(r.total):'—'],i%2?MINT:'#ffffff',NAVY,42));
 box(M,y,inner,130,GOLD);frame(M,y,inner,130,NAVY,4);text('المجموع الكامل',W-M-35,y+67,50,NAVY,'right',450,true);text(money(w.total),M+35,y+67,66,NAVY,'left',600,true);
 text('عدد الأشخاص خلال الأسبوع: '+new Intl.NumberFormat('ar-YE').format(w.count),cx,y+168,34,'#1f2f45','center',800);
 text('شكراً لتعاملكم معنا',cx,H-80,40,GREEN,'center',700,true);
}
// ملف PDF من صفحة A4 واحدة تحوي صورة الفاتورة، دون مكتبات ودون إنترنت.
function pdfBlob(canvas){
 const jpg=Uint8Array.from(atob(canvas.toDataURL('image/jpeg',.92).split(',')[1]),c=>c.charCodeAt(0)),enc=new TextEncoder(),parts=[],offsets=[];let size=0;
 const add=v=>{const b=typeof v==='string'?enc.encode(v):v;parts.push(b);size+=b.length},obj=(n,body,stream)=>{offsets[n]=size;add(n+' 0 obj\n'+body);if(stream){add('\nstream\n');add(stream);add('\nendstream')}add('\nendobj\n')};
 const content='q 595 0 0 842 0 0 cm /I Do Q';add('%PDF-1.4\n');
 obj(1,'<</Type/Catalog/Pages 2 0 R>>');obj(2,'<</Type/Pages/Kids[3 0 R]/Count 1>>');obj(3,'<</Type/Page/Parent 2 0 R/MediaBox[0 0 595 842]/Resources<</XObject<</I 4 0 R>>>>/Contents 5 0 R>>');
 obj(4,'<</Type/XObject/Subtype/Image/Width '+canvas.width+'/Height '+canvas.height+'/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length '+jpg.length+'>>',jpg);obj(5,'<</Length '+content.length+'>>',content);
 const xref=size;add('xref\n0 6\n0000000000 65535 f \n'+[1,2,3,4,5].map(n=>String(offsets[n]).padStart(10,'0')+' 00000 n \n').join('')+'trailer\n<</Size 6/Root 1 0 R>>\nstartxref\n'+xref+'\n%%EOF');
 return new Blob(parts,{type:'application/pdf'});
}

let current=null,ticket=0;
async function renderInvoice(){
 const d=statementData(selectedAccountId);if(!d)return;const mine=++ticket;current=null;
 const w=weekData(d.a.id,$('invoiceWeek').value||today);let logo=null;if(kitchen.logo)try{logo=await loadImage(kitchen.logo)}catch(e){}
 if(mine!==ticket)return;draw($('invoiceCanvas'),d.a,w,logo);current={a:d.a,w};
 $('invoiceRange').textContent='الأسبوع المختار: من '+w.from+' إلى '+w.to+(w.total?'':' — لا توجد وجبات في هذا الأسبوع.')+(kitchen.name?'':' · أضف اسم مطبخك من الإعدادات.');
}
function invoiceText(){const{a,w}=current,d=printDates();
 return[kitchen.name||'فاتورة المطبخ',...contactLines(),'','فاتورة الصبوح الأسبوعية','تاريخ الطباعة: '+d.hijri+' — '+d.greg,'المقاول: '+a.contractor,'الموقع: '+a.area+' — '+a.homeowner,'',...w.rows.map(r=>r.name+': '+(r.count?r.count+' أشخاص × '+rate(r)+' = '+money(r.total):'—')),'','المجموع الكامل: '+money(w.total)].join('\n')}
const fileName=()=>'invoice-'+current.w.from+'.pdf';
function savePdf(){const u=URL.createObjectURL(pdfBlob($('invoiceCanvas'))),l=document.createElement('a');l.href=u;l.download=fileName();document.body.appendChild(l);l.click();l.remove();setTimeout(()=>URL.revokeObjectURL(u),10000)}
$('openInvoice').onclick=()=>{if(!statementData(selectedAccountId))return;const t=new Date(today+'T00:00:00Z').getUTCDay();$('invoiceWeek').value=t===5?fromDay(toDay(today)-1):today;goTo('invoice');renderInvoice()};
$('invoiceWeek').onchange=renderInvoice;
$('invoiceBack').onclick=()=>goTo('accountDetail');
$('invoicePrint').onclick=async()=>{if(!current)return;const img=$('invoicePrintImage');img.src=$('invoiceCanvas').toDataURL('image/png');try{await img.decode()}catch(e){}document.body.classList.add('printing-invoice');window.print()};
window.addEventListener('afterprint',()=>document.body.classList.remove('printing-invoice'));
$('invoicePdf').onclick=()=>{if(current)savePdf()};
$('invoiceCopy').onclick=async()=>{if(!current)return;const t=invoiceText();try{await navigator.clipboard.writeText(t)}catch(e){const x=document.createElement('textarea');x.value=t;document.body.appendChild(x);x.select();const ok=document.execCommand('copy');x.remove();if(!ok){alert('تعذر النسخ.');return}}alert('تم نسخ الفاتورة.')};
$('invoiceShare').onclick=async()=>{if(!current)return;const file=new File([pdfBlob($('invoiceCanvas'))],fileName(),{type:'application/pdf'});
 try{if(navigator.canShare&&navigator.canShare({files:[file]}))await navigator.share({files:[file],title:'فاتورة الصبوح الأسبوعية'});else if(navigator.share)await navigator.share({title:'فاتورة الصبوح الأسبوعية',text:invoiceText()});else{savePdf();alert('المشاركة المباشرة غير متاحة في هذا المتصفح، فتم تنزيل ملف PDF لتشاركه يدوياً.')}}catch(e){if(e.name!=='AbortError'){savePdf();alert('تعذرت المشاركة، فتم تنزيل ملف PDF.')}}};
window.zadInvoice={weekData};
})();
