const $=s=>document.querySelector(s),eur=n=>new Intl.NumberFormat('it-IT',{style:'currency',currency:'EUR'}).format(n||0),
it=d=>d.split('-').reverse().join('/'),esc=s=>String(s??'').replace(/[&<>"]/g,c=>'&#'+c.charCodeAt()+';'),
iso=d=>new Date(d-d.getTimezoneOffset()*6e4).toISOString().slice(0,10),today=()=>iso(new Date),sum=a=>a.reduce((s,x)=>s+x.amount,0);
const CATS=Object.fromEntries(`CASA:Affitto,Condominio,Luce,Gas,Acqua,Internet,Manutenzione,Arredamento
ALIMENTARI:Supermercato,Pranzo ufficio
TRASPORTI:Carburante,Parcheggi,Trasporto pubblico,Taxi
SALUTE E BENESSERE:Farmacia,Visite mediche,Palestra,Sport,Benessere
TEMPO LIBERO E SVAGO:Ristoranti,Colazione,Aperitivi,Cinema,Eventi,Viaggi,Hobby
SHOPPING:Abbigliamento,Tecnologia,Elettronica,Beauty,Altri acquisti
ABBONAMENTI E SERVIZI:Streaming,Software,Telefonia
VIAGGI E VACANZE:Voli,Hotel,Ristoranti in viaggio,Attività,Trasporti
FINANZA E RISPARMIO:Risparmio,Fondo emergenza,Investimenti,Accantonamenti per obiettivi
ALTRO:Regali,Spese impreviste,Varie`.split('\n').map(r=>{let[a,b]=r.split(':');return[a,b.split(',')]}));
const INC=['STIPENDIO','BONUS E PREMI','RIMBORSI','BUONI PASTO','RENDITE E INTERESSI','ALTRE ENTRATE'],KINDS={S:'Spesa',E:'Entrata',A:'Accantonamento',T:'Trasferimento'},BP='Buoni pasto';
const RULES=`affitto|Affitto;condominio|Condominio;luce|Luce;\\bgas\\b|Gas;acqua|Acqua;internet|Internet;supermercato|Supermercato;pranzo|Pranzo ufficio;benzina|Carburante;carburante|Carburante;parchegg|Parcheggi;treno|Trasporto pubblico;\\bbus\\b|Trasporto pubblico;taxi|Taxi;farmacia|Farmacia;medic|Visite mediche;palestra|Palestra;ristorante|Ristoranti;pizz|Ristoranti;colazione|Colazione;aperitivo|Aperitivi;cinema|Cinema;concerto|Eventi;vestit|Abbigliamento;netflix|Streaming;spotify|Streaming;telefon|Telefonia;\\bvolo\\b|Voli;hotel|Hotel;regalo|Regali`.split(';').map(x=>x.split('|'));
let tx=[],S={budget:{},goals:[],cash0:0,bp0:0,backup:''},db,view='Mese',charts=[],filter='';
const req=r=>new Promise((ok,no)=>{r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
const store=(n,w)=>db.transaction(n,w?'readwrite':'readonly').objectStore(n);
const put=t=>req(store('tx',1).put(t)),saveS=()=>req(store('s',1).put(S,'s'));
async function load(){tx=(await req(store('tx').getAll())).sort((a,b)=>b.date.localeCompare(a.date));S=await req(store('s').get('s'))||S;render()}
const catOf=sub=>Object.keys(CATS).find(c=>CATS[c].includes(sub));
function guess(desc,kind){let d=desc.toLowerCase().trim(),old=tx.find(t=>t.desc.toLowerCase()==d&&(!kind||t.kind==kind));
 if(old)return{kind:old.kind,cat:old.cat,sub:old.sub};
 if(kind!='S'){let i=/stipendio/.test(d)?0:/bonus|premio/.test(d)?1:/rimborso/.test(d)?2:/interess|dividend/.test(d)?4:-1;if(i>=0)return{kind:'E',cat:INC[i],sub:''}}
 let m=[...new Set(RULES.filter(r=>new RegExp(r[0]).test(d)).map(r=>r[1]))];
 return m.length==1&&kind!='E'?{kind:'S',cat:catOf(m[0]),sub:m[0]}:{kind:kind||'S',cat:'',sub:''}}
const num=s=>{if(typeof s=='number')return s;s=String(s).replace(/[€\s]|euro/gi,'');if(s.includes(',')||/^-?\d{1,3}(\.\d{3})+$/.test(s))s=s.replace(/\./g,'').replace(',','.');return Number(s)};
function parse(s){let m=s.match(/\d[\d.,]*/),d=new Date;if(/\bieri\b/i.test(s))d.setDate(d.getDate()-1);
 let desc=s.replace(m?.[0]||'','').replace(/€|\b(euro|oggi|ieri)\b/gi,'').trim();return{date:iso(d),desc,amount:m?num(m[0].replace(/[.,]$/,'')):'',...guess(desc)}}
const isBP=t=>t.kind=='E'&&t.cat=='BUONI PASTO';
function calc(a){let inc=sum(a.filter(t=>t.kind=='E'&&!isBP(t))),vin=sum(a.filter(isBP)),sp=a.filter(t=>t.kind=='S'),vout=sum(sp.filter(t=>t.pay==BP)),cashOut=sum(sp)-vout,
 acc=sum(a.filter(t=>t.kind=='A')),used=sum(sp.filter(t=>t.goal&&t.pay!=BP));
 return{inc,vin,vout,sp,spese:sum(sp),cashOut,fix:sum(sp.filter(t=>t.fix=='Fissa')),acc,used,tr:sum(a.filter(t=>t.kind=='T')),saldo:inc-cashOut}}
const upTo=m=>{let c=calc(tx.filter(t=>t.date.slice(0,7)<=m));return{disp:S.cash0+c.saldo-c.acc+c.used,funds:c.acc-c.used,bp:S.bp0+c.vin-c.vout}};
const group=(a,k)=>a.reduce((o,t)=>(o[t[k]||'Altro']=(o[t[k]||'Altro']||0)+t.amount,o),{});
const saved=id=>(S.goals.find(g=>g.id==id)?.start||0)+sum(tx.filter(t=>t.kind=='A'&&t.goal==id))-sum(tx.filter(t=>t.kind=='S'&&t.goal==id));

function edit(t){let d=$('#dlg'),v={date:today(),desc:'',amount:'',cat:'',sub:'',fix:'Variabile',rec:'Nessuna',pay:'Carta',note:'',goal:'',qty:'',unit:'',...t};
 const opt=(a,x)=>a.map(o=>{let[k,l]=Array.isArray(o)?o:[o,o];return`<option value="${esc(k)}" ${k==x?'selected':''}>${esc(l||'Scegli…')}</option>`}).join(''),
 f=(l,n,type='text')=>`<label>${l}<input name="${n}" type="${type}" value="${esc(v[n])}"></label>`,s=(l,n,a)=>`<label>${l}<select name="${n}">${opt(a,v[n])}</select></label>`;
 d.innerHTML=`<form method="dialog">${s('Tipologia','kind',Object.entries(KINDS))}${f('Data','date','date')}${f('Descrizione','desc')}${f('Importo €','amount')}
 ${s('Macro-categoria','cat',[])}${s('Sottocategoria','sub',[])}<div id="bp">${f('Quantità buoni','qty')}${f('Valore di un buono €','unit')}</div>
 ${s('Fissa / variabile','fix',['Fissa','Variabile','Straordinaria'])}${s('Ricorrenza','rec',['Nessuna','Mensile','Bimestrale','Annuale'])}${s('Pagamento','pay',['Carta','Contanti','Bonifico','Addebito',BP])}
 ${s('Obiettivo (accantona o usa il fondo)','goal',[['','Nessuno'],...S.goals.map(g=>[g.id,g.name])])}${f('Note','note')}
 <p class="row"><button class="pri" id="ok">Salva</button><button value="x" formnovalidate>Annulla</button>${v.id?'<button id="del" value="x">Elimina</button>':''}</p></form>`;
 let F=d.querySelector('form'),E=F.elements;
 const sync=()=>{let k=E.kind.value,c=k=='E'?INC:k=='S'?Object.keys(CATS):k=='A'?['FINANZA E RISPARMIO']:['TRASFERIMENTO'],cv=c.includes(E.cat.value||v.cat)?E.cat.value||v.cat:c.length==1?c[0]:'';
  E.cat.innerHTML=opt(['',...c],cv);let ss=CATS[cv]||[];E.sub.innerHTML=opt(['',...ss],ss.includes(E.sub.value)?E.sub.value:v.sub);$('#bp').hidden=!(k=='E'&&cv=='BUONI PASTO')};
 E.cat.innerHTML=opt([v.cat],v.cat);E.sub.innerHTML=opt([v.sub],v.sub);sync();E.kind.onchange=E.cat.onchange=sync;
 $('#ok').onclick=async e=>{e.preventDefault();let o={...v,...Object.fromEntries(new FormData(F))};o.amount=isBP(o)&&o.qty&&o.unit?Math.round(num(o.qty)*num(o.unit)*100)/100:num(o.amount);
  if(!(o.amount>0)||!o.date||!o.cat||(o.kind=='S'&&!o.sub))return alert('Controlla data, importo e categoria.');
  if(o.kind=='S'&&o.pay==BP){if(o.cat!='ALIMENTARI'&&o.sub!='Ristoranti')return alert('I buoni pasto valgono solo per spese alimentari.');
   let free=upTo('9999').bp+(v.id&&v.pay==BP?v.amount:0);if(o.amount>free+.001)return alert('Saldo buoni insufficiente: '+eur(free))}
  await put(o);d.close();load()};
 if(v.id)$('#del').onclick=async e=>{e.preventDefault();if(confirm('Eliminare il movimento?')){await req(store('tx',1).delete(v.id));d.close();load()}};
 d.showModal()}

const card=(h,b)=>`<section class="card"><h2>${h}</h2>${b}</section>`,table=r=>`<table>${r.map(x=>'<tr>'+x.map(c=>`<td>${c}</td>`).join('')+'</tr>').join('')}</table>`;
const list=a=>a.length?table(a.map(t=>[it(t.date),esc(t.desc||t.sub||t.cat),`<small>${esc(t.cat)}${t.pay==BP&&t.kind=='S'?' (buoni)':''}</small>`,eur(t.amount),`<button onclick="edit(tx.find(x=>x.id==${t.id}))">Modifica</button>`])):'Nessun movimento. Usa i pulsanti in basso per aggiungerne uno.';
const months=(end,n)=>[...Array(n)].map((_,i)=>{let[y,m]=end.split('-');return iso(new Date(y,m-n+i,1,12)).slice(0,7)});
const inM=m=>tx.filter(t=>t.date.startsWith(m));

function analysis(m,c){let prev=months(m,4).slice(0,3).map(x=>calc(inM(x))).filter(x=>x.sp.length),out=[];
 let cur=group(c.sp,'cat'),top=Object.entries(cur).sort((a,b)=>b[1]-a[1]);
 if(c.inc)out.push(`Percentuale di risparmio: ${Math.round(c.saldo/c.inc*100)}%.`);
 top.slice(0,3).forEach(([k,v],i)=>out.push(`${i+1}. ${k}: ${eur(v)}`));
 if(prev.length)top.forEach(([k,v])=>{let avg=prev.reduce((s,p)=>s+(group(p.sp,'cat')[k]||0),0)/prev.length;if(avg&&v>avg*1.2&&v-avg>20)out.push(`${k} supera la media precedente di ${eur(v-avg)}: possibile risparmio se torni in media.`)});
 let past=tx.filter(t=>t.kind=='S'&&t.date.slice(0,7)<m);
 c.sp.forEach(t=>{let h=past.filter(x=>x.sub==t.sub);if(h.length>2&&t.amount>2*sum(h)/h.length)out.push(`Spesa anomala: ${esc(t.desc)} ${eur(t.amount)}.`)});
 let seen={};tx.filter(t=>t.kind=='S'&&months(m,3).includes(t.date.slice(0,7))).forEach(t=>(seen[t.desc.toLowerCase()]??=new Set).add(t.date.slice(0,7)));
 let rec=Object.keys(seen).filter(k=>k&&seen[k].size>1);if(rec.length)out.push('Ricorrenti: '+esc(rec.slice(0,8).join(', '))+'.');
 if(m==today().slice(0,7)){let day=+today().slice(8),n=new Date(m.slice(0,4),m.slice(5),0).getDate(),v=sum(c.sp.filter(t=>t.fix=='Variabile'&&t.pay!=BP));
  out.push(`Previsione saldo a fine mese: ${eur(c.saldo-v/day*(n-day))} (entrate già registrate, spese variabili al ritmo attuale).`)}
 return out.join('<br>')||'Servono più dati.'}

function chart(title,type,labels,sets,click){let id='c'+charts.length;charts.push({id,type,labels,sets,click});return card(title,`<canvas id="${id}"></canvas>`)}
function draw(){if(!window.Chart)return;const P=['#b9a0dd','#e8b4bc','#a9c6de','#b5cbb0','#f6c9a8','#d4c4ee','#d9d6df','#c995b8','#93b7b4','#e6d19c'];
 charts.forEach(c=>new Chart($('#'+c.id),{type:c.type,data:{labels:c.labels,datasets:c.sets.map(([label,data],i)=>({label,data,backgroundColor:c.type=='pie'?P:P[i],borderColor:c.type=='line'?P[i]:'#fff'}))},options:{onClick:(e,el)=>{if(c.click&&el[0]){filter=c.labels[el[0].index];render()}}}}))}

function render(){let m=$('#mese').value,y=m.slice(0,4),year=view=='Anno',a=inM(year?y:m),c=calc(a),end=upTo(year?y+'-12':m),h='';
 charts=[];$('#nav').innerHTML=['Mese','Anno','Obiettivi','Dati'].map(v=>`<button class="${v==view?'on':''}" onclick="view='${v}';filter='';render()">${v}</button>`).join('');
 if(view=='Mese'||year){
  let tot=Object.values(S.budget).reduce((s,v)=>s+v,0),bud=S.budget.TOTALE||tot-(S.budget.TOTALE||0),k=year?12:1;
  h+='<div class="kpi">'+[['Entrate monetarie',c.inc],['Buoni ricevuti',c.vin],['Spese effettive',c.spese],['di cui con buoni',c.vout],['Spese fisse',c.fix],['Altre spese',c.spese-c.fix],['Saldo',c.saldo],['Accantonato',c.acc],['Risparmio',Math.max(c.saldo,0)],['Trasferito',c.tr],['Budget residuo',bud?bud*k-c.spese:null],['Disponibile',end.disp],['Fondi obiettivi e riserve',end.funds],['Buoni disponibili',end.bp]].map(([l,v])=>`<div>${l}<b>${v===null?'da impostare':eur(v)}</b></div>`).join('')+'</div><div class="grid">';
  let ms=year?months(y+'-12',12):months(m,6),C=ms.map(x=>calc(inM(x))),L=ms.map(x=>x.slice(5)+'/'+x.slice(2,4)),cats=group(c.sp,'cat'),inc=group(a.filter(t=>t.kind=='E'),'cat');
  h+=chart('Spese per categoria','pie',Object.keys(cats),[['€',Object.values(cats)]],1)+chart('Entrate','pie',Object.keys(inc),[['€',Object.values(inc)]],1)
  +chart('Entrate e uscite','bar',L,[['Entrate',C.map(x=>x.inc)],['Uscite in denaro',C.map(x=>x.cashOut)]])+chart('Saldo nel tempo','line',L,[['Saldo del mese',C.map(x=>x.saldo)]])
  +chart('Fisse e altre','bar',L,[['Fisse',C.map(x=>x.fix)],['Altre',C.map(x=>x.spese-x.fix)]])+chart('Accantonamenti','bar',L,[['€',C.map(x=>x.acc)]]);
  if(filter)h+=card('Movimenti: '+esc(filter),list(a.filter(t=>t.cat==filter&&'SE'.includes(t.kind))));
  h+=card('Classifica spese',table(Object.entries(cats).sort((a,b)=>b[1]-a[1]).map(([n,v])=>[`<button onclick="filter='${n}';render()">${n}</button>`,eur(v)])));
  h+=card(year?'Budget annuale':'Budget del mese',['TOTALE',...Object.keys(CATS).filter(x=>!x.startsWith('FINANZA'))].map(n=>{let b=(S.budget[n]||0)*k,s=n=='TOTALE'?c.spese:cats[n]||0,p=b?s/b*100:0;
   return`<div class="${p>100?'bad':p>80?'warn':''}">${n}: ${eur(s)} di <button onclick="setB('${n}')">${eur(b)}</button>${b?`, residuo ${eur(b-s)} (${Math.round(p)}%${p>100?', superato':p>80?', vicino al limite':''})<progress max="100" value="${p}"></progress>`:''}</div>`}).join(''));
  if(year){let ys=[...new Set(tx.map(t=>t.date.slice(0,4)))].sort();h+=card('Confronto tra anni',table([['Anno','Entrate','Spese','Saldo'],...ys.map(x=>{let q=calc(inM(x));return[x,eur(q.inc),eur(q.spese),eur(q.saldo)]})]))+card('Mesi',table([['Mese','Entrate','Spese','Saldo'],...ms.map((x,i)=>[L[i],eur(C[i].inc),eur(C[i].spese),eur(C[i].saldo)])]))}
  else h+=card('Analisi',analysis(m,c))+card('Transazioni',list(a));h+='</div>'}
 if(view=='Obiettivi')h='<p><button class="pri" onclick="goal()">Nuovo obiettivo</button></p><div class="grid">'+S.goals.map(g=>{let s=saved(g.id),left=Math.max(g.target-s,0),n=g.due?(g.due.slice(0,4)-today().slice(0,4))*12+(g.due.slice(5,7)-today().slice(5,7)):0,need=left/Math.max(n,1);
  return card(esc(g.name),`${eur(s)} di ${eur(g.target)}<progress max="${g.target}" value="${s}"></progress>Completato ${Math.round(s/g.target*100)}%. Mancano ${eur(left)}.<br>Necessari al mese: ${eur(need)}; previsti: ${eur(g.monthly)}.<br>Scadenza ${g.due?it(g.due):'non indicata'}: ${!left?'raggiunto':g.due&&g.due<today()?'scaduto':g.monthly>=need?'in linea':'in ritardo'}<br><small>${esc(g.note)}</small><br><button onclick="goal(${g.id})">Modifica</button>`)}).join('')+'</div>';
 if(view=='Dati')h=card('Saldi iniziali',`<p class="row">Conto: <button onclick="setS('cash0')">${eur(S.cash0)}</button> Buoni pasto: <button onclick="setS('bp0')">${eur(S.bp0)}</button></p>`)
  +card('Importa Excel o CSV','<input type="file" accept=".xls,.xlsx,.csv" onchange="imp(this.files[0])"><div id="prev"></div>')
  +card('Esporta e backup',`<p class="row"><button onclick="exp('xlsx')">Excel</button><button onclick="exp('csv')">CSV</button><button class="pri" onclick="backup()">Backup JSON</button></p><p>Ripristina un backup: <input type="file" accept=".json" onchange="restore(this.files[0])"></p>`);
 if(tx.length&&(!S.backup||Date.now()-new Date(S.backup)>30*864e5))h='<div class="card warn">Non fai un backup da oltre 30 giorni. <button onclick="backup()">Scarica ora</button></div>'+h;
 $('#app').innerHTML=h;draw()}
function setB(n){let v=prompt('Budget mensile '+n+' (€)',S.budget[n]||'');if(v!==null&&num(v)>=0){S.budget[n]=num(v);saveS().then(render)}}
function setS(k){let v=prompt('Saldo iniziale (€)',S[k]);if(v!==null&&!isNaN(num(v))){S[k]=num(v);saveS().then(render)}}
function goal(id){let g=S.goals.find(x=>x.id==id)||{id:Date.now()},o={...g};
 for(let[k,l]of[['name','Nome'],['target','Importo da raggiungere'],['start','Già accantonato prima di usare l’app'],['due','Data prevista (AAAA-MM-GG)'],['monthly','Importo mensile'],['note','Note']]){let v=prompt(l,g[k]??'');if(v===null)return;o[k]=['target','start','monthly'].includes(k)?num(v)||0:v}
 if(!o.name||!(o.target>0))return alert('Servono nome e importo.');S.goals=[...S.goals.filter(x=>x.id!=o.id),o];saveS().then(render)}
const key=t=>[t.date,t.kind,t.amount,t.desc.toLowerCase().trim()].join('|');
function toRows(data){return data.map(r=>{let g=re=>r[Object.keys(r).find(k=>re.test(k))]??'',d=g(/data|date/i),desc=String(g(/descr|causale/i)),raw=g(/importo|amount|valore/i),n=num(raw),type=String(g(/^tipo/i)).toLowerCase();
 if(d instanceof Date)d=iso(new Date(+d+432e5));else{let p=String(d).match(/^(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{4})/);d=p?`${p[3]}-${p[2].padStart(2,0)}-${p[1].padStart(2,0)}`:String(d).slice(0,10)}
 let kind=/entrat|accredit/.test(type)?'E':/accant/.test(type)?'A':/trasf|girocont/.test(type+desc.toLowerCase())?'T':/spes|uscit|addebit/.test(type)||n<0?'S':'',x=guess(desc,kind);
 if(x.kind=='T')x.cat='TRASFERIMENTO';if(x.kind=='A')x.cat='FINANZA E RISPARMIO';
 return{date:d,desc,amount:Math.abs(n),fix:'Variabile',rec:'Nessuna',pay:'Carta',note:'',...x}}).filter(t=>/^\d{4}-\d\d-\d\d$/.test(t.date)&&t.amount>0)}
let pending=[],read=0;
async function imp(file){if(!window.XLSX)return alert('Libreria Excel non caricata: apri l’app online una volta.');
 let buf=await file.arrayBuffer(),wb=/csv$/i.test(file.name)?XLSX.read(new TextDecoder().decode(buf),{type:'string',raw:true}):XLSX.read(buf,{cellDates:true}),data=XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]],{defval:''});
 read=data.length;let have=new Set(tx.map(key));pending=toRows(data).map(t=>({...t,dup:have.has(key(t))}));preview()}
function preview(){const subs=Object.values(CATS).flat();
 $('#prev').innerHTML=`<p>${read} righe lette, ${pending.length} valide, ${pending.filter(t=>t.dup).length} duplicate (escluse). Controlla tipo e categoria.</p>`+table(pending.map((t,i)=>[`<input type="checkbox" ${t.dup?'disabled':t.skip?'':'checked'} onchange="pending[${i}].skip=!this.checked">`,it(t.date),esc(t.desc),eur(t.amount),
 `<select onchange="fixRow(${i},this.value)">${Object.entries(KINDS).map(([k,l])=>`<option value="${k}" ${k==t.kind?'selected':''}>${l}</option>`).join('')}</select>`,
 t.kind=='S'||t.kind=='E'?`<select onchange="setCat(${i},this.value)"><option value="">Scegli…</option>${(t.kind=='E'?INC:subs.filter(s=>!CATS['FINANZA E RISPARMIO'].includes(s))).map(s=>`<option ${s==(t.kind=='E'?t.cat:t.sub)?'selected':''}>${s}</option>`).join('')}</select>`:t.cat]))+'<button class="pri" onclick="confirmImp()">Importa selezionati</button>'}
function fixRow(i,k){Object.assign(pending[i],{kind:k,sub:'',cat:k=='T'?'TRASFERIMENTO':k=='A'?'FINANZA E RISPARMIO':''});preview()}
function setCat(i,v){let t=pending[i];if(t.kind=='E')t.cat=v;else{t.sub=v;t.cat=catOf(v)}}
async function confirmImp(){let ok=pending.filter(t=>!t.dup&&!t.skip);if(ok.some(t=>!t.cat))return alert('Scegli la categoria per tutte le righe selezionate.');
 for(let{dup,skip,...t}of ok)await put(t);alert(`Importati ${ok.length}, esclusi ${pending.length-ok.length}.`);pending=[];load()}
function down(name,text){let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text]));a.download=name;a.click()}
async function backup(){S.backup=today();await saveS();down(`backup-finanze-${today()}.json`,JSON.stringify({app:'finanze',v:1,tx,S,categorie:{uscite:CATS,entrate:INC}}));render()}
async function restore(f){try{let b=JSON.parse(await f.text());if(b.app!='finanze'||!Array.isArray(b.tx)||!b.S)throw 0;
 if(prompt(`Sostituirai ${tx.length} movimenti con ${b.tx.length}. Scrivi SOSTITUISCI per confermare.`)!='SOSTITUISCI')return;
 let t=db.transaction(['tx','s'],'readwrite'),o=t.objectStore('tx');o.clear();b.tx.forEach(x=>o.put(x));t.objectStore('s').put(b.S,'s');t.oncomplete=load}catch{alert('Il file non è un backup valido.')}}
function exp(type){if(!window.XLSX)return alert('Libreria Excel non caricata.');let w=XLSX.utils.book_new();XLSX.utils.book_append_sheet(w,XLSX.utils.json_to_sheet(tx.map(t=>({Data:it(t.date),Tipologia:KINDS[t.kind],Descrizione:t.desc,Importo:t.amount,Categoria:t.cat,Sottocategoria:t.sub,'Fissa/variabile':t.fix,Ricorrenza:t.rec,Pagamento:t.pay,Note:t.note}))),'Movimenti');XLSX.writeFile(w,'finanze.'+type)}
$('#mese').value=today().slice(0,7);$('#mese').onchange=()=>{filter='';render()};
$('#qb').onclick=()=>{if($('#quick').value){edit(parse($('#quick').value));$('#quick').value=''}};
$('#quick').onkeydown=e=>{if(e.key=='Enter')$('#qb').click()};
let o=indexedDB.open('finanze',1);o.onupgradeneeded=()=>{o.result.createObjectStore('tx',{keyPath:'id',autoIncrement:true});o.result.createObjectStore('s')};
o.onsuccess=()=>{db=o.result;load();navigator.storage?.persist?.()};
