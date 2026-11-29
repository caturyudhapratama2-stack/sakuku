/* SakuKu — aplikasi pencatatan keuangan (PWA)
 * Data hanya disimpan di perangkat (IndexedDB). Jika PIN aktif, seluruh data
 * dienkripsi AES-GCM 256-bit dengan kunci turunan PIN (PBKDF2-SHA256).
 * Tidak ada server, tidak ada pelacak, tidak memuat skrip dari luar.
 */
(function () {
'use strict';

/* ================= Ikon (SVG sprite) ================= */
var P={home:"M3 11l9-8 9 8M5 10v10h14V10M10 20v-6h4v6",list:"M8 6h13M8 12h13M8 18h13M3.5 6h.01M3.5 12h.01M3.5 18h.01",plus:"M12 5v14M5 12h14",pie:"M12 3v9h9A9 9 0 1 1 12 3zM15 3.5A9 9 0 0 1 20.5 9H15z",sliders:"M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M14 4v4M8 10v4M16 16v4",eye:"M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6",eyeoff:"M3 3l18 18M10.6 6.1A10 10 0 0 1 12 6c6 0 10 6 10 6a17 17 0 0 1-3 3.5M6.6 6.6C3.9 8.4 2 12 2 12s4 7 10 7a10 10 0 0 0 4.4-1M9.9 9.9a3 3 0 0 0 4.2 4.2",search:"M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14M21 21l-5-5",x:"M6 6l12 12M18 6L6 18",bksp:"M9 5h11v14H9l-6-7zM12 9l5 6M17 9l-5 6",lock:"M5 11h14v10H5zM8 11V7a4 4 0 0 1 8 0v4",shield:"M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6zM9 12l2 2 4-4",left:"M15 6l-6 6 6 6",right:"M9 6l6 6-6 6",food:"M7 2v20M4 2v6a3 3 0 0 0 6 0V2M17 2c-2 0-3 3-3 7h3v13",car:"M5 17h14M3 17v-4l2-6h14l2 6v4zM7 17v3M17 17v3M3 12h18",fuel:"M4 22V4a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v18M3 22h12M14 9h2a2 2 0 0 1 2 2v6a2 2 0 0 0 4 0V8l-3-3M6 8h6",bill:"M5 2h14v20l-3-2-2 2-2-2-2 2-2-2-3 2zM9 7h6M9 11h6M9 15h4",salary:"M2 6h20v12H2zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6M6 12h.01M18 12h.01",bag:"M6 7h12l1 14H5zM9 7a3 3 0 0 1 6 0",heart:"M12 21s-8-5-8-11a4.5 4.5 0 0 1 8-3 4.5 4.5 0 0 1 8 3c0 6-8 11-8 11z",book:"M2 5h7a3 3 0 0 1 3 3v12a2 2 0 0 0-2-2H2zM22 5h-7a3 3 0 0 0-3 3v12a2 2 0 0 1 2-2h8z",phone:"M7 2h10v20H7zM11 18h2",gift:"M3 8h18v4H3zM5 12v9h14v-9M12 8v13M12 8c-2-4-6-4-6-1s6 1 6 1zm0 0c2-4 6-4 6-1s-6 1-6 1z",star:"M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z",cash:"M3 7h16a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H3zM3 7V6a2 2 0 0 1 2-2h11M16 13h.01",bank:"M3 10l9-6 9 6M5 10v8M9 10v8M15 10v8M19 10v8M3 21h18",trend:"M3 17l6-6 4 4 8-8M15 7h6v6",dots:"M5 12h.01M12 12h.01M19 12h.01",swap:"M7 7h13l-4-4M17 17H4l4 4",trash:"M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3",download:"M12 3v12M7 10l5 5 5-5M5 21h14",upload:"M12 21V9M7 14l5-5 5 5M5 3h14",user:"M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8M4 21a8 8 0 0 1 16 0",moon:"M21 13A9 9 0 1 1 11 3a7 7 0 0 0 10 10z",save:"M5 3h11l3 3v15H5zM8 3v5h7M8 21v-7h8v7",tag:"M3 12V3h9l9 9-9 9zM7.5 7.5h.01",target:"M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8M12 12h.01",coffee:"M4 8h13v6a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5zM17 9h1a3 3 0 0 1 0 6h-1M8 2v3M12 2v3",install:"M12 3v10M8 9l4 4 4-4M5 15v4h14v-4",timer:"M12 21a8 8 0 1 0 0-16 8 8 0 0 0 0 16M12 9v4l2 2M10 2h4",camera:"M3 8h4l2-3h6l2 3h4v12H3zM12 17a4 4 0 1 0 0-8 4 4 0 0 0 0 8",image:"M3 4h18v16H3zM8.5 10a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3M21 15l-5-5L5 20",receipt:"M5 2h14v20l-3-2-2 2-2-2-2 2-2-2-3 2zM9 7h6M9 11h6M9 15h3",scan:"M4 8V4h4M16 4h4v4M20 16v4h-4M8 20H4v-4M7 12h10"};
document.getElementById('defs').innerHTML=Object.keys(P).map(function(k){return '<symbol id="i-'+k+'" viewBox="0 0 24 24"><path d="'+P[k]+'"/></symbol>'}).join('');
function ic(n,s){return '<svg class="i" aria-hidden="true"'+(s?' style="width:'+s+'px;height:'+s+'px"':'')+'><use href="#i-'+n+'"/></svg>'}

/* ================= Konstanta & util ================= */
var CAT_ICONS=['food','coffee','car','fuel','bill','bag','heart','book','home','phone','gift','star','salary','trend','cash','tag','target','dots'];
var W_ICONS=['cash','bank','phone','salary','target','trend'];
var COLORS=['#059669','#10B981','#0EA5E9','#1E3A8A','#6366F1','#A855F7','#EC4899','#EF4444','#F97316','#F59E0B','#84CC16','#64748B'];
var BLN=['Jan','Feb','Mar','Apr','Mei','Jun','Jul','Agu','Sep','Okt','Nov','Des'];
var BULAN=['Januari','Februari','Maret','April','Mei','Juni','Juli','Agustus','September','Oktober','November','Desember'];
var HARI=['Minggu','Senin','Selasa','Rabu','Kamis','Jumat','Sabtu'];
var ESC={'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'};
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return ESC[c]})}
function safeColor(c){return /^#[0-9a-fA-F]{6}$/.test(c)?c:'#64748B'}
function safeIcon(n){return P[n]?n:'dots'}
function fmt(n){return 'Rp '+Math.round(Math.abs(n)).toLocaleString('id-ID')}
function sfmt(n){var a=Math.abs(n);if(a>=1e9)return (a/1e9).toLocaleString('id-ID',{maximumFractionDigits:1})+'M';if(a>=1e6)return (a/1e6).toLocaleString('id-ID',{maximumFractionDigits:1})+'jt';if(a>=1e3)return Math.round(a/1e3)+'rb';return String(Math.round(a))}
function pad(n){return (n<10?'0':'')+n}
function ymd(d){return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())}
function ym(d){return d.getFullYear()+'-'+pad(d.getMonth()+1)}
function txD(t){return new Date(t.date*1000)}
function ymLabel(k){var p=k.split('-');return BULAN[+p[1]-1]+' '+p[0]}
function parseYmd(s){var p=String(s).split('-');return new Date(+p[0],+p[1]-1,+p[2],12,0,0)}
function find(arr,f){for(var i=0;i<arr.length;i++)if(f(arr[i]))return arr[i];return null}
function $(id){return document.getElementById(id)}
var isIOS=/iPad|iPhone|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
function isStandalone(){return (window.matchMedia&&matchMedia('(display-mode: standalone)').matches)||navigator.standalone===true}

/* ================= Data awal ================= */
function defaults(){var id=1;
 function w(name,icon,color){return {id:id++,name:name,initial_balance:0,icon:icon,color:color}}
 function c(name,type,icon,color){return {id:id++,name:name,type:type,icon:icon,color:color}}
 return {wallets:[w('Tunai','cash','#059669'),w('Rekening Bank','bank','#1E3A8A'),w('E-Wallet','phone','#0EA5E9')],
  categories:[c('Makanan','EXPENSE','food','#F97316'),c('Transportasi','EXPENSE','car','#0EA5E9'),c('Bensin','EXPENSE','fuel','#64748B'),c('Tagihan','EXPENSE','bill','#A855F7'),c('Belanja','EXPENSE','bag','#EC4899'),c('Kesehatan','EXPENSE','heart','#EF4444'),c('Pendidikan','EXPENSE','book','#6366F1'),c('Hiburan','EXPENSE','star','#F59E0B'),c('Lainnya','EXPENSE','dots','#64748B'),c('Gaji','INCOME','salary','#10B981'),c('Usaha','INCOME','trend','#059669'),c('Hadiah','INCOME','gift','#EC4899'),c('Lainnya','INCOME','dots','#84CC16')],
  budgets:[],tx:[],settings:{name:'',theme:'system',hide:false,autolock:60,installHidden:false,lastWallet:null},seq:id};
}
/* Validasi & bersihkan data dari penyimpanan/cadangan agar tidak bisa menyisipkan kode */
function sanitize(o){
 if(!o||!Array.isArray(o.tx)||!Array.isArray(o.wallets)||!Array.isArray(o.categories))throw new Error('format');
 var d=defaults(),num=function(v){v=+v;return isFinite(v)?v:0},str=function(v,n){return String(v==null?'':v).slice(0,n||80)},type=function(v,a){return a.indexOf(v)>=0?v:a[0]};
 var out={wallets:o.wallets.map(function(w){return {id:num(w.id),name:str(w.name,30),initial_balance:num(w.initial_balance),icon:safeIcon(w.icon),color:safeColor(w.color)}}),
  categories:o.categories.map(function(c){return {id:num(c.id),name:str(c.name,24),type:type(c.type,['EXPENSE','INCOME']),icon:safeIcon(c.icon),color:safeColor(c.color)}}),
  budgets:(Array.isArray(o.budgets)?o.budgets:[]).map(function(b){return {id:num(b.id),category_id:num(b.category_id),limit_amount:num(b.limit_amount),month_year:/^\d{4}-\d{2}$/.test(b.month_year)?b.month_year:ym(new Date())}}),
  tx:o.tx.map(function(t){return {id:num(t.id),wallet_id:num(t.wallet_id),to_wallet_id:t.to_wallet_id==null?null:num(t.to_wallet_id),category_id:t.category_id==null?null:num(t.category_id),amount:Math.abs(num(t.amount)),type:type(t.type,['EXPENSE','INCOME','TRANSFER']),note:str(t.note,80),date:Math.floor(num(t.date)),rcpt:!!t.rcpt}}),
  settings:d.settings,seq:1};
 var s=o.settings||{};out.settings.name=str(s.name,24);out.settings.theme=type(s.theme,['system','light','dark']);out.settings.hide=!!s.hide;
 out.settings.autolock=[0,60,300,-1].indexOf(+s.autolock)>=0?+s.autolock:60;out.settings.installHidden=!!s.installHidden;out.settings.lastWallet=s.lastWallet==null?null:num(s.lastWallet);
 var mx=0;[out.wallets,out.categories,out.budgets,out.tx].forEach(function(a){a.forEach(function(x){if(x.id>mx)mx=x.id})});
 out.seq=Math.max(num(o.seq),mx+1);if(!out.wallets.length)out.wallets=d.wallets;
 return out;
}

