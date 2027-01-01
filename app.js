// 病患清單手機版。這份程式是公開的：不得寫入密碼或任何病人資料。
{
const VER='20270101s', API=self.WARD_API||'';
const $=i=>document.getElementById(i), esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const z=n=>String(n).padStart(2,'0');
let skew=0;const now=()=>Date.now()+skew;
const day=t=>{const d=new Date(t);return `${d.getFullYear()}-${z(d.getMonth()+1)}-${z(d.getDate())}`};
const md=s=>{const m=String(s).match(/\d+-(\d+)-(\d+)/);return m?`${+m[1]}/${+m[2]}`:s};
const when=t=>{const d=new Date(t);return `${d.getMonth()+1}/${d.getDate()} ${z(d.getHours())}:${z(d.getMinutes())}`};
const uid=()=>[...crypto.getRandomValues(new Uint8Array(6))].map(x=>z((x%36).toString(36)).slice(-1)).join('')+(Date.now()%46656).toString(36);
// 可收合的區塊：手動開過或關過的，這台裝置會記住（只記區塊名稱與開關）
let secO={};try{secO=JSON.parse(localStorage.getItem('sec')||'{}')}catch(e){}
const sec=(o,t,h,on=false)=>`<details data-o="${o}" ${(secO[o]??on)?'open':''}><summary>${t}</summary><div class="in">${h}</div></details>`;
document.addEventListener('click',e=>{const m=e.target.closest('summary'),d=m&&m.parentNode;if(!d||!d.dataset.o)return;secO[d.dataset.o]=!d.open;try{localStorage.setItem('sec',JSON.stringify(secO))}catch(x){}});
function warn(t){$('warn').innerHTML=t?`<div class="msg err">${esc(t)}</div>`:''}
// 二段式確認：第一次變成「確定…？」，4 秒內再按才執行
const IC={dev:'M6 2h8v16H6zM9 15.500h2',x:'M5 5l10 10M15 5L5 15',del:'M4 6h12M8 6V4h4v2M6 6l1 11h6l1-11M9 9v5M11 9v5',pen:'M3 17l1-4L14 3l3 3L7 16zM12 5l3 3',l:'M12 4l-6 6 6 6',r:'M8 4l6 6-6 6',u:'M4 12l6-6 6 6',d:'M4 8l6 6 6-6',menu:'M3 5h14M3 10h14M3 15h14',fil:'M3 4h14l-5.5 7v5l-3-1.5V11z',ok:'M4 10l4 4 8-9',syn:'M15.5 8A6 6 0 0 0 5 6.5M4.500 12A6 6 0 0 0 15 13.500M5 3v3.500h3.500M15 17v-3.500h-3.500',plus:'M10 4v12M4 10h12',home:'M3 10l7-6 7 6M5 9v8h10V9'};
// 圖示按鈕：畫面上只有圖，名稱留給報讀軟體和滑鼠停留時的提示
const ic=(k,t)=>`<svg viewBox="0 0 20 20" width="20" height="20" aria-hidden="true"><path d="${IC[k]}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"/></svg><span class="sr">${t}</span>`;
function twice(b,f){if(b.dataset.arm){delete b.dataset.arm;f();return}const t=b.textContent,t0=b.innerHTML;b.dataset.arm=1;b.textContent='確定'+t+'？';setTimeout(()=>{if(b.isConnected&&b.dataset.arm){delete b.dataset.arm;b.innerHTML=t0}},4000)}

// ---------- 解析貼上的文字 ----------
const cells=l=>l.trim().replace(/^\|/,'').replace(/\|$/,'').split('|').map(s=>s.trim());
const lines=s=>s.split(/<br\s*\/?>/i).map(x=>x.replace(/^\s*[-•]\s*/,'').trim()).filter(Boolean);
function parse(text){
  const L=String(text).replace(/\r/g,'').replace(/^\ufeff/,'').split('\n'), o={stamp:'',title:'',pts:[],warn:''};
  const hd=L.find(l=>/^\s*查房鵝手機版 v\d/.test(l)); let want=null;
  if(hd){const p=hd.split('|').map(s=>s.trim());o.stamp=p[1]||'';const m=(p[2]||'').match(/\d+/);want=m?+m[0]:null}
  const ended=L.some(l=>/^\s*查房鵝手機版結束/.test(l));
  const rows=[],beds=[];let cur=null,sec=null,i=0;
  const add=b=>{if(!cur)return;if(!sec){sec={t:'',b:[]};cur.s.push(sec)}sec.b.push(b)};
  while(i<L.length){const l=L[i],t=l.trim();let m;
    if(!t||t===(hd||'').trim()||/^查房鵝手機版結束/.test(t)||/^SPEC:/.test(t)||/^-{3,}$/.test(t)){i++;continue}
    if(/^```/.test(t)){const c=[];i++;while(i<L.length&&!/^\s*```/.test(L[i])&&!/^## /.test(L[i])&&!/^查房鵝手機版結束/.test(L[i]))c.push(L[i++]);if(i<L.length&&/^\s*```/.test(L[i]))i++;add({k:'pre',v:c});continue}
    if(t[0]==='|'){const T=[];while(i<L.length&&L[i].trim()[0]==='|')T.push(cells(L[i++]));
      const h=T[0],b=T.slice(1).filter(r=>!r.every(c=>/^:?-*:?$/.test(c)));
      if(!cur&&h.some(c=>/床號/.test(c)))b.forEach(r=>{const x={};h.forEach((k,j)=>x[k]=r[j]||'');rows.push(x)});
      else add({k:'tb',h,v:b});continue}
    if(m=t.match(/^###+\s+(.*)/)){sec={t:m[1],b:[]};if(cur)cur.s.push(sec);i++;continue}
    if(m=t.match(/^##\s+(.*)/)){cur={h:m[1].replace(/\s+/g,' '),s:[]};sec=null;beds.push(cur);i++;continue}
    if(m=t.match(/^#\s+(.*)/)){o.title=m[1];i++;continue}
    if(m=t.match(/^[-*]\s+(.*)/)){const v=[];while(i<L.length&&(m=L[i].trim().match(/^[-*]\s+(.*)/))){v.push(m[1]);i++}add({k:'ul',v});continue}
    add({k:'p',v:t});i++}
  const g=(r,re)=>{const k=Object.keys(r).find(k=>re.test(k));return k?r[k]:''};
  const used=new Set;
  rows.forEach(r=>{const p={bed:g(r,/床號/),name:g(r,/姓名/),chart:g(r,/病歷號/),age:g(r,/年齡/),dept:g(r,/科別/),vs:g(r,/主治/),adm:g(r,/住院/),one:g(r,/一句話/),s:[]},rk=gN(g(r,/^AI分級$/).trim().toUpperCase());if(Object.keys(r).includes('AI分級'))p.risk={v:rk,why:g(r,/^AI理由$/).trim()};
    const hit=beds.find(b=>!used.has(b)&&(b.h+' ').startsWith(p.bed+' ')&&b.h.includes(p.name))||beds.find(b=>!used.has(b)&&(b.h+' ').startsWith(p.bed+' '));
    if(hit){used.add(hit);p.s=hit.s}o.pts.push(p)});
  beds.filter(b=>!used.has(b)).forEach(b=>{const m=b.h.match(/^((?:\w{2,4} )?\S+) ?(\S*) ?(.*)$/);o.pts.push({bed:m?m[1]:b.h,name:m?m[2]:'',chart:'',age:m?m[3]:'',dept:'',vs:'',adm:'',one:'',s:b.s})});
  const dm=(o.stamp+' '+o.title).match(/(\d{4})\D(\d{1,2})\D(\d{1,2})/);o.day=dm?`${dm[1]}-${z(dm[2])}-${z(dm[3])}`:day(now());
  if(hd&&(!ended||(want!==null&&beds.length<want)))o.warn=`內容不完整：應有 ${want} 床，讀到 ${beds.length} 床。`;
  o.pts.forEach(p=>p.bed=fixBed(p.bed));return o}
// 床號寫成「6D05-1」「6D-05-1」也認得出病房，統一成「6D 05-1」；平台的病房有時寫成 06D，和 6D 是同一個病房
const wZero=w=>w.replace(/^0+(?=\d+[A-Z])/,'');
const fixBed=b=>{const x=String(b||'').normalize('NFKC').trim(),m=x.match(/^(\d{1,3}[A-Za-z]{1,2}|[A-Za-z]{2,4})[\s_-]*(\d{1,3}-\w{1,3})$/)||x.match(/^([A-Za-z0-9]{2,4})\s+(\d.*)$/);return m?wZero(m[1].toUpperCase())+' '+m[2]:x};
const bedSort=(a,b)=>String(a.bed).localeCompare(String(b.bed),'en',{numeric:true});
const ward=b=>(String(b).match(/^([A-Za-z0-9]{2,4})\s+\d/)||[])[1]||'';

// ---------- 本機資料：一律在記憶體；只有信任的裝置才另存 IndexedDB ----------
// 空間 m 主責、d 值班、s 共用。E 目前內容，Q 尚未上傳的鍵（值為修改時間）
const SP=['m','d','s'];let auth=null,mode='m',db=null;
const E={},Q={},rev={};const blank=()=>{SP.forEach(s=>{E[s]=new Map;Q[s]=new Map;rev[s]=0});LR=new Map};
let LR; // 只存本機的紀錄清單（編號→內容），在裝置上是 kv 的 R:編號，永遠不上傳
blank();const RK=()=>IDBKeyRange.bound('R:','R:\uffff'),readLR=async()=>{const k=db.transaction('kv').objectStore('kv'),[a,b]=await Promise.all([prom(k.getAllKeys(RK())),prom(k.getAll(RK()))]);return a.map((x,i)=>[x.slice(2),b[i]])};
const prom=q=>new Promise((ok,no)=>{q.onsuccess=()=>ok(q.result);q.onerror=()=>no(q.error)});
async function openDB(){try{const q=indexedDB.open('wardsync',1);q.onupgradeneeded=()=>{for(const s of ['kv','ent','q'])q.result.createObjectStore(s)};db=await prom(q);db.onversionchange=()=>{db.close();db=null}}catch(e){db=null}}
// 帳號代號就在通行證裡：管理者 64 字，其他帳號前 8 字為代號
const aid=t=>t.length===72?t.slice(0,8):'o';let own=''; // own：記憶體裡這些資料屬於哪個帳號
// 寫入前先確認這台裝置存的仍是同一個帳號。另一個分頁可能已登出或換了帳號，不可把兩個帳號的病人混在一起
const store=(s,f,claim)=>{if(!db||!auth||!auth.trust)return Promise.resolve();const me=auth;return new Promise((ok,no)=>{const t=db.transaction([...new Set([...s,'kv'])],'readwrite'),g=t.objectStore('kv').get('auth');let bad=false;
  g.onsuccess=()=>{if(!claim&&(!g.result||aid(g.result.t)!==aid(me.t)))bad=true;else f(...s.map(x=>t.objectStore(x)))};t.oncomplete=()=>{ok();if(bad&&auth===me)lock('已在另一個分頁登出或換帳號。')};t.onerror=t.onabort=()=>no(t.error)}).catch(()=>warn('沒存到，裝置可能沒有空間。'))};
// ---------- 不同步的等級（lv5 以下）：資料只在裝置上 ----------
// Q 永遠不上傳，裡面就是全部內容；升級後照一般同步整批上傳。登出時用帳號專用金鑰加密留在裝置，別的帳號打不開
const isLoc=(a=auth)=>!!(a&&a.me&&a.me.sync===false),unsent=()=>isLoc()?0:pend();
const LV={999:'系統管理員',10:'特級',5:'高級',3:'資深',2:'特殊使用者',1:'使用者'},lvN=l=>`${LV[l]||'等級'}（lv${l}）`;
const bytes=h=>new Uint8Array(h.match(/../g).map(x=>parseInt(x,16))),key=lk=>crypto.subtle.importKey('raw',bytes(lk),'AES-GCM',false,['encrypt','decrypt']);
const readDB=async()=>{const t=db.transaction(['kv','ent','q']),g=s=>{const o=t.objectStore(s);return Promise.all([prom(o.getAllKeys()),prom(o.getAll())])},[a,e,q]=await Promise.all([prom(t.objectStore('kv').get('auth')),g('ent'),g('q')]);return {a,e:e[0].map((k,i)=>[k,e[1][i]]),q:q[0].map((k,i)=>[k,q[1][i]])}};
async function seal(a){ // 以裝置上存的為準，別的分頁寫的也會包進去。會同步的等級只包本機紀錄
  const d=await readDB(),lr=await readLR(),lo=isLoc(a);if(!lo&&!lr.length)return false;if(!d.a||aid(d.a.t)!==aid(a.t))return true;const iv=crypto.getRandomValues(new Uint8Array(12)),ct=await crypto.subtle.encrypt({name:'AES-GCM',iv},await key(a.me.lk),new TextEncoder().encode(JSON.stringify({e:lo?d.e:[],q:lo?d.q:[],r:lr})));
  await new Promise((ok,no)=>{const t=db.transaction(['kv','ent','q'],'readwrite'),kv=t.objectStore('kv');kv.put({iv,ct},'v:'+aid(a.t));kv.delete('auth');kv.delete('rev');kv.delete(RK());t.objectStore('ent').clear();t.objectStore('q').clear();t.oncomplete=ok;t.onerror=t.onabort=()=>no(t.error)});return true}
const vault=id=>db?prom(db.transaction('kv').objectStore('kv').get('v:'+id)):Promise.resolve();
async function unseal(id,lk){const v=await vault(id);if(!v)return;const d=JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:v.iv},await key(lk),v.ct))),e=new Map(d.e);
  for(const [i,u] of d.q){const s=i[0],k=i.slice(2);if((Q[s].get(k)||0)>u)continue;Q[s].set(k,u);e.has(i)?E[s].set(k,e.get(i)):E[s].delete(k)}
  for(const [i,v] of d.e){const s=i[0],k=i.slice(2);if(!Q[s].has(k)&&!E[s].has(k))E[s].set(k,v)}
  for(const [k,v] of d.r||[])if(!LR.has(k))LR.set(k,v)}
// 剛變成不同步：先把雲端那一份完整存進裝置並讀回核對，再告訴伺服器可以刪
async function goLocal(){const a=auth,me=a.me,rv={};if(me.dt){let r;try{r=await call({op:'sync',t:a.t,since:{}})}catch(e){return}if(auth!==a||!r.ok||!r.me.dt)return;
    for(const s of SP){const x=r.sp[s];if(!x)continue;rv[s]=x.rev;for(const k of [...E[s].keys()])if(!(k in x.e)&&!Q[s].has(k))E[s].delete(k);for(const k in x.e)if(!Q[s].has(k)&&x.e[k]!==null)E[s].set(k,x.e[k])}}
  const at=me.dt||now();SP.forEach(s=>{rev[s]=0;for(const k of E[s].keys())if(!Q[s].has(k))Q[s].set(k,at)});refresh();
  if(!a.trust||!db){a.loc=me.dt||1;return}await store(['kv','ent','q'],(kv,e,q)=>{e.clear();q.clear();kv.put({...rev},'rev');SP.forEach(s=>{E[s].forEach((v,k)=>e.put(v,s+'|'+k));Q[s].forEach((u,k)=>q.put(u,s+'|'+k))});kv.put(a,'auth')});if(auth!==a)return;
  const d=await readDB(),m=new Map(d.e),full=d.a&&SP.every(s=>[...E[s]].every(([k,v])=>JSON.stringify(m.get(s+'|'+k))===JSON.stringify(v)));if(!full)return;
  if(me.dt)try{if(!(await call({op:'got',t:a.t,rev:rv})).ok)return}catch(e){return}
  a.loc=me.dt||1;await store(['kv'],k=>k.put(a,'auth'))}
// 伺服器替同步帳號做的定期清除，不同步的帳號由裝置自己做
function purgeLoc(){const m0=mode;for(const m of ['m','d']){mode=m;for(const p of outs())if(now()>p.out+7*864e5)kill(p.id);const old=[...Q[m]].filter(([k,u])=>!E[m].has(k)&&u<now()-60*864e5);old.forEach(([k])=>Q[m].delete(k));if(old.length)store(['q'],q=>old.forEach(([k])=>q.delete(m+'|'+k)))}mode=m0}
// 同一台裝置同一個帳號開兩個分頁：不同步的帳號靠這裡互相更新
let bc=null;try{bc=new BroadcastChannel('ward');bc.onmessage=async e=>{if(!auth||isG()||!auth.trust||e.data!==aid(auth.t))return;const lr=await readLR().catch(()=>null);if(lr&&auth&&aid(auth.t)===e.data){LR=new Map(lr);if(here()[0]==='rec'&&!rM)refresh()}if(!isLoc())return;const a=auth,d=await readDB().catch(()=>null);if(!d||auth!==a||!d.a)return;const x=new Map(d.e);let ch=false;for(const [i,u] of d.q){const s=i[0],k=i.slice(2);if((Q[s].get(k)||0)>=u)continue;Q[s].set(k,u);x.has(i)?E[s].set(k,x.get(i)):E[s].delete(k);ch=true}if(ch)refresh()}}catch(e){}
async function wipeDB(tk){if(!db)return;await new Promise(r=>{const t=db.transaction(['kv','ent','q'],'readwrite'),g=t.objectStore('kv').get('auth');g.onsuccess=()=>{if(!g.result||!tk||g.result.t===tk){const kv=t.objectStore('kv');kv.delete('auth');kv.delete('rev');kv.delete(RK());t.objectStore('ent').clear();t.objectStore('q').clear()}};t.oncomplete=t.onerror=t.onabort=r})}
async function loadDB(){if(!db)return;const g=(s)=>{const t=db.transaction(s).objectStore(s);return Promise.all([prom(t.getAllKeys()),prom(t.getAll())])};
  const [kk,kv]=await g('kv'),K={};kk.forEach((k,i)=>K[k]=kv[i]);if(!K.auth)return;kk.forEach((k,i)=>{if(k.startsWith('R:'))LR.set(k.slice(2),kv[i])});auth=K.auth;own=aid(auth.t);
  SP.forEach(s=>rev[s]=(K.rev||{})[s]||0);
  const [ek,ev]=await g('ent');ek.forEach((k,i)=>E[k[0]].set(k.slice(2),ev[i]));const [qk,qv]=await g('q');qk.forEach((k,i)=>Q[k[0]].set(k.slice(2),qv[i]))}
const get=(k,s=mode)=>E[s].get(k);
function put(ops,s=mode){ // ops：[[鍵, 值或 null], …]
  const u=now();ops.forEach(([k,v])=>{v===null?E[s].delete(k):E[s].set(k,v);Q[s].set(k,u)});if(isG())gSave();
  store(['ent','q'],(e,q)=>ops.forEach(([k,v])=>{const i=s+'|'+k;v===null?e.delete(i):e.put(v,i);q.put(u,i)})).then(()=>{if(isLoc()&&auth.trust&&bc)bc.postMessage(aid(auth.t))});
  state();if(isLoc())return;clearTimeout(sT);sT=setTimeout(sync,700)}
// ---------- 免登入的接病人 ----------
// 只存在這台裝置的 localStorage，和任何帳號的資料完全分開；每一份在最後編輯 24 小時後清除
const isG=()=>!!(auth&&auth.guest),GK='admit',GT=864e5;let gKeep=null,gAsk=false;
function gRead(){let o={};try{o=JSON.parse(localStorage.getItem(GK)||'{}')}catch(e){}let ch=false;for(const k in o)if(!Array.isArray(o[k])||Date.now()>o[k][1]+GT){delete o[k];ch=true}if(ch)gWrite(o);return o}
function gWrite(o){try{Object.keys(o).length?localStorage.setItem(GK,JSON.stringify(o)):localStorage.removeItem(GK);return true}catch(e){warn('這裡不能儲存，關掉後內容會消失。');return false}}
function gSave(){const o=gRead();for(const [k,u] of Q.m)if(!o[k]||o[k][1]<=u){if(E.m.has(k))o[k]=[E.m.get(k),u];else delete o[k]}gWrite(o)}
function gLoad(){const o=gRead();let ch=false;for(const k of [...E.m.keys()])if(!o[k]&&Date.now()>(Q.m.get(k)||0)+GT){E.m.delete(k);Q.m.delete(k);ch=true}for(const k in o)if((Q.m.get(k)||0)<o[k][1]){E.m.set(k,o[k][0]);Q.m.set(k,o[k][1]);ch=true}return ch}
const gHas=h=>{const m=h.match(/^#adm-(\w+)$/);return h==='#admit'||!!(m&&gRead()['a:'+m[1]])};
function openGuest(){gKeep={mode,own,s:SP.map(s=>[E[s],Q[s],rev[s]])};blank();own='';mode='m';auth={guest:1,t:'',trust:false,me:{sync:false}};gLoad();for(const x of adms())if(x.m.auto&&!aAny(x.v)){E.m.delete('a:'+x.id);Q.m.set('a:'+x.id,now())}gSave();if(location.hash==='#admit'&&!adms().length)newAdm()}
function closeGuest(){flush();auth=null;mode=gKeep.mode;own=gKeep.own;gKeep.s.forEach(([e,q,r],i)=>{const s=SP[i];E[s]=e;Q[s]=q;rev[s]=r});gKeep=null;at='';for(const v of ['rows','v-adm'])$(v).innerHTML=''}
addEventListener('storage',e=>{if(e.key===GK&&isG()&&gLoad()&&!$('v-adm').contains(document.activeElement))refresh()});
// 已登入的人打開接病人連結：直接開一份，已有空白的就用那一份
function openAdm(){const x=adms().find(x=>x.m.auto&&!aAny(x.v));if(x)location.hash='#adm-'+x.id;else newAdm()}
const pend=()=>SP.reduce((n,s)=>n+Q[s].size,0);

// ---------- 與後端同步 ----------
let sT=0,busy=null,busyA=null,t0=0,ac=null,rt=0,last=0,fail=false;
async function call(o){const c=new AbortController,t=setTimeout(()=>c.abort(),45000);if(o.op==='sync')ac=c;
  try{const r=await fetch(API,{method:'POST',body:JSON.stringify(o),signal:c.signal,credentials:'omit',referrerPolicy:'no-referrer',cache:'no-store'});return await r.json()}finally{clearTimeout(t)}}
// want：一定要在目前這一次結束後再同步一次（按同步、回到頁面）。換了帳號時，前一個帳號的請求直接放棄
function sync(want){if(busy){if(busyA!==auth&&ac)ac.abort();return want===true||busyA!==auth?busy.then(()=>sync()):busy.then(()=>unsent()&&!fail?sync():0)}if(!auth||isG())return Promise.resolve();clearTimeout(sT);busyA=auth;t0=Date.now();
  busy=doSync().finally(()=>{busy=null;if(!fail)rt=0;else if(auth&&rt<4){clearTimeout(sT);sT=setTimeout(sync,[1500,4000,10000,20000][rt++])}state()});state();return busy}
// 手機切回頁面時，切走前送出的請求可能已經斷掉而沒有回應，放棄重送
function wake(){if(!auth)return;idle();newDay();rt=0;if(busy&&Date.now()-t0>6000&&ac)ac.abort();sync(true)}
async function doSync(){const me=auth,sent={},ops={},loc=isLoc(); // 一次最多送 1000 項，其餘下一輪接著送
  SP.forEach(s=>{const L=loc?[]:[...Q[s]].sort((a,b)=>(b[0][0]==='p')-(a[0][0]==='p')).slice(0,1000);sent[s]=new Map(L);if(L.length)ops[s]=L.map(([k,u])=>({k,u,v:E[s].has(k)?E[s].get(k):null}))});
  let r;try{r=await call({op:'sync',t:me.t,since:{...rev},ops})}catch(e){if(auth===me)fail=true;return}
  if(auth!==me)return;
  if(r.err==='auth'){await lock('已登出，請重新登入。',false,true);return}
  if(r.me&&JSON.stringify(r.me)!==JSON.stringify(auth.me)){const w=auth.me&&auth.me.sync;auth.me=r.me;if(r.me.sync)delete auth.loc;if(w!==undefined&&w!==r.me.sync)auth.note=r.me.sync?'up':'down';const a=auth;store(['kv'],k=>k.put(a,'auth'));nameBar();if(here()[0]==='set'&&!document.activeElement.closest('form'))drawSet()}
  if(isLoc()){fail=false;last=Date.now();skew=r.now&&Math.abs(r.now-Date.now())>5000?r.now-Date.now():skew;if(!auth.loc||(auth.me.dt&&auth.loc!==auth.me.dt))await goLocal();purgeLoc();return}
  if(loc)setTimeout(sync,50);
  if(r.err==='busy'){clearTimeout(sT);sT=setTimeout(sync,3000+Math.random()*5000);return}
  if(!r.ok){fail=true;return}
  let ch=!last;fail=false;last=Date.now();skew=Math.abs(r.now-Date.now())>5000?r.now-Date.now():0;
  for(const s of SP){const done=[];for(const [k,u] of sent[s])if(Q[s].get(k)===u){Q[s].delete(k);done.push(k)}
    const x=r.sp[s],del=[],set=[];
    if(x){if(x.full)for(const k of [...E[s].keys()])if(!(k in x.e)&&!Q[s].has(k)){E[s].delete(k);del.push(k);ch=true}
      for(const k in x.e){if(Q[s].has(k))continue;const v=x.e[k];if(v===null){if(E[s].delete(k)){ch=true}del.push(k)}else{if(JSON.stringify(E[s].get(k))!==JSON.stringify(v)){ch=true}E[s].set(k,v);set.push([k,v])}}
      rev[s]=x.rev}
    if(done.length||del.length||set.length||x)await store(['ent','q','kv'],(e,q,kv)=>{done.forEach(k=>q.delete(s+'|'+k));del.forEach(k=>e.delete(s+'|'+k));set.forEach(([k,v])=>e.put(v,s+'|'+k));kv.put({...rev},'rev')})}
  if(unsent()){clearTimeout(sT);sT=setTimeout(sync,300)}
  moveAdm();recUp();if(ch)refresh();if(rcv&&!rcvB)setTimeout(rcvGo);if(!last1){last1=1;migrate()}}
let last1=0;
function state(){const b=$('st'),n=pend();b.className=fail?'bad':'';const h=!auth||isG()?'':isLoc()?'<span class="sr">只存本機</span>':busy&&!fail?ic('syn','同步中'):fail?(n?`離線，${n} 項待傳`:'離線'):n?`${n} 項待傳`:last?ic('ok','已同步'):'';if(b.dataset.h!==h){b.dataset.h=h;b.innerHTML=h}}
$('st').onclick=()=>{fail=false;rt=0;sync(true)};
const newDay=()=>{if(auth&&$('ck')&&cur&&cur!=='_g'&&ckK!==ckKey())refresh()};
setInterval(()=>{if(isG()&&!document.hidden&&gLoad())refresh();if(auth&&!isG()&&!document.hidden){idle();newDay();if(self.WARD_POLL||Date.now()-Math.max(last,t0)>(isLoc()?3e5:Date.now()-act<12e4?14e3:44e3))sync();if($('adm')&&!lvAsk&&!nE&&!$('adm').querySelector('[data-arm],select:focus'))admin()}},self.WARD_POLL||15000);
addEventListener('online',wake);addEventListener('pageshow',e=>{if(e.persisted)wake()});document.addEventListener('visibilitychange',()=>{if(document.hidden)flush();else wake()});
addEventListener('beforeunload',e=>{flush();if(isG()?gKeep.s.some(x=>x[1].size):(pend()||LR.size)&&(!auth||!auth.trust))e.preventDefault()});addEventListener('pagehide',()=>flush());

// ---------- 登入與鎖定 ----------
let act=Date.now();for(const e of ['pointerdown','keydown','input'])addEventListener(e,()=>act=Date.now(),{capture:true,passive:true});
const IDLE=self.WARD_IDLE||15*6e4;
function idle(){if(auth&&!isG()&&!auth.trust&&Date.now()-act>IDLE){lock('閒置 15 分鐘，已自動登出。');return true}}
setInterval(()=>{idle();if(rcv&&!auth&&Date.now()-rcv.at>IDLE){rcv=null;$('lmsg').innerHTML=''}},10000);
async function lock(msg,drop,quiet){ // 清掉畫面與記憶體；尚未上傳的內容只留在記憶體，重新登入後補傳
  flush();const a=auth;if(a&&unsent()&&!drop&&!quiet&&!a.trust){try{await Promise.race([busy||doSyncQuiet(),new Promise(r=>setTimeout(r,8000))])}catch(e){}}
  if(auth!==a)return;auth=null;try{sessionStorage.removeItem('t')}catch(e){}let kept=false,bad=false;if(a&&a.trust&&(isLoc(a)||LR.size)&&db&&drop!=='wipe')try{kept=await seal(a)}catch(e){bad=true;msg=(msg||'')+'這台裝置上的資料沒有加密。用同一個帳號重新登入。'}
  if(kept)msg=(msg||'')+(a&&isLoc(a)?'':'紀錄清單的')+'資料已加密保留，用同一個帳號登入可看到。';if(!bad)await wipeDB(a&&a.t);
  if(kept)LR=new Map;if((drop&&!bad)||(kept&&isLoc(a)))blank();else SP.forEach(s=>{for(const k of [...E[s].keys()])if(!Q[s].has(k))E[s].delete(k);rev[s]=0});
  last=0;last1=0;fail=false;tmpPw=nE=aD=null;aQ=nwV=nwT='';nwE=false;q=$('q').value='';plan=sel=undo=imR=clr=null;for(const v of ['rows','shift','v-bed','v-adm','v-notes','v-rec','v-out','v-set','im2','ex'])$(v).innerHTML='';$('paste').value='';warn('');history.replaceState(null,'','#login');nameBar();route();const n=pend()+LR.size;$('lmsg').innerHTML=msg||n?`<div class="msg">${esc((msg||'')+(n?`${n} 項沒存好。用同一個帳號登入可取回，關掉分頁或換帳號會消失。`:''))}</div>`:''}
async function doSyncQuiet(){const ops={};SP.forEach(s=>{if(Q[s].size)ops[s]=[...Q[s]].map(([k,u])=>({k,u,v:E[s].has(k)?E[s].get(k):null}))});const r=await call({op:'sync',t:auth.t,since:{...rev},ops});if(r.ok)SP.forEach(s=>Q[s].clear())}
const why=r=>r.err==='pw'?`帳號或密碼不對，還可以試 ${r.left} 次。`:r.err==='locked'?`錯誤次數過多，${r.min>=60?Math.ceil(r.min/60)+' 小時':r.min+' 分鐘'}後才能再試。`:r.err==='weak6'?'密碼需 6 個字以上。':r.err==='weak'?'密碼需 8 個字以上，不能和臨時密碼相同。':r.err==='wait'?'申請尚未通過。':r.err==='who'?'請填身分備註，30 個字以內。':r.err==='many'?'申請人數過多，一小時後再試。':r.err==='closed'?'目前不開放申請。':r.err==='code'?'網站更新中，稍後再試。':r.err==='name'?'帳號需 3 到 20 個英文或數字，可用 . _ -，不能放在第一個。':r.err==='taken'?'帳號已有人使用。':r.err==='full'?'帳號已滿。':r.err==='off'?'這個帳號已停用。':r.err==='busy'?'忙碌中，再試一次。':'發生錯誤，稍後再試。';
// 登入或註冊成功。換了帳號時，先清掉前一個帳號留在記憶體的內容，絕不能傳進新帳號
async function enter(r,trust){const id=aid(r.t);if(own&&own!==id)blank();own=id;let vb=false;if(trust&&r.me&&r.me.lk)try{await unseal(id,r.me.lk)}catch(e){vb=true}
  SP.forEach(s=>rev[s]=0);auth={t:r.t,trust,me:r.me};act=Date.now();$('trust').checked=false;const a=auth;
  if(trust){await store(['kv','ent','q'],(kv,e,q)=>{kv.delete('rev');if(!vb)kv.delete('v:'+id);e.clear();q.clear();kv.put(a,'auth');LR.forEach((v,k)=>kv.put(v,'R:'+k));SP.forEach(s=>Q[s].forEach((u,k)=>{q.put(u,s+'|'+k);if(E[s].has(k))e.put(E[s].get(k),s+'|'+k)}))},true);try{navigator.storage.persist()}catch(x){}}
  else try{sessionStorage.setItem('t',r.t)}catch(x){}
  $('lmsg').innerHTML=$('rmsg').innerHTML='';for(const x of ['un','rw','rn','r1','r2'])$(x).value='';showNew(false);warn('');nameBar();$('rows').innerHTML='<p class="sub">資料下載中</p>';location.hash='#list';route();await sync();route();rcvGo();if(vb)warn('這台裝置上的舊資料打不開，沒有刪除。')}
function showNew(on){$('npb').hidden=!on;for(const x of ['np1','np2']){$(x).required=on;$(x).value=''}}
// 沒有登入時：首頁兩個按鈕、登入、申請帳號
function front(){const h=auth?'x':location.hash;$('login').hidden=h!=='#login';$('reg').hidden=h!=='#reg';$('home').hidden=!!auth||h==='#login'||h==='#reg'}
for(const x of ['un','pw'])$(x).addEventListener('input',()=>showNew(false));
$('login').onsubmit=async e=>{e.preventDefault();const b=$('lgo'),g=t=>$('lmsg').innerHTML=`<div class="msg err">${esc(t)}</div>`,trust=$('trust').checked,nw=!$('npb').hidden;if(nw&&$('np1').value!==$('np2').value)return g('兩次密碼不同。');
  b.disabled=true;b.textContent='登入中';$('lmsg').innerHTML='';let r;
  try{r=await call({op:'login',name:$('un').value,pw:$('pw').value,trust,...(nw?{npw:$('np1').value}:{})})}catch(x){r=null}
  b.disabled=false;b.textContent='登入';
  if(r&&r.err==='must'){showNew(true);$('np1').focus();return g('這是臨時密碼，請設定新密碼。')}
  if(!r||!r.ok){if(!nw)$('pw').value='';return g(r?why(r):'連不上，檢查網路。')}
  // 這台裝置留有這個帳號的加密資料：表示先前已信任，直接以信任的裝置登入，才能打開並繼續保存
  let tr=trust;if(!trust&&r.me&&await vault(aid(r.t)).catch(()=>0))try{const y=await call({op:'login',name:r.me.name,pw:nw?$('np1').value:$('pw').value,trust:true});if(y.ok){call({op:'logout',t:r.t}).catch(()=>{});r=y;tr=true}}catch(x){}
  $('pw').value='';await enter(r,tr)};
$('reg').onsubmit=async e=>{e.preventDefault();if(auth)return;const b=$('rgo'),g=t=>$('rmsg').innerHTML=`<div class="msg err">${esc(t)}</div>`;if($('r1').value!==$('r2').value)return g('兩次密碼不同。');
  b.disabled=true;b.textContent='送出中';$('rmsg').innerHTML='';let r;
  try{r=await call({op:'register',who:$('rw').value,name:$('rn').value,pw:$('r1').value})}catch(x){r=null}
  b.disabled=false;b.textContent='送出申請';
  if(!r)return g('網路中斷，申請可能已送出。請先試著登入。');if(!r.ok)return g(why(r));
  $('un').value=$('rn').value.trim();for(const x of ['rw','rn','r1','r2'])$(x).value='';$('rmsg').innerHTML='';history.replaceState(null,'','#login');route();$('lmsg').innerHTML='<div class="msg">申請已送出，管理者同意後可登入。</div>'};
// 管理者還沒取帳號名稱時，在頁首提醒
function nameBar(){$('nameb').innerHTML=auth&&auth.me&&auth.me.own&&!auth.me.name?'<div class="msg un"><span>先取一個帳號名稱。</span><a class="btn" href="#set">前往設定</a></div>':auth&&auth.me&&auth.me.rq&&!isG()?`<div class="msg un rq"><span>有 ${auth.me.rq} 個人申請帳號</span><a class="btn" href="#set">前往設定</a></div>`:'';
  $('locb').innerHTML=!auth?'':isG()?'<div class="msg un"><span>24 小時沒有修改會清除</span><a class="btn ib" href="#" title="回首頁">'+ic('home','回首頁')+'</a></div>':(isLoc()&&!auth.trust?'<div class="msg err">關掉或重新整理這一頁，資料會消失。要保留：到<a href="#set">設定與操作幫助</a>按「信任並保存資料」。</div>':'')+(auth.note?`<div class="msg"><span>等級已改成${lvN(auth.me.lv)}，${auth.note==='up'?'資料會存到管理者的 Google 雲端硬碟，手機和電腦同步。':'手機和電腦不再同步。'}</span><button class="ib" title="知道了" data-note>${ic('x','知道了')}</button></div>`:'')}
// 首次設定：以 #setup-設定碼 開啟，由本人自己輸入密碼；設定後即失效
async function setup(){const m=location.hash.match(/^#setup-(\w+)$/);if(!m||auth)return;$('home').hidden=$('login').hidden=true;$('v-set').hidden=false;
  $('v-set').innerHTML='<h2>設定密碼</h2><form class="pw" id="suf"><label for="s1">密碼（6 個字以上）</label><input type="password" id="s1" autocomplete="new-password" minlength="6" required><label for="s2">再輸入一次</label><input type="password" id="s2" autocomplete="new-password" required><button class="main">設定</button></form><div id="sumsg" role="alert"></div>';
  $('suf').onsubmit=async e=>{e.preventDefault();const g=t=>$('sumsg').innerHTML=`<div class="msg err">${esc(t)}</div>`;if($('s1').value!==$('s2').value)return g('兩次密碼不同。');
    try{const r=await call({op:'init',code:m[1],pw:$('s1').value});if(!r.ok)return g(r.err==='bad'?'連結已失效。':why(r));$('v-set').innerHTML='';history.replaceState(null,'','#login');route();$('lmsg').innerHTML='<div class="msg">密碼已設定，請登入。</div>'}catch(x){g('連不上，密碼沒有設定。')}}}
$('mode').onclick=e=>{const m=e.target.dataset.mode;if(!m||m===mode)return;flush();mode=m;sel=undo=imR=null;try{localStorage.setItem('mode',m)}catch(x){}plan=null;q=$('q').value='';fW=fV=fS=fG='';for(const k in pos)delete pos[k];if(/^#(bed|adm)-/.test(location.hash))location.hash='#list';else if(/^#rec-/.test(location.hash))location.hash='#rec';else route()};
try{mode=localStorage.getItem('mode')==='d'?'d':'m'}catch(e){}

// ---------- 病人、狀態、筆記 ----------
const FL=[['V','VS','VS 查過房'],['S','R','R 看過'],['E','事','有事'],['H','交','交班'],['W','寫','已寫']],STAY='DEH'; // D 是停用的「危」，只用來提醒補分級
const ep=()=>(get('epoch')||{}).id||'';
const isOn=(p,f)=>{const v=get('f:'+p+':'+f);return !!v&&(STAY.includes(f)||v.ep===ep())};
// 書籤只在一份清單跨病房時才寫病房代號，所以不同天的清單混在一起時，同一床會有「05-2」和「11D 05-2」兩種寫法。
// 沒有代號的床號依過去的紀錄補上：先看同一位病人；再看同一份清單的其他人（沒有代號的清單必定只有一個病房）。查不到就不猜
function addWard(L){if(!L.some(p=>ward(p.bed))||L.every(p=>ward(p.bed)))return L;const W=new Map,S=new Map,see=(i,b)=>{b=fixBed(b);const w=ward(b);if(w){const k=i+'|'+b.replace(/^\S+\s+/,'');W.set(k,(W.get(k)||new Set).add(w))}};
  for(const [k,v] of E[mode])if(v&&k.startsWith('p:'))see(k.slice(2),String(v.bed));else if(v&&v.row&&k.startsWith('s:')){const i=k.split(':')[1],b=String(v.row.bed);see(i,b);if(v.stamp)S.set(v.stamp,[...(S.get(v.stamp)||[]),[i,b]])}
  const one=s=>s&&s.size===1?[...s][0]:'',lot=new Map,of=t=>{if(!lot.has(t)){const B=S.get(t)||[],u=new Set;if(!B.some(x=>ward(x[1])))B.forEach(x=>(W.get(x.join('|'))||[]).forEach(w=>u.add(w)));lot.set(t,one(u))}return lot.get(t)};
  return L.map(p=>{if(ward(p.bed)||!/^\d/.test(p.bed))return p;const h=W.get(p.id+'|'+p.bed),w=h?one(h):of((get('s:'+p.id+':'+p.date)||{}).stamp);return w?{...p,bed:w+' '+p.bed}:p})}
const pts=()=>addWard([...E[mode]].filter(([k,v])=>k.startsWith('p:')&&!v.out).map(([k,v])=>({id:k.slice(2),...v,bed:fixBed(v.bed)}))).sort(bedSort);
const outs=()=>addWard([...E[mode]].filter(([k])=>k.startsWith('p:')).map(([k,v])=>({id:k.slice(2),...v,bed:fixBed(v.bed)}))).filter(p=>p.out).sort((a,b)=>b.out-a.out);
// 清單上的身高、體重是「-」時，用同一位病人同一次住院、較早清單裡最近一筆補上，只寫測量日期（沒有時寫那份清單的日期），不加說明。只在讀取時補，存的內容不變
// 住院日不同、沒有病歷號、或清單比要看的那天新，都不採用：兒科用體重算藥，寧可空著也不可拿錯
const HW=/^(\s*身高)([\s　]*)(.*?)([\s　]+體重)([\s　]*)(.*?)\s*$/,admD=v=>(/^\s*(\d+\/\d+)/.exec((v&&v.row||{}).adm||'')||[])[1];
function hwOf(id,D,cur){const r=['',''],a=admD(cur);if(id[0]!=='c'||!a)return r;for(const d of days(id)){if(d>=D)continue;if(new Date(D)-new Date(d)>300*864e5)break;const v=get('s:'+id+':'+d);if(admD(v)!==a)continue;
    for(const x of v.s)if(!x.t)for(const b of x.b){const m=b.k==='p'&&HW.exec(b.v);if(m)[m[3],m[6]].forEach((t,i)=>{if(!r[i]&&/\d/.test(t))r[i]=/[)）]$/.test(t)?t:t+'('+md(d)+')'})}
    if(r[0]&&r[1])break}return r}
// 危險分級建議、中文自動檢查的提示不顯示在網站上（Pin 12/31）：讀取時濾掉，匯入的內容不變；等級看方塊
const NOSHOW=/^\s*(?:危險分級建議\s*[：:]|請核對\s*[：:].*自動檢查)/,tidy=S=>S.map(s=>s.b.some(b=>b.k==='p'&&NOSHOW.test(b.v))?{...s,b:s.b.filter(b=>!(b.k==='p'&&NOSHOW.test(b.v)))}:s);
// 沒有標題的段落裡，身高、體重拆成和病歷號、主治同一格式的標題與內容，其餘段落照舊
function topOf(S){const hw=[],b=[];S.filter(s=>!s.t).forEach(s=>s.b.forEach(x=>{const m=!hw.length&&x.k==='p'&&HW.exec(x.v);if(m)hw.push(['身高',noKeep(m[3])||'-'],['體重',noKeep(m[6])||'-']);else b.push(x)}));return {hw,b}}
function snap(p,d){const v=snap0(p,d);return {...v,s:tidy(v.s)}}
function snap0(p,d){const D=d||p.date,v=get('s:'+p.id+':'+D);if(!v)return {s:[]};let hit=false;const S=v.s.map(x=>x.t?x:{...x,b:x.b.map(b=>{const m=b.k==='p'&&HW.exec(b.v);if(!m||(/\d/.test(m[3])&&/\d/.test(m[6])))return b;const o=hwOf(p.id,D,v),h=/\d/.test(m[3])?m[3]:o[0]||m[3],w=/\d/.test(m[6])?m[6]:o[1]||m[6];hit=true;return {...b,v:m[1]+m[2]+h+m[4]+m[5]+w}})});return hit?{...v,s:S}:v}
const days=id=>[...E[mode].keys()].filter(k=>k.startsWith('s:'+id+':')).map(k=>k.split(':')[2]).sort().reverse();
const notes=id=>[...E[mode]].filter(([k])=>k.startsWith('n:'+id+':')).map(([k,v])=>({k,...v})).sort((a,b)=>b.at-a.at);
// ---------- 危險分級 ----------
// 清單沒有 AI 分級時，由清單上的生命徵象和年齡算出建議（risk.js）。每次讀取時計算，不另外儲存；時間以清單產生的時間為準，血壓取 48 小時內，其餘 24 小時內
const ageY=t=>{const m=String(t||'').replace(/個月|月/g,'M').replace(/歲/g,'Y').replace(/天/g,'D'),f=u=>(new RegExp('(\\d+)\\s*'+u).exec(m)||[])[1],y=f('Y'),o=f('M'),d=f('D');return y||o||d?(+y||0)+(+o||0)/12+(+d||0)/365:null};
const tMs=t=>{const m=/(\d{4})\D(\d{1,2})\D(\d{1,2})(?:\D+(\d{1,2}):?(\d{2}))?/.exec(t||'');return m?new Date(+m[1],m[2]-1,+m[3],+(m[4]||0),+(m[5]||0)).getTime():0};
function vitals(S,ref){const o={},Y=new Date(ref).getFullYear(),set=(k,v,t)=>{if(v!=null&&!isNaN(v)&&t&&t<=ref+36e5&&t>ref-(k==='SBP'?2:1)*864e5&&(!o[k]||t>o[k].t))o[k]={v,t}};
  for(const x of S)for(const b of x.b)for(const l of blockText(b).flatMap(t=>t.split('\n'))){const m=/^\s*(PR|HR|RR|BP|SPO2|BT)\s*[:：]\s*(.+)$/i.exec(l);if(!m)continue;const k=m[1].toUpperCase();
    if(k==='BT'){for(const q of m[2].matchAll(/(\d+(?:\.\d+)?)\s*(?:°?C|℃)?\s*[(（]([^)）]+)[)）]/g)){const s=/^(\d{1,2})\/(\d{1,2})\s+(\d{2}):?(\d{2})$/.exec(q[2].trim());let t=s?new Date(Y,s[1]-1,+s[2],+s[3],+s[4]).getTime():tMs(q[2]);if(s&&t>ref+2*864e5)t=new Date(Y-1,s[1]-1,+s[2],+s[3],+s[4]).getTime();if(+q[1]>=30&&+q[1]<=45)set('BT',+q[1],t)}continue}
    set({PR:'HR',HR:'HR',RR:'RR',BP:'SBP',SPO2:'SpO2'}[k],parseFloat(m[2]),tMs((/[(（]([^()（）]*\d{4}\D\d[^()（）]*)[)）]/.exec(m[2])||[])[1]))}
  return Object.fromEntries(Object.entries(o).map(([k,x])=>[k,x.v]))}
const vC=new WeakMap;function vG(id){const p=get('p:'+id),v=p&&get('s:'+id+':'+p.date);if(!v||!self.WARD_RISK)return null;const c=vC.get(v);if(c&&c.age===p.age)return c.x;const ref=tMs(v.stamp),q=ref?WARD_RISK(vitals(v.s,ref),ageY(p.age)):{lv:'-',why:'清單沒有時間'},x={v:q.lv,why:q.why,at:ref||tMs(p.date),vs:1};vC.set(v,{age:p.age,x});return x}
// 手動等級存在 g:病人 { v, at }，匯入清單不會動到。AI 建議另存 gs:病人 { v, why, at, stamp }，每次匯入更新。
// 顯示時手動的優先；沒有手動才用 AI 的；兩者都沒有就顯示 -
const GR=[['A1','非常不穩定，隨時可能死亡'],['A2','介於 B 與 A1 之間'],['B','有警訊，有可能惡化'],['C','穩定'],['-','無法判斷']],gN=v=>GR.some(x=>x[0]===v)?v:'-',sG=id=>{const a=get('gs:'+id);if(!a)return vG(id);if(/PEWS|NEWS2/.test(a.why||''))return a;const v=vG(id);if(!v||v.v==='-')return a;if(gN(a.v)==='-')return v; // 新書籤已經合併過；舊書籤的 AI 分級在這裡和生命徵象取較嚴重的，規則同書籤 riskMerge
  const R=['C','B','A2','A1'],i=R.indexOf(a.v),j=R.indexOf(v.v),w=(Math.abs(i-j)>1?'不一致，請確認；':'');return j>i?{...v,why:w+v.why,o:a.v===v.v?'':`另有 ${a.v}${a.why?'：'+a.why:''}`}:{...a,why:w+(a.why||''),o:a.v===v.v?'':`另有 ${v.v}：${v.why}`}},gOf=id=>gN((get('g:'+id)||sG(id)||{}).v),gI=id=>GR.findIndex(x=>x[0]===gOf(id)),gCl=v=>v==='-'?'N':v;
const mS=new Set;try{if(localStorage.getItem('phop')==='1')mS.add('ph')}catch(e){}
const mn=(k,l,h,c='')=>`<div class="mn ${c}${mS.has(k)?' on':''}" data-m="${esc(k)}"><button data-mn="${esc(k)}" aria-expanded="${mS.has(k)}">${l}</button><div class="ml">${h}</div></div>`;
function mSet(k,on){on?mS.add(k):mS.delete(k);document.querySelectorAll('[data-m]').forEach(x=>{if(x.dataset.m===k){x.classList.toggle('on',on);x.querySelector('[data-mn]').setAttribute('aria-expanded',on)}});if(k==='ph')try{localStorage.setItem('phop',on?'1':'0')}catch(e){}}
let gO=null,fG='',gS=false;try{gS=localStorage.getItem('gsort')==='1'}catch(e){}
const grBtn=id=>{const v=gOf(id);return `<button class="gr g${gCl(v)}" data-gt="${esc(id)}" aria-expanded="${gO===id}" aria-label="危險分級 ${v}"><b>${v}</b></button>`}; // 方塊只放等級，不標來源和日期（Pin 12/31）；理由按開才看
const grPick=id=>{if(gO!==id)return'';const g=get('g:'+id),s=sG(id),v=g?gOf(id):'';return `<div class="gp">${GR.map(x=>`<button class="g${gCl(x[0])}" data-gv="${x[0]}" data-p="${esc(id)}" aria-pressed="${x[0]===v}"><b>${x[0]}</b><span>${x[1]}</span></button>`).join('')}${g?`<p class="sub">${when(g.at)} 設定</p>`:''}${s?`<p class="sub">建議 <b class="n">${esc(gN(s.v))}</b>${s.why?'：'+esc(s.why):''}${s.vs&&s.v!=='-'?'（不含意識、用氧）':''}${s.o?'；'+esc(s.o):''}</p>${g?`<button class="ga" data-ga="${esc(id)}">改用建議等級</button>`:''}`:''}</div>`};
const flags=(id,bar)=>`<div class="flags${bar?' bar7':''}">${bar?grBtn(id):''}${FL.map(f=>`<button data-f="${f[0]}" data-p="${esc(id)}" aria-pressed="${isOn(id,f[0])}" aria-label="${f[2]}">${f[1]}</button>`).join('')}${bar?grPick(id):''}</div>`;
const since=()=>mode==='d'&&get('epoch')?get('epoch').at:new Date(new Date(now()).setHours(0,0,0,0)).getTime();

// ---------- 搜尋 ----------
const WD=/^[A-Z0-9]{2,4}$/,wN=x=>wZero(String(x).normalize('NFKC').replace(/\s+/g,'').toUpperCase());let nwV='',nwT='',nwE=false; // 未標病房：選到的病房（* 表示自己輸入）、輸入的字、是否要提示格式
let q='',fW='',fV='',fS='',shown=[],sel=null,undo=null; // sel：批次移出勾選中的病人；undo：剛移出、可復原的病人
const noKeep=t=>t.replace(/(?: 清單)?，沿用(?=[)）])/g,''); // 20261231a 以前存的紀錄帶有「，沿用」
const blockText=b=>b.k==='p'?[noKeep(b.v)]:b.k==='tb'?b.v.map(r=>r.map(c=>lines(c).join('；')).join('　')):b.v;
function texts(p){const o=[['',[p.bed,p.name,p.chart,p.age,p.dept,p.vs,p.adm,p.one].join(' ')]];
  snap(p).s.forEach(s=>s.b.forEach(b=>blockText(b).forEach(t=>t.trim()&&o.push([s.t,t.replace(/^\s*=>\s*/,'')]))));
  notes(p.id).forEach(n=>n.t.split('\n').forEach(t=>t.trim()&&o.push([n.kind==='vs'?'主治':'筆記',t])));return o}
const terms=()=>q.toLowerCase().split(/\s+/).filter(Boolean);
function hl(s,T){s=String(s??'');if(!T.length)return esc(s);const re=new RegExp('('+T.map(t=>t.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('|')+')','gi');
  return s.split(re).map((x,i)=>i%2?`<mark>${esc(x)}</mark>`:esc(x)).join('')}
function snip(s,T){const i=Math.min(...T.map(t=>{const j=s.toLowerCase().indexOf(t);return j<0?1e9:j}));const a=Math.max(0,i-18);return (a?'…':'')+s.slice(a,a+90)+(s.length>a+90?'…':'')}
const FS=[['-V','VS 未查'],['-S','R 未看'],['+E','有事'],['+H','交班'],['-W','未寫'],['+V','VS 已查'],['+S','R 已看'],['+W','已寫']];
const admRows=L=>L.map(x=>{const n=aCount(x.v);return `<div class="cf"><div><a href="#adm-${esc(x.id)}"><b>${esc(x.m.n)}</b></a> <span class="sub">${when(x.m.at)}　${aVer(kid(x.v))}　${n?`已填 ${n} 題`:'尚未填寫'}${aWarn(x.v)?`<br>${aWarn(x.v)}`:''}</span></div><button data-acx="${esc(x.id)}" ${n?'':'disabled'}>複製</button><button class="danger ib" title="刪除" data-adx="${esc(x.id)}">${ic('del','刪除')}</button></div>`}).join('');
// 登入後的「接病人」分頁：有內容時列出，沒有時直接開一份（在選單的點擊處理）。清單頁裡不列（Pin 2027-01-01）
const fb=()=>self.WARD_FB?`<p class="fb"><a class="lk" href="${esc(self.WARD_FB)}" target="_blank" rel="noopener noreferrer">意見回饋</a></p>`:''; // 網址在 config.js，空白就不顯示
function drawAdms(){const L=adms();$('v-adms').innerHTML=`<h2>接病人</h2>`+rxBox()+(L.length?admRows(L):'<p>目前沒有內容。</p>')+'<div class="row"><button class="main ib" title="新增一份" data-anew>'+ic('plus','新增一份')+'</button></div>'+fb()}
function drawGuest(){const L=adms();$('rows').innerHTML=`<h2>接病人</h2>`+rxBox()+(L.length?admRows(L):'<p>目前沒有內容。</p>')+`<div class="row"><button class="main ib" title="新增一份" data-anew>${ic('plus','新增一份')}</button>${L.length?'<button class="danger" data-gx>清除全部</button>':''}</div>`+askReg()}
const askReg=()=>gAsk&&isG()?'<div class="msg un"><span>想管理整份病人清單？</span><a class="btn" href="#reg">申請帳號</a></div>':'';
const oldD=P=>P.filter(p=>isOn(p.id,'D')&&!get('g:'+p.id)&&!get('gs:'+p.id)); // 以前標過「危」、還沒分級的病人
function drawList(){if(isG())return drawGuest();const P=pts(),wards=[...new Set(P.map(p=>ward(p.bed)).filter(Boolean))],vs=[...new Set(P.map(p=>p.vs).filter(Boolean))].sort();
  if(!wards.includes(fW))fW='';if(!vs.includes(fV))fV='';
  const opt=(a,v,l)=>`<option value="">${l}</option>`+a.map(x=>`<option ${x===v?'selected':''}>${esc(x)}</option>`).join('');
  $('f-ward').innerHTML=opt(wards,fW,'全部病房');$('f-ward').hidden=wards.length<2;$('f-vs').innerHTML=opt(vs,fV,'全部主治');
  if(sel)for(const i of sel)if(!P.some(p=>p.id===i))sel.delete(i);
  $('f-st').innerHTML='<option value="">全部狀態</option>'+FS.map(x=>`<option value="${x[0]}" ${x[0]===fS?'selected':''}>${x[1]}</option>`).join('');
  const e=get('epoch');$('shift').innerHTML=mode==='d'?`<div class="row"><button data-shift>開始新的一班</button><button data-stop>停止</button><span class="sub">${e?'本班自 '+when(e.at)+' 起':'尚未開始'}</span></div>`:'';
  const T=terms(),NW=P.filter(p=>!ward(p.bed)),top=P.reduce((a,p)=>p.date>a?p.date:a,''),all=!sel&&!T.length&&!fW&&!fV&&!fS&&!fG&&!gS,GC=GR.map(x=>[x[0],P.filter(p=>gOf(p.id)===x[0]).length]).filter(x=>x[1]),gOn=GC.some(x=>x[0]!=='-');if(!gOn||!GC.some(x=>x[0]===fG))fG='';const bg=gS&&gOn;if(bg)P.sort((a,b)=>gI(a.id)-gI(b.id));let lastW=null,h='';shown=[];
  P.forEach(p=>{if((fW&&ward(p.bed)!==fW)||(fV&&p.vs!==fV)||(fS&&isOn(p.id,fS[1])!==(fS[0]==='+'))||(fG&&gOf(p.id)!==fG))return;
    let hits=[];if(T.length){const tx=texts(p),A=tx.map(x=>x[1].toLowerCase());if(!T.every(t=>A.some(a=>a.includes(t))))return;hits=tx.slice(1).filter(x=>T.some(t=>x[1].toLowerCase().includes(t))).slice(0,3)}
    shown.push(p.id);const w=bg?gOf(p.id):ward(p.bed);if(bg){if(w!==lastW){lastW=w;h+=`<div class="ward">${w}<small>${w==='-'?'無法判斷或未分級':GR[gI(p.id)][1]}</small></div>`}}else if((wards.length>1||(wards.length&&NW.length))&&w!==lastW){lastW=w;h+=`<div class="ward">${esc(w||'未標病房')}</div>`+(w||!all?'':`<div class="nw"><select data-nw aria-label="補上病房"><option value="">選擇病房</option>${wards.map(x=>`<option ${x===nwV?'selected':''}>${esc(x)}</option>`).join('')}<option value="*" ${nwV==='*'?'selected':''}>其他病房</option></select><input id="nwt" value="${esc(nwT)}" maxlength="4" placeholder="例如 6D" aria-label="輸入病房" autocapitalize="characters" autocomplete="off" autocorrect="off" spellcheck="false" ${nwV==='*'?'':'hidden'}><button data-nwk>套用</button><button class="danger" data-nwo>移出這 ${NW.length} 位</button>${nwE?'<p class="nwe" role="alert">病房是 2 到 4 個英文字母或數字，例如 6D。</p>':''}</div>`)}
    const n=notes(p.id).length,dr=unsaved(p.id);
    const ckn=outX(ckKey(p.id));
    const info=`<span class="i1"><span class="no">${hl(p.bed,T)}</span><span class="nm">${hl(p.name,T)}</span><span class="sub">${hl(p.age,T)}</span></span>`+
      `<span class="one">${hl(p.one,T)}</span><span class="i3"><span class="sub">${hl([p.vs,p.adm].filter(Boolean).join('　'),T)}</span>`+
      (p.demo?'<span class="tagn">模擬</span>':'')+(n?`<span class="tagn">筆記 ${n}</span>`:'')+(dr?'<span class="tagn">尚未存檔</span>':'')+(ckn?`<span class="tagn">勾選 ${ckn.n}</span>`:'')+(p.date&&p.date<top?`<span class="tagn">${md(p.date)} 的資料</span>`:'')+'</span>'+
      hits.map(x=>`<span class="hit"><b>${esc(x[0])}</b>　${hl(snip(x[1],T),T)}</span>`).join('');
    h+=sel?`<div class="bed"><label class="pk"><input type="checkbox" data-sel="${esc(p.id)}" ${sel.has(p.id)?'checked':''}><span>${info}</span></label><b class="gr g${gCl(gOf(p.id))}">${gOf(p.id)}</b></div>`:`<div class="bed"><a href="#bed-${esc(p.r)}">${info}</a>${grBtn(p.id)}<div class="fw">${flags(p.id)}</div>${gO===p.id?`<div class="flags gpw">${grPick(p.id)}</div>`:''}</div>`});
  const fn=[fW,fV,fS].filter(Boolean).length;$('fbtn').innerHTML=ic('fil',fn?'篩選 ':'篩選')+(fn||'');$('fbtn').classList.toggle('act',!!fn);
  if(!P.length)sel=null;
  const OD=sel?[]:oldD(P);
  $('rows').innerHTML=imBox()+(OD.length?`<div class="msg od"><p>${OD.length} 位標過「危」，還沒分級：</p><p>${OD.map(p=>`<a href="#bed-${esc(p.r)}">${esc(p.bed)} ${esc(p.name)}</a>`).join('、')}</p><button data-odx>不用再提醒</button></div>`:'')+(P.some(p=>p.demo)&&!sel?'<div class="msg un"><span>這些是模擬病人</span><button class="ib" title="清除" data-demox>'+ic('del','清除')+'</button></div>':'')+(undo&&!sel?`<div class="msg un"><span>已移出 ${undo.length} 位${undoR?'，也收進紀錄了':''}，7 天內可救回</span><button data-undo>復原</button></div>`:'')+
    (P.length?`<div class="count"><span>${shown.length} 床${shown.length<P.length?`，全部 ${P.length} 床`:''}</span>${gOn?`<div class="gb">${GC.map(x=>`<button class="g${gCl(x[0])}" data-gf="${x[0]}" aria-pressed="${fG===x[0]}" aria-label="只看分級 ${x[0]}"><b>${x[0]}</b> ${x[1]}</button>`).join('')}</div>`:''}${sel?'':mn('lm',ic('menu','更多'),`${gOn?`<button data-gs aria-pressed="${gS}">${gS?'依床號排序':'依分級排序'}</button>`:''}<button data-pick>批次移出</button><button class="danger" data-outall>移出全部 ${P.length} 位</button>`,'pop icm')}</div>`+(h||'<p>沒有符合的床。</p>')+
     (sel?'<div class="go">'+(recLv()?`<label class="ck"><input type="checkbox" data-rs ${rS?'checked':''}>同時收進紀錄</label>`:'')+'<button data-pickx>取消</button><button data-picka></button><button class="main" data-picko></button></div>':''):`<p>${ready()?`${mode==='m'?'主責':'值班'}沒有病人。<a href="#import">匯入清單</a>或<button class="lk" data-demo>使用模擬數據</button>`:'資料下載中'}</p>`);
  if(!sel)$('rows').insertAdjacentHTML('beforeend',lvBox());if(sel)pickBar()}
// 雲端下載過一次，或資料本來就只在裝置上，才能說「沒有病人」
const ready=()=>!!(last||rev.m||rev.d||rev.s||isLoc());
// ---------- 模擬數據：日期平移成今天，病人標上 demo ----------
const demos=()=>[...E[mode]].filter(([k,v])=>k.startsWith('p:')&&v.demo).map(([k])=>k.slice(2));
function demoClear(){const S=new Set(demos());if(S.size)put([...E[mode].keys()].filter(k=>S.has(k.split(':')[1])).map(k=>[k,null]))}
async function demoLoad(b){b.disabled=true;const me=auth,m0=mode;try{if(!self.WARD_DEMO)await new Promise((ok,no)=>{const s=document.createElement('script');s.src='demo.js';s.onload=ok;s.onerror=no;document.head.append(s)})}catch(e){b.disabled=false;warn('載入失敗，再試一次。');return}
  if(auth!==me||mode!==m0||pts().length)return;const W=self.WARD_DEMO,df=Math.round((new Date(day(now())+'T12:00')-new Date(W.day+'T12:00'))/864e5),to=d=>new Date(new Date(W.day.slice(0,8)+z(+d)+'T12:00').getTime()+df*864e5);
  const o=parse(W.t.replace(/(2026)([-/])12[-/](\d\d)|(?<![\d/.])12\/(0\d|1\d)(?!\d)/g,(m,y,s,a,b)=>{const d=to(a||b),q=[z(d.getMonth()+1),z(d.getDate())];return y?[d.getFullYear(),...q].join(s):q.join('/')})),ops=[];let at=now()-36e5;
  o.pts.forEach(p=>{const id='c'+p.chart,{s,risk,...row}=p;ops.push(['p:'+id,{r:uid(),...row,date:o.day,out:0,demo:1}],['s:'+id+':'+o.day,{row,stamp:o.stamp,s}]);
    (W.n[p.chart]||[]).forEach((n,i)=>ops.push(['n:'+id+':demo'+i,{...n,at:at+=12e4}]));if(W.x[p.chart])ops.push([ckKey(id),W.x[p.chart]])});
  put(ops);drawList();scrollTo(0,0)}
function pickBar(){const a=document.querySelector('[data-picka]'),o=document.querySelector('[data-picko]'),hid=[...sel].filter(i=>!shown.includes(i)).length;
  a.textContent=shown.length&&shown.every(i=>sel.has(i))?'全不選':'全選';a.disabled=!shown.length;delete o.dataset.arm;o.disabled=!sel.size;o.textContent=`移出 ${sel.size} 位${hid?`（${hid} 位未顯示）`:''}`}
let undoR=null;
function moveOut(ids,rec){flush();undoR=null;if(rec&&!(undoR=recSave(ids)))return;const at=now();put(ids.map(i=>['p:'+i,{...get('p:'+i),out:at}]));sel=null;undo=ids;drawList();scrollTo(0,0)}

// ---------- 單床 ----------
const hot=t=>esc(t).replace(/(\d{2}(?:\.\d+)?)(?=\s*(?:C\b|°C|℃)?\s*\()/g,(m,v)=>+v>=38&&+v<46?`<span class="ab">${m}</span>`:m); // 體溫 38.0 以上標紅
const vals=t=>{const T=terms(),ab=s=>/\s[HL](\s|$)/.test(s);
  if(/^\s*BT\s*[:：]/i.test(t))return hot(t);
  if(/\[\d{1,2}\/\d{1,2}/.test(t))return t.split(/,\s*(?=\[)/).map((x,i,a)=>`<span class="${ab(x)?'ab':''} ${x.length<34?'v':''}">${hl(x,T)}${i<a.length-1?',':''}</span>`).join(' ');
  return hl(t,T)};
const cm=t=>`<div class="cm">${hl(t.replace(/^=>\s*/,''),terms())}</div>`;
function block(b){const T=terms();
  if(b.k==='p')return /^=>/.test(b.v)?cm(b.v):`<p>${hl(noKeep(b.v),T)}</p>`;
  if(b.k==='ul')return `<ul>${b.v.map(x=>`<li>${vals(x)}</li>`).join('')}</ul>`;
  if(b.k==='pre')return b.v.map(x=>{const m=x.match(/^\s*[＜<]\s*(.+?)\s*[＞>]\s*$/);return !x.trim()?'':m?`<h4>${esc(m[1])}</h4>`:/^\s*=>/.test(x)?cm(x.trim()):`<div class="ln">${vals(x)}</div>`}).join('');
  if(/problem/i.test(b.h[0]||''))return b.v.map(r=>`<div class="pb"><h5>${hl(r[0],T)}</h5>`+[1,2].map(j=>{const v=lines(r[j]||'');return v.length?`<div><b>${esc(b.h[j])}</b><ul>${v.map(x=>`<li>${hl(x,T)}</li>`).join('')}</ul></div>`:''}).join('')+'</div>').join('');
  return `<div class="tb"><table><tr>${b.h.map(c=>`<th>${esc(c)}</th>`).join('')}</tr>${b.v.map(r=>`<tr>${r.map(c=>`<td>${lines(c).map(x=>hl(x,T)).join('<br>')}</td>`).join('')}</tr>`).join('')}</table></div>`}
let cur=null,curDay='';
// ---------- 手動改床位與主治 ----------
// 病人資料的 ed：{ bed:[手動值, 清單上的值], vs:[手動值, 清單上的值] }。之後的清單和手動值相同就自動清掉，不同時在匯入確認頁列出
const bNo=b=>fixBed(b).replace(/^[A-Za-z0-9]{2,4}\s+(?=\d)/,''),same=(f,a,b)=>f==='bed'?bNo(a)===bNo(b)&&(!ward(a)||!ward(b)||ward(fixBed(a))===ward(fixBed(b))):String(a||'')===String(b||'');
let eB=null;
const edOf=p=>Object.fromEntries(Object.entries(p.ed||{}).filter(([f,x])=>same(f,x[0],p[f]))); // 舊版頁面匯入過的，手動值已被蓋掉，不再算數
function setEd(p,o){const x={...get('p:'+p.id)},ed=edOf(x);for(const f in o){if(o[f]===p[f])continue;const from=ed[f]?ed[f][1]:x[f]||'';x[f]=o[f];if(o[f]===from)delete ed[f];else ed[f]=[o[f],from]}if(Object.keys(ed).length)x.ed=ed;else delete x.ed;put([['p:'+p.id,x]])}
const edTxt=ed=>[ed.bed?`床號 ${ed.bed[1]||'空白'}`:'',ed.vs?`主治 ${ed.vs[1]||'空白'}`:''].filter(Boolean).join('、');
const PEN='<svg viewBox="0 0 20 20" width="17" height="17" aria-hidden="true"><path d="M3 17l1-4L14 3l3 3L7 16z M12 5l3 3" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></svg>';
const pen=id=>`<button class="pen" data-ede="${esc(id)}" aria-label="修改床位、主治" title="修改床位、主治">${PEN}</button>`;
function edBox(p,P){const me=eB&&eB.id===p.id,u=a=>[...new Set(a.filter(Boolean))].sort().map(x=>`<option value="${esc(x)}">`).join('');
  const dup=me?'':P.filter(x=>x.id!==p.id&&p.bed&&x.bed===p.bed).map(x=>x.name).join('、');
  return (me?`<form id="edf"><div class="edg"><label>病房<input id="edw" list="edwl" maxlength="4" value="${esc(eB.w)}" autocapitalize="characters" autocomplete="off" placeholder="11D"></label><label>床號<input id="edb" maxlength="8" value="${esc(eB.b)}" autocomplete="off" placeholder="05-1"></label><label class="w">主治<input id="edv" list="edvl" maxlength="20" value="${esc(eB.v)}" autocomplete="off"></label></div><datalist id="edwl">${u(P.map(x=>ward(x.bed)))}</datalist><datalist id="edvl">${u(P.map(x=>x.vs))}</datalist><div id="edm" role="alert"></div><div class="row"><button class="main">儲存</button><button type="button" data-edx>取消</button></div></form>`
    :(edTxt(edOf(p))?`<div class="row"><span class="sub">清單上是${edTxt(edOf(p))}</span><button data-edr="${esc(p.id)}">改回清單的</button></div>`:''))+(dup?`<div class="msg">同一床還有 ${esc(dup)}。</div>`:'')}
function wireEd(p,r){const f=$('edf');if(!f)return;f.oninput=()=>{eB.w=$('edw').value;eB.b=$('edb').value;eB.v=$('edv').value};
  f.onsubmit=e=>{e.preventDefault();const n=s=>s.normalize('NFKC').replace(/\s+/g,' ').trim(),w=wZero(n(eB.w).toUpperCase()),v=n(eB.v),bad=m=>{$('edm').innerHTML=`<div class="msg err">${m}</div>`};let b=n(eB.b).toUpperCase().replace(/^(\d)(?=-|$)/,'0$1');
    const bed=(w?w+' ':'')+b;if(bed!==p.bed){if(w&&!WD.test(w))return bad('病房是 2 到 4 個英文字母或數字，例如 11D。');if(!/^\d[\w-]*$/.test(b))return bad('床號以數字開頭，例如 05-1。')}
    flush();setEd(p,{bed,vs:v});eB=null;drawBed(r)}}
function drawBed(r){const P=pts(),p=P.find(x=>x.r===r);if(!p){location.hash='#list';return}
  if(cur!==p.id){curDay='';oV=false}cur=p.id;const L=shown.includes(p.id)?shown.map(i=>P.find(x=>x.id===i)).filter(Boolean):P,i=L.findIndex(x=>x.id===p.id),D=days(p.id);if(!D.includes(curDay))curDay='';
  const sn=snap(p,curDay),x=curDay&&sn.row?{...p,...sn.row}:p,top=topOf(sn.s),secs=sn.s.filter(s=>s.t&&s.b.length),g=(j,l)=>`<button class="ib" title="${l}" ${L[j]?`data-go="${esc(L[j].r)}"`:'disabled'}>${ic(j<i?'l':'r',l)}</button>`;
  $('v-bed').innerHTML=`<div class="sticky bar"><div class="top">${g(i-1,'上一床')}<div class="who">${esc(p.bed)} ${esc(p.name)}<small>${p.demo?"模擬　":""}${esc(p.age)}　${i+1} / ${L.length}</small></div>${g(i+1,'下一床')}</div><div id="bf">${flags(p.id,1)}</div></div>`+
   (secs.length>1?`<div class="jump">${secs.map((s,j)=>`<button data-jump="s${j}">${esc(s.t)}</button>`).join('')}</div>`:'')+
   `<div class="cols"><div class="c1">`+(x.one?`<p class="one-big">${esc(x.one)}</p>`:'')+
   `<dl>${[['病歷號',p.chart],['主治',x.vs],['科別',x.dept],['住院日',x.adm],...top.hw].filter(x=>x[1]||x[0]==='主治').map(x=>`<dt>${x[0]}</dt><dd>${esc(x[1]||'')}${x[0]==='主治'&&!(eB&&eB.id===p.id)?pen(p.id):''}</dd>`).join('')}</dl>`+edBox(p,P)+
   top.b.map(block).join('')+`</div><div class="c2">`+noteBox(p.id)+`<div id="nl"></div><div id="ck"></div><div id="op"></div></div><div class="c3">`+
   (D.length?`<div class="hist"><label for="hday">查房鵝日期</label><select id="hday">${D.map((d,j)=>`<option value="${d}" ${d===(curDay||p.date)?'selected':''}>${md(d)}${d===p.date?'（最新）':''}</option>`).join('')}</select></div>`:'')+
   (curDay&&curDay!==p.date?`<div class="msg err">這是 ${md(curDay)} 的，不是最新的</div>`:'')+
   secs.map((s,j)=>`<details open id="s${j}"><summary>${esc(s.t)}</summary><div class="in">${s.b.map(block).join('')}</div></details>`).join('')+
   (secs.length?'':'<p class="sub">沒有詳細內容。</p>')+recMsg(p.id)+`<div class="row rcr">${recBox(p,true)}<button class="danger" data-out="${esc(p.id)}">移出這位病人</button></div></div></div>`;
  if($('hday'))$('hday').onchange=e=>{const y=scrollY;flush();curDay=e.target.value===p.date?'':e.target.value;drawBed(r);scrollTo(0,y)};
  wireBox(p.id);drawNL(p.id);wireCk();wireEd(p,r);wireRec()}

// 就地更新，不換掉按鈕：打字後直接點「複製」時，離開輸入框會先重畫，按鈕若被換掉，那一下點擊就會落空
function morph(b,h){const t=document.createElement('template');t.innerHTML=h;const go=(o,n)=>{const O=[...o.childNodes],N=[...n.childNodes];N.forEach((y,i)=>{const x=O[i];if(!x)return o.append(y);if(x.nodeName!==y.nodeName)return x.replaceWith(y);if(x.nodeType!==1){if(x.data!==y.data)x.data=y.data;return}
  for(const a of [...x.attributes])if(!y.hasAttribute(a.name))x.removeAttribute(a.name);for(const a of y.attributes)if(x.getAttribute(a.name)!==a.value)x.setAttribute(a.name,a.value);go(x,y)});O.slice(N.length).forEach(x=>x.remove())};go(b,t.content)}

// ---------- 筆記框與快速片語 ----------
const PH={常用:['無任何不適','無發燒','食慾佳','活動力佳','睡眠可','症狀改善','症狀同前','MBD'],
 症狀:['發燒','咳嗽','流鼻水','痰','喘','喉嚨痛','胸痛','胸悶','噁心','嘔吐','腹痛','腹瀉','便秘','頭痛','頭暈','腰背痛','下肢水腫','皮疹','傷口痛','失眠','疲倦'],
 飲食排泄:['食慾差','進食量少','喝水可','NPO','尿量正常','尿量少','已解便','未解便'],
 家屬:['詢問病情','詢問出院時間','已解釋病情','同意檢查'],
 動向:['今日出院','明日出院','續住院觀察','等報告','待會診'],
 主治:['開藥','停藥','換藥','調劑量','抽血','排影像','會診','可出院']};
for(const c in self.MGDEF.cats)PH[c]=self.MGDEF.cats[c];
const CATS=['常用','症狀','檢查','傷口','活動','飲食排泄','家屬','動向','主治'];
// 沒有自訂過的分類用預設。自訂過的分類，之後新增的預設片語補在後面（便秘跟在腹瀉後），不動原有的；
// 使用者在看得到新片語之後再存過，就照使用者的，刪掉的不會再出現。症狀的版次存 _v，其他分類存 _c
const PHN={症狀:[['便秘'],['胸痛','胸悶','頭暈','噁心','下肢水腫','腰背痛','失眠','疲倦']],常用:[['意識與前日相同','疼痛可控制','可下床']],檢查:[['未使用氧氣','使用鼻導管','使用氧氣面罩','言語清楚','言語不清','左側無力','右側無力']],家屬:[['討論 DNR','已簽署 DNR']],動向:[['轉加護病房','轉院','轉長照機構']]};
for(const c in PHN)if(c!=='症狀')PH[c]=[...PH[c],...PHN[c].flat()];
const phV=(u,c)=>(c==='症狀'?u._v:(u._c||{})[c])||0;
const phr=()=>{const u=get('phr','s')||{},r={...PH,...u};for(const c in PHN)if(u[c]){const L=[...u[c]];PHN[c].slice(phV(u,c)).flat().forEach(w=>{if(L.some(x=>x.replace('祕','秘').includes(w)))return;const i=w==='便秘'?L.indexOf('腹瀉')+1:0;L.splice(i||L.length,0,w)});r[c]=L}return r};
let cat='常用',pre='無',edP=false,dT=0,dSave=null,open=false,clr=null; // clr：剛清除、可復原的文字
// 編輯中的筆記存在 d:病人:e，值為 { k:筆記的鍵, t, at, kind }；新筆記的草稿另存，互不覆蓋
const editing=id=>{const e=get('d:'+id+':e');return e&&e.k?e:null};
const kind=()=>editing(cur)?'e':cat==='主治'?'vs':'n';
const edited=id=>{const e=editing(id);return !!e&&e.t!==(get(e.k)||{}).t};
const unsaved=id=>!!(get('d:'+id+':n')||get('d:'+id+':vs')||edited(id));
const flush=()=>{flushC();flushA();clearTimeout(dT);if(dSave){const f=dSave;dSave=null;f()}};
function noteBox(id){return `<div class="box" id="nb"><div class="edh" id="neh" hidden><span></span><button id="nex">取消編輯</button></div><textarea id="nt" rows="3" aria-label="筆記"></textarea><div class="save"><span id="nst" role="status"></span><button id="nclr" hidden>清除</button><button class="main" id="nsave">存檔</button></div>
  <div class="phw${mS.has('ph')?' on':''}" data-m="ph"><div class="pht"><button data-mn="ph" aria-expanded="${mS.has('ph')}">片語</button><button id="nvs">主治交代</button></div><div class="ml"><div class="head"><select id="ncat" aria-label="片語分類">${CATS.map(c=>`<option>${c}</option>`).join('')}</select><button id="nedp">編輯片語</button></div><div id="nch"></div></div></div></div>`}
function grow(t){t.style.height='auto';t.style.height=Math.max(92,t.scrollHeight+2)+'px'}
function chips(){const L=phr()[cat]||[],b=$('nch');if(!b)return;
  b.innerHTML=edP?L.map((x,i)=>`<div class="ed"><span>${esc(x)}</span><button data-pm="${i}" data-d="-1" ${i?'':'disabled'} aria-label="${esc(x)} 上移">${ic('u','上移')}</button><button data-pm="${i}" data-d="1" ${i<L.length-1?'':'disabled'} aria-label="${esc(x)} 下移">${ic('d','下移')}</button><button class="danger ib" title="刪除" data-px="${i}">${ic('del','刪除')}</button></div>`).join('')+`<div class="ed"><input id="padd" maxlength="40" aria-label="新增片語" placeholder="新增片語"><button id="paddb">新增</button></div>`
   :(cat==='症狀'?`<div class="pre">${['有','無','改善','變差'].map(x=>`<button data-pre="${x}" aria-pressed="${x===pre}">${x}</button>`).join('')}</div>`:'')+`<div class="chips">${L.map((x,i)=>`<button data-ph="${i}">${esc(x)}</button>`).join('')}</div>`;
  if(edP){const add=()=>{const v=$('padd').value.trim();if(v&&!L.includes(v)){savePh([...L,v]);$('padd').focus()}};$('paddb').onclick=add;$('padd').onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing)add()}}}
const savePh=L=>{const u=get('phr','s')||{},n=(PHN[cat]||[]).length;put([['phr',{...u,[cat]:L,...(cat==='症狀'?{_v:n}:n?{_c:{...u._c,[cat]:n}}:{})}]],'s');chips()};
function boxState(id,msg){const t=$('nt'),s=$('nst');if(!t)return;const has=t.value.trim(),e=editing(id),un=has&&(!e||t.value!==(get(e.k)||{}).t),key=mode+id+kind();if(has&&clr&&clr.key===key)clr=null;
  const back=!has&&clr&&clr.key===key;s.className=un?'un':msg?'ok':'';s.textContent=un?'尚未存檔':msg||(back?'已清除':'');$('nsave').disabled=!has;$('nclr').hidden=!has&&!back;$('nclr').textContent=back?'復原':'清除';odr(id)}
function odr(id){const o=$('odr'),t=$('nt');if(o&&t&&id!=='_g')o.textContent=editing(id)?(t.value!==(get(editing(id).k)||{}).t?'修改尚未存檔，輸出的是舊內容':''):t.value.trim()?'尚未存檔，不會輸出':''}
function fill(id){const k=kind(),t=$('nt'),e=editing(id),vs=e?e.kind==='vs':k==='vs';t.value=(get('d:'+id+':'+k)||{}).t||'';$('nb').className='box '+(vs?'vs':'')+(e?' edit':'');$('neh').hidden=!e;$('nvs').hidden=!!e;if(e)$('neh').firstChild.textContent=`編輯 ${when(e.at)} 的${vs?'主治交代':'筆記'}`;$('ncat').value=cat;$('nvs').setAttribute('aria-pressed',k==='vs');$('nedp').textContent=edP?'完成':'編輯片語';
  t.setAttribute('placeholder',vs?'主治交代':'筆記');chips();grow(t);boxState(id)}
function wireBox(id){const t=$('nt');
  const touch=()=>{grow(t);boxState(id);const k='d:'+id+':'+kind(),s=mode;clearTimeout(dT);dSave=()=>{const v=t.value,c=get(k,s)||{},o=c.t||'';if(k.endsWith(':e')){if(c.k&&o!==v)put([[k,{...c,t:v}]],s);return}if(o!==(v.trim()?v:''))put([[k,v.trim()?{t:v}:null]],s)};dT=setTimeout(flush,800)};
  t.oninput=touch;t.onblur=flush;
  $('ncat').onchange=e=>{flush();cat=e.target.value;fill(id)};
  $('nvs').onclick=()=>{flush();cat=cat==='主治'?'常用':'主治';fill(id)};
  $('nedp').onclick=()=>{flush();edP=!edP;fill(id)};
  $('nch').onclick=e=>{const d=e.target.dataset,L=phr()[cat]||[];
    if(d.pre){pre=d.pre;chips()}
    else if(d.ph){let w=L[d.ph];if(cat==='症狀')w=pre==='有'||pre==='無'?pre+w:w+pre;if(cat!=='症狀'||pre==='有')autoX(L[d.ph]);const v=t.value.replace(/[ \t]+$/,'');t.value=v+(v&&!/[；\n]$/.test(v)?'；':'')+w;touch();t.scrollTop=t.scrollHeight}
    else if(d.pm){const a=[...L],i=+d.pm,j=i+ +d.d;[a[i],a[j]]=[a[j],a[i]];savePh(a)}
    else if(d.px)twice(e.target,()=>savePh(L.filter((_,i)=>i!=d.px)))};
  $('nsave').onclick=()=>{const v=t.value;if(!v.trim())return;clearTimeout(dT);dSave=null;const at=now(),k=kind(),e=editing(id);
    if(e){const n=get(e.k),x=v.replace(/\s+$/,'');put([...(n&&n.t===x?[]:[[e.k,{at:e.at,kind:e.kind,...n,t:x,ed:at}]]),['d:'+id+':e',null]]);clr=null;fill(id);if(!t.value)boxState(id,'已更新 '+when(e.at)+' 的筆記');drawNL(id);return}
    put([['n:'+id+':'+uid(),{t:v.replace(/\s+$/,''),at,kind:k}],['d:'+id+':'+k,null]]);t.value='';grow(t);boxState(id,when(at)+' 已存檔');drawNL(id)};
  $('nclr').onclick=()=>{const key=mode+id+kind();if(t.value.trim()){clr={key,t:t.value};t.value=''}else if(clr&&clr.key===key){t.value=clr.t;clr=null}touch();flush()};
  const leave=()=>{clearTimeout(dT);dSave=null;clr=null;put([['d:'+id+':e',null]]);fill(id);drawNL(id)};
  $('nex').onclick=e=>{flush();edited(id)?twice(e.target,leave):leave()};
  fill(id)}
const longN=new Set; // 已展開的長筆記
const SHOW=3; // 預設顯示的筆記數
function noteHTML(n){const E=editing(cur),me=E&&E.k===n.k;
  return `<div class="n ${n.kind==='vs'?'vs':''}"><div class="t">${n.kind==='vs'?'<b>主治</b>':''}<span>${when(n.at)}${n.ed?'　已編輯':''}</span>${me?'<em>編輯中</em>':''}<button class="ib" title="編輯" data-en="${esc(n.k)}" ${E?'disabled':''}>${ic('pen','編輯')}</button><button class="danger ib" title="刪除" data-dn="${esc(n.k)}">${ic('del','刪除')}</button></div><p class="${longN.has(n.k)||terms().length?'':'cl'}">${hl(n.t,terms())}</p>${longN.has(n.k)?`<button data-ln="${esc(n.k)}">收合</button>`:''}</div>`}
function drawNL(id){const L=notes(id),b=$('nl');if(!b)return;const S=open?L:L.filter((n,i)=>i<SHOW||n.k===(editing(id)||{}).k);
  b.innerHTML=S.map(noteHTML).join('')+(L.length>SHOW?`<div class="row"><button data-open>${open?'只顯示最新三筆':`展開全部 ${L.length} 筆`}</button></div>`:'');b.querySelectorAll('p.cl').forEach(p=>{if(p.scrollHeight>p.clientHeight+4)p.insertAdjacentHTML('afterend',`<button data-ln="${p.parentNode.querySelector('[data-en]').dataset.en}">展開全文</button>`)});drawOp()}

// ---------- 查房勾選：與機器鵝書籤同一組題目，存成 MGW1 的欄位格式 ----------
// x:病人:日。pe 題目、tubes、diet、io；au 為片語帶入的值，cp 為沿用上次的題目。沒碰過的題不輸出。
const DEF=self.MGDEF; // tubes.k：勾選當時畫面上有的管路選項，「絕對」只否認這些
const MAPX={未使用氧氣:{k:'Oxygen',v:'room air'},使用鼻導管:{k:'Oxygen',v:'nasal cannula'},使用氧氣面罩:{k:'Oxygen',v:'simple mask'}}; // 手機版自己的片語對應，不在共用定義裡
const ckKey=(id=cur)=>'x:'+id+':'+(mode==='d'&&ep()?ep():day(now()));
let ckK='',cT=0,cP=new Map;
const clone=v=>JSON.parse(JSON.stringify(v));
const getX=k=>{const x=clone(get(k||ckK)||{});x.pe=x.pe||{};x.tubes=x.tubes||{};x.au=x.au||{};x.cp=x.cp||{};return x};
const has=v=>v&&typeof v==='object'?Object.values(v).some(has):!!v;
function setX(f){const o=getX();f(o);for(const k in o.pe)if(!has({...o.pe[k],c:0})&&!(o.pe[k].md||[]).length){delete o.pe[k];delete o.au[k];delete o.cp[k]}
  for(const k in o.au)if(!has(o.au[k]))delete o.au[k];
  put([[ckK,has(o.pe)||has(o.tubes)||o.diet||o.io||Object.keys(o.pe).length?o:null]])}
function trim(v){if(Array.isArray(v)){const a=v.map(trim).filter(has);return a}if(v&&typeof v==='object'){const o={};for(const k in v){const t=trim(v[k]);if(has(t))o[k]=t}return o}return typeof v==='string'?v.trim():v}
function outX(key){const x=getX(key),o={},pe={};let n=0; // 要輸出的內容；沒有內容時為 null
  for(const d of DEF.pe){const it=x.pe[d.k];if(!it)continue;const t=trim({...it,c:''});if(t.md)t.md=t.md.filter(r=>r.n);if(!has(t))continue;if(t.md&&!t.md.length)delete t.md;if(it.c==='絕對')t.c='絕對';pe[d.k]=t;n++}
  if(n)o.pe=pe;const tb=x.tubes,oth=(tb.o||'').trim();if((tb.m||[]).length||oth||tb.c==='絕對'){o.tubes={m:tb.m||[],...(oth?{o:oth}:{}),c:tb.c||'參考',k:tb.k||(tb.c==='絕對'?['CVP','NG','Foley']:DEF.tubes)};n++}
  if(x.diet){o.diet=true;n++}if(x.io){o.io=true;n++}return n?{o,n}:null}
const sel1=(k,f,v,L,l)=>`<select data-k="${esc(k)}" data-x="${esc(f)}" aria-label="${esc(l)}"><option value="">-</option>${(v&&!L.includes(v)?[v,...L]:L).map(x=>`<option ${x===v?'selected':''}>${esc(x)}</option>`).join('')}</select>`;
const inp=(k,f,v,ph,c='',at='')=>`<input class="${c}" data-k="${esc(k)}" data-x="${esc(f)}" value="${esc(v)}" placeholder="${esc(ph)}" aria-label="${esc(k+' '+ph)}" autocomplete="off" autocapitalize="off" ${at}>`;
const chip=(k,f,v,on,t,zh)=>`<button data-k="${esc(k)}" data-cf="${esc(f)}" data-cv="${esc(v)}" aria-pressed="${!!on}">${esc(t)}${zh?` <small>${esc(zh)}</small>`:''}</button>`;
const MMT=['5','5-','4+','4','4-','3+','3','2','1','0'],conf=(k,c)=>`<button class="cfb" data-k="${esc(k)}" data-cf="c" aria-pressed="${c==='絕對'}" aria-label="信心">${c==='絕對'?'絕對':'參考'}</button>`;
function ckItem(d,x){const k=d.k,it=x.pe[k]||{},ft=(ph='補充文字')=>inp(k,'f',it.f||'',ph,'w');let h='';
  if(d.t==='s'||d.t==='cons'){h=`<div class="chips">${d.o.map(o=>chip(k,'v',o[0],it.v===o[0],o[0],o[1])).join('')}</div>`;
    if(d.t==='cons')h+=`<div class="ln2"><span>GCS</span>${[['E',['4','3','2','1','C']],['V',['5','4','3','2','1','T']],['M',['6','5','4','3','2','1']]].map(([f,L])=>`<label>${f}${sel1(k,f,it[f]||'',L,'GCS '+f)}</label>`).join('')}</div>`;if(d.ft)h+=ft()}
  else if(d.t==='m')h=`<div class="chips">${d.o.map(o=>chip(k,'m',o[0],(it.m||[]).includes(o[0]),o[0],o[1])).join('')}</div>`+(d.ft?ft():'');
  else if(d.t==='lr')h=`<div class="ln2">${[['L','左'],['R','右']].map(([f,z])=>`<label>${z}${sel1(k,f,it[f]||'',['+','-','±'],k+' '+z)}</label>`).join('')}</div>`;
  else if(d.t==='mp')h=`<div class="ln2">${[['UR','右上'],['UL','左上'],['LR','右下'],['LL','左下']].map(([f,z])=>`<label>${z}${sel1(k,f,it[f]||'',MMT,k+' '+z)}</label>`).join('')}</div>`;
  else if(d.t==='txt')h=inp(k,'v',it.v||'','Skin: dry','w');
  else if(d.t==='g')h=d.r.map(r=>`<div class="sg"><span>${esc(r[0])} <small>${esc(r[1])}</small></span><div class="chips">${r[2].map(o=>chip(k,'g.'+r[0],o,(it.g||{})[r[0]]===o,o)).join('')}${r[3]?`<label class="mm">${r[3]}${sel1(k,'x.'+r[0],(it.x||{})[r[0]]||'',MMT,r[3])}</label>`:''}</div></div>`).join('')+ft();
  else if(d.t==='dr')h=(it.md||[]).map((r,i)=>`<div class="dr">${inp(k,`md.${i}.n`,r.n||'','種類(部位)，例如 JP(左腹)','w','list="tubl"')}<label>昨日${inp(k,`md.${i}.y`,r.y||'','ml','ml','inputmode="decimal"')}</label><label>今日${inp(k,`md.${i}.t`,r.t||'','ml','ml','inputmode="decimal"')}</label>${sel1(k,`md.${i}.q`,r.q||'',DEF.color,'性狀')}<button class="danger" data-k="${k}" data-cf="mdx" data-cv="${i}" title="刪除">${ic('del','刪除')}</button>${r.n?'':'<small class="need">沒填名稱不會輸出</small>'}</div>`).join('')+
    `<div class="chips"><button data-k="${k}" data-cf="mda">新增計量管</button></div><div class="dr"><span>不計量</span>${inp(k,'n',it.n||'','Penrose、傷口滲液','w')}<label>量${sel1(k,'a',it.a||'',DEF.amt,'量')}</label><label>性狀${sel1(k,'q',it.q||'',DEF.color,'性狀')}</label></div>`+ft();
  return `<div class="ci ${has({...it,c:0})?'':'em'}"><div class="ch"><b>${esc(k)} <small>${esc(d.zh)}</small></b>${x.au[k]?`<button class="tg" data-k="${esc(k)}" data-cf="aux">取消帶入</button>`:x.cp[k]?`<button class="tg" data-k="${esc(k)}" data-cf="cpx">${esc(x.cp[k])}，取消</button>`:''}${/data-x="f"/.test(h)?`<button class="sup" data-sup>補充</button>`:''}${conf(k,it.c)}</div>${h}</div>`}
const ckDay=k=>{const d=k.split(':')[2];return d[0]==='k'?when(+d.slice(1)):md(d)};
const prevX=()=>{const p='x:'+cur+':';return [...E[mode].keys()].filter(k=>k.startsWith(p)&&k<ckK&&outX(k)).sort().pop()};
const ckT=r=>'查房勾選'+(r?`　已填 ${r.n} 題`:'');
const tubT=t=>{const L=[...(t.m||[]),(t.o||'').trim()].filter(Boolean);return 'Tubes 管路'+(L.length?'　'+esc(L.join('、')):'')+(t.c==='絕對'?`　${L.length?'':'無　'}絕對`:'')}; // 收起來也看得到勾了什麼
function drawCk(){const b=$('ck');if(!b)return;const x=getX(),r=outX(),pv=prevX(),tb=x.tubes,n=s=>{const c=DEF.pe.filter(d=>!!d.S===s&&r&&r.o.pe&&r.o.pe[d.k]).length;return c?`　已填 ${c} 題`:''},a=b.contains(document.activeElement)?[...b.querySelectorAll('button,summary')].indexOf(document.activeElement):-1;
  b.innerHTML=sec('ck',ckT(r),`${pv?`<div class="row"><button data-cf="cp">沿用上次（${ckDay(pv)}）</button></div>`:''}`+
    sec('med','PE 內科區'+n(false),DEF.pe.filter(d=>!d.S).map(d=>ckItem(d,x)).join(''))+sec('sur','PE 外科區'+n(true),DEF.pe.filter(d=>d.S).map(d=>ckItem(d,x)).join(''))+
    sec('tub',tubT(tb),`<div class="ci"><div class="ch"><b>管路</b>${conf('tubes',tb.c)}</div><div class="chips">${DEF.tubes.map(t=>chip('tubes','m',t,(tb.m||[]).includes(t),t)).join('')}</div>${inp('tubes','o',tb.o||'','其他管路','w')}</div>`)+
    `<div class="chips">${chip('','diet','',x.diet,'顯示 Diet')}${chip('','io','',x.io,'顯示 I/O')}</div>${r?'<div class="row"><button class="danger" data-cf="clr">全部清除</button></div>':''}`)+
    `<datalist id="tubl">${['Hemovac','Mini-Homovac','J-P drain','Chest tube','pig-tail','PCN','Rubber drain(R-D)','T-tube','EVD','lumbar drain','VAC'].map(t=>`<option value="${t}">`).join('')}</datalist>`;
  if(a>=0){const e=b.querySelectorAll('button,summary')[a];if(e)e.focus({preventScroll:true})}}
// 手動改過的欄位不再算是帶入或沿用
function edit(o,k,f,v){if(k==='tubes'){o.tubes[f]=v;return}const it=o.pe[k]=o.pe[k]||{},p=f.split('.'),l=p.pop();let t=it;for(const s of p)t=t[s]=t[s]||{};t[l]=v;delete o.cp[k];
  const u=o.au[k];if(u){if(p[0]==='g'){if(u.g)delete u.g[l]}else if(f in u)delete u[f]}}
const flushC=()=>{clearTimeout(cT);if(!cP.size)return;const P=[...cP.values()];cP.clear();setX(o=>P.forEach(([k,f,v])=>edit(o,k,f,v)))};
function ckClick(b){const {k,cf,cv}=b.dataset;flushC();
  if(cf==='clr')return twice(b,()=>{put([[ckK,null]]);drawCk();drawOp()});
  if(cf==='mdx')return twice(b,()=>{setX(o=>{o.pe[k].md.splice(+cv,1)});drawCk();drawOp()});
  setX(o=>{const it=k==='tubes'?o.tubes:o.pe[k]||{};
    if(cf==='cp'){const pv=prevX(),x=getX(pv);if(!pv)return;for(const j in x.pe)if(!o.pe[j]){o.pe[j]=x.pe[j];(o.pe[j].md||[]).forEach(r=>{delete r.y;delete r.t});o.cp[j]=ckDay(pv)}
      if(!has(o.tubes))o.tubes=x.tubes;o.diet=o.diet||x.diet;o.io=o.io||x.io}
    else if(cf==='diet'||cf==='io')o[cf]=!o[cf];
    else if(cf==='c'){const c=it.c==='絕對'?'參考':'絕對';if(k==='tubes'){o.tubes.c=c;o.tubes.k=DEF.tubes}else (o.pe[k]=it).c=c}
    else if(cf==='aux'){const u=o.au[k];if(it.v===u.v)delete it.v;if(it.f===u.f)delete it.f;if(u.m)it.m=(it.m||[]).filter(m=>!u.m.includes(m));for(const g in u.g||{})if((it.g||{})[g]===u.g[g])delete it.g[g];delete o.au[k]}
    else if(cf==='cpx'){delete o.pe[k];delete o.cp[k]}
    else if(cf==='mda'){(o.pe[k]=it).md=[...(it.md||[]),{n:''}]}
    else if(cf==='m'){const m=it.m||[],on=m.includes(cv),u=o.au[k];if(k==='tubes'){o.tubes.k=DEF.tubes;o.tubes.m=on?m.filter(x=>x!==cv):DEF.tubes.filter(x=>x===cv||m.includes(x));return}
      const L=DEF.pe.find(d=>d.k===k).o.map(x=>x[0]);(o.pe[k]=it).m=on?m.filter(x=>x!==cv):L.filter(x=>x===cv||m.includes(x));delete o.cp[k];if(u&&u.m)u.m=u.m.filter(x=>x!==cv)}
    else{const p=cf.split('.'),v=p[1]?(it.g||{})[p[1]]:it.v;edit(o,k,cf,v===cv?'':cv)}});
  drawCk();drawOp()}
// 點片語時帶入對應的題目；只補空白或取代先前帶入的值，手動填的不動
const CLASH={Extremity:[['normal'],['cyanosis','edema','amputation','redness','swelling','cold','pulse decreased','pulse absent']],Abdomen:[['soft'],['rigid']]};
function autoX(w){const r=DEF.map[w]||MAPX[w];if(!r||!$('ck'))return;flushC();setX(o=>{const it=o.pe[r.k]=o.pe[r.k]||{},u=o.au[r.k]=o.au[r.k]||{};
    for(const f of ['v','f'])if(r[f]&&(!it[f]||(f==='v'&&it.v===u.v))){it[f]=r[f];u[f]=r[f]}
    for(const g in r.g||{}){it.g=it.g||{};u.g=u.g||{};if(!it.g[g]||it.g[g]===u.g[g])it.g[g]=u.g[g]=r.g[g]}
    for(const m of r.m||[]){it.m=it.m||[];u.m=u.m||[];if(it.m.includes(m))continue;const C=CLASH[r.k]||[],i=C.findIndex(c=>c.includes(m)),bad=i<0?[]:C[1-i];
      if(it.m.some(x=>bad.includes(x)&&!u.m.includes(x)))continue;const L=DEF.pe.find(d=>d.k===r.k).o.map(x=>x[0]);it.m=L.filter(x=>x===m||(it.m.includes(x)&&!bad.includes(x)));u.m=[...u.m.filter(x=>!bad.includes(x)),m]}
    if(!has(u))delete o.au[r.k]});drawCk();drawOp()}
function wireCk(){ckK=ckKey();const b=$('ck');
  b.onclick=e=>{const t=e.target.closest('[data-cf],[data-sup]');if(!t)return;if('sup' in t.dataset){const c=t.closest('.ci');c.classList.add('sf');c.querySelector('[data-x=f]').focus()}else ckClick(t)};
  b.oninput=e=>{const {k,x}=e.target.dataset;if(!x)return;cP.set(k+'|'+x,[k,x,e.target.value]);clearTimeout(cT);cT=setTimeout(()=>{flushC();drawOp()},600)};
  b.onchange=e=>{if(!e.target.dataset.x)return;flushC();const s=e.target.closest('.ci');b.querySelector('[data-o=ck]>summary').textContent=ckT(outX());if(e.target.dataset.k==='tubes')b.querySelector('[data-o=tub]>summary').innerHTML=tubT(getX().tubes);if(s&&e.target.dataset.k!=='tubes')s.classList.toggle('em',!has({...getX().pe[e.target.dataset.k],c:0}));const g=s&&s.querySelector('.tg');if(g&&!getX().au[e.target.dataset.k])g.remove();if(/^md\.\d+\.n$/.test(e.target.dataset.x)){const m=e.target.closest('.dr').querySelector('.need');if(m)m.hidden=!!e.target.value.trim()}drawOp()};
  drawCk();drawOp()}

// ---------- 輸出：只有筆記時為純文字；含查房勾選時為 MGW1，貼到機器鵝書籤 ----------
let oN=true,oX=true,oV=false,oR='t';
const pack=(head,mid,j)=>[head,...(mid?[mid]:[]),'MGW1 '+JSON.stringify(j),'【機器鵝結束】'].join('\n');
// 單一病人的查房區塊：只看病人代號與選項，不依賴目前畫面，之後批次匯出可直接呼叫
function roundText(id,{n:wn=true,x:wx=true,v:wv=false,all=false,full=false}={}){const p=get('p:'+id),L=notes(id).filter(n=>(all||n.at>=since())&&(n.kind==='vs'?wv:wn)),x=wx?outX(ckKey(id)):null,mix=wn||x||full,T=L.map(n=>n.kind==='vs'&&mix?{...n,t:'主治交代：'+n.t}:n);
  if(!x&&!(full&&T.length))return copyText(p,T);const body=copyText(p,T).split('\n').slice(1).join('\n');
  return pack('【機器鵝查房】'+who(p),body,{t:'round',d:day(now()),...(p.chart?{c:p.chart}:{}),n:p.name,v:VER,...(x?x.o:{})})}
// 全部病人：有勾選要輸出時，每位都用完整區塊，依床號接起來；只有筆記時為純文字
function allOut(){const o={n:oN,x:oX,v:gV,all:oR==='a'},P=pts(),I=P.map(p=>{const L=notes(p.id).filter(n=>o.all||n.at>=since());return {p,n:L.filter(n=>n.kind!=='vs').length,v:L.filter(n=>n.kind==='vs').length,x:outX(ckKey(p.id))}});
  o.x=o.x&&I.some(i=>i.x);o.full=o.x;I.forEach(i=>i.t=roundText(i.p.id,o));return {I,o,text:I.map(i=>i.t).filter(Boolean).join('\n\n')}}
let gV=false;
function drawOpAll(b){const {I}=allOut(),c=f=>I.filter(f).length,on=I.filter(i=>i.t),no=I.filter(i=>!i.t),dr=I.filter(i=>unsaved(i.p.id)),t=(k,s,l,n)=>`<button data-ok="${k}" aria-pressed="${s&&!!n}" ${n?'':'disabled'}>${l}${n?` ${n} 床`:''}</button>`,nm=L=>L.map(i=>`<a href="#bed-${esc(i.p.r)}">${esc(i.p.bed)} ${esc(i.p.name)}</a>`).join('、');
  const sm=[oN&&c(i=>i.n)?`筆記 ${c(i=>i.n)} 床`:'',oX&&c(i=>i.x)?`查房勾選 ${c(i=>i.x)} 床`:'',gV&&c(i=>i.v)?`主治交代 ${c(i=>i.v)} 床`:''];
  morph(b,`<button class="main wide" data-cpall ${on.length?'':'disabled'}>複製全部病人${on.length?`（${on.length} 床）`:''}</button>`+opt(sm,`<div class="chips">${t('n',oN,'筆記',c(i=>i.n))}${t('x',oX,'查房勾選',c(i=>i.x))}${t('v',gV,'主治交代',c(i=>i.v))}</div><div class="row"><div class="seg"><button data-or="t" aria-pressed="${oR==='t'}">${mode==='d'?'本班':'今日'}</button><button data-or="a" aria-pressed="${oR==='a'}">全部筆記</button></div></div>`)+
    (dr.length?`<p class="sub">這幾床尚未存檔，不會輸出：${nm(dr)}</p>`:'')+(no.length?`<p class="no">還沒寫的有 ${no.length} 床：${nm(no)}</p>`:I.length?'':'<p class="no">還沒有病人</p>')+
    (on.length?sec('gpv',`預覽　${on.length} 床`,on.map(i=>`<div class="n"><a href="#bed-${esc(i.p.r)}"><b>${esc(i.p.bed)} ${esc(i.p.name)}</b></a>${oX&&i.x?`<span class="tagn">勾選 ${i.x.n} 題</span>`:''}${notes(i.p.id).filter(n=>(oR==='a'||n.at>=since())&&(n.kind==='vs'?gV:oN)).reverse().map(n=>`<p>${n.kind==='vs'?'〔主治〕':''}<span class="sub">${when(n.at)}</span>\n${esc(n.t)}</p>`).join('')}</div>`).join('')):'')+(on.length?kitBatch():''))}
const opt=(L,h)=>`<div class="opw${mS.has('op')?' on':''}" data-m="op"><div class="ops"><span>${oR==='a'?'全部筆記':mode==='d'?'本班':'今日'}：${L.filter(Boolean).join('、')||'沒有內容'}</span><button class="lk" data-mn="op" aria-expanded="${mS.has('op')}">調整</button></div><div class="ml">${h}</div></div>`;
function drawOp(){const b=$('op');if(!b)return;if($('im4').contains(b))return drawOpAll(b);const L=notes(cur).filter(n=>oR==='a'||n.at>=since()),v=L.filter(n=>n.kind==='vs').length,n=L.length-v,x=outX(ckK),t=(k,on,l,c)=>`<button data-ok="${k}" aria-pressed="${on&&!!c}" ${c?'':'disabled'}>${l}${c?' '+c:''}</button>`;
  morph(b,`<h3>輸出</h3><button class="main wide" data-cp ${(oN&&n)||(oX&&x)||(oV&&v)?'':'disabled'}>複製</button>`+opt([oN&&n?`筆記 ${n}`:'',oX&&x?`查房勾選 ${x.n}`:'',oV&&v?`主治交代 ${v}`:''],`<div class="chips">${t('n',oN,'筆記',n)}${t('x',oX,'查房勾選',x?x.n:0)}${t('v',oV,'主治交代',v)}</div><div class="row"><div class="seg"><button data-or="t" aria-pressed="${oR==='t'}">${mode==='d'?'本班':'今日'}</button><button data-or="a" aria-pressed="${oR==='a'}">全部筆記</button></div></div>`)+'<p class="sub" id="odr"></p>');odr(cur)}
// 複製格式：床號 病歷號 姓名，之後每筆為時間一行、原文照抄，由早到晚；主治交代不混入
const who=p=>[p.bed||(p.chart?'':'無床號'),p.chart,p.name].filter(Boolean).join(' '); // 第一行：床號與病歷號都沒有時寫「無床號」
function copyText(p,L){L=[...L].reverse();return L.length?[who(p),...L.flatMap(n=>[when(n.at).replace(/^(\d+)\/(\d+)/,(m,a,b)=>z(a)+'/'+z(b)),n.t])].join('\n'):''}

function gAsked(b){if(!isG())return;gAsk=true;if(b){if(!$('rows').querySelector('[href="#reg"]'))$('rows').insertAdjacentHTML('beforeend',askReg())}else if(!$('ao').querySelector('[href="#reg"]'))$('ao').insertAdjacentHTML('beforeend',askReg())}
async function copy(b,t,none){const l=b.dataset.l||(b.dataset.l=b.textContent);let m=none;if(t)try{await navigator.clipboard.writeText(t);m='已複製'}catch(e){const a=document.createElement('textarea');a.value=t;document.body.append(a);a.select();m=document.execCommand('copy')?'已複製':'無法複製';a.remove()}b.textContent=m;clearTimeout(b.cT);b.cT=setTimeout(()=>b.isConnected&&(b.textContent=l),1800)}
function drawNotes(){cur='_g';$('v-notes').innerHTML=noteBox('_g')+'<div id="nl"></div>';wireBox('_g');drawNL('_g')}

// ---------- 接病人：a:代號，與清單的病人不相連 ----------
// 值為 { _:{ n:名稱, at:建立時間, auto:1 名稱未改過, c、nm:舊版帶來的病歷號與姓名 }, 題目:{ c:[選項], t:補充, a:1 由主訴帶入, d:1 預設值 } }
// 未問的題不存在，也不輸出；d 不算已填
const ADM=self.MGADM;let aF=new Map,aT=0,aR='';
const aVof=id=>get('a:'+id)||{},aV=()=>aVof(cur);
const adms=()=>[...E[mode]].filter(([k])=>/^a:z/.test(k)).map(([k,v])=>({id:k.slice(2),v,m:v._||{}})).sort((a,b)=>(a.m.at||0)-(b.m.at||0));
function newAdm(){const used=new Set(adms().map(x=>x.m.n));let i=1;while(used.has('新 '+i))i++;const id='z'+uid();put([['a:'+id,{_:{n:'新 '+i,at:now(),auto:1},'基本/住院日':{t:day(now()),d:1}}]]);location.hash='#adm-'+id}
// 舊版存在病人底下的接病人內容，改成獨立的一份；代號固定，兩台裝置同時做也不會重複
function moveAdm(){const ops=[];for(const s of ['m','d']){ops.length=0;for(const [k,v] of [...E[s]])if(/^a:[cx]/.test(k)){const pid=k.slice(2),p=get('p:'+pid,s)||{},z1='a:z'+pid.replace(/\W/g,'_');if(!get(z1,s))ops.push([z1,{...aOld(p),...v,_:{n:[p.bed,p.name].filter(Boolean).join(' ')||'未命名',at:now(),...(p.chart?{c:p.chart}:{}),...(p.name?{nm:p.name}:{})}}]);ops.push([k,null])}if(ops.length)put([...ops],s)}}
function aOld(p){const o={},dp=p.dept||'',sp=/外|骨|泌尿/.test(dp)?'外科':/兒/.test(dp)?'兒科':/內|心臟|腎|胸腔|腫瘤|血液|感染|風濕/.test(dp)?'內科':'',m=String(p.adm||'').match(/(\d{1,2})\/(\d{1,2})/),ref=p.date||day(now());
  if(sp)o['基本/專科']={c:[sp],d:1};if(/兒/.test(dp))o['基本/表單']={c:['小兒'],d:1};if(m){const t=z(m[1])+'-'+z(m[2]);o['基本/住院日']={t:(+ref.slice(0,4)-(t>ref.slice(5)?1:0))+'-'+t,d:1}}return o}
const aHas=v=>!!v&&((v.c||[]).length>0||!!(v.t||'').trim());
const flushA=()=>{clearTimeout(aT);if(!aF.size)return;const P=[...aF];aF=new Map;setA(o=>P.forEach(([k,t])=>{const v=o[k]=o[k]||{};v.t=t;delete v.a;delete v.d}))};
function setA(f){const o=clone(aV());if(!o._)return;f(o);for(const k in o)if(k!=='_'&&!aHas(o[k]))delete o[k];put([['a:'+cur,o]])}
const aSp=v=>((v['基本/專科']||{}).c||[])[0]||'',kid=v=>{const f=((v['基本/表單']||{}).c||[])[0];return f?f==='小兒':aSp(v)==='兒科'};
const aSecs=v=>ADM.S.filter(s=>!s.f||(s.f==='k')===kid(v));
const aGrp=(s,v)=>s.G.filter(g=>!g.sur||aSp(v)==='外科');
const aKey=(s,g,q)=>s.s+(s.f==='k'?'兒':'')+'/'+(g?g.g+'/':'')+q.k;
const aShow=(s,q,v)=>{const x=(n)=>((v[s.s+'/'+n]||{}).c||[])[0];return q.if?x(q.if[0])===q.if[1]:!q.aq||!kid(v)||aHas(v[s.s+'/'+q.k])};
const aItems=(s,v)=>s.G?aGrp(s,v).flatMap(g=>g.q.map(q=>[aKey(s,g,q),q,g])):s.q.filter(q=>aShow(s,q,v)).map(q=>[aKey(s,null,q),q,null]);
function aText(q,x){if(!aHas(x))return '';const c=x.c||[],t=(x.t||'').trim().replace(/\s*\n\s*/g,'；');
  if(q.t==='tri')return c[0]==='有'&&t?'有，'+t:c[0]||'';if(q.t==='dur')return t&&c[0]?t+' '+c[0]:'';return [c.join('、'),t].filter(Boolean).join('，')}
const aN=(s,v)=>aItems(s,v).filter(([k,q])=>!(v[k]||{}).d&&aText(q,v[k])).length;
const aCount=v=>aSecs(v).reduce((n,s)=>n+aN(s,v),0);
// 成人版與小兒版：頁首切換，存 基本/表單；沒切換過時，專科為兒科用小兒版，其他用成人版。兩版題目的鍵不同，切換不會互相覆蓋
const aVer=k=>k?'小兒版':'成人版',aAny=v=>Object.keys(v).some(k=>k!=='_'&&k!=='基本/表單'&&!v[k].d&&aHas(v[k]));
const aOth=v=>ADM.S.filter(s=>s.f&&(s.f==='k')!==kid(v)).map(s=>[s.s,aN(s,v)]).filter(x=>x[1]); // 另一版已填的題數
const aWarn=v=>{const L=aOth(v);return L.length?`${aVer(!kid(v))}另有 ${L.reduce((n,x)=>n+x[1],0)} 題不會輸出（${L.map(x=>x[0]+' '+x[1]).join('、')}）`:''};
function admText(id){const v=aVof(id),m=v._||{},L=[];
  aSecs(v).forEach(s=>aItems(s,v).forEach(([k,q,g])=>{const t=aText(q,v[k]);if(t&&!v[k].d&&!/^基本\/(專科|住院日)$/.test(k))L.push(`${s.s}／${g?g.g+' / ':''}${q.k}：${t}`)}));
  const d=(v['基本/住院日']||{}).t,sp=aSp(v);if(!L.length)return '';const F=v['基本/表單']||{},f=((F.c||[]).length&&!F.d)||kid(v)||aSecs(v).some(s=>s.f&&aN(s,v))?(kid(v)?'小兒':'成人'):'';if(f)L.unshift('基本／表單：'+f); // 版本：prompt 以這一行為準；沒切換也沒填過該版題目時不寫，由 prompt 判斷

  return pack('【機器鵝接病人】'+(m.n||''),L.join('\n'),{t:'adm',...(d?{d}:{}),...(m.c?{c:m.c}:{}),...(m.nm?{n:m.nm}:{}),v:VER,...(sp?{spec:sp}:{}),...(f?{form:f}:{})})}
const toks=t=>(t||'').split(/[、，,]/).map(x=>x.trim());
// 病名鈕：把病名加進或移出補充文字，手打的內容不動
function aName(k,o){flushA();setA(a=>{const x=a[k];if(!x)return;const t=(x.t||'').trim();if(toks(t).includes(o)){const p=t.split(/([、，])/),i=p.findIndex(y=>y.trim()===o);p.splice(i?i-1:0,2);x.t=p.join('').trim()}else{const T=t.split(/([、，])/),N=ADM.S.flatMap(s=>s.q||[]).find(q=>q.nm&&q.nm.includes(o)).nm;let i=-1;T.forEach((y,j)=>{if(N.includes(y.trim()))i=j});if(i<0)x.t=o+(t?'，'+t:'');else{T.splice(i+1,0,'、',o);x.t=T.join('')}}});drawAdm(aR)}
function aItem(k,q,x){x=x||{};const c=x.c||[],bt=(o,l)=>`<button data-a="${esc(k)}" data-av="${esc(o)}" aria-pressed="${c.includes(o)}">${esc(l||o)}</button>`,
    tx=(ph,ty='text',at='')=>`<input type="${ty}" class="w" data-at="${esc(k)}" value="${esc(x.t||'')}" placeholder="${esc(ph||'')}" aria-label="${esc(q.k+' '+(ph||''))}" autocomplete="off" autocapitalize="off" ${at}>`,tag=x.a?'<small class="tg2">由主訴帶入</small>':'';
  if(q.t==='tri')return `<div class="ai tri"><div class="al"><span>${esc(q.k)}${tag}</span><div class="seg">${bt('有')}${bt('否認')}</div></div>${q.hi?`<small>${esc(q.hi)}</small>`:''}${c[0]==='有'?(q.nm?`<div class="chips">${q.nm.map(o=>`<button data-am="${esc(k)}" data-av="${esc(o)}" aria-pressed="${toks(x.t).includes(o)}">${esc(o)}</button>`).join('')}</div>`:'')+tx(q.ph||'補充'):''}</div>`;
  if(q.t==='sel')return `<div class="ai">${q.nl?`<div class="chips"><button data-an="${esc(k)}" aria-pressed="${c[0]===q.nl}">${esc(q.nl)}</button></div>`:''}<div class="al"><span>${esc(q.k)}</span><select data-as="${esc(k)}" aria-label="${esc(q.k)}"><option value="">未問</option>${q.o.map(o=>`<option ${c[0]===o?'selected':''}>${esc(o)}</option>`).join('')}</select></div></div>`;
  if(q.t==='date')return `<div class="ai"><div class="al"><span>${esc(q.k)}${tag}</span>${tx('','date')}</div></div>`;
  if(q.t==='dur')return `<div class="ai"><div class="al"><span>${esc(q.k)}</span>${tx('數字','text','inputmode="decimal"')}</div><div class="chips">${q.o.map(o=>bt(o)).join('')}</div></div>`;
  if(q.t==='ta')return `<div class="ai"><span class="lb">${esc(q.k)}</span><textarea rows="2" data-at="${esc(k)}" aria-label="${esc(q.k)}">${esc(x.t||'')}</textarea></div>`;
  if(q.t==='tx')return `<div class="ai"><div class="al"><span>${esc(q.k)}</span>${tx(q.ph)}</div></div>`;
  return `<div class="ai"><span class="lb">${esc(q.k)}${tag}${q.hi?` <small>${esc(q.hi)}</small>`:''}${q.max?` <small>最多 ${q.max} 個</small>`:''}</span>${q.o.length?`<div class="chips${/^MP /.test(q.k)?' mp':''}">${q.o.filter(o=>!q.ao||!q.ao.includes(o)||c.includes(o)||!kid(aV())).map(o=>bt(o)).join('')}</div>`:''}${q.t==='pe'||q.ph?tx(q.ph||'其他發現'):''}</div>`}
const aTi=(t,n)=>t+(n?`　已填 ${n} 題`:'');
function drawAdm(id){const v0=$('v-adm');if(!(get('a:'+id)||{})._){location.hash='#list';return}cur=aR=id;const v=aV(),ae=document.activeElement,B=v0.contains(ae)?[...v0.querySelectorAll('button,summary')].indexOf(ae):-1;
  const bulk=(s,g)=>`<div class="row"><button data-ab="${esc(s.s+'|'+(g?g.g:''))}">${g?'其餘都問過，皆否認':'其餘疾病都問過，皆否認'}</button></div>`;
  v0.innerHTML=`<div class="sticky bar"><div class="top"><a class="btn" href="${isG()?'#admit':'#adms'}">全部</a><div class="who">接病人<small>${aVer(kid(v))}</small></div><div class="seg" role="group" aria-label="表單版本">${['成人','小兒'].map(x=>`<button data-af="${x}" aria-pressed="${kid(v)===(x==='小兒')}">${x}版</button>`).join('')}</div></div></div>${rxBox()}<div class="ai"><div class="al"><span>代號<small>建議填病歷號</small></span><input class="w" id="anm" maxlength="30" aria-label="代號" autocomplete="off" value="${esc(v._.n)}"></div></div>${aWarn(v)?`<p class="aw">${aWarn(v)}</p>`:''}`+
   aSecs(v).map(s=>{const o='a'+ADM.S.findIndex(x=>x.s===s.s),h=s.G?aGrp(s,v).map((g,i)=>sec(o+'.'+g.g,aTi(esc(g.g),g.q.filter(q=>aText(q,v[aKey(s,g,q)])).length),g.q.map(q=>aItem(aKey(s,g,q),q,v[aKey(s,g,q)])).join('')+(s.bulk?bulk(s,g):''),!!g.sur)).join(''):s.q.map((q,i)=>(aShow(s,q,v)?aItem(aKey(s,null,q),q,v[aKey(s,null,q)]):'')+(s.bulk===i+1?bulk(s):'')).join('');return sec(o,aTi(s.s,aN(s,v)),h,!!s.on)}).join('')+
   `<div id="ao"></div><div class="row"><button class="danger" data-axs="${esc(id)}">刪除這一份</button></div>`+fb();
  if(B>=0){const e=v0.querySelectorAll('button,summary')[B];if(e)e.focus({preventScroll:true})}drawAo()}
// ---------- 從手機傳到電腦：電腦出數字，手機輸入。內容用電腦的公鑰加密，後端只經手密文 ----------
// 只給不同步的人用（沒登入，或 lv5 以下）；寬度 900 以上當電腦，以下當手機。rX：電腦端；tX：手機端
let rX=null,tX=null;const b64=b=>{let s='';for(const x of new Uint8Array(b))s+=String.fromCharCode(x);return btoa(s)},un64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0)),EC={name:'ECDH',namedCurve:'P-256'},S6=s=>String(s).normalize('NFKC').replace(/\D/g,'');
const ecKey=async(pub,priv)=>crypto.subtle.deriveKey({name:'ECDH',public:pub},priv,{name:'AES-GCM',length:256},false,['encrypt','decrypt']);
async function rxSeal(k,o){const pub=await crypto.subtle.importKey('raw',un64(k),EC,false,[]),me=await crypto.subtle.generateKey(EC,false,['deriveKey']),iv=crypto.getRandomValues(new Uint8Array(12)),ct=await crypto.subtle.encrypt({name:'AES-GCM',iv},await ecKey(pub,me.privateKey),new TextEncoder().encode(JSON.stringify(o)));const e=new Uint8Array(await crypto.subtle.exportKey('raw',me.publicKey)),r=new Uint8Array(77+ct.byteLength);r.set(e);r.set(iv,65);r.set(new Uint8Array(ct),77);return b64(r)}
async function rxOpen(priv,d){const r=un64(d),pub=await crypto.subtle.importKey('raw',r.slice(0,65),EC,false,[]);return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:r.slice(65,77)},await ecKey(pub,priv),r.slice(77))))}
// 收到的內容只留認得的欄位
function rxClean(v){if(!v||typeof v!=='object'||!v._||typeof v._.n!=='string')return null;const o={_:{n:v._.n.slice(0,30),at:+v._.at||now()}};for(const k of ['c','nm'])if(typeof v._[k]==='string')o._[k]=v._[k].slice(0,40);for(const k in v)if(k!=='_'&&v[k]&&typeof v[k]==='object'){const x={};if(Array.isArray(v[k].c))x.c=v[k].c.filter(y=>typeof y==='string');if(typeof v[k].t==='string')x.t=v[k].t;for(const f of ['a','d'])if(v[k][f])x[f]=1;o[k]=x}else if(k!=='_'&&typeof v[k]==='string')o[k]=v[k];return o}
function rxHtml(){if(!isLoc())return '';const r=rX&&rX.me===auth?rX:null,B=(t,c='main')=>`<button class="${c}" data-rx="go">${t}</button>`;if(!r)return `<div class="row">${B('從手機接收')}</div>`;
  if(r.st==='wait')return `<h3>從手機接收</h3><p>手機按「傳到電腦」，輸入</p><p class="num" aria-live="polite">${r.code.slice(0,3)} ${r.code.slice(3)}</p><button class="lk" data-rx="no">取消</button>`;
  if(r.st==='got')return `<div class="row"><b>已收到「${esc(r.n)}」</b>${here()[1]==='adm-'+r.id?'<button class="main" data-acp>複製</button>':`<a class="btn" href="#adm-${esc(r.id)}">打開</a>`}${B('再收一份','lk')}</div>`;
  return r.st==='load'?'<p>連線中</p>':`<h3>從手機接收</h3><p class="e">${esc(r.err)}</p><div class="row">${B(r.st==='exp'?'換一組':'重試')}</div>`}
function rxDraw(){document.querySelectorAll('.rx').forEach(b=>morph(b,rxHtml()))}
const rxBox=()=>isLoc()?`<div class="rx pc">${rxHtml()}</div>`:'';
async function rxGo(){const me=auth,r=rX={st:'load',me};rxDraw();const on=()=>rX===r&&auth===me,bad=(st,err)=>{if(on()){r.st=st;r.err=err;r.key=null;rxDraw()}};
  try{const K=await crypto.subtle.generateKey(EC,false,['deriveKey']);r.key=K.privateKey;r.tk=[...crypto.getRandomValues(new Uint8Array(24))].map(x=>x.toString(16).padStart(2,'0')).join('');const k=b64(await crypto.subtle.exportKey('raw',K.publicKey)),a=await call({op:'rx',k,tk:r.tk});if(!on())return;if(!a.ok)return bad('err',a.err==='busy'?'使用人數過多，稍後再試。':'目前不能使用。');r.code=a.code;r.st='wait';r.end=Date.now()+a.sec*1000;rxDraw()}catch(e){return bad('err','連不上，檢查網路。')}
  let n=0;while(on()&&r.st==='wait'){await new Promise(f=>setTimeout(f,self.WARD_POLL?200:n++<40?3000:6000));if(!on())return;if(Date.now()>r.end)return bad('exp','數字已過期。');if(document.hidden&&!self.WARD_POLL)continue;let g;try{g=await call({op:'rxg',code:r.code,tk:r.tk})}catch(e){continue}if(!on())return;
    if(!g.ok){if(g.err==='busy'||g.err==='server')continue;return bad('exp','數字已過期。')}if(!g.d)continue;let v=null;try{v=rxClean(await rxOpen(r.key,g.d))}catch(e){}if(!on())return;if(!v)return bad('err','讀不出來，再傳一次。');
    flush();const id='z'+uid();put([['a:'+id,v]]);rX={st:'got',me,id,n:v._.n};location.hash='#adm-'+id;return rxDraw()}}
// 手機端
function txHtml(on){const t=tX&&tX.id===cur?tX:null;if(!t)return `<button class="main snd" data-tx="ask" ${on?'':'disabled'}>傳到電腦</button>`;if(t.st==='ok')return `<div class="txb"><b>已傳到電腦</b><button class="lk" data-tx="ask">再傳一次</button></div>`;
  return `<form class="txb" id="txf"><label for="txc">輸入電腦上的數字</label><div class="r"><input id="txc" inputmode="numeric" autocomplete="off" maxlength="9" placeholder="6 位數字"><button class="main" ${t.st==='busy'?'disabled':''}>${t.st==='busy'?'傳送中':'傳送'}</button></div>${t.err?`<p class="e" role="alert">${esc(t.err)}</p>`:'<p class="sub">數字在電腦的「從手機接收」</p>'}</form>`}
async function txGo(){const t=tX,me=auth,c=S6($('txc').value);if(!t||t.st==='busy')return;const end=e=>{if(tX===t&&auth===me){t.st=e?'in':'ok';t.err=e;if($('ao')&&cur===t.id){drawAo();if(e&&$('txc'))$('txc').select()}}};if(c.length!==6)return end('要 6 位數字。');flush();t.st='busy';t.err='';drawAo();
  try{const k=await call({op:'rxk',code:c});if(!k.ok)return end(k.err==='none'?'沒有這組數字。':'目前不能使用。');const v={...aVof(t.id)};v._={...v._};delete v._.auto;const r=await call({op:'tx',code:c,d:await rxSeal(k.k,v)});end(r.ok?'':r.err==='none'?'沒有這組數字。':r.err==='busy'?'使用人數過多，稍後再試。':'傳送失敗，再試一次。')}catch(e){end('連不上，沒有傳出去。')}}
$('v-adm').addEventListener('submit',e=>{if(e.target.id==='txf'){e.preventDefault();txGo()}});
// 「下一步」：連結、書籤全文與步驟在 kit.json，正本與產生方式見 整合_手機版與機器鵝/接病人下一步/
let kit=null,kitB=false;
function kitLoad(){if(kit||kitB)return;kitB=true;fetch('kit.json').then(r=>r.json()).then(o=>{kit=o;if(here()[0]==='adm'&&$('ao'))drawAo();else if(here()[0]==='import')drawOp()}).catch(()=>{}).finally(()=>setTimeout(()=>kitB=false,5000))}
// 文字裡的 [按鈕名稱] 會標成底色，表示平台或書籤上的按鈕。kit.json 還沒讀到時只顯示複製按鈕
const kitP=x=>x.p?`<p>${esc(x.p).replace(/\[([^\]]+)\]/g,'<b class="kk">$1</b>')}</p>`:'',kitN=t=>t?`<p class="sub">${esc(t)}</p>`:'',kitA=(u,t)=>`<a class="btn" href="${esc(u)}" target="_blank" rel="noopener noreferrer">打開 ${esc(t)} 機器鵝</a>`;
const kitSteps=(o,btn)=>`<h3 class="nh">${esc(o.title)}</h3><ol class="nx n${o.steps.length}">${o.steps.map((x,i)=>`<li><b class="nt"><i>${i+1}</i>${x.a==='copy'&&isLoc()?`<span class="ph">傳到電腦</span><span class="pc">${esc(x.t)}</span>`:esc(x.t)}</b>${x.w?`<p class="nw">${esc(x.w)}</p>`:''}${btn(x.a)}${kitP(x)}${kitN(x.a==='copy'&&isLoc()?'':x.n)}</li>`).join('')}</ol>`;
function kitBox(cp){kitLoad();const o=kit;if(!o)return `<div class="row">${cp}</div>`;
  return kitSteps(o,a=>a==='copy'?cp:a==='url'&&o.url?kitA(o.url,'Admission'):'')+sec('ain',esc(o.install.t),`<p>${esc(o.install.s)}</p><button data-kb>複製書籤 ${esc(o.bookmarkVer)}</button>${kitP(o.install)}${kitN(o.install.n)}`)}
// 筆記頁匯出後的步驟；連結結尾的 #mg=batch 讓書籤先開批次產生（規格：共用格式_MGW1.md）
function kitBatch(){kitLoad();const o=kit&&kit.batch;return o?kitSteps(o,a=>a==='links'?`<div class="row">${o.links.map(l=>kitA(l[1],l[0])).join('')}</div>`:''):''}
function drawAo(){const t=admText(cur),w=aWarn(aV()),n=t?t.split('\n').length-3-(/^基本／表單：/m.test(t)?1:0):0;morph($('ao'),(w?`<p class="aw">${w}</p>`:'')+(t?sec('apv','預覽輸出',`<div class="pv">${esc(t.split('\n').slice(1,-2).join('\n'))}</div>`):'')+kitBox((isLoc()?`<div class="ph">${txHtml(!!t)}</div>`:'')+`<button class="main" data-acp ${t?'':'disabled'}>複製${n?`（${n} 題）`:''}</button>`)+askReg())}
function aHead(){const v=aV();$('v-adm').querySelectorAll('details[data-o^=a]').forEach(d=>{const [i,g]=d.dataset.o.slice(1).split(/\.(.*)/),n=(ADM.S[i]||{}).s,s=aSecs(v).find(x=>x.s===n);if(!s)return;const G=g&&s.G.find(x=>x.g===g);if(g&&!G)return;d.firstElementChild.textContent=G?aTi(g,G.q.filter(q=>aText(q,v[aKey(s,G,q)])).length):aTi(s.s,aN(s,v))})}
function aTap(k,o){flushA();const v=aV(),[s,q]=(()=>{for(const s of aSecs(v))for(const [kk,q] of aItems(s,v))if(kk===k)return [s,q];return []})();if(!q)return;
  setA(a=>{const x=a[k]=a[k]||{},c=x.c||[],on=c.includes(o),x0=q.t==='pe'?(q.n?q.o[0]:''):q.x0?q.o[0]:'';delete x.a;
    if(q.t==='cm'||q.t==='pe'){if(!on&&q.max&&c.length>=q.max)return;x.c=on?c.filter(y=>y!==o):o===x0?[o]:q.o.filter(y=>y===o||(c.includes(y)&&y!==x0))}else x.c=on&&!x.d?[]:[o];delete x.d;
    if(q.t==='tri'&&x.c[0]!=='有')delete x.t;
    if(k==='主訴/症狀'){const want=new Set(x.c.map(y=>ADM.L[y]).filter(Boolean).map(y=>'系統檢視/'+y)); // 症狀帶進系統檢視；已回答的不動，取消症狀時收回
      for(const j in a)if(a[j].a&&!want.has(j)&&!(a[j].t||'').trim())delete a[j];for(const j of want)if(!aHas(a[j]))a[j]={c:['有'],a:1}}});
  drawAdm(aR)}
// 菸、檳榔選「從未」時三題一起填；改成別的答案時，另外兩題的「從未」一併清掉
function aSel(k,val){const S=ADM.S.find(s=>k.startsWith(s.s+'/')),q=S.q.find(q=>S.s+'/'+q.k===k);setA(o=>{o[k]={c:val?[val]:[]};if(!q.nl)return;for(const n of q.nv.slice(1)){const j=S.s+'/'+n;if(val===q.nl)o[j]={c:[val]};else if(((o[j]||{}).c||[])[0]===q.nl)delete o[j]}})}
$('v-adm').onclick=e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;if('kb' in d){copy(b,kit&&kit.bookmark,'無法複製');return}
  if(d.a)aTap(d.a,d.av);
  else if(d.am)aName(d.am,d.av);
  else if(d.af){flushA();setA(o=>{o['基本/表單']={c:[d.af]}});drawAdm(aR)}
  else if(d.an){flushA();aSel(d.an,b.getAttribute('aria-pressed')==='true'?'':b.textContent);drawAdm(aR)}
  else if('acp' in d){flush();copy(b,admText(cur),'沒有內容').then(gAsked)}
  else if(d.axs)twice(b,()=>{aF=new Map;put([['a:'+d.axs,null]]);location.hash=isG()?'#list':'#adms'});
  else if(d.ab)twice(b,()=>{flushA();const [n,g]=d.ab.split('|'),v=aV(),s=aSecs(v).find(s=>s.s===n);setA(a=>(g?s.G.find(x=>x.g===g).q:s.q.slice(0,s.bulk)).forEach(q=>{const k=aKey(s,g?{g}:null,q);if(q.t==='tri'&&q.k!=='Others'&&!aHas(a[k]))a[k]={c:['否認']}}));drawAdm(aR)})};
$('v-adm').oninput=e=>{const k=e.target.dataset.at;if(!k)return;aF.set(k,e.target.value);clearTimeout(aT);aT=setTimeout(()=>{flushA();aHead();drawAo()},600)};
$('v-adm').onchange=e=>{const k=e.target.dataset.as;if(e.target.id==='anm'){const t=e.target.value.trim();if(t)setA(o=>{o._.n=t;delete o._.auto});else e.target.value=aV()._.n;return}if(k){flushA();aSel(k,e.target.value);drawAdm(aR)}else if(e.target.dataset.at){flushA();aHead();drawAo()}};

// ---------- 匯入：先列出差異，確定後才更新 ----------
let plan=null;
const CH={both:[['u','更新'],['k','不更新']],diff:[['h','保留手動'],['u','用清單的'],['k','不更新']],add:[['a','加入'],['k','不加入']],old:[['k','保留'],['o','移出','x']]};
// 手動改過的欄位和這份清單不同：清單還停在原本的值，表示系統尚未更新，預設保留手動；清單是第三種值，表示又轉了，預設用清單的
// 手動只是替沒有病房的床號補上病房時，清單有寫病房就直接用清單的，不算衝突
function mkBoth(id,p,old,D){const ed=old.date&&D<old.date?{}:edOf(old),F=Object.keys(ed).filter(f=>!same(f,ed[f][0],p[f])&&!(f==='bed'&&ward(p.bed)&&!ward(ed.bed[1])&&bNo(ed.bed[0])===bNo(ed.bed[1])));return F.length?{g:'diff',id,p,old,F,ed,c:F.every(f=>same(f,ed[f][1],p[f]))?'h':'u'}:{g:'both',id,p,old,c:'u'}}
// auto：沒有衝突就直接匯入，不經過確認畫面。要停下來選的情況：沒有病歷號、和手動改過的不同、內容不完整、比現有的清單舊
// 不在新清單上的病人一律保留，由使用者自己選要不要移出
function makePlan(text,auto){if(/^\ufeff?\s*查房鵝匯出 v\d/.test(text))return impExp(text);const o=parse(text);if(!o.pts.length){$('imsg').innerHTML='<div class="msg err">讀不到病人資料，請貼上整份。</div>';return {ok:false,why:'讀不到病人資料'}}
  $('imsg').innerHTML='';const seen=new Map;o.pts.forEach(p=>seen.set(p.chart?'c'+p.chart.replace(/[^\w-]/g,''):Symbol(),p));
  const X=[...seen].map(([id,p])=>{let old=typeof id==='string'?get('p:'+id):null;if(old&&old.demo)old=null;return typeof id!=='string'?{g:'ask',p,c:''}:old&&!old.out?mkBoth(id,p,old,o.day):{g:'add',id,p,old,c:'a'}});
  const ids=new Set(X.map(x=>x.id)),O=pts().filter(p=>!p.demo&&!ids.has(p.id)).map(p=>({g:'old',id:p.id,p,c:'k'}));
  o.old=!!(o.stamp&&get('stamp')&&o.stamp<get('stamp')&&pts().some(p=>!p.demo));plan={o,X:[...X,...O].sort((a,b)=>bedSort(a.p,b.p))};$('paste').value='';
  if(auto&&!o.warn&&!o.old&&!X.some(x=>x.g==='ask'||x.g==='diff')){directPlan();return {ok:true,state:'done',beds:o.pts.length}}
  drawPlan();scrollTo(0,0);return {ok:true,state:'ask',beds:o.pts.length}}
let imR=null; // 剛完成的直接匯入：{m,t:說明,miss:不在清單上的病人,ch:[鍵,匯入前,匯入後]}，離開清單頁就不能再復原
function directPlan(){flush();const {o,X}=plan,f=g=>X.filter(x=>x.g===g),nm=L=>L.map(x=>esc(x.p.bed+' '+x.p.name)).join('、'),b=new Map(E[mode]),re=f('add').filter(x=>x.old),miss=f('old'),u=f('both').length,a=f('add').length;applyPlan();
  const ch=[];for(const k of new Set([...b.keys(),...E[mode].keys()]))if(b.get(k)!==E[mode].get(k))ch.push([k,b.has(k)?b.get(k):null,E[mode].has(k)?E[mode].get(k):null]);
  imR={m:mode,ch,miss:miss.map(x=>x.id),t:`<b>已匯入${o.day!==day(now())?` ${md(o.day)} 的清單`:''}到${mode==='m'?'主責':'值班'}</b>：${[u?`更新 ${u} 位`:'',a?`加入 ${a} 位`:''].filter(Boolean).join('、')}。${re.length?`<br>之前移出，已放回：${nm(re)}`:''}${miss.length?`<br>${miss.length} 位不在這次的清單上，已保留：${nm(miss)}`:''}`};drawList();scrollTo(0,0)}
const imBox=()=>!imR||imR.m!==mode||sel?'':`<div class="msg im" role="status"><p>${imR.t}</p><div class="row"><button data-imu>復原</button>${imR.miss.length?'<button data-imo>選擇移出</button>':''}<button class="lk ib" title="關閉" data-imx>${ic('x','關閉')}</button></div></div>`;
function imUndo(){const {ch}=imR,K=new Set(ch.map(x=>x[0])),J=JSON.stringify,skip=new Set;imR=null;
  for(const [k,v] of ch)if(k.startsWith('p:')&&v===null&&[...E[mode].keys()].some(x=>/^[nxd]:/.test(x)&&x.split(':')[1]===k.slice(2)&&!K.has(x)))skip.add(k.slice(2)); // 匯入後已經寫了筆記或勾選的新病人不刪
  put(ch.filter(([k,,w])=>!skip.has(k.split(':')[1])&&J(get(k)===undefined?null:get(k))===J(w)).map(([k,v])=>[k,v]));route();if(skip.size)warn(`${skip.size} 位新病人已有內容，已保留。`)}
// ---------- 匯入「匯出」的檔案 ----------
// 已經有的筆記、勾選、標記、分級都不動，只補沒有的；病人資料只在檔案比較新時更新。同一個檔案匯入幾次結果都一樣
const PF=['bed','name','chart','age','dept','vs','adm','one'],isO=x=>!!x&&typeof x==='object'&&!Array.isArray(x),S1=x=>String(x??''),hash=t=>{let h=5381;for(const c of t)h=(h*33^c.codePointAt(0))>>>0;return h.toString(36)};
function expRead(text){const T=S1(text).replace(/^\ufeff/,'').replace(/\r/g,''),L=T.split('\n'),j=L.find(l=>l.startsWith('查房鵝資料 {'));if(j)try{const o=JSON.parse(j.slice(6));if(o.v===2&&Array.isArray(o.P))return o}catch(e){}
  if(!/^查房鵝匯出結束/m.test(T))return null;const D=(L[0].match(/\d{4}-\d\d-\d\d/)||[day(now())])[0],o={v:1,P:[],G:[]}; // 第一版的檔案只有文字
  for(const q of T.split(/^## \d+\/\d+ .*\n(?=床號：)/m).slice(1)){const B=q.split(/^(?=### (?:查房鵝|筆記|主治交代|查房勾選)｜)/m),h=k=>((B[0].match(new RegExp('^'+k+'：(.*)$','m'))||[])[1]||'').trim(),p={bed:h('床號'),name:h('姓名'),chart:h('病歷號'),age:h('年齡性別'),dept:h('科別'),vs:h('主治'),adm:h('住院日'),one:h('一句話'),date:h('查房鵝日期')},n=[];let md='';
    for(const b of B.slice(1)){const m=b.match(/^### (查房鵝|筆記|主治交代|查房勾選)｜(.*)\n?([\s\S]*)$/),t=m[3].replace(/（第 \d+ 床結束）[\s\S]*$/,'').replace(/\n+$/,'');if(m[1]==='查房鵝'){if(m[2]!=='沒有內文')md+=(m[2]==='開頭'?'':'### '+m[2]+'\n')+t+'\n'}else if(m[1]!=='查房勾選'){const d=m[2].match(/^(\d+)\/(\d+) (\d+):(\d+)$/);if(d&&t){let y=+D.slice(0,4);if(`${z(d[1])}-${z(d[2])}`>D.slice(5))y--;const at=new Date(y,d[1]-1,+d[2],+d[3],+d[4]).getTime();n.push(['i'+hash(at+t),{t,at,kind:m[1]==='筆記'?'n':'vs'}])}}}
    const g=gN(h('危險分級'));o.P.push({id:p.chart?'c'+p.chart.replace(/[^\w-]/g,''):'x'+hash(p.bed+p.name),p,n,...(g!=='-'?{g:{v:g,at:new Date(D).getTime()}}:{}),...(md?{s:{row:{},stamp:h('查房鵝產生時間'),s:parse('## X\n'+md).pts[0].s}}:{})})}
  return o}
function impExp(text){const F=expRead(text),bad=w=>{$('imsg').innerHTML=`<div class="msg err">${w}</div>`;return {ok:false,why:w}};if(!F||!F.P.length&&!(F.G||[]).length)return bad('檔案不完整，請重新匯出。');flush();$('imsg').innerHTML='';$('paste').value='';
  const b=new Map(E[mode]);if(F.P.some(f=>isO(f.p)&&!f.p.demo))demoClear();const ops=[],has=new Map([...E[mode]]),set=(k,v)=>{ops.push([k,v]);has.set(k,v)};let a=0,u=0,nn=0,top='';
  const addN=(id,L)=>{for(const x of Array.isArray(L)?L:[]){const [k,n]=Array.isArray(x)?x:[];if(!/^\w{1,40}$/.test(k||'')||!isO(n)||typeof n.t!=='string'||!n.t.trim()||!(n.at>0))continue;const P='n:'+id+':',v={t:n.t,at:+n.at,kind:n.kind==='vs'?'vs':'n',...(n.ed>0?{ed:+n.ed}:{})};let K=P+k;const same=[...has].some(([q,w])=>q.startsWith(P)&&w.t===v.t&&Math.abs(w.at-v.at)<6e4);if(same)continue;if(has.has(K))K=P+'i'+hash(v.at+v.t);if(has.has(K))continue;set(K,v);nn++}};
  for(const f of F.P){if(!isO(f)||!isO(f.p)||!/^[cx][\w-]{1,40}$/.test(f.id||''))continue;const p={};for(const k of PF)if(f.p[k])p[k]=S1(f.p[k]);if(/^\d{4}-\d\d-\d\d$/.test(f.p.date||''))p.date=f.p.date;if(f.p.demo)p.demo=1;if(isO(f.p.ed)){const ed=Object.entries(f.p.ed).filter(([k,x])=>PF.includes(k)&&Array.isArray(x)).map(([k,x])=>[k,x.slice(0,2).map(S1)]);if(ed.length)p.ed=Object.fromEntries(ed)}
    let id=f.id;if(id[0]==='x'&&!has.has('p:'+id)){const m=pts().find(q=>q.id[0]==='x'&&q.bed===fixBed(p.bed)&&q.name===p.name);if(m)id=m.id}
    const old=has.get('p:'+id),nw=!old||(p.date||'')>(old.date||'');
    if(!old)set('p:'+id,{r:uid(),...p,out:0});else if(nw){const ed=edOf(old),x={...old,...p,out:0};for(const k in ed){x[k]=ed[k][0];(x.ed=x.ed||{})[k]=ed[k]}set('p:'+id,x)}else if(old.out)set('p:'+id,{...old,out:0});
    old&&!old.out?nw&&u++:a++;
    if(isO(f.s)&&Array.isArray(f.s.s)&&p.date){const k='s:'+id+':'+p.date,B=f.s.s.filter(isO).map(s=>({t:S1(s.t),b:(Array.isArray(s.b)?s.b:[]).filter(isO).map(b=>b.k==='ul'||b.k==='pre'?{k:b.k,v:[].concat(b.v).map(S1)}:b.k==='tb'?{k:'tb',h:[].concat(b.h).map(S1),v:[].concat(b.v).filter(Array.isArray).map(r=>r.map(S1))}:{k:'p',v:S1(b.v)})}));if(!has.has(k)){const w=isO(f.s.row)&&f.s.row.bed?f.s.row:p,row=Object.fromEntries(PF.filter(y=>w[y]!==undefined).map(y=>[y,S1(w[y])]));set(k,{row,stamp:S1(f.s.stamp),s:B})}if(S1(f.s.stamp)>top)top=S1(f.s.stamp);if(nw&&isO(f.gs))set('gs:'+id,f.gs)}
    if(isO(f.g)&&!has.has('g:'+id)&&GR.some(x=>x[0]===f.g.v))set('g:'+id,{v:f.g.v,at:+f.g.at||now()});addN(id,f.n);
    if(Array.isArray(f.x)&&/^[\w-]{1,40}$/.test(f.x[0]||'')&&isO(f.x[1])&&!has.has('x:'+id+':'+f.x[0]))set('x:'+id+':'+f.x[0],f.x[1]);
    for(const y of Array.isArray(f.f)?f.f:[])if(Array.isArray(y)&&FL.some(q=>q[0]===y[0])&&isO(y[1])&&!has.has('f:'+id+':'+y[0]))set('f:'+id+':'+y[0],{on:1,ep:S1(y[1].ep)})}
  addN('_g',F.G);const e=has.get('epoch');if(F.m===mode&&isO(F.e)&&F.e.id&&(!e||mode==='m'&&S1(F.e.id)>S1(e.id)))set('epoch',{id:S1(F.e.id),at:+F.e.at||now()});if(top&&top>S1(has.get('stamp')))set('stamp',top);
  put(ops);plan=sel=undo=null;q=$('q').value='';fW=fV=fS=fG='';pos.list=0;location.hash='#list';route();
  const ch=[];for(const k of new Set([...b.keys(),...E[mode].keys()]))if(b.get(k)!==E[mode].get(k))ch.push([k,b.has(k)?b.get(k):null,E[mode].has(k)?E[mode].get(k):null]);
  const w=[a?`加入 ${a} 位`:'',u?`更新 ${u} 位`:'',nn?`加入筆記 ${nn} 筆`:''].filter(Boolean).join('、');imR={m:mode,ch,miss:[],t:`<b>已匯入到${mode==='m'?'主責':'值班'}</b>：${w||'沒有新的內容'}`};drawList();scrollTo(0,0);return {ok:true,state:'done',beds:F.P.length}}
// ---------- 從查房鵝直接送來的清單 ----------
// 書籤開 #recv-亂數 的分頁，每 0.5 秒送 goose-ping，收到 goose-ready 後送 goose-list，這裡回 goose-ack。只收 config.js 的 WARD_FROM 列出的來源
// 沒登入時清單只放在記憶體，登入後接著匯入；15 分鐘沒登入就丟掉
let rcv=null,rcvB=false;const rcvD=[],FROM=self.WARD_FROM||[],isRecv=()=>/^#recv\b/.test(location.hash);
const rcvAck=(r,o)=>{try{r.src.postMessage({type:'goose-ack',v:1,id:r.id,...o},r.org)}catch(e){}};
addEventListener('message',e=>{const d=e.data;if(!FROM.includes(e.origin)||!e.source||!d||typeof d!=='object')return;if(d.type==='goose-ping'){e.source.postMessage({type:'goose-ready',v:1},e.origin);return}
  if(d.type!=='goose-list'||typeof d.text!=='string'||typeof d.id!=='string'||d.text.length>5e6)return;const r={id:d.id,text:d.text,src:e.source,org:e.origin,at:Date.now()},was=rcvD.find(x=>x[0]===d.id);if(was){rcvAck(r,was[1]);return}if(rcv&&rcv.id===d.id)return;
  const n=parse(d.text).pts.length;if(!n){rcvAck(r,{ok:false,why:'讀不到病人資料'});return}rcv=r;if(isG())closeGuest();if(!auth){rcvAck(r,{ok:true,state:'login',beds:n});history.replaceState(null,'','#login');nameBar();route();rcvMsg(n)}else rcvGo()});
function rcvMsg(n){$('lmsg').innerHTML=`<div class="msg">收到 ${n} 床，登入後匯入。</div>`}
async function rcvGo(){if(!rcv||rcvB||!auth||isG())return;rcvB=true;try{if(!last)await sync()}finally{rcvB=false}if(!rcv||!auth||isG())return;if(!ready()){warn('收到清單，連上網路後匯入。');return}
  const r=rcv;rcv=null;warn('');sel=undo=null;location.hash='#import';route();const a={...makePlan(r.text,true),mode:mode==='m'?'主責':'值班'};rcvD.push([r.id,a]);if(rcvD.length>20)rcvD.shift();rcvAck(r,a)}
// 全部病人的輸出；#op 與單床頁同名，離開這頁時清掉
function drawAll(){const b=$('im4'),on=!plan&&pts().length;b.hidden=!on;if(!on){b.innerHTML='';return}if(!$('op')){gV=false;b.innerHTML='<h2>匯出到機器鵝</h2><div id="op"></div>'}drawOp()}
function drawExp(){const P=pts(),n=P.length,s=shown.filter(i=>P.some(p=>p.id===i)).length,N=P.reduce((a,p)=>a+notes(p.id).length,0)+notes('_g').length;$('ex').innerHTML=n||N?`<button class="main" data-exp="a">匯出 ${n} 床、筆記 ${N} 筆</button>${s&&s<n?`<button data-exp="s">只匯出篩選的 ${s} 床</button>`:''}`:'<p>沒有病人</p>'}
function drawPlan(){$('im1').hidden=$('im3').hidden=!!plan;if(!plan)drawExp();drawAll();$('im2').hidden=!plan;if(!plan)return;const {o,X}=plan,paired=new Set(X.filter(x=>x.g==='ask').map(x=>x.c)),cnt=c=>X.filter(x=>!(x.g==='old'&&paired.has(x.id))&&c(x)).length;
  const row=(x,i,f)=>`<div class="cf ${f?'first':''}"><div><b>${esc(x.p.bed)} ${esc(x.p.name)}</b> <span class="sub">${esc(x.p.chart||'無病歷號')}${x.g==='both'&&!same('bed',x.old.bed,x.p.bed)?`，原床號 ${esc(x.old.bed)}`:''}${x.g==='add'&&x.old?'，之前移出過，筆記會保留':''}</span>${x.g==='diff'?x.F.map(f=>`<br><span class="sub">${f==='bed'?'床號':'主治'}：手動 <b>${esc(x.ed[f][0]||'空白')}</b>，清單 <b>${esc(x.p[f]||'空白')}</b></span>`).join(''):''}</div>`+
    (x.g==='ask'?`<select data-ask="${i}" aria-label="${esc(x.p.name)} 對應"><option value="">請選擇</option><option value="a" ${x.c==='a'?'selected':''}>加入為新病人</option>${X.filter(y=>y.g==='old').map(y=>`<option value="${esc(y.id)}" ${x.c===y.id?'selected':''} ${paired.has(y.id)&&x.c!==y.id?'disabled':''}>是 ${esc(y.p.bed)} ${esc(y.p.name)}，更新</option>`).join('')}<option value="k" ${x.c==='k'?'selected':''}>不加入</option></select>`
     :`<div class="seg">${CH[x.g].map(c=>`<button data-c="${c[0]}" data-i="${i}" class="${c[2]||''}" aria-pressed="${x.c===c[0]}">${c[1]}</button>`).join('')}</div>`)+'</div>';
  const grp=(g,t)=>{const L=X.map((x,i)=>[x,i]).filter(([x])=>x.g===g&&!(g==='old'&&paired.has(x.id)));const h=L.map(([x,i],j)=>row(x,i,!j)).join(''),k=L.filter(([x])=>x.c==='k').length;return !L.length?'':g==='both'||(g==='add'&&L.length>8)?sec(g==='both'?'imb':'ima',`${t}　${L.length} 位${g==='both'?(k?`，${k} 位不更新`:'，都更新'):k?`，${k} 位不加入`:'，都加入'}`,h):`<h2>${t}　${L.length} 位</h2>`+h};
  const nu=cnt(x=>x.c==='u'||x.c==='h'||(x.g==='ask'&&x.c&&x.c!=='a'&&x.c!=='k')),na=cnt(x=>x.c==='a'),no=cnt(x=>x.c==='o'),wait=cnt(x=>x.g==='ask'&&!x.c);
  $('im2').innerHTML=`<h2>確認 ${md(o.day)} 的清單（${mode==='m'?'主責':'值班'}）</h2>`+(o.warn?`<div class="msg err">${esc(o.warn)}</div>`:'')+(o.day!==day(now())?`<div class="msg">這是 ${md(o.day)} 的清單，不是今天的</div>`:'')+(o.old?`<div class="msg err">這份清單（${esc(o.stamp)}）比現有的（${esc(get('stamp'))}）舊。</div>`:'')+
   `<div class="row"><button data-bulk="all">全部照新的</button><button data-bulk="add">只補新的</button></div>`+
   grp('ask','沒有病歷號，請選擇')+grp('diff','和手動修改的不同')+grp('both','新舊都有')+grp('add','只在新的')+grp('old','只在舊的')+
   `<div class="go"><button id="pcancel">取消</button><button class="main" id="pok" ${wait?'disabled':''}>${wait?`還有 ${wait} 位未選擇`:`確定：更新 ${nu}、加入 ${na}、移出 ${no}`}</button></div>`;
  $('pcancel').onclick=()=>{plan=null;drawPlan()};$('pok').onclick=applyPlan}
$('im2').onclick=e=>{const d=e.target.dataset;if(d.c){plan.X[d.i].c=d.c;drawPlan()}else if(d.bulk){const a=d.bulk==='all';plan.X.forEach(x=>x.c=x.g==='both'||x.g==='diff'?(a?'u':'k'):x.g==='old'?(a?'o':'k'):'a');drawPlan()}};
$('im2').onchange=e=>{const i=e.target.dataset.ask;if(i!=null){plan.X[i].c=e.target.value;drawPlan()}};
function applyPlan(){if(plan.X.some(x=>x.c!=='k'))demoClear();const {o,X}=plan,ops=[],paired=new Set(X.filter(x=>x.g==='ask').map(x=>x.c)),D=o.day,at=now();
  X.forEach(x=>{if(x.g==='old'){if(x.c==='o'&&!paired.has(x.id)){const {id,...p}=x.p;ops.push(['p:'+id,{...p,out:at}])}return}
    if(!x.c||x.c==='k')return;const id=x.g==='ask'?(x.c==='a'?'x'+uid():x.c):x.id,old=get('p:'+id),{s,risk,...row}=x.p;if(!row.chart)delete row.chart;
    const newer=!old||!old.date||D>=old.date,nx={...(old||{r:uid()}),...(newer?{...row,date:D}:{}),out:0};
    if(newer&&old&&old.ed){const ed={},oe=edOf(old);delete nx.ed;for(const f in oe){const m=oe[f][0];if(same(f,m,row[f])){if(f==='bed'&&ward(m)&&!ward(row.bed)){nx.bed=m;ed.bed=[m,row.bed]}}else if(x.c==='h'||(x.g==='ask'&&same(f,oe[f][1],row[f]))){nx[f]=f==='bed'&&!ward(m)&&ward(row.bed)?ward(row.bed)+' '+m:m;ed[f]=[nx[f],row[f]||'']}}if(Object.keys(ed).length)nx.ed=ed}
    ops.push(['p:'+id,nx]);
    if(newer){if(risk)ops.push(['gs:'+id,{...risk,at,stamp:o.stamp}]);else if(get('gs:'+id))ops.push(['gs:'+id,null])}
    const was=get('s:'+id+':'+D);ops.push(['s:'+id+':'+D,{row,stamp:o.stamp,s:s.length||!was?s:was.s}])});
  const e=get('epoch');if(mode==='m'&&ops.length&&(!e||D>e.id))ops.push(['epoch',{id:D,at:now()}]); // 主責：貼上新一天的清單，每日狀態歸零
  if(ops.length&&(!get('stamp')||o.stamp>=get('stamp')))ops.push(['stamp',o.stamp]);
  put(ops);plan=null;drawPlan();q=$('q').value='';fW=fV=fS=fG='';pos.list=0;location.hash='#list';route()}
$('go').onclick=()=>makePlan($('paste').value,true);if($('go2'))$('go2').onclick=()=>makePlan($('paste').value);
$('file').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(f)makePlan(await f.text(),true)};
if(navigator.clipboard&&navigator.clipboard.readText){$('clip').hidden=false;$('clip').onclick=async()=>{try{$('paste').value=await navigator.clipboard.readText()}catch(e){$('imsg').innerHTML='<div class="msg err">讀不到剪貼簿，請在上面的框長按貼上。</div>'}}}

// ---------- 刪除救回 ----------
// 同一次移出的病人是一批（舊版匯入時每位差幾毫秒，所以相差 3 秒內算同一批）
function outG(){const G=[];for(const p of outs()){const g=G[G.length-1];if(g&&g[g.length-1].out-p.out<3000)g.push(p);else G.push([p])}return G}
function drawOut(){const G=outG(),N=G.reduce((a,g)=>a+g.length,0),one=(p,i)=>{const n=notes(p.id).length,left=Math.max(0,Math.ceil((p.out+7*864e5-now())/864e5));
  return `<div class="cf ${i?'':'first'}"><div><b>${esc(p.bed)} ${esc(p.name)}</b> <span class="sub">${esc(p.chart||'')}</span><br><span class="sub">${p.date?md(p.date)+' 的資料，':''}${left} 天後刪除${n?`，筆記 ${n} 筆`:''}</span></div><button data-back="${esc(p.id)}">救回</button>${rB&&rB.id===p.id?'':recBox(p)}<button class="danger" data-kill="${esc(p.id)}">永久刪除</button>${rB&&rB.id===p.id?recBox(p):recMsg(p.id)}</div>`};
  $('v-out').innerHTML='<h2>刪除救回</h2>'+(G.map((g,i)=>`<div class="outh"><b>${when(g[0].out)} 移出，${g.length} 位</b>${g.length>1?`<button data-backg="${i}" data-n="${g.length}">救回這批</button>`:''}</div>`+g.map(one).join('')).join('')||'<p>沒有移出的病人</p>')+(G.length>1?`<div class="row"><button data-backall>救回全部 ${N} 位</button></div>`:'');wireRec()}
function kill(id){for(const k of [...E[mode].keys()])if(k.split(':')[1]===id&&k!=='p:'+id){E[mode].delete(k);Q[mode].delete(k);const i=mode+'|'+k;store(['ent','q'],(e,q)=>{e.delete(i);q.delete(i)})}put([['p:'+id,null]])}

// ---------- 紀錄清單 ----------
// 等級由 Pin 定（2026-12-30）：sync 以上留完整副本並同步；full 以上留完整副本，只存本機；brief 以上只留基本資料與一行備註，只存本機；其餘沒有這個功能
// 同步的存在共用空間 s 的 r:編號，和主責、值班分屬不同檔，紀錄再多也不會拖慢平常的同步；只存本機的在 LR
// 值為 { m:主責或值班, i:病人, at, p:{基本資料}, memo }；完整副本另有 f:1、g 等級、d 查房鵝日期、s 內容、n 筆記、x 勾選、xd 勾選日、k 標記
const REC={sync:10,full:5,brief:3,max:1e7}; // max 為每個帳號的上限（位元組）
const recLv=()=>{const l=auth&&!isG()&&auth.me&&+auth.me.lv||0;return l>=REC.sync?'s':l>=REC.full?'f':l>=REC.brief?'b':''},recFull=()=>/[sf]/.test(recLv());
const recRaw=()=>[...[...E.s].filter(([k])=>k.startsWith('r:')).map(([k,v])=>[k.slice(2),v]),...LR],recGet=id=>LR.get(id)||get('r:'+id,'s');
const recs=()=>recRaw().filter(([k,v])=>v.m===mode).map(([k,v])=>({id:k,...v})).sort((a,b)=>b.at-a.at);
const recSize=o=>new TextEncoder().encode(JSON.stringify(o)).length,recAll=()=>recRaw().reduce((n,[k,v])=>n+recSize(v),0);
function recPut(L,to){const loc=L.filter(([k])=>to?to==='l':LR.has(k)),syn=L.filter(x=>!loc.includes(x));if(syn.length)put(syn.map(([k,v])=>['r:'+k,v]),'s');
  if(loc.length){loc.forEach(([k,v])=>v===null?LR.delete(k):LR.set(k,v));store(['kv'],kv=>loc.forEach(([k,v])=>v===null?kv.delete('R:'+k):kv.put(v,'R:'+k))).then(()=>{if(auth&&auth.trust&&bc)bc.postMessage(aid(auth.t))})}}
function recUp(){if(recLv()!=='s'||!LR.size)return;const L=[...LR];recPut(L,'s');recPut(L.map(([k])=>[k,null]),'l')} // 升到可同步的等級：本機紀錄改為同步
const recTip=()=>{const l=recLv();return !l||l==='s'?'':auth.trust?'換裝置或清除瀏覽器資料，紀錄會消失':'關掉分頁或登出，紀錄會消失'};
let rB=null,rQ='',rM=null,rS=false,rDone=''; // rB：正在填備註的病人；rM：正在改備註的紀錄；rS：批次移出時同時收進
function recOf(id,memo){const v=get('p:'+id),p=[...pts(),...outs()].find(x=>x.id===id)||v,o={m:mode,i:id,at:now(),memo:(memo||'').trim(),p:{}};for(const f of ['bed','name','chart','age','dept','vs','adm','one'])if(p[f])o.p[f]=p[f];if(p.demo)o.demo=1;if(!recFull())return o;
  const xk=[...E[mode].keys()].filter(k=>k.startsWith('x:'+id+':')&&outX(k)).sort().pop();return {...o,f:1,g:gOf(id),d:p.date,s:snap(v.date?{id,date:v.date}:p).s,n:notes(id).map(n=>({t:n.t,at:n.at,...(n.kind==='vs'?{kind:'vs'}:{})})),...(xk?{x:outX(xk).o,xd:xk.split(':')[2]}:{}),k:FL.filter(f=>isOn(id,f[0])).map(f=>f[1])}}
// 匯出目前列出的病人（Pin 12/31，大查房交班單用，不是長期功能）：純文字檔，只在瀏覽器裡產生。查房鵝內文照匯入時的原樣
function expText(L){const o=[`查房鵝匯出 v1 | ${VER} | ${day(now())} ${when(now()).split(' ')[1]} | ${mode==='m'?'主責':'值班'} | ${L.length} 床`],one=x=>String(x??'').replace(/\s*\n\s*/g,'<br>'),B=b=>b.k==='p'?[one(b.v)]:b.k==='ul'?b.v.map(x=>'- '+one(x)):b.k==='tb'?[b.h,b.h.map(()=>'---'),...b.v].map(r=>'| '+r.map(one).join(' | ')+' |'):b.k==='pre'?['```',...b.v,'```']:[JSON.stringify(b)];
  L.forEach((p,i)=>{const v=get('s:'+p.id+':'+p.date),N=notes(p.id).slice().reverse(),K=FL.filter(f=>isOn(p.id,f[0])&&f[0]!=='D').map(f=>f[2]),xk=[...E[mode].keys()].filter(k=>k.startsWith('x:'+p.id+':')&&outX(k)).sort().pop();
    o.push('',`## ${i+1}/${L.length} ${p.bed} ${p.name}`,...[['床號',p.bed],['姓名',p.name],['病歷號',p.chart],['年齡性別',p.age],['科別',p.dept],['主治',p.vs],['住院日',p.adm],['一句話',p.one],['危險分級',gOf(p.id)],['標記',K.join('、')],['查房鵝日期',p.date],['查房鵝產生時間',v&&v.stamp]].map(x=>x[0]+'：'+one(x[1])));
    if(!v)o.push('### 查房鵝｜沒有內文');else for(const s of v.s)if(s.t||s.b.length)o.push('### 查房鵝｜'+(s.t||'開頭'),...s.b.flatMap(B));
    for(const n of N)o.push(`### ${n.kind==='vs'?'主治交代':'筆記'}｜${when(n.at)}`,n.t);if(unsaved(p.id))o.push('### 筆記｜有尚未存檔的內容，沒有匯出');
    if(xk)o.push('### 查房勾選｜'+xk.split(':')[2],...ckTxt(outX(xk).o).map(x=>x[0]+'：'+one(x[1])));o.push(`（第 ${i+1} 床結束）`)});
  return [...o,'','查房鵝資料 '+JSON.stringify(expData(L)),'',`查房鵝匯出結束 | ${L.length} 床`].join('\n')}
// 檔案最後一行是給匯入用的完整資料，上面的文字給人看
function expData(L){const e=get('epoch'),N=i=>notes(i).map(({k,...n})=>[k.split(':').slice(2).join(':'),n]);return {v:2,m:mode,...(e?{e}:{}),P:L.map(p=>{const {out,r,...v}=get('p:'+p.id),f={id:p.id,p:{...v,bed:p.bed},n:N(p.id),f:FL.map(f=>[f[0],get('f:'+p.id+':'+f[0])]).filter(x=>x[1])};for(const k of ['g','gs'])if(get(k+':'+p.id))f[k]=get(k+':'+p.id);if(get('s:'+p.id+':'+v.date))f.s=get('s:'+p.id+':'+v.date);
  const x=[...E[mode].keys()].filter(k=>k.startsWith('x:'+p.id+':')&&outX(k)).sort().pop();if(x)f.x=[x.split(':')[2],get(x)];return f}),G:N('_g')}}
function expFile(all){flush();const P=pts(),L=all?P:shown.map(i=>P.find(p=>p.id===i)).filter(Boolean),a=document.createElement('a'),w=!all&&fW&&/^[\w-]+$/.test(fW)?'_'+fW:'';a.href=URL.createObjectURL(new Blob(['\ufeff'+expText(L)],{type:'text/plain;charset=utf-8'}));a.download=`ward-export${w}_${day(now()).replace(/-/g,'')}.txt`;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),6e4)}
function recSave(ids,memo){const L=ids.map(i=>[uid(),recOf(i,memo)]);if(recAll()+L.reduce((n,x)=>n+recSize(x[1]),0)>REC.max){warn('紀錄清單已滿，請先刪除一些。');return null}recPut(L,recLv()==='s'?'s':'l');nav();return L.map(x=>x[0])}
const recHas=p=>recs().filter(x=>x.i===p.id||(p.chart&&x.p.chart===p.chart));
function recBox(p,here){if(!recLv())return '';const on=rB&&rB.id===p.id,H=recHas(p);if(!on)return `<button class="lk" data-rec="${esc(p.id)}">收進紀錄</button>`;
  return `<form class="rf" id="rf"><label for="rm">備註</label><input id="rm" maxlength="60" autocomplete="off" value="${esc(rB.t)}">${!auth.trust&&!isLoc()&&recTip()?`<p class="sub">${recTip()}</p>`:''}${unsaved(p.id)&&recFull()?'<p class="sub">尚未存檔的筆記不會收進去</p>':''}<div class="row"><button class="main">收進紀錄</button>${here?'<button type="button" data-reco>收進並移出</button>':''}<button type="button" class="lk" data-recx>取消</button></div></form>`}
const recRe=()=>{const y=scrollY,[v,h]=here();if(v==='bed'){flush();drawBed(h.slice(4))}else drawOut();scrollTo(0,y)};
function wireRec(){const f=$('rf');if(!f)return;$('rm').oninput=()=>{rB.t=$('rm').value};f.onsubmit=e=>{e.preventDefault();flush();const id=rB.id;if(recSave([id],rB.t)){rDone=id;rB=null;recRe()}}}
const recMsg=id=>rDone===id?'<p class="rok" role="status">已收進紀錄。<a href="#rec">看紀錄</a></p>':'';
function ckTxt(o){const L=[],J=a=>a.filter(Boolean).join('，');for(const d of DEF.pe){const t=(o.pe||{})[d.k];if(!t)continue;const g=[...Object.entries(t.g||{}),...Object.entries(t.x||{})].map(x=>x.join(' ')),q=[['L','左'],['R','右'],['UR','右上'],['UL','左上'],['LR','右下'],['LL','左下']].filter(x=>t[x[0]]).map(x=>x[1]+' '+t[x[0]]),gcs=['E','V','M'].filter(f=>t[f]).map(f=>f+t[f]).join('');
    L.push([d.k,J([t.v,(t.m||[]).join('、'),gcs,...q,...g,...(t.md||[]).map(r=>[r.n,r.y&&'昨日 '+r.y+' ml',r.t&&'今日 '+r.t+' ml',r.q].filter(Boolean).join(' ')),[t.n,t.a,t.q].filter(Boolean).join(' '),t.f,t.c==='絕對'?'絕對':''])])}
  if(o.tubes)L.push(['Tubes',J([(o.tubes.m||[]).join('、')||(o.tubes.o?'':'無'),o.tubes.o,o.tubes.c==='絕對'?'絕對':''])]);if(o.diet)L.push(['Diet','顯示']);if(o.io)L.push(['I/O','顯示']);return L}
function recRows(){const T=rQ.toLowerCase().split(/\s+/).filter(Boolean),A=recs(),L=A.filter(x=>{const t=[...Object.values(x.p),x.memo].join(' ').toLowerCase();return T.every(w=>t.includes(w))});
  $('rl').innerHTML=A.length?`<p class="count"><span>${L.length} 份${L.length<A.length?`，全部 ${A.length} 份`:''}</span></p>`+(L.map(x=>`<a class="rr" href="#rec-${esc(x.id)}"><span class="rn"><b>${hl(x.p.name,T)}</b> <span class="sub">${hl(x.p.chart,T)}　${hl(x.p.age,T)}${x.demo?'　模擬':''}</span></span><span class="ro">${hl(x.p.one,T)}</span><span class="rt2">${hl(x.memo,T)}</span><span class="sub rd">${when(x.at)}</span></a>`).join('')||'<p>沒有符合的紀錄。</p>'):`<p>還沒有紀錄</p>`}
function drawRec(id){const b=$('v-rec');if(!id){b.innerHTML=`<h2>紀錄清單</h2>${recTip()?`<p class="sub">${recTip()}</p>`:''}<input type="search" id="rq" title="搜尋" aria-label="搜尋紀錄" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" value="${esc(rQ)}"><div id="rl"></div>`;$('rq').oninput=e=>{rQ=e.target.value.trim();recRows()};recRows();return}
  const x=recGet(id);if(!x||x.m!==mode){location.hash='#rec';return}const p=x.p,S=tidy(x.s||[]).filter(s=>s.b.length),top=topOf(S),ed=rM&&rM.id===id;
  b.innerHTML=`<div class="bar rh"><a class="btn ib" href="#rec" title="回紀錄">${ic('l','回紀錄')}</a><div class="who">${esc(p.bed)} ${esc(p.name)}<small>${x.demo?'模擬　':''}${esc(p.age)}　${when(x.at)} 收進</small></div>${x.f?`<b class="gr g${gCl(x.g)}">${esc(x.g)}</b>`:''}</div>`+
   (ed?`<form class="rf" id="mf"><label for="mt">備註</label><input id="mt" maxlength="60" autocomplete="off" value="${esc(rM.t)}"><div class="row"><button class="main">儲存</button><button type="button" class="lk" data-mex>取消</button></div></form>`:`<p class="memo">${x.memo?esc(x.memo):'<span class="sub">沒有備註</span>'}<button class="pen" data-me="${esc(id)}" aria-label="修改備註" title="修改備註">${PEN}</button></p>`)+
   `<div class="cols"><div class="c1">${p.one?`<p class="one-big">${esc(p.one)}</p>`:''}<dl>${[['病歷號',p.chart],['主治',p.vs],['科別',p.dept],['住院日',p.adm],...top.hw].filter(y=>y[1]).map(y=>`<dt>${y[0]}</dt><dd>${esc(y[1])}</dd>`).join('')}</dl>${top.b.map(block).join('')}</div>`+
   (x.f?`<div class="c2">${(x.k||[]).length?`<p>標記：${esc(x.k.join('、'))}</p>`:''}<h3>筆記　${x.n.length} 筆</h3>${x.n.map(n=>`<div class="n ${n.kind==='vs'?'vs':''}"><div class="t">${n.kind==='vs'?'<b>主治</b>':''}<span>${when(n.at)}</span></div><p>${esc(n.t)}</p></div>`).join('')}${x.x?`<h3>查房勾選　${ckDay('x:x:'+x.xd)}</h3><dl class="ckd">${ckTxt(x.x).map(y=>`<dt>${esc(y[0])}</dt><dd>${esc(y[1])}</dd>`).join('')}</dl>`:''}</div>`:'')+
   `<div class="c3">${x.f&&x.d?`<p class="sub">${md(x.d)} 的查房鵝</p>`:''}${S.filter(s=>s.t).map(s=>`<details open><summary>${esc(s.t)}</summary><div class="in">${s.b.map(block).join('')}</div></details>`).join('')}<div class="row"><button class="danger" data-rdx="${esc(id)}">刪除這份紀錄</button></div></div></div>`;
  if(ed){$('mt').oninput=()=>{rM.t=$('mt').value};$('mf').onsubmit=e=>{e.preventDefault();recPut([[id,{...recGet(id),memo:rM.t.trim()}]]);rM=null;drawRec(id)}}}
// 清單最下面：目前等級的徽章和權益，門檻和實際功能共用 SYNC、REC
const lvIc=l=>`<svg class="lvi" viewBox="0 0 48 54" width="56" height="63" role="img" aria-label="${esc(lvN(l))}"><path class="lb" d="M24 2l20 7v17c0 13-9 21-20 26C13 47 4 39 4 26V9z"/><path class="lc" d="M24 6l16 5.600v14.400c0 10.500-7 17.300-16 21.600C15 43.300 8 36.500 8 26V11.600z"/><text x="24" y="${l>99?31:l>9?33:34}" text-anchor="middle" font-size="${l>99?16:l>9?22:26}">${l}</text></svg>`;
const lvBox=()=>{const l=+((auth&&auth.me||{}).lv)||0;if(!l||isG())return'';const rl=recLv(),syn=l>=SYNC,Q=l>=REC.sync?'':'<button class="lvq" data-lvq aria-expanded="false" aria-label="為什麼" title="為什麼"><i>?</i></button>',r=(k,t,q)=>`<li class="lv-${k}"><span>${ic(k,{ok:'有',x:'沒有',dev:''}[k])}</span>${t}${q||''}</li>`;
  return `<div class="lvb">${lvIc(l)}<div><ul>${r('ok','基本功能')}${syn?r('ok','跨裝置同步'):r('dev','資料僅存在目前裝置',Q)}${rl?r('ok',`移出的病人留${rl==='b'?'一行':'完整'}紀錄，${rl==='s'?'會同步':'僅存在目前裝置'}`,syn?Q:''):r('x','移出的病人留紀錄')}</ul><p class="lvw" hidden>因隱私與伺服器花費，需更高權限</p></div></div>`};
function nav(){$('nrec').hidden=!auth||isG()||!(recLv()||recs().length)}

// ---------- 設定 ----------
async function drawSet(){const me=auth.me||{};$('v-set').innerHTML=`<h2>設定與操作幫助</h2><div class="row"><a class="btn" href="intro/goose-tutorial.mp4" target="_blank" rel="noopener">教學影片</a></div><div class="row">${[['ward-goose-pdf','說明書　查房鵝 產生PDF'],['ward-goose-manual','說明書　查房鵝 完整版'],['admission-manual','說明書　接病人'],['robot-goose-manual','說明書　機器鵝']].map(x=>`<a class="btn" href="intro/${x[0]}.pdf" target="_blank" rel="noopener">${x[1]}</a>`).join('')}</div>${fb()}<p>${me.name?`帳號：<b>${esc(me.name)}</b>${me.lv?'，'+lvN(me.lv):''}<br>`:''}這台裝置：${auth.trust?'已信任':'未信任，閒置 15 分鐘自動登出'}<br>${isLoc()&&!auth.trust?'':isLoc()?'換裝置或清除瀏覽器資料，資料會消失。'+(/iPhone|iPad/.test(navigator.userAgent)&&!navigator.standalone?'iPhone 請加到主畫面，否則太久沒開可能被清除。':''):`上次同步：${last?when(last):'尚未連線'}${pend()?`，${pend()} 項待傳`:''}`}</p>
  <div class="row"><button data-lo="1">登出這台裝置</button><button class="danger" data-lo="all">登出所有裝置</button>${(isLoc()||LR.size)&&auth.trust?`<button class="danger" data-lo="wipe">登出並刪除這台裝置的${isLoc()?'資料':'紀錄清單'}</button>`:''}</div>${isLoc()?`<p class="sub">${auth.trust?'':'登出後資料會消失'}</p>`:''}<div id="smsg" role="status"></div>`+
  (isLoc()&&!auth.trust?'<h2>信任這台裝置</h2><form class="pw" id="trf"><label for="tp">密碼</label><input type="password" id="tp" autocomplete="current-password" required><button class="main">信任並保存資料</button><p class="sub">公用電腦不要按</p><div id="tmsg" role="alert"></div></form>':'')+
  (me.own?(me.name?'<h2>帳號管理</h2>'+lvTab()+'<div id="adm"><p class="sub">載入中</p></div><details class="st" id="spd" hidden><summary>新增特殊使用者（lv2）</summary><div class="in"><form class="pw" id="spf"><label for="sn">帳號</label><input type="text" id="sn" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" maxlength="20" required><label for="sw">密碼（6 個字以上）</label><input type="password" id="sw" autocomplete="new-password" required><button class="main">建立</button><div id="spm" role="alert"></div></form></div></details>':'<h2>帳號名稱</h2><form class="pw" id="nmf"><label for="nm">3 到 20 個英文字母或數字</label><input type="text" id="nm" autocomplete="username" autocapitalize="off" autocorrect="off" spellcheck="false" maxlength="20" required><button class="main">確定</button><div id="nmsg" role="alert"></div></form>'):'')+
  `<details class="st"><summary>變更密碼</summary><div class="in"><form class="pw" id="pwf"><label for="p0">目前密碼</label><input type="password" id="p0" autocomplete="current-password" required><label for="p1">新密碼（8 個字以上）</label><input type="password" id="p1" autocomplete="new-password" minlength="8" required><label for="p2">再輸入一次新密碼</label><input type="password" id="p2" autocomplete="new-password" required><button class="main">變更密碼</button><div id="pmsg" role="alert"></div></form></div></details><div id="oldrec"></div>`;
  $('pwf').onsubmit=async e=>{e.preventDefault();const m=t=>{if($('pmsg'))$('pmsg').innerHTML=`<div class="msg ${t==='密碼已變更。'?'':'err'}">${esc(t)}</div>`};if($('p1').value!==$('p2').value)return m('兩次密碼不同。');
    try{if(busy)await busy;const r=await call({op:'passwd',t:auth.t,old:$('p0').value,pw:$('p1').value});if(!r.ok)return r.err==='auth'?lock('已登出，請重新登入。'):m(r.err==='pw'?`目前的密碼不對，還可以試 ${r.left} 次。`:why(r));auth={...auth,t:r.t};const a=auth;await store(['kv'],k=>k.put(a,'auth'));if(!auth.trust)try{sessionStorage.setItem('t',r.t)}catch(x){}e.target.reset();m('密碼已變更。')}catch(x){m('連不上，密碼沒有變更。')}};
  if($('nmf'))$('nmf').onsubmit=async e=>{e.preventDefault();const g=t=>$('nmsg').innerHTML=`<div class="msg err">${esc(t)}</div>`;try{const r=await call({op:'name',t:auth.t,name:$('nm').value});if(!r.ok)return r.err==='auth'?lock('已登出，請重新登入。'):g(why(r));auth.me={...auth.me,name:r.name};const a=auth;store(['kv'],k=>k.put(a,'auth'));nameBar();drawSet()}catch(x){g('連不上，帳號名稱沒有存。')}};
  if($('trf'))$('trf').onsubmit=async e=>{e.preventDefault();let r;const o=auth;flush();try{r=await call({op:'login',name:o.me.name,pw:$('tp').value,trust:true})}catch(x){r=null}if(auth!==o)return;if(!r||!r.ok){$('tmsg').innerHTML=`<div class="msg err">${r?esc(why(r)):'連不上，檢查網路。'}</div>`;return}
    call({op:'logout',t:o.t}).catch(()=>{});try{sessionStorage.removeItem('t')}catch(x){}await enter(r,true)};
  if($('spf'))$('spf').onsubmit=addSp;if($('adm'))admin();drawOldRec()}
// 各等級權益：由實際判斷用的門檻算出（REC、SYNC），改門檻時表格跟著變。SYNC 要和後端 LV_SYNC 相同，trights.js 會核對
const SYNC=5,lvTab=()=>`<details class="st" id="lvt"><summary>各等級權益</summary><div class="in"><div class="tb"><table><tr><th>等級</th><th>跨裝置<wbr>同步</th><th>紀錄清單</th><th>管理帳號</th></tr>${Object.keys(LV).map(Number).sort((a,b)=>b-a).map(l=>`<tr><td>${LV[l]}<br><span class="sub">lv${l}</span></td><td>${l>=SYNC?'有':'無'}</td><td>${l>=REC.sync?'完整，會同步':l>=REC.full?'完整，不同步':l>=REC.brief?'基本資料和備註，不同步':'無'}</td><td>${l===999?'有':'無'}</td></tr>`).join('')}</table></div></div></details>`;
// 管理者：帳號申請與帳號。申請內容只在這裡向後端要，不寫進裝置；臨時密碼只顯示這一次
// aD：最近一次的帳號資料；aQ：搜尋字；nE：正在修改說明的帳號。舊後端不回傳 note，這時不顯示說明
let tmpPw=null,lvAsk=null,aD=null,aQ='',nE=null;
$('v-set').onchange=e=>{const s=e.target,id=s.dataset&&s.dataset.lv;if(!id)return;const lv=+s.value;if(+s.dataset.was>=SYNC&&lv<SYNC){lvAsk={id,lv};admin()}else{lvAsk=null;admin({do:'level',id,lv})}};
async function admin(o={}){let r;const me=auth;try{r=await call({op:'admin',t:auth.t,...o})}catch(e){r=null}if(auth!==me)return;const b=$('adm');if(!b)return;
  if(r&&r.err==='auth')return lock('已登出，請重新登入。');if(r&&r.ok&&r.apps&&(auth.me.rq||0)!==r.apps.length){if(r.apps.length)auth.me.rq=r.apps.length;else delete auth.me.rq;nameBar()}
  if(!r||!r.ok){morph(b,`<div class="msg err">${r?esc(why(r)):'連不上，再試一次。'}</div><div class="row"><button data-am2="">重試</button></div>`);return}
  if($('spf'))$('spd').hidden=!r.addSp;
  if(o.do==='reset')tmpPw={id:o.id,pw:r.pw};else if(o.do)tmpPw=null;aD=r;if(o.do==='note')nE=null;drawAcc()}
function drawAcc(){const b=$('adm'),r=aD;if(!b||!r)return;const w=aQ.toLowerCase().split(/\s+/).filter(Boolean),L=r.list.filter(x=>{const t=[x.name,x.note,lvN(x.lv),x.off?'已停用':''].join(' ').toLowerCase();return w.every(y=>t.includes(y))});morph(b,`<h3>帳號申請　${r.apps.length} 件</h3>`+(r.apps.map((x,i)=>`<div class="cf ${i?'':'first'}"><div><b>${esc(x.who)}</b> <span class="sub">帳號 ${esc(x.name)}，${when(x.at)} 申請</span></div><button class="main" data-am2="okreq" data-id="${x.id}">同意</button><button class="danger" data-am2="noreq" data-id="${x.id}">拒絕</button></div>`).join('')||`${r.open?'':'<p class="sub">已暫停申請。</p>'}`)+
    `<div class="row">${r.apps.length>1?'<button class="danger" data-am2="noall">全部拒絕</button>':''}<button data-am2="${r.open?'close':'open'}">${r.open?'暫停申請':'恢復申請'}</button></div>`+
    `<h3>其他帳號　${r.list.filter(x=>!x.sp).length} 個，上限 ${r.max} 個</h3>`+(r.list.length>8?`<input type="search" id="aq" class="aq" placeholder="搜尋" aria-label="搜尋帳號" autocomplete="off">`:'')+(L.map((x,i)=>`<div class="cf ${i?'':'first'}" data-u><div><b>${esc(x.name)}</b> <span class="sub">${when(x.at)} ${x.sp?'建立':'加入'}${x.wait?`，等對方裝置取回資料（${x.wait.got}／${x.wait.dev} 台）`:''}${x.off?'，已停用':''}${x.must?'，等待換新密碼':''}${x.lock?`，密碼錯誤鎖定 ${x.lock} 分鐘`:''}</span>${x.note===undefined?'':nE&&nE.id===x.id?`<form class="nf" data-nf><input id="ant" maxlength="60" autocomplete="off" aria-label="${esc(x.name)} 的說明"><button class="main">儲存</button><button type="button" class="lk" data-nx>取消</button></form>`:`<p class="an">${x.note?esc(x.note):'<span class="sub">沒有說明</span>'}<button class="pen" data-ne="${esc(x.id)}" aria-label="修改 ${esc(x.name)} 的說明" title="修改說明">${PEN}</button></p>`}${tmpPw&&tmpPw.id===x.id?`<br>臨時密碼：<b class="tp">${esc(tmpPw.pw)}</b><br><span class="sub">密碼只顯示這一次</span>`:''}${lvAsk&&lvAsk.id===x.id?`<br><span class="sub">改成${lvN(lvAsk.lv)}後不再同步。對方的裝置存好後，雲端資料會刪除。</span><br><button class="danger" data-lvok>確定調整</button> <button data-lvno>取消</button>`:''}</div><select data-lv="${x.id}" data-was="${x.lv}" aria-label="${esc(x.name)} 等級">${[1,2,3,5,10].map(l=>`<option value="${l}" ${l===(lvAsk&&lvAsk.id===x.id?lvAsk.lv:x.lv)?'selected':''}>${lvN(l)}</option>`).join('')}</select><button data-am2="reset" data-id="${x.id}">重設密碼</button><button class="${x.off?'':'danger'}" data-am2="${x.off?'on':'off'}" data-id="${x.id}">${x.off?'恢復':'停用'}</button></div>`).join('')||(r.list.length?'<p class="sub">沒有符合的帳號。</p>':'<p class="sub">還沒有其他帳號。</p>')))}
$('v-set').oninput=e=>{if(e.target.id==='aq'){aQ=e.target.value;drawAcc()}else if(e.target.id==='ant'&&nE)nE.t=e.target.value};
$('v-set').addEventListener('submit',e=>{if(!('nf' in e.target.dataset)||!nE)return;e.preventDefault();admin({do:'note',id:nE.id,note:nE.t})});
async function addSp(e){e.preventDefault();const f=$('spf'),me=auth;let r;try{r=await call({op:'admin',t:me.t,do:'add',name:$('sn').value,pw:$('sw').value})}catch(x){r=null}if(auth!==me||!f.isConnected)return;
  $('spm').innerHTML=r&&r.ok?'':`<div class="msg err">${r?esc(why(r)):'連不上，再試一次。'}</div>`;if(r&&r.ok){f.reset();admin()}}
async function logout(allDev,wipe){flush();const s=$('smsg');if(unsent())await sync();if(!auth)return;if(unsent()){s.innerHTML='<div class="msg err">還有資料沒上傳，連上網路後才能登出。</div>';return}
  try{const r=await call({op:allDev?'logoutAll':'logout',t:auth.t});if(!r.ok&&r.err!=='auth')throw 0}catch(e){if(allDev){s.innerHTML='<div class="msg err">連不上，其他裝置沒有登出。</div>';return}}lock('已登出。',wipe?'wipe':true)}

// ---------- 舊版資料（只存在單機的清單、筆記、錄音） ----------
const oldDB=()=>new Promise(r=>{let isNew=false;const q=indexedDB.open('wardlist');q.onupgradeneeded=()=>{isNew=true;q.transaction.abort()};q.onsuccess=()=>r(q.result);q.onerror=e=>{e.preventDefault();r(null)}});
const oldAll=(d,s)=>prom(d.transaction(s).objectStore(s).getAll());
async function migrate(){if(!auth||aid(auth.t)!=='o')return;let d;try{d=await oldDB();if(!d)return;const L=(await oldAll(d,'kv')).find(x=>x.k==='list'),Ns=await oldAll(d,'notes'),R=await oldAll(d,'recs'),ops=[],m=((L&&L.stamp)||'').match(/(\d{4})\D(\d+)\D(\d+)/),D=m?`${m[1]}-${z(m[2])}-${z(m[3])}`:day(now()),id=c=>'c'+c.replace(/[^\w-]/g,''),map={_general:'_g'},demo=p=>/^T00000\d$/.test(p.chart||p.id||p.pid||'');
    ((L&&L.pts)||[]).filter(p=>!demo(p)).forEach(p=>{const i=p.chart?id(p.chart):'x'+uid();map[p.id]=i;if(get('p:'+i,'m'))return;const row={bed:p.bed,name:p.name,chart:p.chart,age:p.age,dept:p.dept,vs:p.vs,adm:p.adm,one:p.one};ops.push(['p:'+i,{r:uid(),...row,date:D,out:0}],['s:'+i+':'+D,{row,stamp:L.stamp,s:p.s}])});
    Ns.filter(n=>!demo(n)&&n.t.trim()).forEach(n=>{let i=map[n.pid];if(!i){i=/\s/.test(n.pid)?'x'+uid():id(n.pid);map[n.pid]=i;if(!get('p:'+i,'m'))ops.push(['p:'+i,{r:uid(),bed:n.bed,name:n.name,chart:/\s/.test(n.pid)?'':n.pid,out:0}])}ops.push(['n:'+i+':old',{t:n.t,at:n.at,kind:'n'}])});
    if(ops.length){if(!get('epoch','m'))ops.push(['epoch',{id:D,at:now()}]);put(ops,'m');await sync();if(Q.m.size){last1=0;d.close();return}refresh()} // 上傳成功後才清掉舊的
    await new Promise((ok,no)=>{const t=d.transaction(['kv','notes'],'readwrite');t.objectStore('kv').clear();t.objectStore('notes').clear();t.oncomplete=ok;t.onerror=no});d.close();if(!R.length)indexedDB.deleteDatabase('wardlist')}catch(e){if(d)d.close()}}
async function drawOldRec(){if(aid(auth.t)!=='o')return;const b=$('oldrec');let d;try{d=await oldDB();if(!d)return;const R=await oldAll(d,'recs');if(!R.length)return;
  b.innerHTML=`<h2>舊版錄音</h2>`+R.map(r=>`<div class="cf first"><div>${when(r.at)}　${esc(r.bed||'一般')} ${esc(r.name||'')}</div><button data-rx="${esc(r.id)}">匯出</button></div>`).join('')+'<div class="row"><button class="danger" id="rdel">刪除全部舊錄音</button></div>';
  $('rdel').onclick=e=>twice(e.target,()=>{indexedDB.deleteDatabase('wardlist');b.innerHTML=''});
  b.querySelectorAll('[data-rx]').forEach(x=>x.onclick=async()=>{const r=R.find(y=>y.id===x.dataset.rx),d=await oldDB(),a=[];for(let i=0;i<r.n;i++){const c=await prom(d.transaction('chunks').objectStore('chunks').get(r.id+'_'+i));if(c)a.push(c.b)}d.close();
    const y=r.type.split(';')[0],f=new File(a,`${(r.bed||'一般').replace(/\s/g,'_')}_${when(r.at).replace(/\D/g,'')}.${/webm/.test(y)?'webm':'m4a'}`,{type:y});try{if(navigator.canShare&&navigator.canShare({files:[f]}))return await navigator.share({files:[f]})}catch(e){if(e.name==='AbortError')return}
    const l=document.createElement('a');l.href=URL.createObjectURL(f);l.download=f.name;l.click()})}catch(e){}finally{if(d)d.close()}}

// ---------- 事件與路由 ----------
$('rows').onchange=e=>{if('rs' in e.target.dataset){rS=e.target.checked;return}if('nw' in e.target.dataset){nwV=e.target.value;nwE=false;$('nwt').hidden=nwV!=='*';if(nwV==='*')$('nwt').focus();return}const i=e.target.dataset.sel;if(i){e.target.checked?sel.add(i):sel.delete(i);pickBar()}};
$('rows').oninput=e=>{if(e.target.id==='nwt')nwT=e.target.value};$('rows').onkeydown=e=>{if(e.target.id==='nwt'&&e.key==='Enter'&&!e.isComposing){e.preventDefault();setNW()}};
function setNW(){const w=nwV==='*'?wN(nwT):nwV;if(!w&&nwV!=='*')return;nwE=!WD.test(w);if(!nwE){pts().filter(p=>!ward(p.bed)&&/^\d/.test(p.bed)).forEach(p=>setEd(p,{bed:w+' '+p.bed}));nwV=nwT=''}drawList();if(nwE)$('nwt').focus()}
$('q').oninput=e=>{q=e.target.value.trim();drawList()};
$('f-ward').onchange=e=>{fW=e.target.value;drawList()};$('f-vs').onchange=e=>{fV=e.target.value;drawList()};$('f-st').onchange=e=>{fS=e.target.value;drawList()};
document.addEventListener('click',e=>{const b=e.target.closest('button');for(const k of [...mS])if(k==='lm'||k==='nav'){const x=e.target.closest('[data-m]');if(!x||x.dataset.m!==k)mSet(k,false)}
  if(!b||!auth)return;const d=b.dataset;
  if(d.mn){const on=!mS.has(d.mn);mSet(d.mn,on);return}
  if(d.gt||d.gv||d.ga){const id=d.gt||d.ga||d.p,was=gO;if(d.ga){put([['g:'+id,null]]);gO=null}else if(d.gv){put([['g:'+id,{v:d.gv,at:now()}]]);gO=null}else gO=was===id?null:id;if(here()[0]==='bed')$('bf').innerHTML=flags(cur,1);else{const y=scrollY;drawList();scrollTo(0,y)}}
  else if(d.gf){fG=fG===d.gf?'':d.gf;gO=null;drawList()}
  else if('gs' in d){gS=!gS;gO=null;try{localStorage.setItem('gsort',gS?'1':'0')}catch(x){}drawList()}
  else if(d.f){const on=!isOn(d.p,d.f);put([['f:'+d.p+':'+d.f,on?{on:1,ep:ep()}:null]]);b.setAttribute('aria-pressed',on)}
  else if('go' in d)location.hash='#bed-'+d.go;
  else if(d.jump){const x=$(d.jump);x.open=true;scrollTo({top:x.getBoundingClientRect().top+scrollY-document.querySelector('#v-bed .sticky').offsetHeight-6})}
  else if('open' in d){open=!open;drawNL(cur)}
  else if(d.ln){longN.has(d.ln)?longN.delete(d.ln):longN.add(d.ln);drawNL(cur)}
  else if(d.en){flush();const n=get(d.en);if(!n||editing(cur))return;put([['d:'+cur+':e',{k:d.en,t:n.t,at:n.at,kind:n.kind}]]);clr=null;fill(cur);drawNL(cur);const s=document.querySelector('#v-bed .sticky');scrollTo(0,$('nb').getBoundingClientRect().top+scrollY-(s?s.offsetHeight:0)-8);const t=$('nt');t.focus({preventScroll:true});t.setSelectionRange(t.value.length,t.value.length)}
  else if(d.dn)twice(b,()=>{flush();const me=(editing(cur)||{}).k===d.dn;put([[d.dn,null],...(me?[['d:'+cur+':e',null]]:[])]);if(me)fill(cur);drawNL(cur)});
  else if('cp' in d){flush();copy(b,roundText(cur,{n:oN,x:oX,v:oV,all:oR==='a'}),'沒有內容')}
  else if(d.ok){if(d.ok==='n')oN=!oN;else if(d.ok==='x')oX=!oX;else if($('im4').contains(b))gV=!gV;else oV=!oV;drawOp()}
  else if(d.or){oR=d.or;drawOp()}
  else if('cpall' in d){flush();copy(b,allOut().text,'沒有內容')}
  else if('stop' in d)$('mode').querySelector('[data-mode=m]').click(); // 只切回主責，不動任何資料（Pin 2027-01-01）
  else if('lvq' in d){const w=b.closest('.lvb').querySelector('.lvw');w.hidden=!w.hidden;b.setAttribute('aria-expanded',!w.hidden)}
  else if('shift' in d)twice(b,()=>{put([['epoch',{id:'k'+now(),at:now()}]]);drawList()});
  else if('anew' in d)newAdm();
  else if(d.rec){rB={id:d.rec,t:''};rDone='';recRe();$('rm').focus({preventScroll:true});$('rf').scrollIntoView({block:'nearest'})}
  else if('recx' in d){rB=null;recRe()}
  else if('reco' in d){flush();const id=rB.id;if(recSave([id],rB.t)){rB=null;put([['p:'+id,{...get('p:'+id),out:now()}]]);location.hash='#list'}}
  else if(d.me){rM={id:d.me,t:recGet(d.me).memo||''};drawRec(d.me);$('mt').focus()}
  else if('mex' in d){const id=rM.id;rM=null;drawRec(id)}
  else if(d.rdx)twice(b,()=>{recPut([[d.rdx,null]]);nav();location.hash='#rec'});
  else if('odx' in d)twice(b,()=>{put(oldD(pts()).map(p=>['f:'+p.id+':D',null]));drawList()});
  else if(d.acx)copy(b,admText(d.acx),'沒有內容').then(()=>gAsked(b));
  else if('gx' in d)twice(b,()=>{put(adms().map(x=>['a:'+x.id,null]));gAsk=false;drawList()});
  else if(d.adx)twice(b,()=>{put([['a:'+d.adx,null]]);here()[0]==='adms'?drawAdms():drawList()});
  else if('imu' in d)imUndo();
  else if('imx' in d){imR=null;drawList()}
  else if('imo' in d){sel=new Set(imR.miss.filter(i=>(get('p:'+i)||{out:1}).out===0));imR=null;undo=null;rS=false;q=$('q').value='';fW=fV=fS=fG='';drawList()}
  else if('pick' in d){sel=new Set;undo=null;rS=false;drawList()}
  else if('pickx' in d){sel=null;drawList()}
  else if('picka' in d){const all=shown.every(i=>sel.has(i));shown.forEach(i=>all?sel.delete(i):sel.add(i));document.querySelectorAll('[data-sel]').forEach(x=>x.checked=!all);pickBar()}
  else if('picko' in d)twice(b,()=>moveOut([...sel],rS));
  else if(d.rx){if(d.rx==='go')rxGo();else{rX=null;rxDraw()}}
  else if(d.tx){tX={id:cur,st:'in',err:''};drawAo();if($('txc'))$('txc').focus()}
  else if(d.exp)expFile(d.exp==='a')
  else if('outall' in d)twice(b,()=>moveOut(pts().map(p=>p.id)));
  else if('undo' in d){if(undoR){recPut(undoR.map(k=>[k,null]));undoR=null}const L=undo.filter(i=>(get('p:'+i)||{}).out);undo=null;put(L.map(i=>['p:'+i,{...get('p:'+i),out:0}]));drawList()}
  else if('nwk' in d)setNW();
  else if(d.ede){const p=pts().find(x=>x.id===d.ede);if(p){eB={id:p.id,w:ward(p.bed),b:bNo(p.bed),v:p.vs||''};flush();drawBed(p.r);$('edw').focus()}}
  else if('edx' in d){const p=pts().find(x=>x.id===eB.id);eB=null;flush();if(p)drawBed(p.r)}
  else if(d.edr){const p=pts().find(x=>x.id===d.edr);if(p&&p.ed){flush();setEd(p,Object.fromEntries(Object.entries(edOf(p)).map(([f,x])=>[f,x[1]])));drawBed(p.r)}}
  else if('nwo' in d)twice(b,()=>moveOut(pts().filter(p=>!ward(p.bed)).map(p=>p.id)));
  else if('backg' in d)twice(b,()=>{const L=outG()[d.backg]||[];put(L.filter(p=>String(L.length)===d.n).map(p=>['p:'+p.id,{...get('p:'+p.id),out:0}]));drawOut()});
  else if('backall' in d)twice(b,()=>{put(outs().map(p=>['p:'+p.id,{...get('p:'+p.id),out:0}]));drawOut()});
  else if(d.out)twice(b,()=>{flush();put([['p:'+d.out,{...get('p:'+d.out),out:now()}]]);location.hash='#list'});
  else if(d.back){put([['p:'+d.back,{...get('p:'+d.back),out:0}]]);drawOut()}
  else if(d.kill)twice(b,()=>{kill(d.kill);drawOut()});
  else if('lvok' in d){const o={do:'level',...lvAsk};lvAsk=null;admin(o)}
  else if('ne' in d){const x=aD&&aD.list.find(y=>y.id===d.ne);if(x){nE={id:x.id,t:x.note};drawAcc();$('ant').value=x.note;$('ant').focus()}}
  else if('nx' in d){nE=null;drawAcc()}
  else if('lvno' in d){lvAsk=null;admin()}
  else if('am2' in d){const f=()=>admin(d.am2?{do:d.am2,id:d.id}:{});d.am2&&!['on','okreq','open'].includes(d.am2)?twice(b,f):f()}
  else if('demo' in d)demoLoad(b);else if('demox' in d)twice(b,()=>{demoClear();drawList()});
  else if('note' in d){delete auth.note;const a=auth;store(['kv'],k=>k.put(a,'auth'));nameBar()}
  else if(d.lo)d.lo==='all'?twice(b,()=>logout(true)):d.lo==='wipe'?twice(b,()=>logout(false,true)):(isLoc()&&pend()||LR.size)&&!auth.trust?twice(b,()=>logout()):logout()});
$('nav').addEventListener('click',e=>{const a=e.target.closest('a');if(a&&a.hash==='#adms'&&auth&&!isG()&&!adms().some(x=>!x.m.auto||aAny(x.v))){e.preventDefault();flush();openAdm()}});
const pos={};let at='',lastY=0;const VW=['list','bed','adm','adms','notes','import','out','rec','set'];
const here=()=>{if(isG()&&!/^#adm-\w+$/.test(location.hash))return ['list','list'];const h=location.hash.slice(1);return /^(bed|adm|rec)-\w+$/.test(h)?[h.slice(0,3),h]:VW.includes(h)&&h!=='bed'&&h!=='adm'?[h,h]:['list','list']};
function draw(v,h){if(v==='list')drawList();if(v==='bed')drawBed(h.slice(4));if(v==='adm')drawAdm(h.slice(4));if(v==='adms')drawAdms();if(v==='notes')drawNotes();if(v==='rec')drawRec(h.slice(4));if(v==='set')drawSet();if(v==='import')drawPlan();if(v==='out')drawOut()}
function route(){flush();const [v,h]=here();document.body.dataset.v=v;document.body.className=mode==='d'?'duty':isG()?'guest':'';if(isG()&&h!=='set'&&!/^#adm-/.test(location.hash))history.replaceState(null,'','#admit');document.querySelector('meta[name=theme-color]').content=mode==='d'?'#5a2340':'#3a8347';
  front();$('nav').hidden=$('mode').hidden=!auth||isG();nav();for(const x of VW)$('v-'+x).hidden=!auth||x!==v;for(const x of ['bed','adm','adms','notes','out','rec','set'])if(x!==v)$('v-'+x).innerHTML='';if(v!=='import')$('im4').innerHTML='';$('upd').textContent=auth?get('stamp')||'':'';state();
  $('mode').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.mode===mode));if(!auth){at='';setup();return}
  const nw=at!==mode+h;if(nw&&/^[md]adm-/.test(at)&&at[0]===mode){const k='a:'+at.slice(5),x=get(k);if(x&&x._&&x._.auto&&!aAny(x))put([[k,null]])}if(nw){for(const k of [...mS])if(k!=='ph')mSet(k,false);if(at)pos[at.slice(1)]=lastY;open=false;edP=false;eB=gO=rB=rM=null;rDone='';if(v!=='rec')rQ='';if(v!=='list'){sel=undo=imR=null;nwV=nwT='';nwE=false}if(v!=='notes'&&v!=='bed'&&v!=='adm')cur=null;if(v!=='set'){tmpPw=lvAsk=nE=aD=null;aQ=''}if(v==='bed'||v==='notes')cat='常用'}
  document.querySelectorAll('nav a').forEach(a=>{const on=a.hash==='#'+v||(v==='bed'&&a.hash==='#list')||(v==='adm'&&a.hash==='#adms');on?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current')});
  draw(v,h);if(nw){at=mode+h;scrollTo(0,v==='list'?pos.list||0:v==='bed'?document.querySelector('header').offsetHeight+13:0);
    if(v==='bed'&&terms().length){const m=$('v-bed').querySelector('mark');if(m)m.scrollIntoView({block:'center'})}}}
// 其他裝置的變更進來時重畫，但不打斷正在輸入的框
function refresh(){if(!auth)return;nav();const [v]=here(),a=document.activeElement,typing=a&&/^(TEXTAREA|INPUT|SELECT)$/.test(a.tagName)&&a.id!=='q'&&a.type!=='checkbox'&&a.offsetParent&&v!=='list';$('upd').textContent=get('stamp')||'';
  if(v==='out'){if(!rB)drawOut();return}if(v==='import'&&!plan){drawExp();drawAll()}if(v==='import'||v==='set'||(a&&a.id==='nwt'))return;if(typing||dSave||aF.size){if(v==='bed'){if($('bf'))$('bf').innerHTML=flags(cur,1);drawNL(cur)}return}
  const y=scrollY,c=cat,ep0=edP,o=open;route();cat=c;edP=ep0;open=o;if(v==='bed'||v==='notes'){fill(cur);drawNL(cur)}scrollTo(0,y)}
addEventListener('scroll',()=>{if(at===mode+here()[1])lastY=scrollY},{passive:true});addEventListener('hashchange',()=>{if(isRecv()){if(isG())closeGuest();history.replaceState(null,'',auth?'#list':'#login')}const h=location.hash;if(isG()&&/^#?$|^#(login|reg)$/.test(h))closeGuest();else if(!auth&&gHas(h))openGuest();else if(auth&&!isG()&&h==='#admit'){flush();openAdm()}nameBar();route()});
$('ver').textContent='版本 '+VER;
(async()=>{await openDB();try{await loadDB()}catch(e){}if(!auth)try{const t=sessionStorage.getItem('t');if(t){auth={t,trust:false};own=aid(t)}}catch(e){}
  if(!API&&!auth)warn('網站尚未設定。');gRead();if(!auth&&gHas(location.hash))openGuest();else if(auth&&location.hash==='#admit')openAdm();if(isRecv())history.replaceState(null,'',auth?'#list':'#login');nameBar();route();if(auth){await sync();route();rcvGo()}})();
if(location.protocol==='https:'&&'serviceWorker' in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
}
