// 病患清單手機版。這份程式是公開的：不得寫入密碼或任何病人資料。
{
const VER='20261228b', API=self.WARD_API||'';
const $=i=>document.getElementById(i), esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const z=n=>String(n).padStart(2,'0');
let skew=0;const now=()=>Date.now()+skew;
const day=t=>{const d=new Date(t);return `${d.getFullYear()}-${z(d.getMonth()+1)}-${z(d.getDate())}`};
const md=s=>{const m=String(s).match(/\d+-(\d+)-(\d+)/);return m?`${+m[1]}/${+m[2]}`:s};
const when=t=>{const d=new Date(t);return `${d.getMonth()+1}/${d.getDate()} ${z(d.getHours())}:${z(d.getMinutes())}`};
const uid=()=>[...crypto.getRandomValues(new Uint8Array(6))].map(x=>z((x%36).toString(36)).slice(-1)).join('')+(Date.now()%46656).toString(36);
function warn(t){$('warn').innerHTML=t?`<div class="msg err">${esc(t)}</div>`:''}
// 二段式確認：第一次變成「確定…？」，4 秒內再按才執行
function twice(b,f){if(b.dataset.arm){delete b.dataset.arm;f();return}const t=b.textContent;b.dataset.arm=1;b.textContent='確定'+t+'？';setTimeout(()=>{if(b.isConnected&&b.dataset.arm){delete b.dataset.arm;b.textContent=t}},4000)}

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
  rows.forEach(r=>{const p={bed:g(r,/床號/),name:g(r,/姓名/),chart:g(r,/病歷號/),age:g(r,/年齡/),dept:g(r,/科別/),vs:g(r,/主治/),adm:g(r,/住院/),one:g(r,/一句話/),s:[]};
    const hit=beds.find(b=>!used.has(b)&&(b.h+' ').startsWith(p.bed+' ')&&b.h.includes(p.name))||beds.find(b=>!used.has(b)&&(b.h+' ').startsWith(p.bed+' '));
    if(hit){used.add(hit);p.s=hit.s}o.pts.push(p)});
  beds.filter(b=>!used.has(b)).forEach(b=>{const m=b.h.match(/^((?:\w{2,4} )?\S+) ?(\S*) ?(.*)$/);o.pts.push({bed:m?m[1]:b.h,name:m?m[2]:'',chart:'',age:m?m[3]:'',dept:'',vs:'',adm:'',one:'',s:b.s})});
  const dm=(o.stamp+' '+o.title).match(/(\d{4})\D(\d{1,2})\D(\d{1,2})/);o.day=dm?`${dm[1]}-${z(dm[2])}-${z(dm[3])}`:day(now());
  if(hd&&(!ended||(want!==null&&beds.length<want)))o.warn=`文字沒有貼完整：開頭記載 ${want} 床內容，只讀到 ${beds.length} 床。`;
  return o}
const bedSort=(a,b)=>String(a.bed).localeCompare(String(b.bed),'en',{numeric:true});
const ward=b=>(String(b).match(/^([A-Za-z0-9]{2,4})\s+\d/)||[])[1]||'';

// ---------- 本機資料：一律在記憶體；只有信任的裝置才另存 IndexedDB ----------
// 空間 m 主責、d 值班、s 共用。E 目前內容，Q 尚未上傳的鍵（值為修改時間）
const SP=['m','d','s'];let auth=null,mode='m',db=null;
const E={},Q={},rev={};const blank=()=>SP.forEach(s=>{E[s]=new Map;Q[s]=new Map;rev[s]=0});blank();
const prom=q=>new Promise((ok,no)=>{q.onsuccess=()=>ok(q.result);q.onerror=()=>no(q.error)});
async function openDB(){try{const q=indexedDB.open('wardsync',1);q.onupgradeneeded=()=>{for(const s of ['kv','ent','q'])q.result.createObjectStore(s)};db=await prom(q);db.onversionchange=()=>{db.close();db=null}}catch(e){db=null}}
const store=(s,f)=>{if(!db||!auth||!auth.trust)return Promise.resolve();return new Promise((ok,no)=>{const t=db.transaction(s,'readwrite');f(...s.map(x=>t.objectStore(x)));t.oncomplete=ok;t.onerror=t.onabort=()=>no(t.error)}).catch(()=>warn('手機空間可能不足，內容沒有存進這台裝置。'))};
async function wipeDB(){if(!db)return;await new Promise(r=>{const t=db.transaction(['kv','ent','q'],'readwrite');for(const s of ['kv','ent','q'])t.objectStore(s).clear();t.oncomplete=t.onerror=t.onabort=r})}
async function loadDB(){if(!db)return;const g=(s)=>{const t=db.transaction(s).objectStore(s);return Promise.all([prom(t.getAllKeys()),prom(t.getAll())])};
  const [kk,kv]=await g('kv'),K={};kk.forEach((k,i)=>K[k]=kv[i]);if(!K.auth)return;auth=K.auth;
  SP.forEach(s=>rev[s]=(K.rev||{})[s]||0);
  const [ek,ev]=await g('ent');ek.forEach((k,i)=>E[k[0]].set(k.slice(2),ev[i]));const [qk,qv]=await g('q');qk.forEach((k,i)=>Q[k[0]].set(k.slice(2),qv[i]))}
const get=(k,s=mode)=>E[s].get(k);
function put(ops,s=mode){ // ops：[[鍵, 值或 null], …]
  const u=now();ops.forEach(([k,v])=>{v===null?E[s].delete(k):E[s].set(k,v);Q[s].set(k,u)});
  store(['ent','q'],(e,q)=>ops.forEach(([k,v])=>{const i=s+'|'+k;v===null?e.delete(i):e.put(v,i);q.put(u,i)}));
  state();clearTimeout(sT);sT=setTimeout(sync,700)}
const pend=()=>SP.reduce((n,s)=>n+Q[s].size,0);

// ---------- 與後端同步 ----------
let sT=0,busy=null,last=0,fail=false;
async function call(o){const c=new AbortController,t=setTimeout(()=>c.abort(),45000);
  try{const r=await fetch(API,{method:'POST',body:JSON.stringify(o),signal:c.signal,credentials:'omit',referrerPolicy:'no-referrer',cache:'no-store'});return await r.json()}finally{clearTimeout(t)}}