/* ================= Penyimpanan (IndexedDB + cadangan localStorage) ================= */
var idbP=null;
function idb(){if(idbP)return idbP;idbP=new Promise(function(res){try{var r=indexedDB.open('sakuku',1);r.onupgradeneeded=function(){r.result.createObjectStore('kv')};r.onsuccess=function(){res(r.result)};r.onerror=function(){res(null)}}catch(e){res(null)}});return idbP}
function kvGet(k){return idb().then(function(db){if(!db)return lsGet(k);return new Promise(function(res){try{var q=db.transaction('kv','readonly').objectStore('kv').get(k);q.onsuccess=function(){res(q.result===undefined?lsGet(k):q.result)};q.onerror=function(){res(lsGet(k))}}catch(e){res(lsGet(k))}})})}
function kvSet(k,v){return idb().then(function(db){if(!db)return lsSet(k,v);return new Promise(function(res,rej){try{var tx=db.transaction('kv','readwrite');tx.objectStore('kv').put(v,k);tx.oncomplete=function(){try{localStorage.removeItem('sakuku:'+k)}catch(e){}res()};tx.onerror=function(){lsSet(k,v);res()}}catch(e){lsSet(k,v);res()}})})}
function kvDel(k){try{localStorage.removeItem('sakuku:'+k)}catch(e){}return idb().then(function(db){if(!db)return;return new Promise(function(res){try{var tx=db.transaction('kv','readwrite');tx.objectStore('kv').delete(k);tx.oncomplete=res;tx.onerror=res}catch(e){res()}})})}
function kvKeys(prefix){return idb().then(function(db){var ls=[];try{for(var i=0;i<localStorage.length;i++){var k=localStorage.key(i);if(k.indexOf('sakuku:'+prefix)===0)ls.push(k.slice(7))}}catch(e){}
 if(!db)return ls;return new Promise(function(res){try{var q=db.transaction('kv','readonly').objectStore('kv').getAllKeys();q.onsuccess=function(){res(ls.concat(q.result.filter(function(k){return String(k).indexOf(prefix)===0})))};q.onerror=function(){res(ls)}}catch(e){res(ls)}})})}
function lsGet(k){try{var v=localStorage.getItem('sakuku:'+k);return v?JSON.parse(v):null}catch(e){return null}}
function lsSet(k,v){try{localStorage.setItem('sakuku:'+k,JSON.stringify(v))}catch(e){toast('Penyimpanan perangkat penuh!')}}

