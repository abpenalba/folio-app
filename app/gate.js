/* website version only. Lets in people who have a personal link from the access manager, then loads the app.
   The link is checked once. After that Folio opens at once, also offline, and checks again in the background:
   if access was stopped, Folio stays closed from the next opening, never in the middle of an edit.
   An end date is remembered here too, so it counts offline and from the first opening after it. */
{
const END='folioAccessUntil';
const CHECK="https://script.google.com/macros/s/AKfycbz4S_etSzL1NAZgTAja154M_FmCv_yva6GdKxhQp-D9N-gpCYGt-Xke8PwwtlMnmwbY/exec",LANDING="https://abpenalba.github.io/folio-photobook/",K='folioAccess',store={get(){try{return localStorage[K]||''}catch{return''}},set(v){try{v?localStorage[K]=v:delete localStorage[K]}catch{}},
  get until(){try{return+localStorage[END]||0}catch{return 0}},set until(v){try{v>0?localStorage[END]=v:delete localStorage[END]}catch{}}};
const ask=async k=>{const r=await fetch(CHECK+'?key='+encodeURIComponent(k),{signal:AbortSignal.timeout(20000)}),j=await r.json();if(typeof j.ok!=='boolean')throw Error('unexpected answer');if(j.ok)store.until=j.until;return j.ok};
const start=()=>{document.getElementById('gate')?.remove();for(const e of document.body.children)e.inert=false;const s=document.createElement('script');s.src='app.js';document.body.append(s)};
const show=(h,t,again)=>{let g=document.getElementById('gate');if(!g){g=document.createElement('main');g.id='gate';document.body.append(g)}for(const e of document.body.children)e.inert=e!==g;
  g.innerHTML=`<div><h1>${h}</h1><p role="status">${t}</p><p class="go"></p></div>`;const p=g.querySelector('.go');
  if(again){const b=document.createElement('button');b.className='pri';b.textContent='Try again';b.onclick=again;p.append(b)}else if(again===null){const a=document.createElement('a');a.href=LANDING+'#access';a.textContent='Request access';p.append(a)}};
const enter=async k=>{show('Opening Folio','Checking your link…');let ok;try{ok=await ask(k)}catch{return show('Folio couldn’t check your link','Check your internet connection, then try again.',()=>enter(k))}
  if(!ok)return show('This link doesn’t work','It may be incomplete, or access may have ended. Open the link from your email again, or ask for a new one.',null);store.set(k);start()};
const open=()=>{const m=/^#key=([0-9a-f]{20,80})$/.exec(location.hash),had=store.get();if(location.hash.startsWith('#key='))history.replaceState(null,'',location.pathname+location.search);
  if(m&&m[1]!==had)enter(m[1]);
  else if(had&&store.until&&Date.now()>store.until)enter(had); // ended, unless the owner has added days
  else if(had){start();ask(had).then(ok=>{if(!ok&&store.get()===had)store.set('')},()=>{})}
  else show('Folio opens with a personal link','Open the link from your access email in this browser. If you don’t have one, you can ask for it. Books you already made in this browser are still here.',null)};
addEventListener('hashchange',()=>{if(location.hash.startsWith('#key=')&&document.getElementById('gate'))open()});
open();
}