function sync(){if(busy)return busy.then(()=>pend()&&!fail?sync():0);if(!auth)return Promise.resolve();clearTimeout(sT);busy=doSync().finally(()=>{busy=null;state()});state();return busy}
async function doSync(){const me=auth,sent={},ops={};
  SP.forEach(s=>{sent[s]=new Map(Q[s]);if(sent[s].size)ops[s]=[...sent[s]].map(([k,u])=>({k,u,v:E[s].has(k)?E[s].get(k):null})).sort((a,b)=>(b.k[0]==='p')-(a.k[0]==='p'))});
  let r;try{r=await call({op:'sync',t:me.t,since:{...rev},ops})}catch(e){fail=true;return}
  if(auth!==me)return;
  if(r.err==='auth'){await lock('這台裝置已登出，需重新輸入密碼。');return}
  if(!r.ok){fail=true;return}
  fail=false;last=Date.now();skew=Math.abs(r.now-Date.now())>5000?r.now-Date.now():0;let ch=false;
  for(const s of SP){const done=[];for(const [k,u] of sent[s])if(Q[s].get(k)===u){Q[s].delete(k);done.push(k)}
    const x=r.sp[s],del=[],set=[];
    if(x){if(x.full)for(const k of [...E[s].keys()])if(!(k in x.e)&&!Q[s].has(k)){E[s].delete(k);del.push(k);ch=true}
      for(const k in x.e){if(Q[s].has(k))continue;const v=x.e[k];if(v===null){if(E[s].delete(k)){ch=true}del.push(k)}else{if(JSON.stringify(E[s].get(k))!==JSON.stringify(v)){ch=true}E[s].set(k,v);set.push([k,v])}}
      rev[s]=x.rev}
    if(done.length||del.length||set.length||x)await store(['ent','q','kv'],(e,q,kv)=>{done.forEach(k=>q.delete(s+'|'+k));del.forEach(k=>e.delete(s+'|'+k));set.forEach(([k,v])=>e.put(v,s+'|'+k));kv.put({...rev},'rev')})}
  if(ch)refresh();if(!last1){last1=1;migrate()}}
let last1=0;
function state(){const b=$('st'),n=pend();b.className=fail?'bad':'';b.textContent=!auth?'':busy?'同步中':fail?(n?`離線，${n} 項待傳`:'離線'):n?`${n} 項待傳`:last?'已同步':''}
$('st').onclick=()=>sync();
setInterval(()=>{if(auth&&!document.hidden){idle();sync()}},45000);
addEventListener('online',()=>sync());document.addEventListener('visibilitychange',()=>{if(document.hidden)flush();else if(auth){idle();sync()}});
addEventListener('beforeunload',e=>{flush();if(auth&&!auth.trust&&pend())e.preventDefault()});addEventListener('pagehide',()=>flush());

// ---------- 登入與鎖定 ----------
let act=Date.now();for(const e of ['pointerdown','keydown','input'])addEventListener(e,()=>act=Date.now(),{capture:true,passive:true});
const IDLE=self.WARD_IDLE||15*6e4;
function idle(){if(auth&&!auth.trust&&Date.now()-act>IDLE){lock('閒置 15 分鐘，已自動登出。');return true}}
setInterval(idle,10000);
async function lock(msg,drop){ // 清掉畫面與記憶體；尚未上傳的內容只留在記憶體，重新登入後補傳
  flush();const a=auth;if(a&&pend()&&!drop&&!a.trust){try{await Promise.race([busy||doSyncQuiet(),new Promise(r=>setTimeout(r,8000))])}catch(e){}}
  if(auth!==a)return;auth=null;try{sessionStorage.removeItem('t')}catch(e){}await wipeDB();
  if(drop)blank();else SP.forEach(s=>{for(const k of [...E[s].keys()])if(!Q[s].has(k))E[s].delete(k);rev[s]=0});
  last=0;last1=0;fail=false;q=$('q').value='';plan=sel=undo=null;for(const v of ['rows','shift','v-bed','v-notes','v-out','v-set','im2'])$(v).innerHTML='';$('paste').value='';warn('');route();$('lmsg').innerHTML=msg?`<div class="msg">${esc(msg)}</div>`:''}
async function doSyncQuiet(){const ops={};SP.forEach(s=>{if(Q[s].size)ops[s]=[...Q[s]].map(([k,u])=>({k,u,v:E[s].has(k)?E[s].get(k):null}))});const r=await call({op:'sync',t:auth.t,since:{...rev},ops});if(r.ok)SP.forEach(s=>Q[s].clear())}
const why=r=>r.err==='pw'?`密碼錯誤，還可以試 ${r.left} 次。`:r.err==='locked'?`連續錯誤次數過多，${r.min>=60?Math.ceil(r.min/60)+' 小時':r.min+' 分鐘'}後才能再試。`:r.err==='weak'?'新密碼至少 6 個字。':r.err==='busy'?'後端忙碌中，請再試一次。':'後端發生錯誤，請稍後再試。';
$('login').onsubmit=async e=>{e.preventDefault();const b=$('lgo'),m=$('lmsg'),trust=$('trust').checked;b.disabled=true;b.textContent='登入中';m.innerHTML='';let r;
  try{r=await call({op:'login',pw:$('pw').value,trust})}catch(x){r=null}
  b.disabled=false;b.textContent='登入';$('pw').value='';
  if(!r||!r.ok){m.innerHTML=`<div class="msg err">${r?esc(why(r)):'連不到後端，需檢查網路。'}</div>`;return}
  auth={t:r.t,trust};act=Date.now();$('trust').checked=false;
  if(trust){await store(['kv','ent','q'],(kv,e,q)=>{kv.put(auth,'auth');SP.forEach(s=>Q[s].forEach((u,k)=>{q.put(u,s+'|'+k);if(E[s].has(k))e.put(E[s].get(k),s+'|'+k)}))});try{navigator.storage.persist()}catch(x){}}
  else try{sessionStorage.setItem('t',r.t)}catch(x){}
  $('rows').innerHTML='<p class="sub">資料下載中</p>';route();await sync();route()};