/* ================= Kriptografi ================= */
var ITER=210000,hasCrypto=!!(window.crypto&&crypto.subtle&&window.TextEncoder);
function b64(buf){var s='',b=new Uint8Array(buf);for(var i=0;i<b.length;i++)s+=String.fromCharCode(b[i]);return btoa(s)}
function unb64(s){var b=atob(s),u=new Uint8Array(b.length);for(var i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return u}
function rand(n){var u=new Uint8Array(n);crypto.getRandomValues(u);return u}
function deriveKey(pin,salt,iter){return crypto.subtle.importKey('raw',new TextEncoder().encode(pin),'PBKDF2',false,['deriveKey']).then(function(m){
 return crypto.subtle.deriveKey({name:'PBKDF2',salt:salt,iterations:iter||ITER,hash:'SHA-256'},m,{name:'AES-GCM',length:256},false,['encrypt','decrypt'])})}
function encrypt(obj,key,salt,pinLen){var iv=rand(12);return crypto.subtle.encrypt({name:'AES-GCM',iv:iv},key,new TextEncoder().encode(JSON.stringify(obj))).then(function(ct){
 return {app:'sakuku',v:1,enc:true,alg:'AES-GCM-256/PBKDF2-SHA256',iter:ITER,salt:b64(salt),iv:b64(iv),ct:b64(ct),pinLen:pinLen}})}
function decrypt(rec,key){return crypto.subtle.decrypt({name:'AES-GCM',iv:unb64(rec.iv)},key,unb64(rec.ct)).then(function(pt){return JSON.parse(new TextDecoder().decode(pt))})}

/* ================= Status aplikasi ================= */
var S=null;            // data aktif (null saat terkunci)
var KEY=null,SALT=null,PINLEN=0; // kunci enkripsi di memori (tidak bisa diekspor)
var LASTREC=null;      // rekaman tersimpan terakhir
var V={view:'home',hide:false,am:ym(new Date()),period:'d',q:'',ft:'',fw:'',fc:'',from:'',to:''};
var h0=location.hash.slice(1);if(['home','tx','stat','set'].indexOf(h0)>=0)V.view=h0;
function nid(){return S.seq++}

var saveT=null,saving=Promise.resolve(),persistAsked=false;
function touch(){if(!S)return;clearTimeout(saveT);saveT=setTimeout(persist,250)}
function persist(){clearTimeout(saveT);saveT=null;if(!S)return saving;var snap=JSON.parse(JSON.stringify(S));
 saving=saving.then(function(){return KEY?encrypt(snap,KEY,SALT,PINLEN):{app:'sakuku',v:1,enc:false,data:snap}}).then(function(rec){LASTREC=rec;return kvSet('state',rec)})
  .catch(function(){toast('Gagal menyimpan data')});
 if(!persistAsked&&navigator.storage&&navigator.storage.persist){persistAsked=true;navigator.storage.persist().catch(function(){})}
 return saving}

/* ================= Perhitungan ================= */
function W(id){return find(S.wallets,function(w){return w.id===id})}
function C(id){return find(S.categories,function(c){return c.id===id})}
function bal(w){var b=+w.initial_balance||0;S.tx.forEach(function(t){if(t.type==='INCOME'&&t.wallet_id===w.id)b+=t.amount;else if(t.type==='EXPENSE'&&t.wallet_id===w.id)b-=t.amount;else if(t.type==='TRANSFER'){if(t.wallet_id===w.id)b-=t.amount;if(t.to_wallet_id===w.id)b+=t.amount}});return b}
function total(){return S.wallets.reduce(function(a,w){return a+bal(w)},0)}
function sums(list){var i=0,e=0;list.forEach(function(t){if(t.type==='INCOME')i+=t.amount;else if(t.type==='EXPENSE')e+=t.amount});return {i:i,e:e}}
function inMonth(k){return S.tx.filter(function(t){return ym(txD(t))===k})}
function sorted(list){return list.slice().sort(function(a,b){return b.date-a.date||b.id-a.id})}
function money(n){return V.hide?'Rp ••••••':fmt(n)}
function sgn(n){return n<0?'−':''}

/* ================= Tampilan ================= */
function txRow(t){var c=C(t.category_id),w=W(t.wallet_id),to=W(t.to_wallet_id),tr=t.type==='TRANSFER';
 var title=tr?'Transfer':(c?c.name:'Tanpa kategori');var sub=[t.note,tr?((w?w.name:'?')+' → '+(to?to.name:'?')):(w?w.name:'')].filter(Boolean).join(' · ');
 var col=tr?'#64748B':(c?c.color:'#64748B'),icn=tr?'swap':(c?c.icon:'dots'),sign=t.type==='INCOME'?'+':t.type==='EXPENSE'?'−':'';
 return '<button class="row" data-a="edit" data-id="'+t.id+'"><span class="badge" style="background:'+safeColor(col)+'">'+ic(safeIcon(icn))+'</span><span class="t"><b>'+esc(title)+(t.rcpt?' <span class="rc" title="Ada foto struk">'+ic('receipt',14)+'</span>':'')+'</b><small>'+esc(sub)+'</small></span><span class="amt '+(tr?'trf':t.type==='INCOME'?'inc':'exp')+'">'+sign+fmt(t.amount)+'</span></button>'}
function budgetRows(k){var ex=inMonth(k).filter(function(t){return t.type==='EXPENSE'});
 return S.budgets.filter(function(b){return b.month_year===k}).map(function(b){var c=C(b.category_id);
  var sp=ex.filter(function(t){return t.category_id===b.category_id}).reduce(function(a,t){return a+t.amount},0);var p=b.limit_amount?sp/b.limit_amount:0;
  var col=p>1?'var(--exp)':p>=0.8?'var(--warn)':'var(--inc)';var st=p>1?'Lewat '+fmt(sp-b.limit_amount):'Sisa '+fmt(b.limit_amount-sp);
  return {p:p,html:'<button class="bud" data-a="budget" data-id="'+b.id+'"><div class="bh"><span><span class="dot" style="background:'+safeColor(c?c.color:'')+'"></span><b style="font-weight:600">'+esc(c?c.name:'Kategori dihapus')+'</b></span><span class="num mute">'+Math.round(p*100)+'%</span></div><div class="meter"><i style="width:'+Math.min(100,p*100)+'%;background:'+col+'"></i></div><div class="bh" style="margin-top:6px"><span class="num mute">'+fmt(sp)+' / '+fmt(b.limit_amount)+'</span><span class="num" style="color:'+col+';font-weight:600;font-size:13px">'+st+'</span></div></button>'}})}

function vHome(){var now=new Date(),k=ym(now),m=sums(inMonth(k)),rec=sorted(S.tx).slice(0,5),name=S.settings.name||'Pengguna';
 var warn=budgetRows(k).filter(function(b){return b.p>=0.8}).length;
 var showInstall=!isStandalone()&&!S.settings.installHidden&&(deferredPrompt||isIOS);
 return '<div class="cover"><div class="top"><span style="font-weight:600">Halo, '+esc(name)+'!</span><button class="eye" data-a="hide" aria-label="'+(V.hide?'Tampilkan':'Sembunyikan')+' saldo">'+ic(V.hide?'eyeoff':'eye')+'</button></div>'+
 '<div class="lbl">Total Saldo</div><div class="big num">'+(total()<0&&!V.hide?'−':'')+money(total())+'</div>'+
 '<div class="io"><div><small><span class="dot" style="background:var(--inc)"></span>Pemasukan '+BLN[now.getMonth()]+'</small><b class="num">'+money(m.i)+'</b></div><div><small><span class="dot" style="background:var(--exp)"></span>Pengeluaran '+BLN[now.getMonth()]+'</small><b class="num">'+money(m.e)+'</b></div></div></div>'+
 (showInstall?'<div class="secure">'+ic('install')+'<span style="flex:1"><b>Pasang SakuKu di layar utama</b><br>Buka seperti aplikasi biasa, tetap jalan tanpa internet.<br><button class="btn" style="min-height:40px;margin-top:8px" data-a="install">Pasang</button> <button style="min-height:40px;margin-left:10px;color:var(--mute)" data-a="hideinstall">Nanti</button></span></div>':'')+
 '<button class="quick" data-a="quickscan">'+ic('camera')+'<span><b>Scan struk / bill</b><small>Foto struk, nominal & kategori terisi otomatis</small></span>'+ic('right',18)+'</button>'+(warn?'<button class="alert" data-a="nav" data-v="stat">'+ic('target')+'<span>'+warn+' anggaran bulan ini mendekati atau melewati batas.</span></button>':'')+
 '<h2>Dompet Saya<button data-a="wallet">+ Dompet</button></h2><div class="chips">'+S.wallets.map(function(w){return '<button class="wchip" data-a="wallet" data-id="'+w.id+'"><span class="badge" style="background:'+safeColor(w.color)+'">'+ic(safeIcon(w.icon))+'</span><span><small>'+esc(w.name)+'</small><b class="num">'+(V.hide?'••••':sgn(bal(w))+sfmt(bal(w)))+'</b></span></button>'}).join('')+'</div>'+
 '<h2>Transaksi Terakhir'+(S.tx.length?'<button data-a="nav" data-v="tx">Lihat semua</button>':'')+'</h2>'+
 (rec.length?'<div class="list">'+rec.map(txRow).join('')+'</div>':'<div class="list empty">'+ic('cash')+'<p>Belum ada transaksi. Ketuk tombol <b>+</b> untuk mencatat yang pertama.</p><button class="btn ghost" data-a="sample">Coba dengan data contoh</button></div>')}

function filtered(){var q=V.q.trim().toLowerCase();return sorted(S.tx).filter(function(t){
 if(V.ft&&t.type!==V.ft)return false;if(V.fw&&t.wallet_id!==+V.fw&&t.to_wallet_id!==+V.fw)return false;if(V.fc&&t.category_id!==+V.fc)return false;
 var d=ymd(txD(t));if(V.from&&d<V.from)return false;if(V.to&&d>V.to)return false;
 if(q){var c=C(t.category_id),w=W(t.wallet_id);if([t.note,c&&c.name,w&&w.name,String(t.amount)].join(' ').toLowerCase().indexOf(q)<0)return false}return true})}
function opt(v,l,cur){return '<option value="'+esc(v)+'"'+(String(cur)===String(v)?' selected':'')+'>'+esc(l)+'</option>'}
function vTx(){var list=filtered(),s=sums(list),groups={},order=[];
 list.forEach(function(t){var d=ymd(txD(t));if(!groups[d]){groups[d]=[];order.push(d)}groups[d].push(t)});
 var any=V.q||V.ft||V.fw||V.fc||V.from||V.to;
 return '<h1>Riwayat</h1><label class="search">'+ic('search')+'<input id="q" type="search" placeholder="Cari catatan, kategori, dompet" value="'+esc(V.q)+'" autocomplete="off"></label>'+
 '<div class="filt"><select class="inp" id="ft" aria-label="Tipe">'+opt('','Semua tipe',V.ft)+opt('EXPENSE','Pengeluaran',V.ft)+opt('INCOME','Pemasukan',V.ft)+opt('TRANSFER','Transfer',V.ft)+'</select>'+
 '<select class="inp" id="fw" aria-label="Dompet">'+opt('','Semua dompet',V.fw)+S.wallets.map(function(w){return opt(w.id,w.name,V.fw)}).join('')+'</select>'+
 '<select class="inp" id="fc" aria-label="Kategori">'+opt('','Semua kategori',V.fc)+S.categories.map(function(c){return opt(c.id,c.name+(c.type==='INCOME'?' (+)':''),V.fc)}).join('')+'</select></div>'+
 '<div class="grid2"><label class="field"><span>Dari tanggal</span><input class="inp" type="date" id="from" value="'+esc(V.from)+'"></label><label class="field"><span>Sampai</span><input class="inp" type="date" id="to" value="'+esc(V.to)+'"></label></div>'+
 (any?'<button style="min-height:40px;color:var(--pt);font-weight:600;font-size:14px" data-a="clearf">Reset filter</button>':'')+
 '<div class="sum3"><div><small>Masuk</small><b class="num inc">'+fmt(s.i)+'</b></div><div><small>Keluar</small><b class="num exp">'+fmt(s.e)+'</b></div><div><small>Selisih</small><b class="num">'+sgn(s.i-s.e)+fmt(s.i-s.e)+'</b></div></div>'+
 (list.length?order.map(function(d){var dt=parseYmd(d),g=sums(groups[d]),net=g.i-g.e;return '<div class="day"><span>'+HARI[dt.getDay()]+', '+dt.getDate()+' '+BLN[dt.getMonth()]+' '+dt.getFullYear()+'</span><span class="num">'+(net<0?'−':net>0?'+':'')+fmt(net)+'</span></div><div class="list">'+groups[d].map(txRow).join('')+'</div>'}).join('')
 :'<div class="list empty" style="margin-top:14px">'+ic('search')+'<p>Tidak ada transaksi yang cocok.</p></div>')}

function vStat(){var k=V.am,all=inMonth(k),m=sums(all),by={};all.forEach(function(t){if(t.type==='EXPENSE')by[t.category_id]=(by[t.category_id]||0)+t.amount});
 var tot=m.e,parts=Object.keys(by).map(function(id){return {c:C(+id),v:by[id]}}).sort(function(a,b){return b.v-a.v}),acc=0;
 var rings=parts.map(function(p){var pct=tot?p.v/tot*100:0,len=Math.max(0,pct-0.6);var s='<circle r="15.9155" cx="21" cy="21" fill="none" stroke="'+safeColor(p.c?p.c.color:'')+'" stroke-width="6" stroke-dasharray="'+len+' '+(100-len)+'" stroke-dashoffset="'+(-acc)+'"/>';acc+=pct;return s}).join('');
 var now=new Date(),bk=[],i;
 if(V.period==='d'){for(i=6;i>=0;i--){(function(i){var d=new Date(now);d.setDate(d.getDate()-i);var key=ymd(d);bk.push({l:i===0?'Hari ini':HARI[d.getDay()].slice(0,3),f:function(t){return ymd(txD(t))===key}})})(i)}}
 else if(V.period==='w'){var st=new Date(now);st.setHours(0,0,0,0);st.setDate(st.getDate()-((st.getDay()+6)%7));for(i=7;i>=0;i--){(function(i){var a=new Date(st);a.setDate(a.getDate()-7*i);var b=new Date(a);b.setDate(b.getDate()+7);bk.push({l:a.getDate()+'/'+(a.getMonth()+1),f:function(t){var d=txD(t);return d>=a&&d<b}})})(i)}}
 else{for(i=5;i>=0;i--){(function(i){var d=new Date(now.getFullYear(),now.getMonth()-i,1),key=ym(d);bk.push({l:BLN[d.getMonth()],f:function(t){return ym(txD(t))===key}})})(i)}}
 var data=bk.map(function(b){var s=sums(S.tx.filter(b.f));return {l:b.l,i:s.i,e:s.e}});var mx=1;data.forEach(function(d){mx=Math.max(mx,d.i,d.e)});
 var pt=data.reduce(function(a,d){return {i:a.i+d.i,e:a.e+d.e}},{i:0,e:0}),br=budgetRows(k);
 return '<h1>Anggaran & Analisis</h1><div class="mnav"><button class="ib" data-a="mon" data-d="-1" aria-label="Bulan sebelumnya">'+ic('left')+'</button><b>'+ymLabel(k)+'</b><button class="ib" data-a="mon" data-d="1" aria-label="Bulan berikutnya">'+ic('right')+'</button></div>'+
 '<div class="sum3" style="margin-top:0"><div><small>Pemasukan</small><b class="num inc">'+sfmt(m.i)+'</b></div><div><small>Pengeluaran</small><b class="num exp">'+sfmt(m.e)+'</b></div><div><small>Sisa</small><b class="num">'+sgn(m.i-m.e)+sfmt(m.i-m.e)+'</b></div></div>'+
 '<h2>Pengeluaran per kategori</h2><div class="card">'+(parts.length?'<div class="donut"><div class="ring"><svg viewBox="0 0 42 42"><circle r="15.9155" cx="21" cy="21" fill="none" stroke="var(--field)" stroke-width="6"/>'+rings+'</svg><div class="mid"><div><small class="mute" style="font-size:11px">Total</small><b class="num" style="display:block;font-size:15px">'+sfmt(tot)+'</b></div></div></div>'+
 '<div class="leg">'+parts.slice(0,7).map(function(p){return '<div><span class="dot" style="background:'+safeColor(p.c?p.c.color:'')+'"></span><span>'+esc(p.c?p.c.name:'Lainnya')+'</span><b class="num">'+Math.round(p.v/tot*100)+'%</b></div>'}).join('')+'</div></div>':'<div class="empty" style="padding:16px">Belum ada pengeluaran di bulan ini.</div>')+'</div>'+
 '<h2>Batas anggaran<button data-a="budget">+ Anggaran</button></h2>'+(br.length?'<div class="list">'+br.map(function(b){return b.html}).join('')+'</div>':'<div class="list empty" style="padding:18px">'+ic('target')+'<p>Belum ada anggaran untuk '+ymLabel(k)+'.</p>'+(S.budgets.length?'<button class="btn ghost" data-a="copybud">Salin dari bulan sebelumnya</button>':'<button class="btn ghost" data-a="budget">Buat anggaran</button>')+'</div>')+
 '<p class="note"><span class="dot" style="background:var(--inc)"></span>Aman (&lt;80%) &nbsp; <span class="dot" style="background:var(--warn)"></span>Mendekati &nbsp; <span class="dot" style="background:var(--exp)"></span>Melebihi</p>'+
 '<h2>Arus kas</h2><div class="seg">'+[['d','Harian'],['w','Mingguan'],['m','Bulanan']].map(function(x){return '<button class="'+(V.period===x[0]?'on':'')+'" data-a="period" data-v="'+x[0]+'">'+x[1]+'</button>'}).join('')+'</div>'+
 '<div class="card" style="margin-top:10px"><div class="bars">'+data.map(function(d){return '<div class="c"><div class="p"><i style="height:'+(d.i/mx*100)+'%;background:var(--inc)"></i><i style="height:'+(d.e/mx*100)+'%;background:var(--exp)"></i></div><small>'+d.l+'</small></div>'}).join('')+'</div>'+
 '<div class="bh" style="margin-top:10px;flex-wrap:wrap"><span><span class="dot" style="background:var(--inc)"></span>Masuk <b class="num">'+fmt(pt.i)+'</b></span><span><span class="dot" style="background:var(--exp)"></span>Keluar <b class="num">'+fmt(pt.e)+'</b></span></div></div>'}

var AUTOLOCK={0:'Langsung saat aplikasi ditutup',60:'Setelah 1 menit',300:'Setelah 5 menit','-1':'Tidak pernah'};
function vSet(){var pin=!!KEY,th={system:'Ikuti sistem',light:'Terang',dark:'Gelap'}[S.settings.theme]||'Ikuti sistem';
 function r(a,icn,t,s){return '<button class="row" data-a="'+a+'"><span class="badge" style="background:var(--pri2);color:var(--pt)">'+ic(icn)+'</span><span class="t"><b>'+t+'</b><small>'+s+'</small></span><span class="go">'+ic('right',18)+'</span></button>'}
 var inst=isStandalone()?'Sudah terpasang di perangkat ini':(isIOS?'Lewat menu Bagikan → Tambah ke Layar Utama':'Pasang seperti aplikasi biasa');
 return '<h1>Pengaturan</h1><div class="list">'+r('name','user','Nama',esc(S.settings.name||'Belum diisi'))+r('install','install','Pasang di layar utama',inst)+'</div>'+
 '<h2>Dompet<button data-a="wallet">+ Tambah</button></h2><div class="list">'+S.wallets.map(function(w){return '<button class="row" data-a="wallet" data-id="'+w.id+'"><span class="badge" style="background:'+safeColor(w.color)+'">'+ic(safeIcon(w.icon))+'</span><span class="t"><b>'+esc(w.name)+'</b><small>Saldo awal '+fmt(w.initial_balance)+'</small></span><span class="amt num">'+sgn(bal(w))+fmt(bal(w))+'</span></button>'}).join('')+'</div>'+
 '<h2>Kategori<button data-a="cat">+ Tambah</button></h2>'+['EXPENSE','INCOME'].map(function(ty){return '<p class="mute" style="margin:10px 4px 6px;font-weight:600">'+(ty==='EXPENSE'?'Pengeluaran':'Pemasukan')+'</p><div class="card" style="padding:8px"><div class="cats">'+S.categories.filter(function(c){return c.type===ty}).map(function(c){return '<button class="cat" data-a="cat" data-id="'+c.id+'"><span class="badge" style="background:'+safeColor(c.color)+'">'+ic(safeIcon(c.icon))+'</span>'+esc(c.name)+'</button>'}).join('')+'</div></div>'}).join('')+
 '<h2>Scan struk</h2><div class="list">'+r('ocrprep','scan','Pembaca struk',(window.SakuScan&&SakuScan.ready())?'Siap dipakai offline':'Unduh sekali (±12 MB) agar bisa scan tanpa internet')+'</div>'+
 '<h2>Keamanan & tampilan</h2><div class="list">'+r('pin','lock','Kunci PIN',pin?'Aktif · data terenkripsi':'Nonaktif · data belum terenkripsi')+(pin?r('autolock','timer','Kunci otomatis',AUTOLOCK[S.settings.autolock]):'')+(pin?r('locknow','shield','Kunci sekarang','Tutup akses sampai PIN dimasukkan'):'')+r('theme','moon','Tema',th)+'</div>'+
 '<div class="secure">'+ic('shield')+'<span>'+(pin?'Data Anda <b>terenkripsi AES-256</b> dengan PIN dan hanya tersimpan di perangkat ini. Tidak ada data yang dikirim ke internet.':'Data hanya tersimpan di perangkat ini dan tidak dikirim ke internet. <b>Aktifkan PIN</b> agar data juga terenkripsi.')+'</span></div>'+
 '<h2>Data & cadangan</h2><div class="list">'+r('csv','download','Ekspor CSV / Excel','Semua transaksi, bisa dibuka di Excel')+r('backup','save','Cadangkan data',(pin?'File .json terenkripsi dengan PIN':'File .json — simpan ke HP / Google Drive')+' · foto struk tidak ikut')+r('restore','upload','Pulihkan dari cadangan','Ganti data dengan file cadangan')+r('reset','trash','Hapus semua data','Mulai dari awal')+'</div>'+
 '<p class="note">SakuKu 1.2 · '+S.tx.length+' transaksi tercatat'+(storageOk?' · penyimpanan permanen aktif':'')+'</p>'}

function render(){if(!S)return;$('app').innerHTML=({home:vHome,tx:vTx,stat:vStat,set:vSet}[V.view]||vHome)();
 Array.prototype.forEach.call(document.querySelectorAll('nav.bar [data-v]'),function(b){b.classList.toggle('on',b.getAttribute('data-v')===V.view)})}

/* ================= Lembar (bottom sheet), konfirmasi, toast ================= */
var scrim=$('scrim'),sheet=$('sheet');
function openSheet(title,html,bind){sheet.innerHTML='<div class="grab"></div><div class="hd"><b>'+title+'</b><button class="ib" data-a="close" aria-label="Tutup">'+ic('x')+'</button></div>'+html;scrim.classList.add('on');if(bind)bind(sheet)}
function closeSheet(){scrim.classList.remove('on');sheet.innerHTML='';F=null;E=null}
scrim.addEventListener('click',function(e){if(e.target===scrim)closeSheet()});
function ask(msg,yes,label){openSheet('Konfirmasi','<p>'+msg+'</p><div class="grid2" style="margin-top:16px"><button class="btn ghost" data-a="close">Batal</button><button class="btn red" id="yes">'+(label||'Hapus')+'</button></div>',function(s){s.querySelector('#yes').onclick=function(){closeSheet();yes()}})}
var tt;function toast(m){var t=$('toast');t.textContent=m;t.classList.add('on');clearTimeout(tt);tt=setTimeout(function(){t.classList.remove('on')},2800)}

/* ================= Kalkulator nominal ================= */
function calc(s){var t=String(s).replace(/[-+*/]$/,'').match(/\d+(?:\.\d+)?|[-+*/()]/g)||[],i=0;
 function pk(){return t[i]}function nx(){return t[i++]}
 function E_(){var x=T();while(pk()==='+'||pk()==='-'){var o=nx(),y=T();x=o==='+'?x+y:x-y}return x}
 function T(){var x=Fa();while(pk()==='*'||pk()==='/'){var o=nx(),y=Fa();x=o==='*'?x*y:(y?x/y:NaN)}return x}
 function Fa(){var v=nx();if(v==='-')return -Fa();if(v==='('){var x=E_();if(nx()!==')')return NaN;return x}var n=parseFloat(v);return isNaN(n)?NaN:n}
 if(!t.length)return 0;var r=E_();return i<t.length?NaN:r}
function prettyExpr(s){return s.replace(/\d+(\.\d+)?/g,function(m){return (+m).toLocaleString('id-ID',{maximumFractionDigits:2})}).replace(/\*/g,' × ').replace(/\//g,' ÷ ').replace(/\+/g,' + ').replace(/(\d)-/g,'$1 − ')}

/* ================= Form transaksi (3 langkah) ================= */
var F=null;
function txSheet(t){if(!S.wallets.length)return toast('Tambahkan dompet dulu di Pengaturan.');
 var lw=S.settings.lastWallet;
 F=t?{id:t.id,type:t.type,expr:String(t.amount),cat:t.category_id,w:t.wallet_id,to:t.to_wallet_id,date:ymd(txD(t)),note:t.note||'',step:2,orig:t}
  :{id:null,type:'EXPENSE',expr:'',cat:null,w:W(lw)?lw:S.wallets[0].id,to:null,date:ymd(new Date()),note:'',step:1};
 drawTx()}
function drawTx(){var f=F,val=calc(f.expr),isOp=/[-+*/]/.test(f.expr.replace(/^-/,''));
 var seg='<div class="seg">'+[['EXPENSE','Pengeluaran','e'],['INCOME','Pemasukan','n'],['TRANSFER','Transfer','']].map(function(x){return '<button class="'+(f.type===x[0]?'on '+x[2]:'')+'" data-a="ttype" data-v="'+x[0]+'">'+x[1]+'</button>'}).join('')+'</div>';
 var disp='<button class="display" data-a="step1" aria-label="Ubah nominal"><div class="ex num">'+(f.expr&&isOp?esc(prettyExpr(f.expr)):'&nbsp;')+'</div><div class="rs num '+(f.type==='INCOME'?'inc':f.type==='EXPENSE'?'exp':'')+'">'+(isNaN(val)?'—':fmt(val))+'</div></button>';
 var body;
 if(f.step===1){var K=['7','8','9','÷','4','5','6','×','1','2','3','−','000','0','⌫','+'];
  body=(f.id?'':'<div class="scanbar"><button class="btn ghost" data-a="scan" data-src="cam">'+ic('camera')+'Scan struk</button><button class="btn ghost" data-a="scan" data-src="gal" aria-label="Pilih foto struk dari galeri">'+ic('image')+'Galeri</button></div>')+disp+'<div class="keys">'+K.map(function(k){return '<button data-a="key" data-k="'+k+'" class="'+('÷×−+'.indexOf(k)>=0?'op':'')+'" aria-label="'+(k==='⌫'?'Hapus':k)+'">'+(k==='⌫'?ic('bksp'):k)+'</button>'}).join('')+'</div>'+
  '<div class="grid2" style="margin-top:10px"><button class="btn ghost" data-a="key" data-k="C">Bersihkan</button><button class="btn" data-a="next"'+(val>0?'':' disabled')+'>Lanjut</button></div>'}
 else{var tr=f.type==='TRANSFER',cats=S.categories.filter(function(c){return c.type===f.type});
  var wp=function(sel,a){return '<div class="wpick">'+S.wallets.map(function(w){return '<button class="'+(sel===w.id?'on':'')+'" data-a="'+a+'" data-id="'+w.id+'"><span class="dot" style="background:'+safeColor(w.color)+'"></span>'+esc(w.name)+'</button>'}).join('')+'</div>'};
  var scanPanel='';
  if(f.scan){var sc=f.scan;scanPanel='<div class="scanres"><img src="'+sc.thumb+'" alt="Foto struk" data-a="viewrcpt"><div><b>'+(sc.total?'Struk terbaca':'Total tidak ditemukan')+'</b><small>'+esc(sc.merchant||'Toko tidak terbaca')+(sc.date?' · '+ymd(sc.date):'')+'</small>'+
   (sc.candidates.length?'<small style="margin-top:6px">Bukan totalnya? Pilih nominal lain:</small><div class="amts">'+sc.candidates.map(function(v){return '<button data-a="pickamt" data-v="'+v+'" class="num">'+sfmt(v)+'</button>'}).join('')+'</div>':'')+
   '<small style="margin-top:4px">Ketuk nominal besar di atas untuk mengubah manual.</small></div></div>'+
   (sc.text?'<details class="ocrtext"><summary>Lihat teks yang terbaca</summary><p class="note">Ketuk baris yang berisi total untuk memakai nominalnya.</p>'+sc.text.split('\n').filter(function(l){return l.trim()}).map(function(l){var a=window.SakuScan?SakuScan.amounts(l):[];return a.length?'<button data-a="pickamt" data-v="'+Math.max.apply(null,a)+'">'+esc(l)+'</button>':'<div>'+esc(l)+'</div>'}).join('')+'</details>':'')+
   '<div class="grid2" style="margin:4px -5px 8px"><button class="btn ghost" data-a="scan" data-src="cam">'+ic('camera')+'Foto ulang</button><button class="btn ghost" data-a="scan" data-src="gal">'+ic('image')+'Galeri</button></div>'}
  else if(f.orig&&f.orig.rcpt)scanPanel='<button class="btn ghost wide" style="margin-bottom:6px" data-a="viewrcpt">'+ic('receipt')+'Lihat foto struk</button>';
  body=disp+scanPanel+(tr?'<label class="field"><span>Dari dompet</span></label>'+wp(f.w,'pw')+'<label class="field"><span>Ke dompet</span></label>'+wp(f.to,'pto')
  :'<label class="field"><span>Kategori</span></label><div class="cats">'+cats.map(function(c){return '<button class="cat '+(f.cat===c.id?'on':'')+'" data-a="pcat" data-id="'+c.id+'"><span class="badge" style="background:'+safeColor(c.color)+'">'+ic(safeIcon(c.icon))+'</span>'+esc(c.name)+'</button>'}).join('')+'</div><label class="field"><span>Dompet</span></label>'+wp(f.w,'pw'))+
  '<div class="grid2"><label class="field"><span>Tanggal</span><input class="inp" type="date" id="fdate" value="'+esc(f.date)+'"></label><label class="field"><span>Catatan (opsional)</span><input class="inp" id="fnote" maxlength="80" placeholder="mis. Makan siang" value="'+esc(f.note)+'"></label></div>'+
  '<button class="btn wide" style="margin-top:16px" data-a="savetx">'+(f.id?'Simpan perubahan':'Simpan')+'</button>'+(f.id?'<button class="btn red wide" style="margin-top:8px" data-a="deltx">'+ic('trash',18)+'Hapus transaksi</button>':'')}
 openSheet(f.id?'Ubah transaksi':'Catat transaksi',seg+body,function(s){var d=s.querySelector('#fdate'),n=s.querySelector('#fnote');if(d)d.oninput=function(){F.date=d.value};if(n)n.oninput=function(){F.note=n.value}})}
function keyIn(k){var f=F,e=f.expr;if(k==='C')e='';else if(k==='⌫')e=e.slice(0,-1);else{var op={'÷':'/','×':'*','−':'-','+':'+'}[k];
 if(op){if(!e)return;if(/[-+*/]$/.test(e))e=e.slice(0,-1);e+=op}else{if(e.length>24)return;if(k==='000'&&(!e||/[-+*/]$/.test(e)))return;e+=k;e=e.replace(/(^|[-+*/])0+(\d)/g,'$1$2')}}
 f.expr=e;drawTx()}
function saveTx(){var f=F,amt=Math.round(calc(f.expr)*100)/100;if(!(amt>0)||amt>1e13)return toast('Nominal tidak valid');
 if(f.type==='TRANSFER'){if(!f.to||f.to===f.w)return toast('Pilih dompet tujuan yang berbeda')}else if(!f.cat)return toast('Pilih kategori dulu');
 if(!/^\d{4}-\d{2}-\d{2}$/.test(f.date))return toast('Tanggal tidak valid');
 var d=f.date===ymd(new Date())?new Date():parseYmd(f.date);
 var rec={id:f.id||nid(),wallet_id:f.w,to_wallet_id:f.type==='TRANSFER'?f.to:null,category_id:f.type==='TRANSFER'?null:f.cat,amount:amt,type:f.type,note:f.note.trim().slice(0,80),date:Math.floor(d.getTime()/1000),rcpt:!!(f.scan&&f.scan.thumb)||!!(f.orig&&f.orig.rcpt)};
 if(f.orig&&ymd(txD(f.orig))===f.date)rec.date=f.orig.date;
 if(f.id){for(var i=0;i<S.tx.length;i++)if(S.tx[i].id===f.id){S.tx[i]=rec;break}}else S.tx.push(rec);
 S.settings.lastWallet=f.w;var was=!!f.id,img=f.scan&&f.scan.thumb;touch();if(img)saveReceipt(rec.id,img);closeSheet();render();toast(was?'Transaksi diperbarui':(img?'Transaksi dari struk tersimpan':'Transaksi tersimpan'))}

/* ================= Form dompet / kategori / anggaran ================= */
function swatches(cur){return '<div class="sw">'+COLORS.map(function(c){return '<button class="'+(c===cur?'on':'')+'" style="background:'+c+'" data-a="pcol" data-c="'+c+'" aria-label="Warna '+c+'"></button>'}).join('')+'</div>'}
function iconPick(list,cur,col){return '<div class="icp">'+list.map(function(n){return '<button class="'+(n===cur?'on':'')+'" data-a="picon" data-n="'+n+'" style="color:'+safeColor(col)+'" aria-label="Ikon '+n+'">'+ic(n)+'</button>'}).join('')+'</div>'}
var E=null;
function walletForm(id){var w=W(id);E=w?{kind:'w',id:w.id,name:w.name,initial_balance:w.initial_balance,icon:w.icon,color:w.color}:{kind:'w',id:null,name:'',initial_balance:0,icon:'cash',color:'#059669'};drawW()}
function drawW(){var e=E;openSheet(e.id?'Ubah dompet':'Dompet baru','<label class="field"><span>Nama dompet</span><input class="inp" id="en" maxlength="30" placeholder="mis. BCA, GoPay, Dana" value="'+esc(e.name)+'"></label>'+
 '<label class="field"><span>Saldo awal (Rp)</span><input class="inp num" id="eb" inputmode="numeric" placeholder="0" value="'+(e.initial_balance||'')+'"></label>'+
 '<label class="field"><span>Ikon</span></label>'+iconPick(W_ICONS,e.icon,e.color)+'<label class="field"><span>Warna</span></label>'+swatches(e.color)+
 '<button class="btn wide" style="margin-top:18px" data-a="saveE">Simpan</button>'+(e.id?'<button class="btn red wide" style="margin-top:8px" data-a="delE">Hapus dompet</button>':''),bindE)}
function catForm(id){var c=C(id);E=c?{kind:'c',id:c.id,name:c.name,type:c.type,icon:c.icon,color:c.color}:{kind:'c',id:null,name:'',type:'EXPENSE',icon:'food',color:'#F97316'};drawC()}
function drawC(){var e=E;openSheet(e.id?'Ubah kategori':'Kategori baru','<div class="seg">'+[['EXPENSE','Pengeluaran','e'],['INCOME','Pemasukan','n']].map(function(x){return '<button class="'+(e.type===x[0]?'on '+x[2]:'')+'" data-a="ctype" data-v="'+x[0]+'">'+x[1]+'</button>'}).join('')+'</div>'+
 '<label class="field"><span>Nama kategori</span><input class="inp" id="en" maxlength="24" placeholder="mis. Kopi, Kos, Parkir" value="'+esc(e.name)+'"></label>'+
 '<label class="field"><span>Ikon</span></label>'+iconPick(CAT_ICONS,e.icon,e.color)+'<label class="field"><span>Warna</span></label>'+swatches(e.color)+
 '<button class="btn wide" style="margin-top:18px" data-a="saveE">Simpan</button>'+(e.id?'<button class="btn red wide" style="margin-top:8px" data-a="delE">Hapus kategori</button>':''),bindE)}
function bindE(s){var n=s.querySelector('#en'),b=s.querySelector('#eb');if(n)n.oninput=function(){E.name=n.value};if(b)b.oninput=function(){b.value=b.value.replace(/[^\d]/g,'').slice(0,13);E.initial_balance=+b.value||0}}
function saveE(){var e=E;if(!e.name.trim())return toast('Nama tidak boleh kosong');var arr=e.kind==='w'?S.wallets:S.categories;
 var rec=e.kind==='w'?{id:e.id,name:e.name.trim(),initial_balance:e.initial_balance,icon:e.icon,color:e.color}:{id:e.id,name:e.name.trim(),type:e.type,icon:e.icon,color:e.color};
 if(rec.id){for(var i=0;i<arr.length;i++)if(arr[i].id===rec.id)arr[i]=rec}else{rec.id=nid();arr.push(rec)}touch();closeSheet();render();toast('Tersimpan')}
function delE(){var e=E;var used=e.kind==='w'?S.tx.some(function(t){return t.wallet_id===e.id||t.to_wallet_id===e.id}):S.tx.some(function(t){return t.category_id===e.id});
 if(used)return toast('Masih dipakai transaksi — ubah atau hapus transaksinya dulu');if(e.kind==='w'&&S.wallets.length<=1)return toast('Minimal harus ada satu dompet');
 ask('Hapus '+(e.kind==='w'?'dompet':'kategori')+' <b>'+esc(e.name)+'</b>?',function(){if(e.kind==='w')S.wallets=S.wallets.filter(function(w){return w.id!==e.id});else{S.categories=S.categories.filter(function(c){return c.id!==e.id});S.budgets=S.budgets.filter(function(b){return b.category_id!==e.id})}touch();render();toast('Dihapus')})}
function budgetForm(id){var b=find(S.budgets,function(x){return x.id===id}),ex=S.categories.filter(function(c){return c.type==='EXPENSE'});if(!ex.length)return toast('Buat kategori pengeluaran dulu');
 var cur=b||{id:null,category_id:ex[0].id,limit_amount:'',month_year:V.am};
 openSheet(b?'Ubah anggaran':'Anggaran baru','<label class="field"><span>Kategori pengeluaran</span><select class="inp" id="bc">'+ex.map(function(c){return opt(c.id,c.name,cur.category_id)}).join('')+'</select></label>'+
 '<label class="field"><span>Batas per bulan (Rp)</span><input class="inp num" id="bl" inputmode="numeric" placeholder="mis. 1500000" value="'+(cur.limit_amount||'')+'"></label>'+
 '<label class="field"><span>Bulan (TTTT-BB)</span><input class="inp" type="month" id="bm" value="'+esc(cur.month_year)+'" placeholder="2026-11"></label>'+
 '<button class="btn wide" style="margin-top:18px" id="bs">Simpan</button>'+(b?'<button class="btn red wide" style="margin-top:8px" id="bd">Hapus anggaran</button>':''),function(s){
 var bl=s.querySelector('#bl');bl.oninput=function(){bl.value=bl.value.replace(/[^\d]/g,'').slice(0,13)};
 s.querySelector('#bs').onclick=function(){var mv=s.querySelector('#bm').value;var rec={id:cur.id,category_id:+s.querySelector('#bc').value,limit_amount:+bl.value||0,month_year:/^\d{4}-\d{2}$/.test(mv)?mv:V.am};
  if(!(rec.limit_amount>0))return toast('Isi batas anggaran');
  var dup=find(S.budgets,function(x){return x.category_id===rec.category_id&&x.month_year===rec.month_year&&x.id!==rec.id});
  if(dup){dup.limit_amount=rec.limit_amount;if(rec.id)S.budgets=S.budgets.filter(function(x){return x.id!==rec.id})}
  else if(rec.id){for(var i=0;i<S.budgets.length;i++)if(S.budgets[i].id===rec.id)S.budgets[i]=rec}else{rec.id=nid();S.budgets.push(rec)}
  V.am=rec.month_year;touch();closeSheet();render();toast('Anggaran tersimpan')};
 var bd=s.querySelector('#bd');if(bd)bd.onclick=function(){S.budgets=S.budgets.filter(function(x){return x.id!==cur.id});touch();closeSheet();render();toast('Anggaran dihapus')}})}
function copyBud(){var prev=S.budgets.map(function(b){return b.month_year}).filter(function(m){return m<V.am}).sort().pop();if(!prev)return toast('Tidak ada anggaran bulan sebelumnya');
 S.budgets.filter(function(b){return b.month_year===prev}).forEach(function(b){S.budgets.push({id:nid(),category_id:b.category_id,limit_amount:b.limit_amount,month_year:V.am})});touch();render();toast('Disalin dari '+ymLabel(prev))}

/* ================= Foto struk (disimpan terpisah, terenkripsi bila PIN aktif) ================= */
function saveReceipt(id,img){var p=KEY?encrypt({img:img},KEY,SALT,PINLEN):Promise.resolve({enc:false,img:img});return p.then(function(r){return kvSet('rcpt:'+id,r)}).catch(function(){})}
function loadReceipt(id,key){return kvGet('rcpt:'+id).then(function(r){if(!r)return null;if(!r.enc)return r.img;var k=key||KEY;if(!k)return null;return decrypt(r,k).then(function(o){return o.img})})}
function reencryptReceipts(oldKey){return kvKeys('rcpt:').then(function(keys){return keys.reduce(function(chain,k){return chain.then(function(){return kvGet(k).then(function(r){if(!r)return;
 var get=r.enc?(oldKey?decrypt(r,oldKey).then(function(o){return o.img}):Promise.resolve(null)):Promise.resolve(r.img);
 return get.then(function(img){if(img)return saveReceipt(k.slice(5),img)})}).catch(function(){})})},Promise.resolve())})}
function wipeReceipts(){return kvKeys('rcpt:').then(function(keys){return Promise.all(keys.map(kvDel))})}
function viewReceipt(){var f=F;if(!f)return;var show=function(img){if(!F)return;openSheet('Foto struk',img?'<img class="rcview" src="'+img+'" alt="Foto struk">':'<p class="mute">Foto struk tidak ditemukan.</p>','');
  var b=document.createElement('button');b.className='btn ghost wide';b.style.marginTop='10px';b.textContent='Kembali';b.onclick=drawTx;sheet.appendChild(b)};
 if(f.scan&&f.scan.thumb)return show(f.scan.thumb);loadReceipt(f.orig.id).then(function(img){show(img&&/^data:image\/jpeg;base64,/.test(img)?img:null)}).catch(function(){show(null)})}
function onScanFile(file){if(!file||!F)return;if(!window.SakuScan)return toast('Fitur scan belum termuat');if(!/^image\//.test(file.type||'image/'))return toast('Pilih file foto');
 openSheet('Scan struk','<div class="scanprog">'+ic('scan',40)+'<p id="spMsg">Memproses foto…</p><div class="meter"><i id="spBar" style="width:5%;background:var(--pri)"></i></div><p class="note">Struk dibaca langsung di HP Anda — foto tidak dikirim ke internet.</p></div>');
 var cur=F;
 SakuScan.read(file,function(msg,p){var m=$('spMsg'),b=$('spBar');if(m)m.textContent=msg;if(b)b.style.width=Math.max(5,Math.round((p||0)*100))+'%'}).then(function(r){
  if(F!==cur)return;
  F.scan=r;F.type='EXPENSE';F.to=null;if(r.total)F.expr=String(r.total);
  var c=r.category?find(S.categories,function(x){return x.type==='EXPENSE'&&x.name.toLowerCase()===r.category.toLowerCase()}):null;F.cat=c?c.id:null;
  if(r.date)F.date=ymd(r.date);if(r.merchant&&!F.note)F.note=r.merchant;F.step=2;drawTx();
  toast(r.total?'Periksa hasilnya, lalu Simpan':'Total tidak terbaca — ketuk nominal untuk mengisi')
 }).catch(function(){if(F!==cur)return;drawTx();toast('Gagal membaca struk. Coba foto lebih terang dan lurus.')})}
['camIn','galIn'].forEach(function(id){var el=$(id);if(el)el.onchange=function(){var f=el.files[0];el.value='';onScanFile(f)}});
function prepOcr(){if(!window.SakuScan)return;openSheet('Pembaca struk','<div class="scanprog">'+ic('scan',40)+'<p id="spMsg">Mengunduh pembaca struk…</p><div class="meter"><i id="spBar" style="width:5%;background:var(--pri)"></i></div><p class="note">Sekali saja (±12 MB). Setelah itu scan struk bisa dipakai tanpa internet.</p></div>');
 SakuScan.prefetch(function(m){var b=$('spBar');if(b&&m.progress)b.style.width=Math.max(5,Math.round(m.progress*100))+'%'}).then(function(){closeSheet();render();toast('Pembaca struk siap dipakai offline')}).catch(function(){closeSheet();toast('Gagal mengunduh. Periksa koneksi internet.')})}

/* ================= Layar PIN (buka kunci / verifikasi) ================= */
var lockEl=$('lock'),PADS=null,pinBuf='',busy=false;
function guard(){try{return JSON.parse(localStorage.getItem('sakuku:guard'))||{n:0,until:0}}catch(e){return {n:0,until:0}}}
function setGuard(g){try{localStorage.setItem('sakuku:guard',JSON.stringify(g))}catch(e){}}
/* opts: {title, len, verify(pin)->Promise<bool>, onOk, cancel:bool, forgot:bool} */
function pinPad(opts){PADS=opts;pinBuf='';busy=false;$('lockTitle').textContent=opts.title;$('lockMsg').textContent='';$('forgot').hidden=!opts.forgot;
 var keys=['1','2','3','4','5','6','7','8','9',opts.cancel?'batal':'','0','⌫'];
 $('lockkeys').innerHTML=keys.map(function(k){if(!k)return '<span></span>';if(k==='batal')return '<button data-a="lk" data-k="batal" style="font-size:14px;border-radius:14px">Batal</button>';return '<button data-a="lk" data-k="'+k+'" aria-label="'+(k==='⌫'?'Hapus':k)+'">'+(k==='⌫'?ic('bksp'):k)+'</button>'}).join('');
 lockEl.classList.add('on');drawPd();tickGuard()}
function drawPd(){var n=Math.max(PADS?PADS.len||4:4,pinBuf.length),h='';for(var i=0;i<n;i++)h+='<i class="'+(i<pinBuf.length?'f':'')+'"></i>';$('pd').innerHTML=h}
var gT=null;function tickGuard(){clearTimeout(gT);var g=guard(),left=Math.ceil((g.until-Date.now())/1000);var dis=left>0;
 Array.prototype.forEach.call($('lockkeys').querySelectorAll('button'),function(b){if(b.getAttribute('data-k')!=='batal')b.disabled=dis});
 if(dis){$('lockMsg').textContent='Terlalu banyak percobaan. Coba lagi dalam '+left+' detik.';gT=setTimeout(tickGuard,1000)}else if(/Terlalu/.test($('lockMsg').textContent))$('lockMsg').textContent=''}
function lockKey(k){if(!PADS||busy)return;if(k==='batal'){lockEl.classList.remove('on');var c=PADS.onCancel;PADS=null;if(c)c();return}
 if(guard().until>Date.now())return;if(k==='⌫')pinBuf=pinBuf.slice(0,-1);else if(pinBuf.length<6)pinBuf+=k;drawPd();
 var need=PADS.len||6;if(pinBuf.length<need)return;
 busy=true;$('lockMsg').textContent='Memeriksa…';var pin=pinBuf,o=PADS;
 o.verify(pin).then(function(ok){busy=false;
  if(ok){setGuard({n:0,until:0});$('lockMsg').textContent='';lockEl.classList.remove('on');PADS=null;pinBuf='';if(o.onOk)o.onOk(pin);return}
  var g=guard();g.n++;if(g.n>=5)g.until=Date.now()+Math.min(900,30*Math.pow(2,g.n-5))*1000;setGuard(g);
  var pd=$('pd');pd.classList.remove('shake');void pd.offsetWidth;pd.classList.add('shake');pinBuf='';drawPd();
  $('lockMsg').textContent='PIN salah'+(g.n<5?' ('+(5-g.n)+' kesempatan sebelum dijeda)':'');tickGuard()})}
$('forgot').onclick=function(){openSheet('Lupa PIN','<p>Karena data dienkripsi dengan PIN, data <b>tidak bisa dibuka tanpa PIN</b>. Satu-satunya cara adalah menghapus semua data di perangkat ini dan mulai dari awal (atau pulihkan dari file cadangan yang Anda ingat PIN-nya).</p><button class="btn red wide" style="margin-top:12px" id="wipe">Hapus semua data & mulai baru</button><button class="btn ghost wide" style="margin-top:8px" data-a="close">Batal</button>',function(s){
 s.querySelector('#wipe').onclick=function(){closeSheet();kvDel('state').then(wipeReceipts).then(function(){setGuard({n:0,until:0});KEY=null;SALT=null;S=defaults();persist();lockEl.classList.remove('on');PADS=null;applyTheme();render();toast('Data dihapus. Selamat mulai baru!')})}})};

function unlockWith(rec){return function(pin){return deriveKey(pin,unb64(rec.salt),rec.iter).then(function(k){return decrypt(rec,k).then(function(data){
 S=sanitize(data);KEY=k;SALT=unb64(rec.salt);PINLEN=rec.pinLen||pin.length;LASTREC=rec;return true})}).catch(function(){return false})}}
function showUnlock(rec){$('app').innerHTML='';pinPad({title:'Masukkan PIN SakuKu',len:rec.pinLen,verify:unlockWith(rec),forgot:true,onOk:function(){V.hide=!!S.settings.hide;applyTheme();render()}})}
function lockNow(){if(!KEY)return;persist().then(function(){var rec=LASTREC;S=null;KEY=null;closeSheet();showUnlock(rec)})}
/* Verifikasi PIN saat ini (untuk ganti/matikan PIN) */
function verifyCurrent(next){var rec=LASTREC;if(!rec||!rec.enc)return next();
 pinPad({title:'Masukkan PIN saat ini',len:PINLEN,cancel:true,verify:function(pin){return deriveKey(pin,unb64(rec.salt),rec.iter).then(function(k){return decrypt(rec,k).then(function(){return true})}).catch(function(){return false})},onOk:next})}

function pinSheet(){if(!hasCrypto)return toast('Browser ini tidak mendukung enkripsi. Buka lewat HTTPS dengan Chrome/Safari terbaru.');
 var on=!!KEY;
 if(on)return verifyCurrent(function(){openSheet('Kunci PIN','<button class="btn ghost wide" id="chg">Ganti PIN</button><button class="btn red wide" style="margin-top:8px" id="off">Matikan PIN</button><p class="note">Mematikan PIN akan menyimpan data tanpa enkripsi.</p>',function(s){
  s.querySelector('#chg').onclick=function(){newPinSheet()};
  s.querySelector('#off').onclick=function(){var old=KEY;KEY=null;SALT=null;PINLEN=0;persist().then(function(){return reencryptReceipts(old)});closeSheet();render();toast('PIN dimatikan')}})});
 newPinSheet()}
function newPinSheet(){openSheet('Atur PIN','<p class="mute">PIN 4–6 angka. Data akan dienkripsi dengan PIN ini. <b>Jangan lupa PIN Anda</b> — data tidak bisa dibuka tanpanya.</p>'+
 '<label class="field"><span>PIN baru</span><input class="inp num" id="p1" type="password" inputmode="numeric" pattern="[0-9]*" maxlength="6" autocomplete="new-password"></label>'+
 '<label class="field"><span>Ulangi PIN</span><input class="inp num" id="p2" type="password" inputmode="numeric" pattern="[0-9]*" maxlength="6" autocomplete="new-password"></label>'+
 '<button class="btn wide" style="margin-top:16px" id="ps">Simpan PIN</button><p class="note">Kunci sidik jari belum didukung oleh aplikasi web; SakuKu memakai PIN.</p>',function(s){
 var p1=s.querySelector('#p1'),p2=s.querySelector('#p2');[p1,p2].forEach(function(p){p.oninput=function(){p.value=p.value.replace(/\D/g,'')}});p1.focus();
 s.querySelector('#ps').onclick=function(){var v=p1.value;if(!/^\d{4,6}$/.test(v))return toast('PIN harus 4–6 angka');if(/^(\d)\1+$/.test(v)||'0123456789'.indexOf(v)>=0||'9876543210'.indexOf(v)>=0)return toast('PIN terlalu mudah ditebak');if(v!==p2.value)return toast('PIN tidak sama');
  var btn=this;btn.disabled=true;btn.textContent='Mengenkripsi…';var salt=rand(16);
  var old=KEY;deriveKey(v,salt).then(function(k){KEY=k;SALT=salt;PINLEN=v.length;return persist()}).then(function(){return reencryptReceipts(old)}).then(function(){closeSheet();render();toast('PIN aktif — data terenkripsi')}).catch(function(){btn.disabled=false;btn.textContent='Simpan PIN';toast('Gagal mengaktifkan PIN')})}})}

/* Kunci otomatis saat aplikasi ditinggalkan */
var hiddenAt=0;
document.addEventListener('visibilitychange',function(){if(document.hidden){hiddenAt=Date.now();if(S)persist();if(KEY&&S&&S.settings.autolock===0)lockNow()}
 else if(KEY&&S){var al=S.settings.autolock;if(al>=0&&Date.now()-hiddenAt>=al*1000)lockNow()}});
window.addEventListener('pagehide',function(){if(S)persist()});

/* ================= Berkas: ekspor, cadangan, pulihkan ================= */
function saveFile(name,text,mime){
 if(window.claude&&typeof claude.use==='function'){claude.use('downloads').then(function(dl){if(!dl)return saveFile2(name,text,mime);return dl.save({filename:name,data:text}).then(function(){toast('File disimpan: '+name)})}).catch(function(){});return}
 saveFile2(name,text,mime)}
function saveFile2(name,text,mime){var blob=new Blob([text],{type:mime});
 if(isIOS&&navigator.canShare&&window.File){try{var file=new File([blob],name,{type:mime});if(navigator.canShare({files:[file]})){navigator.share({files:[file],title:name}).catch(function(){});return}}catch(e){}}
 var url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;a.rel='noopener';document.body.appendChild(a);a.click();
 setTimeout(function(){document.body.removeChild(a);URL.revokeObjectURL(url)},1500);toast('File disimpan: '+name)}
function cell(v){var s=String(v==null?'':v);if(/^[=+\-@\t\r]/.test(s))s="'"+s;return /[;"\n\r]/.test(s)?'"'+s.replace(/"/g,'""')+'"':s}
function csv(){var tl={INCOME:'Pemasukan',EXPENSE:'Pengeluaran',TRANSFER:'Transfer'};
 var rows=[['Tanggal','Jam','Tipe','Dompet','Ke Dompet','Kategori','Nominal','Catatan']].concat(sorted(S.tx).reverse().map(function(t){var d=txD(t),w=W(t.wallet_id),to=W(t.to_wallet_id),c=C(t.category_id);
  return [ymd(d),pad(d.getHours())+':'+pad(d.getMinutes()),tl[t.type],w?w.name:'',to?to.name:'',c?c.name:'',String(t.amount),t.note]}));
 return '﻿'+rows.map(function(r,i){return r.map(function(v,j){return (j===6&&i>0)?v:cell(v)}).join(';')}).join('\r\n')}
function backup(){var go=function(){persist().then(function(){saveFile('sakuku-backup-'+ymd(new Date())+'.json',JSON.stringify(LASTREC),'application/json')})};
 if(KEY)return go();
 openSheet('Cadangkan data','<p>PIN belum aktif, jadi file cadangan <b>tidak terenkripsi</b> dan bisa dibaca siapa pun yang memegang file tersebut.</p><button class="btn wide" style="margin-top:12px" id="bk">Tetap cadangkan</button><button class="btn ghost wide" style="margin-top:8px" id="sp">Aktifkan PIN dulu</button>',function(s){
 s.querySelector('#bk').onclick=function(){closeSheet();go()};s.querySelector('#sp').onclick=function(){closeSheet();pinSheet()}})}
var fileIn=$('file');
fileIn.onchange=function(){var f=fileIn.files[0];fileIn.value='';if(!f)return;if(f.size>20*1024*1024)return toast('File terlalu besar');var r=new FileReader();
 r.onload=function(){var o;try{o=JSON.parse(r.result)}catch(e){return toast('File cadangan tidak valid')}
  var apply=function(data){var clean;try{clean=sanitize(data)}catch(e){return toast('Isi file cadangan tidak dikenali')}
   ask('Ganti semua data dengan cadangan ini ('+clean.tx.length+' transaksi)? Data saat ini akan tertimpa.',function(){var th=S.settings;clean.tx.forEach(function(t){t.rcpt=false});wipeReceipts();S=clean;S.settings.autolock=th.autolock;persist();V.hide=!!S.settings.hide;applyTheme();render();toast('Data dipulihkan')},'Pulihkan')};
  if(o&&o.enc){if(!hasCrypto)return toast('Browser ini tidak mendukung enkripsi');var got=null;
   pinPad({title:'PIN file cadangan',len:o.pinLen,cancel:true,verify:function(pin){return deriveKey(pin,unb64(o.salt),o.iter).then(function(k){return decrypt(o,k)}).then(function(d){got=d;return true}).catch(function(){return false})},onOk:function(){apply(got)}})}
  else if(o&&o.app==='sakuku'&&o.data)apply(o.data);else apply(o)};
 r.readAsText(f)};

/* ================= Data contoh ================= */
function sample(){var now=new Date(),y=now.getFullYear(),m=now.getMonth();
 function cid(n,ty){var c=find(S.categories,function(c){return c.name===n&&c.type===ty})||find(S.categories,function(c){return c.type===ty});return c?c.id:null}
 var w1=S.wallets[0].id,w2=(S.wallets[1]||S.wallets[0]).id,w3=(S.wallets[2]||S.wallets[0]).id;
 function add(mo,day,type,cat,amt,w,note,to){var d=new Date(y,m+mo,day,12,0);if(d>now)return;S.tx.push({id:nid(),wallet_id:w,to_wallet_id:to||null,category_id:type==='TRANSFER'?null:cid(cat,type),amount:amt,type:type,note:note,date:Math.floor(d.getTime()/1000)})}
 [-1,0].forEach(function(mo){add(mo,1,'INCOME','Gaji',5000000,w2,'Gaji bulanan');add(mo,2,'TRANSFER',null,1000000,w2,'Isi saldo',w3);add(mo,2,'TRANSFER',null,500000,w2,'Tarik tunai',w1);add(mo,3,'EXPENSE','Tagihan',350000,w3,'Listrik & internet');add(mo,5,'EXPENSE','Belanja',275000,w2,'Belanja bulanan');
  for(var d=1;d<=28;d+=3){add(mo,d,'EXPENSE','Makanan',[25000,32000,18000,45000][d%4],w1,['Makan siang','Nasi padang','Sarapan','Makan malam'][d%4]);add(mo,d+1,'EXPENSE','Bensin',30000,w1,'Bensin Pertalite')}
  add(mo,9,'EXPENSE','Transportasi',48000,w3,'Ojek online');add(mo,14,'INCOME','Usaha',850000,w3,'Penjualan');add(mo,20,'EXPENSE','Hiburan',120000,w3,'Nonton');add(mo,24,'EXPENSE','Kesehatan',65000,w1,'Apotek')});
 S.wallets.forEach(function(w,i){if(!w.initial_balance)w.initial_balance=[750000,2000000,100000][i]||0});
 var k=ym(now);[['Makanan',600000],['Bensin',300000],['Hiburan',150000]].forEach(function(x){var c=cid(x[0],'EXPENSE');if(c&&!S.budgets.some(function(b){return b.category_id===c&&b.month_year===k}))S.budgets.push({id:nid(),category_id:c,limit_amount:x[1],month_year:k})});
 touch();render();toast('Data contoh ditambahkan — hapus kapan saja di Pengaturan')}

/* ================= Tema & instalasi ================= */
function applyTheme(){var t=S?S.settings.theme:'system';if(t==='system')document.documentElement.removeAttribute('data-app');else document.documentElement.setAttribute('data-app',t);
 var m=document.querySelector('meta[name=theme-color]');if(m)m.setAttribute('content',t==='dark'?'#0F172A':'#1E3A8A')}
function choiceSheet(title,items,cur,onPick){openSheet(title,'<div class="list">'+items.map(function(x){return '<button class="row" data-pick="'+x[0]+'"><span class="t"><b>'+x[1]+'</b></span>'+(String(cur)===String(x[0])?'<span style="color:var(--pt);font-weight:700">✓</span>':'')+'</button>'}).join('')+'</div>',function(s){
 Array.prototype.forEach.call(s.querySelectorAll('[data-pick]'),function(b){b.onclick=function(){onPick(b.getAttribute('data-pick'));closeSheet();render()}})})}
var deferredPrompt=null,storageOk=false;
window.addEventListener('beforeinstallprompt',function(e){e.preventDefault();deferredPrompt=e;if(S&&(V.view==='home'||V.view==='set'))render()});
window.addEventListener('appinstalled',function(){deferredPrompt=null;toast('SakuKu terpasang di layar utama');render()});
function install(){if(isStandalone())return toast('SakuKu sudah terpasang');
 if(deferredPrompt){deferredPrompt.prompt();deferredPrompt.userChoice.then(function(){deferredPrompt=null;render()});return}
 var steps=isIOS?'<ol style="padding-left:20px;line-height:1.8"><li>Buka halaman ini di <b>Safari</b>.</li><li>Ketuk tombol <b>Bagikan</b> (kotak dengan panah ke atas).</li><li>Pilih <b>Tambah ke Layar Utama</b>, lalu <b>Tambah</b>.</li></ol>'
  :'<ol style="padding-left:20px;line-height:1.8"><li>Buka halaman ini di <b>Chrome</b> (atau Samsung Internet / Edge).</li><li>Ketuk menu <b>⋮</b> di pojok kanan atas.</li><li>Pilih <b>Instal aplikasi</b> atau <b>Tambahkan ke layar utama</b>.</li></ol><p class="note">Jika pilihan itu tidak muncul, pastikan alamat diawali <b>https://</b>.</p>';
 openSheet('Pasang SakuKu',steps+'<button class="btn wide" style="margin-top:8px" data-a="close">Mengerti</button>')}

/* ================= Event ================= */
document.addEventListener('click',function(e){var b=e.target.closest?e.target.closest('[data-a]'):null;if(!b)return;var a=b.getAttribute('data-a'),idA=b.getAttribute('data-id'),id=idA?+idA:null;
 if(a==='lk')return lockKey(b.getAttribute('data-k'));if(a==='close')return closeSheet();if(!S)return;
 switch(a){
 case 'nav':V.view=b.getAttribute('data-v');try{history.replaceState(null,'','#'+V.view)}catch(_){}render();window.scrollTo(0,0);break;
 case 'add':txSheet();break;
 case 'edit':var t=find(S.tx,function(x){return x.id===id});if(t)txSheet(t);break;
 case 'hide':V.hide=!V.hide;S.settings.hide=V.hide;touch();render();break;
 case 'ttype':var nt=b.getAttribute('data-v');if(F.type!==nt){F.type=nt;F.cat=null;if(nt==='TRANSFER'&&!F.to){var o=find(S.wallets,function(w){return w.id!==F.w});F.to=o?o.id:null}}drawTx();break;
 case 'key':keyIn(b.getAttribute('data-k'));break;
 case 'next':if(calc(F.expr)>0){F.expr=String(Math.round(calc(F.expr)*100)/100);F.step=2;drawTx()}break;
 case 'step1':if(F.step===2){F.step=1;drawTx()}break;
 case 'pcat':F.cat=id;drawTx();break;
 case 'pw':F.w=id;if(F.to===id){var o2=find(S.wallets,function(w){return w.id!==id});F.to=o2?o2.id:null}drawTx();break;
 case 'pto':F.to=id;drawTx();break;
 case 'savetx':saveTx();break;
 case 'quickscan':txSheet();if(F)$('camIn').click();break;
 case 'scan':(b.getAttribute('data-src')==='cam'?$('camIn'):$('galIn')).click();break;
 case 'pickamt':F.expr=b.getAttribute('data-v');drawTx();break;
 case 'viewrcpt':viewReceipt();break;
 case 'ocrprep':prepOcr();break;
 case 'deltx':var orig=F.orig;ask('Hapus transaksi ini?',function(){S.tx=S.tx.filter(function(x){return x.id!==orig.id});if(orig.rcpt)kvDel('rcpt:'+orig.id);touch();render();toast('Transaksi dihapus')});break;
 case 'clearf':V.q=V.ft=V.fw=V.fc=V.from=V.to='';render();break;
 case 'mon':var p=V.am.split('-');V.am=ym(new Date(+p[0],+p[1]-1+(+b.getAttribute('data-d')),1));render();break;
 case 'period':V.period=b.getAttribute('data-v');render();break;
 case 'budget':budgetForm(id);break;case 'copybud':copyBud();break;
 case 'wallet':walletForm(id);break;case 'cat':catForm(id);break;
 case 'pcol':E.color=b.getAttribute('data-c');E.kind==='w'?drawW():drawC();break;
 case 'picon':E.icon=b.getAttribute('data-n');E.kind==='w'?drawW():drawC();break;
 case 'ctype':E.type=b.getAttribute('data-v');drawC();break;
 case 'saveE':saveE();break;case 'delE':delE();break;
 case 'name':openSheet('Nama Anda','<label class="field"><span>Dipakai untuk sapaan di Beranda</span><input class="inp" id="nm" maxlength="24" value="'+esc(S.settings.name)+'"></label><button class="btn wide" style="margin-top:16px" id="ns">Simpan</button>',function(s){var i=s.querySelector('#nm');s.querySelector('#ns').onclick=function(){S.settings.name=i.value.trim().slice(0,24);touch();closeSheet();render()}});break;
 case 'pin':pinSheet();break;
 case 'autolock':choiceSheet('Kunci otomatis',[[0,AUTOLOCK[0]],[60,AUTOLOCK[60]],[300,AUTOLOCK[300]],[-1,AUTOLOCK['-1']]],S.settings.autolock,function(v){S.settings.autolock=+v;touch()});break;
 case 'locknow':lockNow();break;
 case 'theme':choiceSheet('Tema',[['system','Ikuti sistem'],['light','Terang'],['dark','Gelap (hemat baterai AMOLED)']],S.settings.theme,function(v){S.settings.theme=v;applyTheme();touch()});break;
 case 'install':install();break;
 case 'hideinstall':S.settings.installHidden=true;touch();render();break;
 case 'csv':if(!S.tx.length)return toast('Belum ada transaksi untuk diekspor');saveFile('sakuku-transaksi-'+ymd(new Date())+'.csv',csv(),'text/csv;charset=utf-8');break;
 case 'backup':backup();break;
 case 'restore':fileIn.click();break;
 case 'sample':sample();break;
 case 'reset':ask('Hapus <b>semua</b> transaksi, dompet, kategori, dan anggaran? Tindakan ini tidak bisa dibatalkan.',function(){var keep=S.settings;wipeReceipts();S=defaults();S.settings.theme=keep.theme;S.settings.autolock=keep.autolock;S.settings.installHidden=keep.installHidden;touch();render();toast('Semua data dihapus')});break;
 }});
document.addEventListener('input',function(e){var t=e.target;if(S&&V.view==='tx'&&['q','ft','fw','fc','from','to'].indexOf(t.id)>=0){V[t.id]=t.value;var pos=t.selectionStart;render();if(t.id==='q'){var n=$('q');n.focus();try{n.setSelectionRange(pos,pos)}catch(_){}}}});
document.addEventListener('keydown',function(e){if(lockEl.classList.contains('on')&&PADS){if(/^\d$/.test(e.key))lockKey(e.key);else if(e.key==='Backspace')lockKey('⌫');else if(e.key==='Escape'&&PADS.cancel)lockKey('batal');return}
 if(e.key==='Escape'&&scrim.classList.contains('on'))return closeSheet();
 if(F&&F.step===1&&!(e.target.closest&&e.target.closest('input'))){var m={'*':'×','/':'÷','-':'−','+':'+','Backspace':'⌫'};if(/^\d$/.test(e.key))keyIn(e.key);else if(m[e.key])keyIn(m[e.key]);else if(e.key==='Enter'&&calc(F.expr)>0){F.step=2;drawTx()}}});
window.addEventListener('hashchange',function(){var h=location.hash.slice(1);if(S&&['home','tx','stat','set'].indexOf(h)>=0&&h!==V.view){V.view=h;render()}});

/* ================= Mulai ================= */
if('serviceWorker' in navigator&&(location.protocol==='https:'||location.hostname==='localhost'||location.hostname==='127.0.0.1')){
 window.addEventListener('load',function(){navigator.serviceWorker.register('sw.js').catch(function(){})})}
if(navigator.storage&&navigator.storage.persisted)navigator.storage.persisted().then(function(p){storageOk=p}).catch(function(){});
kvGet('state').then(function(rec){
 if(rec&&rec.enc){if(!hasCrypto){$('lockTitle').textContent='Buka SakuKu lewat HTTPS di Chrome/Safari terbaru untuk membuka data terenkripsi.';return}LASTREC=rec;showUnlock(rec);return}
 try{S=rec?sanitize(rec.data||rec):defaults()}catch(e){S=defaults()}
 if(!rec)persist();else LASTREC=rec;
 lockEl.classList.remove('on');V.hide=!!S.settings.hide;applyTheme();render();
}).catch(function(){S=defaults();lockEl.classList.remove('on');applyTheme();render()});
})();
