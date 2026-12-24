/* 기록은 비공개 저장소에만 있다. 이 파일에는 기록도 열쇠도 없다 */
(()=>{
const T=self.__ghtest,REPO='donggeon06/meogbo-jangbu-data',API=(T?T.api:'https://api.github.com')+'/repos/'+REPO+'/contents/',BR=T?T.branch:'main',KEY='jangbu-key';
const get=k=>{try{return localStorage.getItem(k)}catch{return null}},put=(k,v)=>{try{localStorage.setItem(k,v)}catch{}};
const head=raw=>({Authorization:'Bearer '+get(KEY),Accept:raw?'application/vnd.github.raw+json':'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28'});
const b64=s=>{const b=new TextEncoder().encode(s);let r='';for(let i=0;i<b.length;i+=8192)r+=String.fromCharCode(...b.subarray(i,i+8192));return btoa(r)},un=s=>new TextDecoder().decode(Uint8Array.from(atob(s.replace(/\s/g,'')),c=>c.charCodeAt(0)));
const err=(s,m)=>Object.assign(new Error(m||'github '+s),{status:s});
const F={items:{subs:[],tag:'',sha:'',v:null,old:new Set()},archive:{subs:[],tag:'',sha:'',v:null,old:new Set()}};
for(const n in F){try{F[n].v=JSON.parse(get('jangbu-'+n))}catch{}}
const snap=(id,v)=>({id,exists:v!==undefined&&v!==null,data:()=>v}),shot=(n,cached)=>{const v=F[n].v||{};return n==='archive'?snap('index',F[n].v):{docs:Object.keys(v).map(k=>snap(k,v[k])),empty:!Object.keys(v).length,metadata:{fromCache:cached}}};
const tell=(n,cached=false)=>F[n].subs.forEach(f=>f(shot(n,cached)));
const take=(n,sha,v)=>{const f=F[n];if(f.sha&&f.sha!==sha)f.old.add(f.sha);f.sha=sha;f.v=v;put('jangbu-'+n,JSON.stringify(v))};
async function pull(n,force){const f=F[n],h=head();if(f.tag&&!force)h['If-None-Match']=f.tag;const r=await fetch(API+n+'.json?ref='+BR,{headers:h,cache:'no-store'});
 if(r.status===304)return 0;if(!r.ok)throw err(r.status);const j=await r.json();f.tag=r.headers.get('etag')||'';if(f.old.has(j.sha)||j.sha===f.sha)return 0;take(n,j.sha,JSON.parse(un(j.content)));return 1}
let q={},wait=[],run=0;
/* 여러 기기가 함께 적어도 안 덮이게, 늘 최신 기록 위에 바뀐 줄만 얹는다 */
async function flush(){if(run)return;run=1;await new Promise(r=>setTimeout(r,150));while(wait.length){const p=q,w=wait;q={};wait=[];try{let ok=0;for(let i=0;i<5&&!ok;i++){if(i||!F.items.sha)await pull('items',1);
   const v={...F.items.v};for(const k in p)p[k]===null?delete v[k]:v[k]=p[k];const s='{\n'+Object.keys(v).sort().map(k=>JSON.stringify(k)+':'+JSON.stringify(v[k])).join(',\n')+'\n}\n';
   const r=await fetch(API+'items.json',{method:'PUT',headers:head(),body:JSON.stringify({message:'장부 기록',content:b64(s),sha:F.items.sha,branch:BR})});
   if(r.ok){const j=await r.json();take('items',j.content.sha,v);F.items.tag='';ok=1}else if(r.status===409||r.status===422){F.items.old.delete(F.items.sha);await new Promise(z=>setTimeout(z,300*(i+1)))}else throw err(r.status)}
  if(!ok)throw err(409);w.forEach(x=>x[0]());tell('items')}catch(e){w.forEach(x=>x[1](e));if(e.status===401)ask('열쇠가 만료됐거나 맞지 않아요. 새 열쇠를 넣어 주세요.')}}run=0}
const write=(id,v)=>new Promise((a,b)=>{q[id]=v;wait.push([a,b]);flush()});
let first=1;async function sync(){if(run||document.hidden&&!first)return;try{const c=await Promise.all([pull('items'),pull('archive')]);if(run)return;if(c[1])tell('archive');if(c[0]||first)tell('items');first=0;const s=document.getElementById('state');if(/끊|늦어/.test(s.textContent)){s.textContent='저장됨';s.className=''}}
 catch(e){if(e.status===401||e.status===404||e.status===403&&first)ask('열쇠가 만료됐거나 맞지 않아요. 새 열쇠를 넣어 주세요.');else{const s=document.getElementById('state');s.textContent='인터넷이 끊겼어요. 적은 내용은 이 기기에 보관해요';s.className='bad'}}}
let go,asked=0;const ready=new Promise(r=>go=r);
function ask(msg){if(asked)return;asked=1;const d=document.createElement('dialog');d.id='keydlg';d.innerHTML=`<div class="dh"><b>열쇠 넣기</b></div><form class="f"><p class="w" style="margin:0">${msg}</p><label class="w">열쇠<input type="password" autocomplete="current-password" autocapitalize="off" spellcheck="false" placeholder="github_pat_로 시작하는 글자" required></label><p class="hint w late" role="alert" hidden></p><div class="foot w"><button class="btn main">연결하기</button></div><p class="hint w">열쇠는 이 기기에만 저장됩니다. 다른 사람에게 보내지 마세요.</p></form>`;
 document.body.append(d);d.oncancel=e=>e.preventDefault();d.showModal();const i=d.querySelector('input'),bad=d.querySelector('[role=alert]');
 d.querySelector('form').onsubmit=async e=>{e.preventDefault();bad.hidden=true;const was=get(KEY);put(KEY,i.value.trim());try{const r=await fetch(API+'items.json?ref='+BR,{headers:head(),cache:'no-store'});if(!r.ok)throw err(r.status);d.close();d.remove();asked=0;first=1;go();if(on)sync()}catch(x){was?put(KEY,was):localStorage.removeItem(KEY);bad.textContent=x.status===401?'열쇠가 맞지 않아요. 처음부터 끝까지 복사했는지 확인해 주세요.':x.status?'이 열쇠로는 장부 저장소를 열 수 없어요. 열쇠를 만들 때 meogbo-jangbu-data 저장소를 골랐는지 확인해 주세요.':'인터넷 연결을 확인해 주세요.';bad.hidden=false}}}
let on=0;const sub=(n,f)=>{F[n].subs.push(f);if(F[n].v)f(shot(n,true));if(!on){on=1;setTimeout(sync);setInterval(sync,20000);addEventListener('visibilitychange',()=>document.hidden||sync());addEventListener('online',sync)}};
const db={doc:p=>{const[c,id]=p.split('/');return{set:v=>write(id,JSON.parse(JSON.stringify(v))),delete:()=>write(id,null),onSnapshot:f=>sub(c,f)}},
 collection:c=>({onSnapshot:f=>sub(c,f),get:async()=>{const r=await fetch(API+c+'.json?ref='+BR,{headers:head(1),cache:'no-store'});if(!r.ok)throw err(r.status);const v=await r.json();return{empty:false,docs:[snap('all',{t:v})]}}})};
self.claude={use:async()=>{if(!get(KEY)){ask('이 기기에서 처음 여셨네요. 깃허브에서 만든 열쇠를 한 번만 넣으면 됩니다.');await ready}return db}};
if('serviceWorker'in navigator&&!T)navigator.serviceWorker.register('sw.js').catch(()=>{});
})();