// 首次設定：以 #setup-設定碼 開啟，由本人自己輸入密碼；設定後即失效
async function setup(){const m=location.hash.match(/^#setup-(\w+)$/);if(!m||auth)return;$('login').hidden=true;$('v-set').hidden=false;
  $('v-set').innerHTML='<h2>設定密碼</h2><form class="pw" id="suf"><label for="s1">密碼，至少 6 個字</label><input type="password" id="s1" autocomplete="new-password" minlength="6" required><label for="s2">再輸入一次</label><input type="password" id="s2" autocomplete="new-password" required><button class="main">設定</button></form><div id="sumsg" role="alert"></div>';
  $('suf').onsubmit=async e=>{e.preventDefault();const g=t=>$('sumsg').innerHTML=`<div class="msg err">${esc(t)}</div>`;if($('s1').value!==$('s2').value)return g('兩次輸入的密碼不同。');
    try{const r=await call({op:'init',code:m[1],pw:$('s1').value});if(!r.ok)return g(r.err==='bad'?'這個設定連結已失效，或密碼已經設定過。':why(r));$('v-set').innerHTML='';history.replaceState(null,'',location.pathname);route();$('lmsg').innerHTML='<div class="msg">密碼已設定，請登入。</div>'}catch(x){g('連不到後端，密碼尚未設定。')}}}
$('mode').onclick=e=>{const m=e.target.dataset.mode;if(!m||m===mode)return;flush();mode=m;sel=undo=null;try{localStorage.setItem('mode',m)}catch(x){}plan=null;q=$('q').value='';fW=fV=fS='';for(const k in pos)delete pos[k];if(/^#bed-/.test(location.hash))location.hash='#list';else route()};
try{mode=localStorage.getItem('mode')==='d'?'d':'m'}catch(e){}

// ---------- 病人、狀態、筆記 ----------
const FL=[['D','危','危險'],['E','事','有事'],['V','VS','VS 查過房'],['W','寫','已寫'],['H','交','交班'],['S','看','已看']],STAY='DEH';
const ep=()=>(get('epoch')||{}).id||'';
const isOn=(p,f)=>{const v=get('f:'+p+':'+f);return !!v&&(STAY.includes(f)||v.ep===ep())};
const pts=()=>[...E[mode]].filter(([k,v])=>k.startsWith('p:')&&!v.out).map(([k,v])=>({id:k.slice(2),...v})).sort(bedSort);
const outs=()=>[...E[mode]].filter(([k,v])=>k.startsWith('p:')&&v.out).map(([k,v])=>({id:k.slice(2),...v})).sort((a,b)=>b.out-a.out);
const snap=(p,d)=>get('s:'+p.id+':'+(d||p.date))||{s:[]};
const days=id=>[...E[mode].keys()].filter(k=>k.startsWith('s:'+id+':')).map(k=>k.split(':')[2]).sort().reverse();
const notes=id=>[...E[mode]].filter(([k])=>k.startsWith('n:'+id+':')).map(([k,v])=>({k,...v})).sort((a,b)=>b.at-a.at);
const flags=id=>`<div class="flags">${FL.map(f=>`<button data-f="${f[0]}" data-p="${esc(id)}" aria-pressed="${isOn(id,f[0])}" aria-label="${f[2]}">${f[1]}</button>`).join('')}</div>`;
const since=()=>mode==='d'&&get('epoch')?get('epoch').at:new Date(new Date(now()).setHours(0,0,0,0)).getTime();

// ---------- 搜尋 ----------
let q='',fW='',fV='',fS='',shown=[],sel=null,undo=null; // sel：批次移出勾選中的病人；undo：剛移出、可復原的病人
const blockText=b=>b.k==='p'?[b.v]:b.k==='tb'?b.v.map(r=>r.map(c=>lines(c).join('；')).join('　')):b.v;
function texts(p){const o=[['',[p.bed,p.name,p.chart,p.age,p.dept,p.vs,p.adm,p.one].join(' ')]];
  snap(p).s.forEach(s=>s.b.forEach(b=>blockText(b).forEach(t=>t.trim()&&o.push([s.t,t.replace(/^\s*=>\s*/,'')]))));
  notes(p.id).forEach(n=>n.t.split('\n').forEach(t=>t.trim()&&o.push([n.kind==='vs'?'主治':'筆記',t])));return o}
const terms=()=>q.toLowerCase().split(/\s+/).filter(Boolean);
function hl(s,T){s=String(s??'');if(!T.length)return esc(s);const re=new RegExp('('+T.map(t=>t.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('|')+')','gi');
  return s.split(re).map((x,i)=>i%2?`<mark>${esc(x)}</mark>`:esc(x)).join('')}
function snip(s,T){const i=Math.min(...T.map(t=>{const j=s.toLowerCase().indexOf(t);return j<0?1e9:j}));const a=Math.max(0,i-18);return (a?'…':'')+s.slice(a,a+90)+(s.length>a+90?'…':'')}
const FS=[['+D','危險'],['+E','有事'],['+H','交班'],['-V','VS 未查'],['-W','未寫'],['-S','未看'],['+V','VS 已查'],['+W','已寫'],['+S','已看']];
function drawList(){const P=pts(),wards=[...new Set(P.map(p=>ward(p.bed)).filter(Boolean))],vs=[...new Set(P.map(p=>p.vs).filter(Boolean))].sort();
  if(!wards.includes(fW))fW='';if(!vs.includes(fV))fV='';
  const opt=(a,v,l)=>`<option value="">${l}</option>`+a.map(x=>`<option ${x===v?'selected':''}>${esc(x)}</option>`).join('');
  $('f-ward').innerHTML=opt(wards,fW,'全部病房');$('f-ward').hidden=wards.length<2;$('f-vs').innerHTML=opt(vs,fV,'全部主治');
  if(sel)for(const i of sel)if(!P.some(p=>p.id===i))sel.delete(i);
  $('f-st').innerHTML='<option value="">全部狀態</option>'+FS.map(x=>`<option value="${x[0]}" ${x[0]===fS?'selected':''}>${x[1]}</option>`).join('');
  const e=get('epoch');$('shift').innerHTML=mode==='d'?`<div class="row"><button data-shift>開始新的一班</button><span class="sub">${e?'本班自 '+when(e.at)+' 起':'尚未開始'}</span></div>`:'';
  const T=terms();let lastW=null,h='';shown=[];
  P.forEach(p=>{if((fW&&ward(p.bed)!==fW)||(fV&&p.vs!==fV)||(fS&&isOn(p.id,fS[1])!==(fS[0]==='+')))return;
    let hits=[];if(T.length){const tx=texts(p),A=tx.map(x=>x[1].toLowerCase());if(!T.every(t=>A.some(a=>a.includes(t))))return;hits=tx.slice(1).filter(x=>T.some(t=>x[1].toLowerCase().includes(t))).slice(0,3)}
    shown.push(p.id);const w=ward(p.bed);if(wards.length>1&&w!==lastW){lastW=w;h+=`<div class="ward">${esc(w||'其他')}</div>`}
    const n=notes(p.id).length,dr=get('d:'+p.id+':n')||get('d:'+p.id+':vs');
    const info=`<span class="no">${hl(p.bed,T)}</span><span class="nm">${hl(p.name,T)}</span><span class="sub">${hl(p.age,T)}</span>`+
      `<span class="one">${hl(p.one,T)}</span><span class="sub">${hl([p.vs,p.adm].filter(Boolean).join('　'),T)}</span>`+
      (n?`<span class="tagn">筆記 ${n}</span>`:'')+(dr?'<span class="tagn">尚未存檔</span>':'')+
      hits.map(x=>`<span class="hit"><b>${esc(x[0])}</b>　${hl(snip(x[1],T),T)}</span>`).join('');
    h+=sel?`<div class="bed"><label class="pk"><input type="checkbox" data-sel="${esc(p.id)}" ${sel.has(p.id)?'checked':''}><span>${info}</span></label></div>`:`<div class="bed"><a href="#bed-${esc(p.r)}">${info}</a>${flags(p.id)}</div>`});
  if(!P.length)sel=null;
  $('rows').innerHTML=(undo&&!sel?`<div class="msg un"><span>已移出 ${undo.length} 位，7 天內可在「已移出」救回。</span><button data-undo>復原</button></div>`:'')+
    (P.length?`<div class="count"><span>${shown.length} 床${shown.length<P.length?`，全部 ${P.length} 床`:''}</span>${sel?'':`<button data-pick>批次移出</button><button class="danger" data-outall>移出全部 ${P.length} 位</button>`}</div>`+(h||'<p>沒有符合的床。</p>')+
     (sel?'<div class="go"><button data-pickx>取消</button><button data-picka></button><button class="main" data-picko></button></div>':''):`<p>${last||auth.trust?`${mode==='m'?'主責':'值班'}目前沒有病人。<a href="#import">匯入清單</a>`:'資料下載中'}</p>`);
  if(sel)pickBar()}
function pickBar(){const a=document.querySelector('[data-picka]'),o=document.querySelector('[data-picko]'),hid=[...sel].filter(i=>!shown.includes(i)).length;
  a.textContent=shown.length&&shown.every(i=>sel.has(i))?'全不選':'全選';a.disabled=!shown.length;delete o.dataset.arm;o.disabled=!sel.size;o.textContent=`移出 ${sel.size} 位${hid?`（${hid} 位未顯示）`:''}`}
function moveOut(ids){flush();const at=now();put(ids.map(i=>['p:'+i,{...get('p:'+i),out:at}]));sel=null;undo=ids;drawList();scrollTo(0,0)}

// ---------- 單床 ----------
const hot=t=>esc(t).replace(/(\d{2}(?:\.\d+)?)(?=\s*(?:C\b|°C|℃)?\s*\()/g,(m,v)=>+v>=38&&+v<46?`<span class="ab">${m}</span>`:m); // 體溫 38.0 以上標紅
const vals=t=>{const T=terms(),ab=s=>/\s[HL](\s|$)/.test(s);
  if(/^\s*BT\s*[:：]/i.test(t))return hot(t);
  if(/\[\d{1,2}\/\d{1,2}/.test(t))return t.split(/,\s*(?=\[)/).map((x,i,a)=>`<span class="${ab(x)?'ab':''} ${x.length<34?'v':''}">${hl(x,T)}${i<a.length-1?',':''}</span>`).join(' ');
  return hl(t,T)};
const cm=t=>`<div class="cm">${hl(t.replace(/^=>\s*/,''),terms())}</div>`;
function block(b){const T=terms();
  if(b.k==='p')return /^=>/.test(b.v)?cm(b.v):`<p>${hl(b.v,T)}</p>`;
  if(b.k==='ul')return `<ul>${b.v.map(x=>`<li>${vals(x)}</li>`).join('')}</ul>`;
  if(b.k==='pre')return b.v.map(x=>{const m=x.match(/^\s*[＜<]\s*(.+?)\s*[＞>]\s*$/);return !x.trim()?'':m?`<h4>${esc(m[1])}</h4>`:/^\s*=>/.test(x)?cm(x.trim()):`<div class="ln">${vals(x)}</div>`}).join('');
  if(/problem/i.test(b.h[0]||''))return b.v.map(r=>`<div class="pb"><h5>${hl(r[0],T)}</h5>`+[1,2].map(j=>{const v=lines(r[j]||'');return v.length?`<div><b>${esc(b.h[j])}</b><ul>${v.map(x=>`<li>${hl(x,T)}</li>`).join('')}</ul></div>`:''}).join('')+'</div>').join('');
  return `<div class="tb"><table><tr>${b.h.map(c=>`<th>${esc(c)}</th>`).join('')}</tr>${b.v.map(r=>`<tr>${r.map(c=>`<td>${lines(c).map(x=>hl(x,T)).join('<br>')}</td>`).join('')}</tr>`).join('')}</table></div>`}
let cur=null,curDay='';
function drawBed(r){const P=pts(),p=P.find(x=>x.r===r);if(!p){location.hash='#list';return}
  if(cur!==p.id)curDay='';cur=p.id;const L=shown.includes(p.id)?shown.map(i=>P.find(x=>x.id===i)).filter(Boolean):P,i=L.findIndex(x=>x.id===p.id),D=days(p.id);if(!D.includes(curDay))curDay='';
  const sn=snap(p,curDay),x=curDay&&sn.row?{...p,...sn.row}:p,base=sn.s.filter(s=>!s.t&&s.b.length),secs=sn.s.filter(s=>s.t&&s.b.length),g=(j,l)=>`<button ${L[j]?`data-go="${esc(L[j].r)}"`:'disabled'}>${l}</button>`;
  $('v-bed').innerHTML=`<div class="sticky bar"><div class="top">${g(i-1,'上一床')}<div class="who">${esc(p.bed)} ${esc(p.name)}<small>${esc(p.age)}　${i+1} / ${L.length}</small></div>${g(i+1,'下一床')}</div><div id="bf">${flags(p.id)}</div></div>`+
   (secs.length>1?`<div class="jump">${secs.map((s,j)=>`<button data-jump="s${j}">${esc(s.t)}</button>`).join('')}</div>`:'')+
   (x.one?`<p class="one-big">${esc(x.one)}</p>`:'')+
   `<dl>${[['病歷號',p.chart],['主治',x.vs],['科別',x.dept],['住院日',x.adm]].filter(x=>x[1]).map(x=>`<dt>${x[0]}</dt><dd>${esc(x[1])}</dd>`).join('')}</dl>`+
   base.map(s=>s.b.map(block).join('')).join('')+noteBox(p.id)+`<div id="nl"></div>`+
   (D.length?`<div class="hist"><label for="hday">查房鵝日期</label><select id="hday">${D.map((d,j)=>`<option value="${d}" ${d===(curDay||p.date)?'selected':''}>${md(d)}${d===p.date?'（最新）':''}</option>`).join('')}</select></div>`:'')+
   (curDay&&curDay!==p.date?`<div class="msg err">目前顯示 ${md(curDay)} 的查房鵝，不是最新內容。</div>`:'')+
   secs.map((s,j)=>`<details open id="s${j}"><summary>${esc(s.t)}</summary><div class="in">${s.b.map(block).join('')}</div></details>`).join('')+
   (secs.length?'':'<p class="sub">這一床只有總表資料。</p>')+`<div class="row"><button class="danger" data-out="${esc(p.id)}">移出這位病人</button></div>`;
  if($('hday'))$('hday').onchange=e=>{const y=scrollY;flush();curDay=e.target.value===p.date?'':e.target.value;drawBed(r);scrollTo(0,y)};
  wireBox(p.id);drawNL(p.id)}

// ---------- 筆記框與快速片語 ----------
const PH={常用:['無任何不適','無發燒','食慾佳','活動力佳','睡眠可','症狀改善','症狀同前','MBD'],
 症狀:['發燒','咳嗽','流鼻水','痰','喘','喉嚨痛','嘔吐','腹痛','腹瀉','頭痛','皮疹','傷口痛'],
 飲食排泄:['食慾差','進食量少','喝水可','NPO','尿量正常','尿量少','已解便','未解便'],
 家屬:['詢問病情','詢問出院時間','已解釋病情','同意檢查'],
 動向:['今日出院','明日出院','續住院觀察','等報告','待會診'],
 主治:['開藥','停藥','換藥','調劑量','抽血','排影像','會診','可出院']};
const phr=()=>get('phr','s')||PH;
let cat='常用',pre='無',edP=false,dT=0,dSave=null,edN='',open=false;
const kind=()=>cat==='主治'?'vs':'n';
const flush=()=>{clearTimeout(dT);if(dSave){const f=dSave;dSave=null;f()}};
function noteBox(id){return `<div class="box" id="nb"><div class="head"><select id="ncat" aria-label="片語分類">${Object.keys(PH).map(c=>`<option>${c}</option>`).join('')}</select><button id="nvs">主治</button><button id="nedp">編輯片語</button></div><div id="nch"></div>
  <textarea id="nt" rows="3" aria-label="筆記"></textarea><div class="save"><span id="nst" role="status"></span><button class="main" id="nsave">存檔</button></div></div>`}
function grow(t){t.style.height='auto';t.style.height=Math.max(92,t.scrollHeight+2)+'px'}
function chips(){const L=phr()[cat]||[],b=$('nch');if(!b)return;
  b.innerHTML=edP?L.map((x,i)=>`<div class="ed"><span>${esc(x)}</span><button data-pm="${i}" data-d="-1" ${i?'':'disabled'} aria-label="${esc(x)} 上移">上移</button><button data-pm="${i}" data-d="1" ${i<L.length-1?'':'disabled'} aria-label="${esc(x)} 下移">下移</button><button class="danger" data-px="${i}">刪除</button></div>`).join('')+`<div class="ed"><input id="padd" maxlength="40" aria-label="新增片語" placeholder="新增片語"><button id="paddb">新增</button></div>`
   :(cat==='症狀'?`<div class="pre">${['有','無','改善','變差'].map(x=>`<button data-pre="${x}" aria-pressed="${x===pre}">${x}</button>`).join('')}</div>`:'')+`<div class="chips">${L.map((x,i)=>`<button data-ph="${i}">${esc(x)}</button>`).join('')}</div>`;
  if(edP){const add=()=>{const v=$('padd').value.trim();if(v&&!L.includes(v)){savePh([...L,v]);$('padd').focus()}};$('paddb').onclick=add;$('padd').onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing)add()}}}
const savePh=L=>{put([['phr',{...PH,...phr(),[cat]:L}]],'s');chips()};
function boxState(id,msg){const t=$('nt'),s=$('nst');if(!t)return;const has=t.value.trim();s.className=has?'un':msg?'ok':'';s.textContent=has?'尚未存檔':msg||'';$('nsave').disabled=!has}
function fill(id){const k=kind(),t=$('nt');t.value=(get('d:'+id+':'+k)||{}).t||'';$('nb').className='box '+(k==='vs'?'vs':'');$('ncat').value=cat;$('nvs').setAttribute('aria-pressed',k==='vs');$('nedp').textContent=edP?'完成':'編輯片語';
  t.setAttribute('placeholder',k==='vs'?'主治交代':'筆記');chips();grow(t);boxState(id)}
function wireBox(id){const t=$('nt');
  const touch=()=>{grow(t);boxState(id);const k='d:'+id+':'+kind(),s=mode;clearTimeout(dT);dSave=()=>{const v=t.value;const o=(get(k,s)||{}).t||'';if(o!==(v.trim()?v:''))put([[k,v.trim()?{t:v}:null]],s)};dT=setTimeout(flush,800)};
  t.oninput=touch;t.onblur=flush;
  $('ncat').onchange=e=>{flush();cat=e.target.value;fill(id)};
  $('nvs').onclick=()=>{flush();cat=cat==='主治'?'常用':'主治';fill(id)};
  $('nedp').onclick=()=>{flush();edP=!edP;fill(id)};
  $('nch').onclick=e=>{const d=e.target.dataset,L=phr()[cat]||[];
    if(d.pre){pre=d.pre;chips()}
    else if(d.ph){let w=L[d.ph];if(cat==='症狀')w=pre==='有'||pre==='無'?pre+w:w+pre;const v=t.value.replace(/[ \t]+$/,'');t.value=v+(v&&!/[；\n]$/.test(v)?'；':'')+w;touch();t.scrollTop=t.scrollHeight}
    else if(d.pm){const a=[...L],i=+d.pm,j=i+ +d.d;[a[i],a[j]]=[a[j],a[i]];savePh(a)}
    else if(d.px)twice(e.target,()=>savePh(L.filter((_,i)=>i!=d.px)))};
  $('nsave').onclick=()=>{const v=t.value;if(!v.trim())return;clearTimeout(dT);dSave=null;const at=now(),k=kind();
    put([['n:'+id+':'+uid(),{t:v.replace(/\s+$/,''),at,kind:k}],['d:'+id+':'+k,null]]);t.value='';grow(t);boxState(id,when(at)+' 已存檔');drawNL(id)};
  fill(id)}
const SHOW=3; // 預設顯示的筆記數
function noteHTML(n){if(edN===n.k)return `<div class="n ${n.kind==='vs'?'vs':''}"><div class="t">${n.kind==='vs'?'<b>主治</b>':''}<span>${when(n.at)}</span></div><textarea id="et" rows="4" aria-label="編輯筆記">${esc(n.t)}</textarea><div class="save"><span class="un">編輯中，尚未存檔</span><button data-ex>取消</button><button class="main" data-es="${esc(n.k)}">存檔</button></div></div>`;
  return `<div class="n ${n.kind==='vs'?'vs':''}"><div class="t">${n.kind==='vs'?'<b>主治</b>':''}<span>${when(n.at)}${n.ed?'　已編輯':''}</span><button data-en="${esc(n.k)}">編輯</button><button class="danger" data-dn="${esc(n.k)}">刪除</button></div><p>${hl(n.t,terms())}</p></div>`}
function drawNL(id){const L=notes(id),b=$('nl');if(!b)return;const S=open?L:L.filter((n,i)=>i<SHOW||n.k===edN),v=L.some(n=>n.kind==='vs');
  b.innerHTML=S.map(noteHTML).join('')+(L.length>SHOW?`<div class="row"><button data-open>${open?'只顯示最新三筆':`展開全部 ${L.length} 筆`}</button></div>`:'')+
   (L.length&&id!=='_g'?`<div class="row"><button data-cp="t">複製${mode==='d'?'本班':'今日'}</button><button data-cp="a">複製全部</button>${v?'<button data-cp="v">複製主治</button>':''}</div>`:'');if($('et'))grow($('et'))}
// 複製格式：床號 病歷號 姓名，之後每筆為時間一行、原文照抄，由早到晚；主治交代不混入
function copyText(p,L){L=[...L].reverse();return L.length?[[p.bed,p.chart,p.name].filter(Boolean).join(' '),...L.flatMap(n=>[when(n.at).replace(/^(\d+)\/(\d+)/,(m,a,b)=>z(a)+'/'+z(b)),n.t])].join('\n'):''}
const pick=(id,w)=>notes(id).filter(n=>w==='v'?n.kind==='vs':n.kind!=='vs'&&(w==='a'||n.at>=since()));
async function copy(b,t,none){const l=b.dataset.l||(b.dataset.l=b.textContent);let m=none;if(t)try{await navigator.clipboard.writeText(t);m='已複製'}catch(e){const a=document.createElement('textarea');a.value=t;document.body.append(a);a.select();m=document.execCommand('copy')?'已複製':'無法複製';a.remove()}b.textContent=m;setTimeout(()=>b.isConnected&&(b.textContent=l),1800)}
function drawNotes(){cur='_g';const w=mode==='d'?'本班':'今日',P=pts().filter(p=>notes(p.id).length);
  $('v-notes').innerHTML=`<h2>一般筆記</h2>`+noteBox('_g')+`<div id="nl"></div><h2>各床${w}筆記</h2><div class="row"><button data-cpall>複製各床${w}筆記</button></div>`+
   (P.map(p=>{const L=notes(p.id).filter(n=>n.at>=since());return L.length?`<div class="n"><a href="#bed-${esc(p.r)}"><b>${esc(p.bed)} ${esc(p.name)}</b></a>${L.reverse().map(n=>`<p>${n.kind==='vs'?'〔主治〕':''}<span class="sub">${when(n.at)}</span>\n${esc(n.t)}</p>`).join('')}</div>`:''}).join('')||`<p class="sub">${w}尚無筆記。</p>`);
  wireBox('_g');drawNL('_g')}

// ---------- 匯入：先列出差異，確定後才更新 ----------
let plan=null;
const CH={both:[['u','更新'],['k','不更新']],add:[['a','加入'],['k','不加入']],old:[['k','保留'],['o','移出','x']]};
function makePlan(text){const o=parse(text);if(!o.pts.length){$('imsg').innerHTML='<div class="msg err">讀不到病人資料。需貼上完整的手機版文字。</div>';return}
  $('imsg').innerHTML='';const seen=new Map;o.pts.forEach(p=>seen.set(p.chart?'c'+p.chart.replace(/[^\w-]/g,''):Symbol(),p));
  const X=[...seen].map(([id,p])=>{const old=typeof id==='string'?get('p:'+id):null;return typeof id!=='string'?{g:'ask',p,c:''}:old&&!old.out?{g:'both',id,p,old,c:'u'}:{g:'add',id,p,old,c:'a'}});
  const ids=new Set(X.map(x=>x.id)),O=pts().filter(p=>!ids.has(p.id)).map(p=>({g:'old',id:p.id,p,c:'k'}));
  plan={o,X:[...X,...O].sort((a,b)=>bedSort(a.p,b.p))};$('paste').value='';drawPlan();scrollTo(0,0)}
function drawPlan(){$('im1').hidden=!!plan;$('im2').hidden=!plan;if(!plan)return;const {o,X}=plan,paired=new Set(X.filter(x=>x.g==='ask').map(x=>x.c)),cnt=c=>X.filter(x=>!(x.g==='old'&&paired.has(x.id))&&c(x)).length;
  const row=(x,i,f)=>`<div class="cf ${f?'first':''}"><div><b>${esc(x.p.bed)} ${esc(x.p.name)}</b> <span class="sub">${esc(x.p.chart||'無病歷號')}${x.g==='both'&&x.old.bed!==x.p.bed?`，原床號 ${esc(x.old.bed)}`:''}${x.g==='add'&&x.old?'，曾移出，加入後筆記會接回':''}</span></div>`+
    (x.g==='ask'?`<select data-ask="${i}" aria-label="${esc(x.p.name)} 對應"><option value="">請選擇</option><option value="a" ${x.c==='a'?'selected':''}>加入為新病人</option>${X.filter(y=>y.g==='old').map(y=>`<option value="${esc(y.id)}" ${x.c===y.id?'selected':''} ${paired.has(y.id)&&x.c!==y.id?'disabled':''}>是 ${esc(y.p.bed)} ${esc(y.p.name)}，更新</option>`).join('')}<option value="k" ${x.c==='k'?'selected':''}>不加入</option></select>`
     :`<div class="seg">${CH[x.g].map(c=>`<button data-c="${c[0]}" data-i="${i}" class="${c[2]||''}" aria-pressed="${x.c===c[0]}">${c[1]}</button>`).join('')}</div>`)+'</div>';
  const grp=(g,t)=>{const L=X.map((x,i)=>[x,i]).filter(([x])=>x.g===g&&!(g==='old'&&paired.has(x.id)));return L.length?`<h2>${t}　${L.length} 位</h2>`+L.map(([x,i],j)=>row(x,i,!j)).join(''):''};
  const nu=cnt(x=>x.c==='u'||(x.g==='ask'&&x.c&&x.c!=='a'&&x.c!=='k')),na=cnt(x=>x.c==='a'),no=cnt(x=>x.c==='o'),wait=cnt(x=>x.g==='ask'&&!x.c);
  $('im2').innerHTML=`<h2>確認 ${md(o.day)} 的清單（${mode==='m'?'主責':'值班'}）</h2>`+(o.warn?`<div class="msg err">${esc(o.warn)}</div>`:'')+(o.day!==day(now())?`<div class="msg">這份清單的日期是 ${md(o.day)}，不是今天。</div>`:'')+
   `<div class="row"><button data-bulk="all">全部照新的</button><button data-bulk="add">只補新的</button></div>`+
   grp('ask','沒有病歷號，需選擇')+grp('both','新舊都有')+grp('add','只在新的')+grp('old','只在舊的')+
   `<div class="go"><button id="pcancel">取消</button><button class="main" id="pok" ${wait?'disabled':''}>${wait?`還有 ${wait} 位未選擇`:`確定：更新 ${nu}、加入 ${na}、移出 ${no}`}</button></div>`;
  $('pcancel').onclick=()=>{plan=null;drawPlan()};$('pok').onclick=applyPlan}
$('im2').onclick=e=>{const d=e.target.dataset;if(d.c){plan.X[d.i].c=d.c;drawPlan()}else if(d.bulk){const a=d.bulk==='all';plan.X.forEach(x=>x.c=x.g==='both'?(a?'u':'k'):x.g==='old'?(a?'o':'k'):'a');drawPlan()}};
$('im2').onchange=e=>{const i=e.target.dataset.ask;if(i!=null){plan.X[i].c=e.target.value;drawPlan()}};
function applyPlan(){const {o,X}=plan,ops=[],paired=new Set(X.filter(x=>x.g==='ask').map(x=>x.c)),D=o.day;
  X.forEach(x=>{if(x.g==='old'){if(x.c==='o'&&!paired.has(x.id)){const {id,...p}=x.p;ops.push(['p:'+id,{...p,out:now()}])}return}
    if(!x.c||x.c==='k')return;const id=x.g==='ask'?(x.c==='a'?'x'+uid():x.c):x.id,old=get('p:'+id),{s,...row}=x.p;if(!row.chart)delete row.chart;
    const newer=!old||!old.date||D>=old.date;ops.push(['p:'+id,{...(old||{r:uid()}),...(newer?{...row,date:D}:{}),out:0}]);
    const was=get('s:'+id+':'+D);ops.push(['s:'+id+':'+D,{row,stamp:o.stamp,s:s.length||!was?s:was.s}])});
  const e=get('epoch');if(mode==='m'&&ops.length&&(!e||D>e.id))ops.push(['epoch',{id:D,at:now()}]); // 主責：貼上新一天的清單，每日狀態歸零
  if(ops.length&&(!get('stamp')||o.stamp>=get('stamp')))ops.push(['stamp',o.stamp]);
  put(ops);plan=null;drawPlan();q=$('q').value='';fW=fV=fS='';pos.list=0;location.hash='#list';route()}
$('go').onclick=()=>makePlan($('paste').value);
$('file').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(f)makePlan(await f.text())};
if(navigator.clipboard&&navigator.clipboard.readText){$('clip').hidden=false;$('clip').onclick=async()=>{try{$('paste').value=await navigator.clipboard.readText()}catch(e){$('imsg').innerHTML='<div class="msg err">瀏覽器不允許讀取剪貼簿，需在上方欄位長按貼上。</div>'}}}

// ---------- 已移出 ----------
function drawOut(){const L=outs();$('v-out').innerHTML='<h2>已移出</h2><p class="sub">移出滿 7 天後，查房鵝與筆記會自動永久刪除。</p>'+(L.length>1?`<div class="row"><button data-backall>救回全部 ${L.length} 位</button></div>`:'')+(L.map((p,i)=>{const n=notes(p.id).length,left=Math.max(0,Math.ceil((p.out+7*864e5-now())/864e5));
  return `<div class="cf ${i?'':'first'}"><div><b>${esc(p.bed)} ${esc(p.name)}</b> <span class="sub">${esc(p.chart||'')}</span><br><span class="sub">${when(p.out)} 移出，剩 ${left} 天${n?`，筆記 ${n} 筆`:''}</span></div><button data-back="${esc(p.id)}">救回</button><button class="danger" data-kill="${esc(p.id)}">永久刪除</button></div>`}).join('')||'<p>目前沒有已移出的病人。</p>')}
function kill(id){for(const k of [...E[mode].keys()])if(k.split(':')[1]===id&&k!=='p:'+id){E[mode].delete(k);Q[mode].delete(k);const i=mode+'|'+k;store(['ent','q'],(e,q)=>{e.delete(i);q.delete(i)})}put([['p:'+id,null]])}

// ---------- 設定 ----------
async function drawSet(){$('v-set').innerHTML=`<h2>設定</h2><p>這台裝置：${auth.trust?'已信任，可離線使用':'未信任，閒置 15 分鐘自動登出'}<br>上次同步：${last?when(last):'尚未連線'}${pend()?`，${pend()} 項待傳`:''}</p>
  <div class="row"><button data-lo="1">登出這台裝置</button><button class="danger" data-lo="all">登出所有裝置</button></div><div id="smsg" role="status"></div>
  <h2>變更密碼</h2><form class="pw" id="pwf"><label for="p0">目前密碼</label><input type="password" id="p0" autocomplete="current-password" required><label for="p1">新密碼，至少 6 個字</label><input type="password" id="p1" autocomplete="new-password" minlength="6" required><label for="p2">再輸入一次新密碼</label><input type="password" id="p2" autocomplete="new-password" required><button class="main">變更密碼</button><p class="sub">變更後，其他裝置都會登出。</p></form><div id="oldrec"></div>`;
  $('pwf').onsubmit=async e=>{e.preventDefault();const m=t=>$('smsg').innerHTML=`<div class="msg ${t==='密碼已變更。'?'':'err'}">${esc(t)}</div>`;if($('p1').value!==$('p2').value)return m('兩次輸入的新密碼不同。');
    try{if(busy)await busy;const r=await call({op:'passwd',t:auth.t,old:$('p0').value,pw:$('p1').value});if(!r.ok)return r.err==='auth'?lock('這台裝置已登出，需重新輸入密碼。'):m(why(r));auth={...auth,t:r.t};await store(['kv'],k=>k.put(auth,'auth'));if(!auth.trust)try{sessionStorage.setItem('t',r.t)}catch(x){}e.target.reset();m('密碼已變更。')}catch(x){m('連不到後端，密碼沒有變更。')}};
  drawOldRec()}
async function logout(allDev){flush();const s=$('smsg');if(pend())await sync();if(!auth)return;if(pend()){s.innerHTML='<div class="msg err">還有內容沒有上傳，連上網路後才能登出。</div>';return}
  try{const r=await call({op:allDev?'logoutAll':'logout',t:auth.t});if(!r.ok&&r.err!=='auth')throw 0}catch(e){if(allDev){s.innerHTML='<div class="msg err">連不到後端，其他裝置尚未登出。</div>';return}}lock('已登出。',true)}

// ---------- 舊版資料（只存在單機的清單、筆記、錄音） ----------
const oldDB=()=>new Promise(r=>{let isNew=false;const q=indexedDB.open('wardlist');q.onupgradeneeded=()=>{isNew=true;q.transaction.abort()};q.onsuccess=()=>r(q.result);q.onerror=e=>{e.preventDefault();r(null)}});
const oldAll=(d,s)=>prom(d.transaction(s).objectStore(s).getAll());
async function migrate(){let d;try{d=await oldDB();if(!d)return;const L=(await oldAll(d,'kv')).find(x=>x.k==='list'),Ns=await oldAll(d,'notes'),R=await oldAll(d,'recs'),ops=[],m=((L&&L.stamp)||'').match(/(\d{4})\D(\d+)\D(\d+)/),D=m?`${m[1]}-${z(m[2])}-${z(m[3])}`:day(now()),id=c=>'c'+c.replace(/[^\w-]/g,''),map={_general:'_g'},demo=p=>/^T00000\d$/.test(p.chart||p.id||p.pid||'');
    ((L&&L.pts)||[]).filter(p=>!demo(p)).forEach(p=>{const i=p.chart?id(p.chart):'x'+uid();map[p.id]=i;if(get('p:'+i,'m'))return;const row={bed:p.bed,name:p.name,chart:p.chart,age:p.age,dept:p.dept,vs:p.vs,adm:p.adm,one:p.one};ops.push(['p:'+i,{r:uid(),...row,date:D,out:0}],['s:'+i+':'+D,{row,stamp:L.stamp,s:p.s}])});
    Ns.filter(n=>!demo(n)&&n.t.trim()).forEach(n=>{let i=map[n.pid];if(!i){i=/\s/.test(n.pid)?'x'+uid():id(n.pid);map[n.pid]=i;if(!get('p:'+i,'m'))ops.push(['p:'+i,{r:uid(),bed:n.bed,name:n.name,chart:/\s/.test(n.pid)?'':n.pid,out:0}])}ops.push(['n:'+i+':old',{t:n.t,at:n.at,kind:'n'}])});
    if(ops.length){if(!get('epoch','m'))ops.push(['epoch',{id:D,at:now()}]);put(ops,'m');await sync();if(Q.m.size){last1=0;d.close();return}refresh()} // 上傳成功後才清掉舊的
    await new Promise((ok,no)=>{const t=d.transaction(['kv','notes'],'readwrite');t.objectStore('kv').clear();t.objectStore('notes').clear();t.oncomplete=ok;t.onerror=no});d.close();if(!R.length)indexedDB.deleteDatabase('wardlist')}catch(e){if(d)d.close()}}
async function drawOldRec(){const b=$('oldrec');let d;try{d=await oldDB();if(!d)return;const R=await oldAll(d,'recs');if(!R.length)return;
  b.innerHTML=`<h2>舊版錄音</h2>`+R.map(r=>`<div class="cf first"><div>${when(r.at)}　${esc(r.bed||'一般')} ${esc(r.name||'')}</div><button data-rx="${esc(r.id)}">匯出</button></div>`).join('')+'<div class="row"><button class="danger" id="rdel">刪除全部舊錄音</button></div>';
  $('rdel').onclick=e=>twice(e.target,()=>{indexedDB.deleteDatabase('wardlist');b.innerHTML=''});
  b.querySelectorAll('[data-rx]').forEach(x=>x.onclick=async()=>{const r=R.find(y=>y.id===x.dataset.rx),d=await oldDB(),a=[];for(let i=0;i<r.n;i++){const c=await prom(d.transaction('chunks').objectStore('chunks').get(r.id+'_'+i));if(c)a.push(c.b)}d.close();
    const y=r.type.split(';')[0],f=new File(a,`${(r.bed||'一般').replace(/\s/g,'_')}_${when(r.at).replace(/\D/g,'')}.${/webm/.test(y)?'webm':'m4a'}`,{type:y});try{if(navigator.canShare&&navigator.canShare({files:[f]}))return await navigator.share({files:[f]})}catch(e){if(e.name==='AbortError')return}
    const l=document.createElement('a');l.href=URL.createObjectURL(f);l.download=f.name;l.click()})}catch(e){}finally{if(d)d.close()}}

// ---------- 事件與路由 ----------
$('rows').onchange=e=>{const i=e.target.dataset.sel;if(i){e.target.checked?sel.add(i):sel.delete(i);pickBar()}};
$('q').oninput=e=>{q=e.target.value.trim();drawList()};
$('f-ward').onchange=e=>{fW=e.target.value;drawList()};$('f-vs').onchange=e=>{fV=e.target.value;drawList()};$('f-st').onchange=e=>{fS=e.target.value;drawList()};
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b||!auth)return;const d=b.dataset;
  if(d.f){const on=!isOn(d.p,d.f);put([['f:'+d.p+':'+d.f,on?{on:1,ep:ep()}:null]]);b.setAttribute('aria-pressed',on)}
  else if('go' in d)location.hash='#bed-'+d.go;
  else if(d.jump){const x=$(d.jump);x.open=true;scrollTo({top:x.getBoundingClientRect().top+scrollY-document.querySelector('#v-bed .sticky').offsetHeight-6})}
  else if('open' in d){open=!open;drawNL(cur)}
  else if(d.en){edN=d.en;drawNL(cur);$('et').focus()}
  else if('ex' in d){edN='';drawNL(cur)}
  else if(d.es){const v=$('et').value.replace(/\s+$/,''),n=get(d.es);edN='';if(n&&v.trim()&&v!==n.t)put([[d.es,{...n,t:v,ed:now()}]]);drawNL(cur)}
  else if(d.dn)twice(b,()=>{put([[d.dn,null]]);drawNL(cur)});
  else if(d.cp){const p={...get('p:'+cur)};copy(b,copyText(p,pick(cur,d.cp)),d.cp==='t'?(mode==='d'?'本班尚無筆記':'今日尚無筆記'):'尚無筆記')}
  else if('cpall' in d)copy(b,pts().map(p=>copyText(p,pick(p.id,'t'))).filter(Boolean).join('\n\n'),'尚無筆記');
  else if('shift' in d)twice(b,()=>{put([['epoch',{id:'k'+now(),at:now()}]]);drawList()});
  else if('pick' in d){sel=new Set;undo=null;drawList()}
  else if('pickx' in d){sel=null;drawList()}
  else if('picka' in d){const all=shown.every(i=>sel.has(i));shown.forEach(i=>all?sel.delete(i):sel.add(i));document.querySelectorAll('[data-sel]').forEach(x=>x.checked=!all);pickBar()}
  else if('picko' in d)twice(b,()=>moveOut([...sel]));
  else if('outall' in d)twice(b,()=>moveOut(pts().map(p=>p.id)));
  else if('undo' in d){const L=undo.filter(i=>(get('p:'+i)||{}).out);undo=null;put(L.map(i=>['p:'+i,{...get('p:'+i),out:0}]));drawList()}
  else if('backall' in d)twice(b,()=>{put(outs().map(p=>['p:'+p.id,{...get('p:'+p.id),out:0}]));drawOut()});
  else if(d.out)twice(b,()=>{flush();put([['p:'+d.out,{...get('p:'+d.out),out:now()}]]);location.hash='#list'});
  else if(d.back){put([['p:'+d.back,{...get('p:'+d.back),out:0}]]);drawOut()}
  else if(d.kill)twice(b,()=>{kill(d.kill);drawOut()});
  else if(d.lo)d.lo==='all'?twice(b,()=>logout(true)):logout()});
const pos={};let at='',lastY=0;const VW=['list','bed','notes','import','out','set'];
const here=()=>{const h=location.hash.slice(1);return /^bed-\w+$/.test(h)?['bed',h]:VW.includes(h)&&h!=='bed'?[h,h]:['list','list']};
function draw(v,h){if(v==='list')drawList();if(v==='bed')drawBed(h.slice(4));if(v==='notes')drawNotes();if(v==='out')drawOut();if(v==='set')drawSet();if(v==='import')drawPlan()}
function route(){flush();const [v,h]=here();document.body.className=mode==='d'?'duty':'';document.querySelector('meta[name=theme-color]').content=mode==='d'?'#5a2340':'#1f3a60';
  $('login').hidden=!!auth;$('nav').hidden=$('mode').hidden=!auth;for(const x of VW)$('v-'+x).hidden=!auth||x!==v;for(const x of ['bed','notes','out','set'])if(x!==v)$('v-'+x).innerHTML='';$('upd').textContent=auth?get('stamp')||'':'';state();
  $('mode').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.mode===mode));if(!auth){at='';setup();return}
  const nw=at!==mode+h;if(nw){if(at)pos[at.slice(1)]=lastY;edN='';open=false;edP=false;if(v!=='list')sel=undo=null;if(v!=='notes'&&v!=='bed')cur=null;if(v==='bed'||v==='notes')cat='常用'}
  document.querySelectorAll('nav a').forEach(a=>{const on=a.hash==='#'+v||(v==='bed'&&a.hash==='#list');on?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current')});
  draw(v,h);if(nw){at=mode+h;scrollTo(0,v==='list'?pos.list||0:v==='bed'?document.querySelector('header').offsetHeight+13:0);
    if(v==='bed'&&terms().length){const m=$('v-bed').querySelector('mark');if(m)m.scrollIntoView({block:'center'})}}}
// 其他裝置的變更進來時重畫，但不打斷正在輸入的框
function refresh(){if(!auth)return;const [v]=here(),a=document.activeElement,typing=a&&/^(TEXTAREA|INPUT|SELECT)$/.test(a.tagName)&&a.id!=='q';$('upd').textContent=get('stamp')||'';
  if(v==='import'||v==='set')return;if(edN||typing||dSave){if(v==='bed'){if($('bf'))$('bf').innerHTML=flags(cur);if(!edN)drawNL(cur)}return}
  const y=scrollY,c=cat,ep0=edP,o=open;route();cat=c;edP=ep0;open=o;if(v==='bed'||v==='notes'){fill(cur);drawNL(cur)}scrollTo(0,y)}
addEventListener('scroll',()=>{if(at===mode+here()[1])lastY=scrollY},{passive:true});addEventListener('hashchange',route);
$('ver').textContent='版本 '+VER;
(async()=>{await openDB();try{await loadDB()}catch(e){}if(!auth)try{const t=sessionStorage.getItem('t');if(t)auth={t,trust:false}}catch(e){}
  if(!API&&!auth)warn('後端尚未設定。');route();if(auth){await sync();route()}})();
if(location.protocol==='https:'&&'serviceWorker' in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
}
