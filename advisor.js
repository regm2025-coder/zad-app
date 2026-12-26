// مستشار زاد الذكي — المرحلة الأولى: حسابات على الهاتف فقط، دون إنترنت ودون إرسال أي بيانات.
(function(){
const LATE_DAYS=7;
const dayMs=86400000,toDay=s=>Date.parse(s+'T00:00:00Z')/dayMs,fromDay=n=>new Date(n*dayMs).toISOString().slice(0,10);
const sum=(list,f)=>list.reduce((s,x)=>s+x[f],0),between=(list,from,to)=>list.filter(x=>x.date>=from&&x.date<=to);
const balanceOf=id=>totals(id).balance;

function debtSummary(){
 const balances=db.accounts.map(a=>balanceOf(a.id));
 return{sales:sum(db.meals,'total'),paid:sum(db.payments,'amount'),remaining:balances.reduce((s,b)=>s+Math.max(0,b),0),credit:balances.reduce((s,b)=>s+Math.max(0,-b),0),debtors:balances.filter(b=>b>0).length};
}
// التحصيلات تسدد أقدم الوجبات أولاً، والتأخير هو عمر أقدم وجبة لم تُسدد كاملة.
function unpaidAccounts(){
 return db.accounts.map(a=>{let paid=sum(db.payments.filter(x=>x.accountId===a.id),'amount');
  const oldest=db.meals.filter(x=>x.accountId===a.id).sort((x,y)=>x.date.localeCompare(y.date)).find(m=>{paid-=m.total;return paid<0});
  return oldest?{a,balance:balanceOf(a.id),since:oldest.date,days:Math.max(0,toDay(today)-toDay(oldest.date))}:null}).filter(Boolean).sort((x,y)=>y.days-x.days||y.balance-x.balance);
}
function periods(){
 const t=toDay(today),weekStart=fromDay(t-(new Date(today+'T00:00:00Z').getUTCDay()+1)%7); // الأسبوع يبدأ السبت
 const [y,m,d]=today.split('-').map(Number),iso=(yy,mm,dd)=>new Date(Date.UTC(yy,mm-1,dd)).toISOString().slice(0,10);
 const lastMonthEnd=iso(y,m,0),lastDay=Number(lastMonthEnd.slice(8));
 return{weekStart,monthStart:iso(y,m,1),lastMonthStart:iso(y,m-1,1),lastMonthSameDay:iso(y,m-1,Math.min(d,lastDay)),lastMonthEnd};
}

const row=(title,lines)=>'<div class="record"><b>'+title+'</b><br>'+lines.join('<br>')+'</div>';
const answers={
 remaining(){const s=debtSummary();
  return row('المبالغ المتبقية عند المقاولين',['<span class="balance">'+money(s.remaining)+'</span>','عدد الحسابات التي عليها مبلغ: '+s.debtors,'إجمالي المبيعات: '+money(s.sales),'إجمالي التحصيلات: '+money(s.paid)].concat(s.credit?['مبالغ مدفوعة مقدماً (رصيد للمقاولين): '+money(s.credit)]:[]))},
 late(){const all=unpaidAccounts(),late=all.filter(x=>x.days>LATE_DAYS);
  const card=(x,i)=>row((i+1)+'. '+esc(x.a.contractor)+' · '+esc(x.a.area)+' · '+esc(x.a.homeowner)+(x.a.archived?' (مؤرشف)':''),['متأخر منذ '+x.days+' يوماً (أقدم وجبة غير مسددة: '+x.since+')','<span class="balance">المتبقي: '+money(x.balance)+'</span>']);
  const note='<p class="hint">المتأخر: من مضى على أقدم وجبة غير مسددة لديه أكثر من '+LATE_DAYS+' أيام. التحصيلات تُحسب لأقدم الوجبات أولاً.</p>';
  if(!late.length)return note+'<div class="empty">لا توجد حسابات متأخرة'+(all.length?'، وهناك '+all.length+' عليها مبالغ حديثة.':'.')+'</div>';
  return note+late.map(card).join('')},
 expenses(){const p=periods(),block=(title,from)=>{const list=between(db.expenses,from,today),types={};list.forEach(x=>types[x.type]=(types[x.type]||0)+x.amount);
   return row(title,['<span class="balance">'+money(sum(list,'amount'))+'</span>'].concat(Object.entries(types).sort((a,b)=>b[1]-a[1]).map(([k,v])=>esc(k)+': '+money(v))))};
  return block('مصروفات اليوم',today)+block('مصروفات هذا الأسبوع (من السبت '+p.weekStart+')',p.weekStart)+block('مصروفات هذا الشهر',p.monthStart)},
 months(){const p=periods(),total=(from,to)=>sum(between(db.meals,from,to),'total'),now=total(p.monthStart,today),before=total(p.lastMonthStart,p.lastMonthSameDay),full=total(p.lastMonthStart,p.lastMonthEnd),diff=now-before;
  const verdict=!before?(now?'لا توجد مبيعات في الفترة نفسها من الشهر الماضي للمقارنة.':'لا توجد مبيعات في الفترتين.'):diff>0?'مبيعات هذا الشهر أفضل بمقدار '+money(diff)+' (+'+Math.round(diff/before*100)+'%).':diff<0?'مبيعات هذا الشهر أقل بمقدار '+money(-diff)+' (-'+Math.round(-diff/before*100)+'%).':'المبيعات متساوية في الفترتين.';
  return row(verdict,['هذا الشهر حتى اليوم: '+money(now),'الشهر الماضي للأيام نفسها (حتى '+p.lastMonthSameDay+'): '+money(before),'الشهر الماضي كاملاً: '+money(full)])}
};
window.zadAdvisor={debtSummary,unpaidAccounts,periods};

const box=$('advisorAnswer'),buttons=[...document.querySelectorAll('[data-advisor]')];
const reset=()=>{box.innerHTML='<div class="empty">اختر سؤالاً.</div>'};
buttons.forEach(b=>b.addEventListener('click',()=>{box.innerHTML=answers[b.dataset.advisor]()}));
document.querySelector('.home-action[data-go="advisor"]').addEventListener('click',reset);
reset();
})();
