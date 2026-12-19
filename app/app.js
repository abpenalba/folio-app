const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v)),RAD=Math.PI/180,EPS=1e-4;

/* ---------- constants ---------- */
/* [label, width mm, height mm, group]. Keys sq, a4, p and ig come from v1.0 and must keep their numbers */
const SIZES={
sq13:['13 × 13 cm',130,130,'Square'],sq15:['15 × 15 cm',150,150,'Square'],sq:['20 × 20 cm',200,200,'Square'],sq21:['21 × 21 cm',210,210,'Square'],sq25:['25 × 25 cm',250,250,'Square'],sq28:['28 × 28 cm',280,280,'Square'],sq30:['30 × 30 cm',300,300,'Square'],
a5p:['A5',148,210,'Portrait'],in69:['6 × 9 in',152.4,228.6,'Portrait'],p:['8 × 10 in',203,254,'Portrait'],p2028:['20 × 28 cm',200,280,'Portrait'],a4p:['A4',210,297,'Portrait'],let:['8.5 × 11 in',215.9,279.4,'Portrait'],p3040:['30 × 40 cm',300,400,'Portrait'],
a5:['A5',210,148,'Landscape'],l2015:['20 × 15 cm',200,150,'Landscape'],in108:['10 × 8 in',254,203.2,'Landscape'],l2821:['28 × 21 cm',280,210,'Landscape'],letl:['11 × 8.5 in',279.4,215.9,'Landscape'],a4:['A4',297,210,'Landscape'],l3020:['30 × 20 cm',300,200,'Landscape'],l4030:['40 × 30 cm',400,300,'Landscape'],l4228:['42 × 28 cm',420,280,'Landscape'],
b_ms:['Mini square',127,127,'Blurb'],b_ss:['Small square',171.5,168.3,'Blurb'],b_sp:['Standard portrait',203.2,254,'Blurb'],b_sl:['Standard landscape',241,203.2,'Blurb'],b_ls:['Large square',298.5,298.5,'Blurb'],b_ll:['Large landscape',317.5,269.9,'Blurb'],b_mg:['Magazine',215.9,279.4,'Blurb'],
ig:['Instagram 4:5',108,135,'']};
const MINP=50,MAXP=600;                       /* custom page limits in mm */
/* Book fonts. Each family has four static TTF files, and the same bytes draw the screen and go into the PDF.
   FONTS[family] = [regular, bold, italic, bold italic], as file names in assets/fonts without .ttf */
const FONTS=Object.fromEntries(['Instrument Sans','DM Sans','Work Sans','Josefin Sans','Playfair Display','Cormorant Garamond','EB Garamond','Lora','Libre Baskerville','Space Mono']
  .map(n=>[n,['regular','bold','italic','bold-italic'].map(s=>n.toLowerCase().replace(/ /g,'-')+'-'+s)]));
const SYS=['Georgia','Helvetica'];           /* installed fonts: no bytes to embed, so they export as 600 DPI images */
/* layouts. s = photo slots [x, y, w, h, side, bleeds] as fractions of an area.
   Side: 0 left page (or the only page), 1 right page, 2 both pages as one. Only sp layouts use 1 and 2.
   b = slots run to the bleed edge. c = caption [x, y, w, h]. t = text slots [role, x, y, w, side, align].
   ar = keep that shape. q = quiet page, d = only for dense auto-fill, m = never auto-filled, x = exact, no gaps */
const TPL=[
{k:'full',n:1,name:'Full bleed',b:1,s:[[0,0,1,1]]},
{k:'one',n:1,name:'Single',s:[[0,0,1,1]]},
{k:'inset',n:1,name:'Gallery inset',q:1,s:[[.14,.14,.72,.72]]},
{k:'csm',n:1,name:'Small, centered',q:1,s:[[.25,.25,.5,.5]]},
{k:'off',n:1,name:'Small, off center',q:1,m:1,s:[[0,.54,.48,.46]]},
{k:'csq',n:1,name:'Square and caption',ar:1,s:[[.14,.06,.72,.72]],t:[['caption',.14,.86,.72,0,'center']]},
{k:'tall',n:1,name:'Tall and caption',ar:2/3,s:[[.1,0,.8,.84]],t:[['caption',.1,.9,.8,0,'center']]},
{k:'cap',n:1,name:'Photo and caption',s:[[0,0,1,.86]],c:[0,.9,1,.1]},
{k:'half',n:1,name:'Half page and text',b:1,s:[[0,0,.58,1]],c:[.64,.42,.3,.2]},
{k:'band',n:1,name:'Panorama band',b:1,s:[[0,.24,1,.46]],c:[.06,.76,.88,.1]},
{k:'v2',n:2,name:'Two vertical',s:[[0,0,.5,1],[.5,0,.5,1]]},
{k:'h2',n:2,name:'Two horizontal',s:[[0,0,1,.5],[0,.5,1,.5]]},
{k:'v2b',n:2,name:'Two vertical, bleed',b:1,s:[[0,0,.5,1],[.5,0,.5,1]]},
{k:'h2b',n:2,name:'Two horizontal, bleed',b:1,s:[[0,0,1,.5],[0,.5,1,.5]]},
{k:'l2',n:2,name:'Large and small',s:[[0,0,.66,1],[.66,.5,.34,.5]],c:[.69,.02,.3,.2]},
{k:'st2',n:2,name:'Staggered pair',s:[[0,0,.5,.64],[.5,.36,.5,.64]]},
{k:'h3',n:3,name:'Three strips',s:[[0,0,1,1/3],[0,1/3,1,1/3],[0,2/3,1,1/3]]},
{k:'v3',n:3,name:'Three columns',s:[[0,0,1/3,1],[1/3,0,1/3,1],[2/3,0,1/3,1]]},
{k:'f3',n:3,name:'Feature left',s:[[0,0,.6,1],[.6,0,.4,.5],[.6,.5,.4,.5]]},
{k:'t3',n:3,name:'Feature top',s:[[0,0,1,.62],[0,.62,.5,.38],[.5,.62,.5,.38]]},
{k:'t3b',n:3,name:'Feature top, bleed',b:1,s:[[0,0,1,.62],[0,.62,.5,.38],[.5,.62,.5,.38]]},
{k:'o3',n:3,name:'Offset trio',s:[[0,0,.62,.6],[.62,.24,.38,.36],[.24,.6,.76,.4]]},
{k:'g4',n:4,name:'Four grid',s:[[0/2,0/2,1/2,1/2],[1/2,0/2,1/2,1/2],[0/2,1/2,1/2,1/2],[1/2,1/2,1/2,1/2]]},
{k:'e4',n:4,name:'Four, edge to edge',b:1,s:[[0/2,0/2,1/2,1/2],[1/2,0/2,1/2,1/2],[0/2,1/2,1/2,1/2],[1/2,1/2,1/2,1/2]]},
{k:'f4',n:4,name:'Feature and three',s:[[0,0,.66,1],[.66,0,.34,1/3],[.66,1/3,.34,1/3],[.66,2/3,.34,1/3]]},
{k:'t4',n:4,name:'Large over three',s:[[0,0,1,.68],[0,.68,1/3,.32],[1/3,.68,1/3,.32],[2/3,.68,1/3,.32]]},
{k:'m4',n:4,name:'Offset four',s:[[0,0,.6,.5],[.6,0,.4,.5],[0,.5,.4,.5],[.4,.5,.6,.5]]},
{k:'g5',n:5,name:'Two over three',s:[[0,0,.5,.55],[.5,0,.5,.55],[0,.55,1/3,.45],[1/3,.55,1/3,.45],[2/3,.55,1/3,.45]]},
{k:'t5',n:5,name:'Large over four',s:[[0,0,1,.74],[0,.74,.25,.26],[.25,.74,.25,.26],[.5,.74,.25,.26],[.75,.74,.25,.26]]},
{k:'fs5',n:5,name:'Film strip',m:1,s:[0,1,2,3,4].map(k=>[k/5,.38,.2,.24])},
{k:'g6',n:6,name:'Six grid',s:[[0/3,0/2,1/3,1/2],[1/3,0/2,1/3,1/2],[2/3,0/2,1/3,1/2],[0/3,1/2,1/3,1/2],[1/3,1/2,1/3,1/2],[2/3,1/2,1/3,1/2]]},
{k:'f6',n:6,name:'Large and five',s:[[0,0,2/3,2/3],[2/3,0,1/3,1/3],[2/3,1/3,1/3,1/3],[0,2/3,1/3,1/3],[1/3,2/3,1/3,1/3],[2/3,2/3,1/3,1/3]]},
{k:'g7',n:7,name:'Seven in rows',d:1,s:[[0/2,0/3,1/2,1/3],[1/2,0/3,1/2,1/3],[0/3,1/3,1/3,1/3],[1/3,1/3,1/3,1/3],[2/3,1/3,1/3,1/3],[0/2,2/3,1/2,1/3],[1/2,2/3,1/2,1/3]]},
{k:'g8',n:8,name:'Eight in rows',d:1,s:[[0/3,0/3,1/3,1/3],[1/3,0/3,1/3,1/3],[2/3,0/3,1/3,1/3],[0/2,1/3,1/2,1/3],[1/2,1/3,1/2,1/3],[0/3,2/3,1/3,1/3],[1/3,2/3,1/3,1/3],[2/3,2/3,1/3,1/3]]},
{k:'g9',n:9,name:'Nine grid',d:1,s:[[0/3,0/3,1/3,1/3],[1/3,0/3,1/3,1/3],[2/3,0/3,1/3,1/3],[0/3,1/3,1/3,1/3],[1/3,1/3,1/3,1/3],[2/3,1/3,1/3,1/3],[0/3,2/3,1/3,1/3],[1/3,2/3,1/3,1/3],[2/3,2/3,1/3,1/3]]},
{k:'g12',n:12,name:'Twelve grid',d:1,s:[[0/3,0/4,1/3,1/4],[1/3,0/4,1/3,1/4],[2/3,0/4,1/3,1/4],[0/3,1/4,1/3,1/4],[1/3,1/4,1/3,1/4],[2/3,1/4,1/3,1/4],[0/3,2/4,1/3,1/4],[1/3,2/4,1/3,1/4],[2/3,2/4,1/3,1/4],[0/3,3/4,1/3,1/4],[1/3,3/4,1/3,1/4],[2/3,3/4,1/3,1/4]]},
{k:'g20',n:20,name:'Contact sheet',m:1,s:[[0/4,0/5,1/4,1/5],[1/4,0/5,1/4,1/5],[2/4,0/5,1/4,1/5],[3/4,0/5,1/4,1/5],[0/4,1/5,1/4,1/5],[1/4,1/5,1/4,1/5],[2/4,1/5,1/4,1/5],[3/4,1/5,1/4,1/5],[0/4,2/5,1/4,1/5],[1/4,2/5,1/4,1/5],[2/4,2/5,1/4,1/5],[3/4,2/5,1/4,1/5],[0/4,3/5,1/4,1/5],[1/4,3/5,1/4,1/5],[2/4,3/5,1/4,1/5],[3/4,3/5,1/4,1/5],[0/4,4/5,1/4,1/5],[1/4,4/5,1/4,1/5],[2/4,4/5,1/4,1/5],[3/4,4/5,1/4,1/5]]},
{k:'chap',n:0,name:'Chapter opener',s:[],t:[['title',0,.36,.9],['sub',0,.56,.8]]},
{k:'quote',n:0,name:'Quote',s:[],t:[['sub',.12,.4,.76,0,'center'],['caption',.12,.62,.76,0,'center']]},
{k:'text',n:0,name:'Full text page',s:[],t:[['title',0,.04,1],['body',0,.28,.72]]},
{k:'tx3',n:3,name:'Text and three',m:1,s:[[0,0,1/3,.34],[1/3,0,1/3,.34],[2/3,0,1/3,.34]],t:[['title',0,.44,1],['body',0,.66,.72]]},
{k:'s1',sp:1,n:1,name:'One photo, both pages',s:[[0,0,1,1,2,1]]},
{k:'s1b',sp:1,n:1,name:'Panorama band',s:[[0,.2,1,.6,2,1]],t:[['caption',0,.9,.9,1]]},
{k:'s2p',sp:1,n:2,name:'Matched pair',s:[[.08,.08,.84,.84,0],[.08,.08,.84,.84,1]]},
{k:'s2b',sp:1,n:2,name:'Two full pages',s:[[0,0,1,1,0,1],[0,0,1,1,1,1]]},
{k:'s2w',sp:1,n:2,name:'Full page and small',s:[[0,0,1,1,0,1],[.22,.22,.56,.56,1]]},
{k:'s1t',sp:1,n:1,name:'Full page and text',s:[[0,0,1,1,0,1]],t:[['title',0,.36,1,1],['body',0,.62,.8,1]]},
{k:'s3',sp:1,n:3,name:'Hero and two',s:[[0,0,1,1,0,1],[0,0,1,.5,1],[0,.5,1,.5,1]]},
{k:'s3x',sp:1,n:3,name:'Hero across, two small',s:[[0,0,.7,1,2,1],[.48,0,.52,.5,1],[.48,.5,.52,.5,1]]},
{k:'s3q',sp:1,n:3,name:'Three in sequence',s:[[0,.16,1,.68,0],[0,.16,.5,.68,1],[.5,.16,.5,.68,1]]},
{k:'s4',sp:1,n:4,name:'Hero and three',s:[[0,0,1,1,0,1],[0,0,1,.62,1],[0,.62,.5,.38,1],[.5,.62,.5,.38,1]]},
{k:'s4l',sp:1,n:4,name:'Four in a line',s:[[0,.26,.5,.48,0],[.5,.26,.5,.48,0],[0,.26,.5,.48,1],[.5,.26,.5,.48,1]]},
{k:'s5',sp:1,n:5,name:'Hero and four',s:[[0,0,1,1,0,1],[0,0,.5,.5,1],[.5,0,.5,.5,1],[0,.5,.5,.5,1],[.5,.5,.5,.5,1]]},
{k:'s8',sp:1,n:8,name:'Eight, four a page',s:[0,1].flatMap(p=>[[0,0,.5,.5,p],[.5,0,.5,.5,p],[0,.5,.5,.5,p],[.5,.5,.5,.5,p]])}];
let MINE=[];                                  /* layouts saved by the user, shared by all books in this browser */
const layOf=k=>TPL.find(t=>t.k===k)||MINE.find(t=>t.k===k);
const PACKS={
gallery:{name:'Gallery',d:'White page, Playfair titles',m:10,g:2.4,bg:'#ffffff',ink:'#222222',head:'Playfair Display',body:'Instrument Sans',cap:'Playfair Display',ci:true,ls:0,bw:false},
blank:{name:'Blank Sheet',d:'Black and white, wide margins, mono captions',m:20,g:4,bg:'#ffffff',ink:'#111111',head:'Instrument Sans',body:'Space Mono',cap:'Space Mono',ci:false,ls:-.02,bw:true},
journal:{name:'Journal',d:'Warm paper, Garamond throughout',m:14,g:3,bg:'#f5f1e8',ink:'#33291f',head:'Cormorant Garamond',body:'EB Garamond',cap:'EB Garamond',ci:true,ls:0,bw:false},
night:{name:'Night',d:'Black page, quiet sans type',m:12,g:2,bg:'#111214',ink:'#e9e9ea',head:'Josefin Sans',body:'DM Sans',cap:'DM Sans',ci:false,ls:.02,bw:false}};
const TYPES={title:['Title',34,1.1],sub:['Subtitle',18,1.25],body:['Body text',10,1.5],caption:['Caption',8,1.4]};
const DEMO=['Your text','Title','Subtitle','Body text','Caption'];
const HP=[[0,0],[.5,0],[1,0],[1,.5],[1,1],[.5,1],[0,1],[0,.5]];

/* ---------- state ---------- */
const uid=()=>Math.random().toString(36).slice(2,9)+Date.now().toString(36);
const NEWSET=()=>({bleed:3,margin:10,paper:.2,board:2,style:'gallery',marks:true,sheets:false,cw:200,ch:200,bind:'glued',fold:5,cover:'hard',fin:'matte'});
/* what the fold hides, in mm across both pages. Estimates: printers differ, so the number can be edited */
const BIND={glued:['Glued spine',5],sewn:['Sewn',3],flat:['Layflat',0]};
const OLDSET=()=>({...NEWSET(),bleed:0});     /* projects saved by v1.0 keep their exact geometry */
const np=()=>({bg:PACKS[S?.set?.style]?.bg||'#ffffff',els:[]});
let S=null;S={id:uid(),name:'Untitled book',mode:'pages',size:'sq',set:NEWSET(),pages:[],cur:0,sel:[],tool:'v',guides:true,grid:false};
S.pages=[np()];
const P=new Map(),CF=new Map();               /* photos, custom fonts */
/* inside a host page (such as claude.ai) folders are off limits, saving goes through the host, and fonts come from files next to the page */
const FRAMED=self!==top||!!window.claude;
const DLP=window.claude?claude.use('downloads').catch(()=>null):Promise.resolve(null);
let drag=null,DIR=null,T=Date.now(),edit=null;
/* [label, width, height] of the current page */
const dim=()=>S.size==='custom'?['Custom',S.set.cw,S.set.ch]:SIZES[S.size];
const pw=()=>dim()[1],pgH=()=>dim()[2]/dim()[1],pg=()=>S.pages[S.cur],one=()=>S.sel.length===1?S.sel[0]:null;
const isC=()=>S.mode==='carousel',isS=()=>S.mode==='spreads';
const bleedU=()=>isC()?0:S.set.bleed/pw(),safeU=()=>(isC()?5:S.set.margin)/pw();
const pack=()=>PACKS[S.set.style]||PACKS.gallery;
const mkTxt=o=>({t:'t',x:.1,y:.1,w:.8,h:.08,text:'Your text',font:pack().head,size:.05,bold:false,italic:false,color:pack().ink,align:'left',lh:1.2,ls:0,rot:0,...o});
const mkImg=(id,x,y,w,h)=>({t:'i',id,x,y,w,h,z:1,px:.5,py:.5,rot:0,st:0,fx:false,fy:false,bw:pack().bw});
const ptU=pt=>pt/72*25.4/pw(),ptOf=e=>Math.round(e.size*pw()/25.4*72*10)/10;
const used=()=>new Set(S.pages.flatMap(p=>p.els.filter(e=>e.id).map(e=>e.id)));

/* spreads: first page stands alone (cover), then pairs; an even count leaves the last page alone (back) */
function groupOf(i){
  if(isS()){if(i===0)return[0];const l=i%2?i:i-1;return l+1<S.pages.length?[l,l+1]:[l]}
  if(isC()&&S.pages[i].pano){const g=S.pages[i].pano,out=[i];
    for(let j=i-1;j>=0&&S.pages[j].pano?.g===g.g&&S.pages[j].pano.i===S.pages[j+1].pano.i-1;j--)out.unshift(j);
    for(let j=i+1;j<S.pages.length&&S.pages[j].pano?.g===g.g&&S.pages[j].pano.i===S.pages[j-1].pano.i+1;j++)out.push(j);
    return out}
  return[i]}
const dxOf=i=>groupOf(S.cur).indexOf(i);
const innerL=i=>isS()&&i>0&&i%2===0,innerR=i=>isS()&&i%2===1&&i+1<S.pages.length;
/* layers that make up page i, in paint order. The facing page is included so a photo can cross the gutter */
const layers=i=>isS()?groupOf(i).map(j=>({p:S.pages[j],dx:j-i})):[{p:S.pages[i],dx:0}];
function viewSheets(){const g=groupOf(S.cur);return isS()?[{x:0,n:g.length,ls:g.map((j,k)=>({p:S.pages[j],dx:k}))}]:g.map((j,k)=>({x:k,n:1,ls:layers(j)}))}

/* ---------- storage on this device ---------- */
const DB=new Promise((r,j)=>{try{const q=indexedDB.open('folio',1);q.onupgradeneeded=()=>{q.result.createObjectStore('photos',{keyPath:'id'});q.result.createObjectStore('meta')};q.onsuccess=()=>r(q.result);q.onerror=()=>j(q.error)}catch(e){j(e)}});
DB.catch(()=>0);
const idbx=(st,m,fn)=>DB.then(db=>new Promise((r,j)=>{const t=db.transaction(st,m),q=fn(t.objectStore(st));t.oncomplete=()=>r(q&&q.result);t.onerror=t.onabort=()=>j(t.error)}));
const idb=(...a)=>idbx(...a).catch(()=>null);
const proj=()=>({v:2,id:S.id,name:S.name,mode:S.mode,size:S.size,set:S.set,pages:S.pages});

/* ---------- history ---------- */
const H={st:[],i:-1,h:0};
const snap=()=>JSON.stringify(proj());
function commit(){clearTimeout(H.h);H.h=0;const j=snap();if(H.st[H.i]?.j===j)return;
  H.st.length=H.i+1;H.st.push({j,cur:S.cur});if(H.st.length>101)H.st.shift();H.i=H.st.length-1;persist();hist()}
const later=()=>{clearTimeout(H.h);H.h=setTimeout(commit,350)};
function hist(){$('#undo').disabled=H.i<=0;$('#redo').disabled=H.i>=H.st.length-1}
function travel(d){if(drag)return;endEdit();if(H.h)commit();const s=H.st[H.i+d];if(!s)return;
  const keep=S.sel.map(e=>pg().els.indexOf(e)),cur=S.cur,old=new Map(S.pages.map(p=>[JSON.stringify(p),p]));
  H.i+=d;const o=JSON.parse(s.j);
  /* unchanged pages keep their object so their thumbnails survive */
  const ch=[];o.pages=o.pages.map((p,i)=>{const k=JSON.stringify(p),q=old.get(k);old.delete(k);if(!q)ch.push(i);return q||p});
  Object.assign(S,{name:o.name,mode:o.mode,size:o.size,set:o.set,pages:o.pages});
  /* show the page that changed */
  S.cur=clamp(ch.length&&!ch.includes(cur)?ch[0]:cur,0,S.pages.length-1);
  S.sel=S.cur===cur?keep.map(i=>pg().els[i]).filter(Boolean):[];
  for(const id of used())revive(id);
  persist();hist();all()}
let pst=0;
function persist(){clearTimeout(pst);pst=setTimeout(async()=>{try{await idbx('meta','readwrite',s=>s.put(proj(),'proj2'));saved=true}catch{saved=false}saveStat()},200);if(DIR?.ok)dirLater();checkLater();saveStat()}
let saved=true;

/* ---------- photo metadata: manual JPEG segment read ---------- */
function jpegInfo(u){const r={w:0,h:0,o:1,date:0,cam:'',comps:3,icc:null},v=new DataView(u.buffer,u.byteOffset,u.byteLength),icc=[];
  if(u.length<4||v.getUint16(0)!==0xFFD8)return null;let p=2;
  try{while(p+4<u.length){if(u[p]!==0xFF){p++;continue}const m=u[p+1];if(m===0xFF){p++;continue}if(m===0xDA||m===0xD9)break;if(m>=0xD0&&m<=0xD8||m===1){p+=2;continue}
    const L=v.getUint16(p+2),b=p+4;
    if(m>=0xC0&&m<=0xCF&&m!==0xC4&&m!==0xC8&&m!==0xCC){r.h=v.getUint16(b+1);r.w=v.getUint16(b+3);r.comps=u[b+5]}
    else if(m===0xE1&&v.getUint32(b)===0x45786966)exif(b+6,r);
    else if(m===0xE2&&String.fromCharCode(...u.subarray(b,b+11))==='ICC_PROFILE')icc[u[b+12]-1]=u.slice(b+14,p+2+L);
    p+=2+L}}catch{}
  if(icc.length&&!icc.includes(undefined)){const n=icc.reduce((a,c)=>a+c.length,0),o=new Uint8Array(n);let q=0;for(const c of icc){o.set(c,q);q+=c.length}r.icc=o}
  return r;
  function exif(t,r){const le=v.getUint16(t)===0x4949,u16=o=>v.getUint16(o,le),u32=o=>v.getUint32(o,le);
    const str=(e)=>{const n=u32(e+4),o=n>4?t+u32(e+8):e+8;return String.fromCharCode(...u.subarray(o,o+Math.min(n,64))).replace(/\0.*$/s,'').trim()};
    const dir=(o,f)=>{const n=u16(o);for(let i=0;i<n;i++)f(u16(o+2+i*12),o+2+i*12)};let sub=0,d1='',d2='';
    dir(t+u32(t+4),(tag,e)=>{if(tag===0x112)r.o=clamp(u16(e+8),1,8);else if(tag===0x110)r.cam=str(e);else if(tag===0x132)d2=str(e);else if(tag===0x8769)sub=t+u32(e+8)});
    if(sub)dir(sub,(tag,e)=>{if(tag===0x9003)d1=str(e)});
    const m=/^(\d{4}):(\d\d):(\d\d) (\d\d):(\d\d):(\d\d)/.exec(d1||d2);if(m)r.date=new Date(+m[1],m[2]-1,+m[3],+m[4],+m[5],+m[6]).getTime()||0}}
async function pool(items,n,fn){const q=[...items];await Promise.all(Array.from({length:n},async()=>{while(q.length)await fn(q.shift())}))}
/* fills in size, date and a small thumbnail; throws if the browser cannot decode the file */
async function enrich(o){const head=new Uint8Array(await o.blob.slice(0,262144).arrayBuffer()),j=jpegInfo(head);
  if(j&&j.w){const s=j.o>=5;o.w=s?j.h:j.w;o.h=s?j.w:j.h;o.date=j.date;o.cam=j.cam}
  else{const b=await createImageBitmap(o.blob);o.w=b.width;o.h=b.height;b.close()}
  const b=await decode(o,240),c=new OffscreenCanvas(b.width,b.height);const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.drawImage(b,0,0);b.close();
  o.thumb=await c.convertToBlob({type:'image/jpeg',quality:.8});o.date||=o.file||0}
function keepPhoto(o){const old=P.get(o.id);if(old?.url)URL.revokeObjectURL(old.url);P.set(o.id,{...o,url:URL.createObjectURL(o.thumb)})}
const rec=({url,gone,...o})=>o;
async function store(id){const p=P.get(id);await idbx('photos','readwrite',s=>s.put(rec(p)));
  /* read back so we use the stored copy, not a file the user may move or rename */
  const r=await idb('photos','readonly',s=>s.get(id));if(r)p.blob=r.blob}
async function add(files){files=[...files];const ok=files.filter(f=>/^image\/(jpeg|png|webp|avif|gif|bmp)$/.test(f.type));let bad=files.length-ok.length,done=0,full=0;const ids=[];
  const t0=T;T+=ok.length+1;
  await pool(ok.map((f,i)=>[f,i]),4,async([f,i])=>{const o={id:uid(),name:f.name,blob:f,t:t0+i,file:f.lastModified};
    try{await enrich(o);keepPhoto(o);ids.push(o.id);try{await store(o.id)}catch{full++}}catch{bad++}
    if(++done%8===0||done===ok.length){toast(`Reading photos: ${done} of ${ok.length}`);tray()}});
  tray();if(DIR?.ok)dirLater();navigator.storage?.persist?.();
  toast(full?`${full} photos did not fit in browser storage. Save to a folder to keep them.`:bad?`${bad} ${bad>1?'files were':'file was'} skipped. HEIC, RAW and damaged files need converting to JPEG first.`:`${ids.length} photo${ids.length===1?'':'s'} added`,bad||full?7000:0);
  return ids}
function revive(id){const p=P.get(id);if(p?.gone){delete p.gone;store(id).catch(()=>0);tray()}}

/* ---------- bitmap cache: decode on demand, evict oldest ---------- */
const BC=new Map(),PEND=new Set(),LV=[480,1600,3200];let bytes=0;const CAP=420e6;
const decode=(p,max)=>{const k=Math.min(1,max/Math.max(p.w,p.h));return createImageBitmap(p.blob,k<1?{resizeWidth:Math.max(1,Math.round(p.w*k)),resizeHeight:Math.max(1,Math.round(p.h*k)),resizeQuality:'high'}:{})};
function grey(b){const c=new OffscreenCanvas(b.width,b.height),x=c.getContext('2d');x.filter='grayscale(1)';x.drawImage(b,0,0);const o=c.transferToImageBitmap();b.close();return o}
async function load(id,bw,lv){const k=id+'|'+(bw?1:0)+'|'+lv;if(BC.has(k))return BC.get(k);if(PEND.has(k))return null;PEND.add(k);
  try{let b=await decode(P.get(id),lv);if(bw)b=grey(b);BC.set(k,b);bytes+=b.width*b.height*4;
    for(const[q,o]of BC){if(bytes<CAP||q===k)break;bytes-=o.width*o.height*4;BC.delete(q)}
    redraw();return b}catch{return null}finally{PEND.delete(k)}}
/* best bitmap available right now; asks for a sharper one if needed */
function best(e,need){const p=P.get(e.id);if(!p?.w)return null;const bw=e.bw?1:0,big=need*Math.max(1,p.h/p.w),lv=LV.find(l=>l>=big*.9)||LV[2];
  const k=id=>e.id+'|'+bw+'|'+id;let b=BC.get(k(lv));if(b){BC.delete(k(lv));BC.set(k(lv),b);return b}
  if(lv!==480&&!BC.has(k(480)))load(e.id,bw,480);load(e.id,bw,lv);
  for(const l of[...LV].reverse())if(BC.has(k(l)))return BC.get(k(l));return null}

/* ---------- geometry ---------- */
const arOf=e=>{const p=P.get(e.id);return p?.w?p.w/p.h:1.5};
/* where the whole photo sits relative to the box center, in the straightened frame */
function imgGeom(e){const a=arOf(e),t=Math.abs((e.st||0)*RAD),c=Math.cos(t),s=Math.sin(t),bw=e.w*c+e.h*s,bh=e.w*s+e.h*c,w=Math.max(bw,bh*a)*e.z,h=w/a;
  return{x:-bw/2-(w-bw)*e.px,y:-bh/2-(h-bh)*e.py,w,h,ox:w-bw,oy:h-bh}}
function aabb(e,b=e){const t=(e.rot||0)*RAD,c=Math.abs(Math.cos(t)),s=Math.abs(Math.sin(t)),w=b.w*c+b.h*s,h=b.w*s+b.h*c;let cx=b.x+b.w/2,cy=b.y+b.h/2;
  if(b!==e&&e.rot){const ox=e.x+e.w/2,oy=e.y+e.h/2,dx=cx-ox,dy=cy-oy,C=Math.cos(t),S=Math.sin(t);cx=ox+dx*C-dy*S;cy=oy+dx*S+dy*C}
  return{x0:cx-w/2,y0:cy-h/2,x1:cx+w/2,y1:cy+h/2}}
const union=l=>l.reduce((a,b)=>({x0:Math.min(a.x0,b.x0),y0:Math.min(a.y0,b.y0),x1:Math.max(a.x1,b.x1),y1:Math.max(a.y1,b.y1)}));
const dpiOf=e=>{const p=P.get(e.id);return p?.w?p.w/(imgGeom(e).w*pw()/25.4):0};

/* ---------- text ---------- */
const MC=document.createElement('canvas').getContext('2d'),FF=new Map();
/* The offline file carries each font inside the page, gzipped. The website version keeps them in fonts/ */
const FB=new Map();
function fontFile(n){if(!FB.has(n))FB.set(n,(async()=>{const s=document.getElementById('font-'+n);
    if(s)return new Response(new Blob([Uint8Array.from(atob(s.textContent.trim()),c=>c.charCodeAt(0))]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
    const r=await fetch('fonts/'+n+'.ttf');if(!r.ok)throw Error('Font '+n+': '+r.status);return r.arrayBuffer()})().catch(e=>{FB.delete(n);throw e}));return FB.get(n)}
const fam=f=>CF.has(f)?`"cf ${f}"`:FONTS[f]?`"bk ${f}","${f}"`:`"${f}"`;
function fl(f){if(!FONTS[f])return Promise.resolve();if(!FF.has(f))FF.set(f,Promise.all(FONTS[f].map(async(u,i)=>{const b=await fontFile(u),a=new FontFace('bk '+f,b.slice(0),{weight:i%2?'700':'400',style:i>1?'italic':'normal'});await a.load();document.fonts.add(a)})).catch(()=>{FF.delete(f)}));return FF.get(f)}
async function needFonts(){const u=new Set(S.pages.flatMap(p=>p.els.filter(e=>e.t==='t').map(e=>e.font)));await Promise.all([...u].map(fl))}
function setF(x,e,W){x.font=`${e.italic?'italic ':''}${e.bold?700:400} ${e.size*W}px ${fam(e.font)},serif`;if('letterSpacing'in x)x.letterSpacing=e.ls*e.size*W+'px';x.textBaseline='top'}
function wrap(x,e,W){const mw=e.w*W+.01,out=[];for(const para of e.text.split('\n')){let line='';for(const wd of para.split(' ')){const t=line?line+' '+wd:wd;if(line&&x.measureText(t).width>mw){out.push(line);line=wd}else line=t}out.push(line)}return out}
const linesOf=e=>{setF(MC,e,1000);return wrap(MC,e,1000)};
function fitH(e){e.h=linesOf(e).length*e.size*e.lh}
/* distance from the top of a line to its baseline, in units of page width */
function baseOf(e){setF(MC,e,1000);const a=MC.measureText('H').actualBoundingBoxAscent;MC.textBaseline='alphabetic';return(MC.measureText('H').actualBoundingBoxAscent-a)/1000}
/* box around the words themselves, not the text frame */
function inkBox(e){const l=linesOf(e),w=Math.max(0,...l.map(t=>MC.measureText(t).width/1000));return{x:e.align==='left'?e.x:e.align==='center'?e.x+(e.w-w)/2:e.x+e.w-w,y:e.y,w,h:e.h}}

/* ---------- drawing: one painter feeds screen, thumbnails, Quick PDF and carousel ---------- */
function paintEl(x,e,W,o){if(e===o.hide)return;const w=e.w*W,h=e.h*W;x.save();x.translate((e.x+e.w/2)*W,(e.y+e.h/2)*W);if(e.rot)x.rotate(e.rot*RAD);
  if(e.t==='i'){x.beginPath();x.rect(-w/2,-h/2,w,h);x.clip();const g=imgGeom(e),b=e.id&&P.has(e.id)?o.bmp(e,g.w*W*(o.k||1)):null;
    if(b){x.scale(e.fx?-1:1,e.fy?-1:1);if(e.st)x.rotate(e.st*RAD);x.imageSmoothingQuality='high';x.drawImage(b,g.x*W,g.y*W,g.w*W,g.h*W)}
    else if(o.ui){x.fillStyle='rgba(128,134,148,.24)';x.fillRect(-w/2,-h/2,w,h);if(!e.id||!P.has(e.id)){x.strokeStyle='rgba(128,134,148,.55)';x.lineWidth=1;x.beginPath();x.moveTo(-w/2,-h/2);x.lineTo(w/2,h/2);x.moveTo(w/2,-h/2);x.lineTo(-w/2,h/2);x.stroke()}}}
  else{setF(x,e,W);x.fillStyle=e.color;x.textAlign=e.align;const lh=e.size*e.lh*W,ax=e.align==='left'?-w/2:e.align==='center'?0:w/2;wrap(x,e,W).forEach((l,i)=>x.fillText(l,ax,-h/2+i*lh))}
  x.restore()}
function bgRect(ls,l,b,h){const a=Math.min(...ls.map(q=>q.dx)),z=Math.max(...ls.map(q=>q.dx)),x0=l.dx-(l.dx===a?b:0),x1=l.dx+1+(l.dx===z?b:0);return[x0,-b,x1-x0,h+2*b]}
/* a sheet is n pages wide, clipped to its bleed edge */
function paintSheet(x,ls,n,W,b,o){const h=pgH();x.save();x.beginPath();x.rect(-b*W,-b*W,(n+2*b)*W,(h+2*b)*W);x.clip();
  for(const l of ls){x.fillStyle=l.p.bg;x.fillRect(...bgRect(ls,l,b,h).map(v=>v*W))}
  for(const l of ls){x.save();x.translate(l.dx*W,0);for(const e of l.p.els)paintEl(x,e,W,o);x.restore()}
  x.restore()}
/* decode every photo on a sheet at the size it needs, up to full resolution */
async function sheetBmps(ls,W){const m=new Map();for(const l of ls)for(const e of l.p.els)if(e.t==='i'&&P.get(e.id)?.w){const p=P.get(e.id),need=imgGeom(e).w*W;let b=await decode(p,Math.ceil(need*Math.max(1,p.h/p.w)));if(e.bw)b=grey(b);m.set(e,b)}return m}
async function renderSheet(ls,n,W,b){const m=await sheetBmps(ls,W),c=document.createElement('canvas');c.width=Math.round((n+2*b)*W);c.height=Math.round((pgH()+2*b)*W);const x=c.getContext('2d');x.translate(b*W,b*W);paintSheet(x,ls,n,W,b,{bmp:e=>m.get(e)});m.forEach(q=>q.close());return c}

/* ---------- layouts ---------- */
/* page margin of the current style, eased on small pages */
const packM=()=>Math.min(pack().m*(isC()?.6:1),dim()[1]*.12,dim()[2]*.12)/pw();
const mirror=(x,w,side,sp)=>[1-x-w,sp&&side<2?1-side:side];
/* one slot in units of page width, measured from the left page */
function slotRect(t,q,i,f){let[x,y,w,v,side=0,bl=t.b]=q;if(f)[x,side]=mirror(x,w,side,t.sp);
  const b=bleedU(),h=pgH(),m=packM(),g=t.x?0:pack().g/pw()*(isC()?.6:1)/2,W=side===2?2:1,ox=side===1?1:0,r=bl?[ox,0,W,h]:[ox+m,m,W-2*m,h-2*m];
  let x0=r[0]+x*r[2],y0=r[1]+y*r[3],x1=r[0]+(x+w)*r[2],y1=r[1]+(y+v)*r[3];const L=x<EPS,U=y<EPS,R=x+w>1-EPS,D=y+v>1-EPS;
  if(bl){if(L&&(t.sp?side!==1:!innerL(i)))x0=-b;if(U)y0=-b;if(R&&(t.sp?side!==0:!innerR(i)))x1=ox+W+b;if(D)y1=h+b}
  const kx=t.c&&bl?0:g,ky=t.c?0:g;if(!L)x0+=kx;if(!R)x1-=kx;if(!U)y0+=ky;if(!D)y1-=ky;
  if(t.ar){const cw=x1-x0,ch=y1-y0,nw=Math.min(cw,ch*t.ar),nh=nw/t.ar;x0+=(cw-nw)/2;y0+=(ch-nh)/2;x1=x0+nw;y1=y0+nh}
  return[x0,y0,x1-x0,y1-y0]}
const slots=(t,i,f)=>t.s.map(q=>slotRect(t,q,i,f));
const texts=t=>t.c?[['caption',...t.c.slice(0,3)]]:t.t||[];
function textRect(t,q,f){let[,x,y,w,side=0]=q;if(f)[x,side]=mirror(x,w,side,t.sp);const h=pgH(),m=t.b?0:packM(),W=side===2?2:1,ox=side===1?1:0;let x0=ox+m+x*(W-2*m),x1=x0+w*(W-2*m);
  /* words stay clear of the trim even when the photos do not */
  if(t.b&&!t.x){const k=packM();x0=Math.max(x0,ox+k);x1=Math.min(x1,ox+W-k)}return[x0,m+y*(h-2*m),x1-x0]}
/* which page of the pair owns a box that starts at x */
const owner=(t,x)=>t.sp&&x>1-1e-3?1:0;
const styleTxt=k=>{const p=pack(),[text,pt,lh]=TYPES[k],cap=k==='caption';return{role:k,text,size:ptU(isC()?pt*.8:pt),lh,font:k==='title'||k==='sub'?p.head:cap?p.cap:p.body,italic:cap&&p.ci,color:p.ink,ls:k==='title'?p.ls:0}};
/* boxes for a layout, one list per page. have = text boxes to reuse, matched by role */
function layEls(t,i,ids,have=[],f=false){const out=[[],[]],pool=[...have];
  slots(t,i,f).forEach(([x,y,w,h],k)=>{const o=owner(t,x);out[o].push(Object.assign(mkImg(ids[k]||null,x-o,y,w,h),t.r?.[k]?{rot:f?-t.r[k]:t.r[k]}:{}))});
  for(const q of texts(t)){const[x,y,w]=textRect(t,q,f),o=owner(t,x),j=pool.findIndex(e=>e.role===q[0]),e=j<0?mkTxt({...styleTxt(q[0]),align:q[5]||'left'}):pool.splice(j,1)[0];
    Object.assign(e,{x:x-o,y,w,rot:0});fitH(e);out[o].push(e)}
  return out}
/* Pages that still sit exactly where their layout put them. They can be laid out again when the page changes shape;
   pages edited by hand are left to the caller */
function tracked(){const out=[],eq=(a,b)=>Math.abs(a-b)<2e-3;
  S.pages.forEach((p,i)=>{const t=p.lay&&layOf(p.lay.k);if(!t||t.sp&&(i%2===0||groupOf(i).length<2))return;const g=t.sp?[p,S.pages[i+1]]:[p],f=p.lay.f,im=g.map(q=>q.els.filter(e=>e.t==='i')),n=[0,0],img=[],txt=[];
    for(const[x,y,w,h]of slots(t,i,f)){const o=owner(t,x),e=im[o]?.[n[o]++];if(!e||!eq(e.x,x-o)||!eq(e.y,y)||!eq(e.w,w)||!eq(e.h,h))return;img.push(e)}
    texts(t).forEach((q,k)=>{const[x,y,w]=textRect(t,q,f),o=owner(t,x),e=g[o].els.find(e=>e.t==='t'&&eq(e.x,x-o)&&eq(e.y,y)&&eq(e.w,w));if(e)txt.push([e,k])});
    out.push({p,q:g[1],t,f,img,txt})});return out}
function relay(list){const done=new Set();for(const{p,q,t,f,img,txt}of list){const i=S.pages.indexOf(p);if(i<0||t.sp&&(!isS()||i%2===0||S.pages[i+1]!==q))continue;
    slots(t,i,f).forEach(([x,y,w,h],k)=>{const o=owner(t,x);Object.assign(img[k],{x:x-o,y,w,h});done.add(img[k])});
    for(const[e,k]of txt){const[x,y,w]=textRect(t,texts(t)[k],f);Object.assign(e,{x:x-owner(t,x),y,w});fitH(e);done.add(e)}}return done}
/* cost of cropping photos into a layout: log ratio between photo and slot shape */
function cropCost(t,ids){const r=slots(t,0);let s=0,m=0;ids.forEach((id,k)=>{const p=P.get(id),c=Math.abs(Math.log(p.w/p.h/(r[k][2]/r[k][3])));s+=c;m=Math.max(m,c)});return s/ids.length+m*.6}
const AUTO=TPL.filter(t=>!t.sp&&!t.m&&!t.c&&!t.t&&t.n);
/* o.last = layouts used on the pages before, newest first, o.calm = follow a busy page with white space, o.nofull = a full page was just used */
function bestTpl(ids,o={}){const c=AUTO.filter(t=>t.n===ids.length&&(!t.q||o.calm||t.k==='inset')).map(t=>({t,c:cropCost(t,ids)+([.24,.13,.07][(o.last||[]).indexOf(t.k)]*1||0)+(t.b&&t.n>1?.1:0)+(t.q?(o.calm?-.12:.14):0)+(t.k==='full'?(o.nofull?.5:.15):0)+(['st2','o3'].includes(t.k)?.05:0)})).sort((a,b)=>a.c-b.c);return c[0]}
/* split a shoot at pauses in the timeline */
function groupByTime(ps){if(ps.length<4||!ps.some(p=>p.date))return[ps];const gaps=ps.slice(1).map((p,i)=>p.date-ps[i].date),med=[...gaps].sort((a,b)=>a-b)[gaps.length>>1],cut=Math.max(15*6e4,med*6),out=[[ps[0]]];
  gaps.forEach((g,i)=>g>cut?out.push([ps[i+1]]):out.at(-1).push(ps[i+1]));return out}
/* cut a run of photos into pages: exact dynamic program, so reading order is always kept */
function paginate(ids,pref){const n=ids.length,best=[{c:0}],top=pref>3?9:6;for(let i=1;i<=n;i++){best[i]={c:1/0};for(let k=1;k<=Math.min(top,i);k++){const f=best[i-k];if(f.c===1/0)continue;const s=ids.slice(i-k,i),t=bestTpl(s);const c=f.c+t.c*k*.45+Math.abs(k-pref)**1.5*.3+(k===f.k?.08:0)+(k>3&&f.k>3?.15:0)+.12;if(c<best[i].c)best[i]={c,k}}}
  const out=[];for(let i=n;i>0;i-=best[i].k)out.unshift(ids.slice(i-best[i].k,i));return out}
function autofill(pref){const u=used(),q=[...P.values()].filter(p=>!p.gone&&p.w&&!u.has(p.id)).sort((a,b)=>a.date-b.date||a.t-b.t);if(!q.length){toast('Every photo is already in the book.');return}
  let two=null,wides=[],gn=0;const keep=S.pages.filter(p=>p.els.length||p.lay),first=keep.length,sets=[];
  if(isC())for(const p of q)sets.push({ids:[p.id],hero:true});
  else for(const g of groupByTime(q)){const ids=g.map(p=>p.id);
    if(ids.length>=4){/* the hero opens the group: sharpest file, landscape first */
      const score=p=>p.w*p.h*(p.w>=p.h?1.3:1),h=g.reduce((a,b)=>score(b)>score(a)*1.02?b:a);ids.splice(ids.indexOf(h.id),1);sets.push({ids:[h.id],hero:true})}
    gn++;for(const s of paginate(ids,pref))sets.push({ids:s,g:gn})}
  const tr=tracked();S.pages=keep;let last=[],busy=false,full=-9,wide=-9;
  for(let j=0;j<sets.length;j++){let s=sets[j];const i=S.pages.length,ph=P.get(s.ids[0]),C=isC();let t;
    /* a wide hero opens across both pages when it lands on a left page and has the pixels for it */
    if(s.hero&&isS()&&i%2&&i-wide>7&&ph.w/ph.h>=1.3&&ph.w/(2*pw()/25.4)>=200)t=layOf('s1');
    else if(pair(s,sets[j+1],i)){s={ids:[...s.ids,...sets[++j].ids]};t=two}
    else if(s.hero&&cropCost(TPL[0],s.ids)<.9&&(C||i-full>2))t=TPL[0];
    else t=bestTpl(s.ids,{last:C?[]:last,calm:busy&&s.ids.length===1&&!s.hero,nofull:!C&&i-full<=2}).t;
    const els=layEls(t,i,s.ids);S.pages.push({...np(),lay:{k:t.k},els:els[0]});
    if(t.sp){S.pages.push({...np(),els:els[1]});wide=i+1;if(t.s.some(q=>q[5]))full=i+1}else if(t.k==='full')full=i;
    last=[t.k,...last].slice(0,3);busy=t.n>3}
  /* two neighboring sets become one layout across both pages, now and then, when the photos suit it */
  function pair(s,q,i){two=null;if(!isS()||i%2===0||i-wide<6||!q||s.hero||q.hero||s.g!==q.g)return false;const ids=[...s.ids,...q.ids],c=TPL.filter(t=>t.sp&&!t.t&&t.n===ids.length&&!(i-full<=2&&t.s.some(q=>q[5]))).map(t=>({t,c:cropCost(t,ids)+(last.includes(t.k)?.2:0)+(wides.includes(t.k)?.12:0)})).sort((a,b)=>a.c-b.c)[0];
    if(!c||c.c>.8)return false;two=c.t;wides=[two.k,...wides].slice(0,2);return true}
  /* a page only meets the fold once its partner exists, so settle the edges now */
  relay(tr);S.pages.slice(first).forEach((p,k)=>{const t=p.lay&&layOf(p.lay.k);if(!t||t.sp)return;const im=p.els.filter(e=>e.t==="i");slots(t,first+k).forEach(([x,y,w,h],q)=>Object.assign(im[q],{x,y,w,h}))});
  const n=S.pages.length-first;S.cur=first<S.pages.length?first:0;S.sel=[];all();commit();toast(`${q.length} photos laid out on ${n} pages`)}
/* pages a layout would act on */
function layTarget(t){if(!t.sp)return[pg()];const g=groupOf(S.cur);return g.length>1?g.map(i=>S.pages[i]):null}
function applyTpl(t,f=false){endEdit();
  if(t.sp){if(!isS()){toast('Two-page layouts need Spreads. Switch at the top of the window.');return}
    if(!S.cur&&groupOf(0).length<2){toast('The cover is a single page. Pick an inside page first.');return}
    /* a last page standing alone gets a partner */
    if(groupOf(S.cur).length<2)S.pages.push(np())}
  const g=layTarget(t),i=S.pages.indexOf(g[0]),was=g.some(p=>p.lay),im=g.flatMap(p=>p.els.filter(e=>e.t==='i')),ids=im.map(e=>e.id).filter(Boolean),tx=g.map(p=>p.els.filter(e=>e.t==='t')),all_=tx.flat();
  const els=layEls(t,i,ids,all_,f);
  els.flat().filter(e=>e.t==='i'&&e.id).forEach(e=>{const o=im.find(q=>q.id===e.id);if(o)Object.assign(e,{bw:o.bw,fx:o.fx,fy:o.fy,st:o.st})});
  const placed=new Set(els.flat());
  g.forEach((p,k)=>{delete p.pano;delete p.lay;p.els=[...els[k],...tx[k].filter(e=>!placed.has(e)&&!((was||e.role==='caption')&&DEMO.includes(e.text)))]});
  g[0].lay=f?{k:t.k,f:true}:{k:t.k};S.cur=g.includes(pg())?S.cur:i;S.sel=[];all();commit();
  const lost=ids.length-t.n;if(lost>0)toast(`${lost} photo${lost>1?'s':''} went back to the library`)}
/* keep this page, or the pair when something crosses the fold, as a layout */
async function saveLayout(){endEdit();const h=pgH(),g=groupOf(S.cur),two=isS()&&g.length>1&&g.some(j=>S.pages[j].els.some(e=>{const a=aabb(e);return innerR(j)?a.x1>1.02:a.x0<-.02})),ps=two?g.map(j=>S.pages[j]):[pg()],W=two?2:1,r=v=>Math.round(v*1e4)/1e4;
  const l=ps.flatMap((p,k)=>p.els.map(e=>({e,x:e.x+k}))),im=l.filter(o=>o.e.t==='i'),tx=l.filter(o=>o.e.t==='t');if(!l.length){toast('This page is empty. Add a photo box or text first.');return}
  const s=im.map(({e,x})=>{const x0=clamp(x/W,0,1),y0=clamp(e.y/h,0,1),x1=clamp((x+e.w)/W,0,1),y1=clamp((e.y+e.h)/h,0,1);return[r(x0),r(y0),r(x1-x0),r(y1-y0),two?2:0]}).filter(q=>q[2]>.01&&q[3]>.01);
  const t={k:'my_'+uid(),n:s.length,name:`${s.length?pl(s.length,'photo'):'Text'}, no. ${MINE.length+1}`,b:1,x:1,s,r:im.map(o=>o.e.rot||0),t:tx.map(({e,x})=>[e.role||'body',r(x/W),r(e.y/h),r(e.w/W),two?2:0,e.align]),...(two?{sp:1}:{})};
  MINE.push(t);await idb('meta','readwrite',q=>q.put(MINE,'layouts'));LT.kind='mine';tplList();toast(two?'Both pages saved as one layout':'Layout saved for all your books')}
async function dropLayout(k){MINE=MINE.filter(t=>t.k!==k);await idb('meta','readwrite',q=>q.put(MINE,'layouts'));tplList()}
function applyPack(k){S.set.style=k;const p=PACKS[k];for(const g of S.pages){g.bg=p.bg;for(const e of g.els)if(e.t==='i')e.bw=p.bw;else{const r=e.role;e.font=r==='caption'?p.cap:r==='body'?p.body:p.head;e.color=p.ink;if(r==='caption')e.italic=p.ci;if(r==='title')e.ls=p.ls;fitH(e)}}
  all();commit();Promise.all([p.head,p.body,p.cap].map(fl)).then(()=>{refit();all()})}
function refit(){for(const p of S.pages)for(const e of p.els)if(e.t==='t')fitH(e)}

/* ---------- panorama: one photo, n slides, kept in step ---------- */
function splitPano(e,n){const g=uid(),i=S.cur,h=pgH(),base={...e,x:0,y:0,w:n,h,rot:0,z:1,px:.5,py:.5,pano:g};
  const ps=Array.from({length:n},(_,k)=>({bg:pg().bg,pano:{g,i:k,n},els:[{...base,x:-k}]}));ps[0].els=pg().els.map(q=>q===e?ps[0].els[0]:q);S.pages.splice(i,1,...ps);S.sel=[];V.fit=true;all();commit();toast(`Split across ${n} slides. Drag the photo in Crop to move it on all of them.`)}
function syncPano(e){if(!e.pano)return;const me=S.pages.find(p=>p.els.includes(e));if(!me?.pano)return;for(const p of S.pages)if(p!==me&&p.pano?.g===e.pano){const k=p.els.findIndex(q=>q.pano===e.pano);if(k>=0){Object.assign(p.els[k],e,{x:e.x+me.pano.i-p.pano.i});DIRTY.add(p)}}}

/* a change of page order or mode moves the gutter. Re-seat only the photos that fitted before and no longer do */
function reseat(fn){const tr=tracked(),key=()=>preflight().filter(q=>q.fix&&q.e),had=new Set(key().map(q=>q.e));fn();relay(tr);for(const q of key())if(!had.has(q.e))q.fix()}

/* ---------- press check ---------- */
function preflight(){const out=[],b=bleedU(),m=safeU(),h=pgH(),mm=pw(),tol=.5/mm,C=isC(),N=C?'Slide':'Page';let edge=0;const al=(i,e,sev,t,d,fix)=>out.push({i,e,sev,t,d,fix});
  const hid=C?0:S.set.fold/2/mm;
  S.pages.forEach((p,i)=>{if(!p.els.length)al(i,null,'info','Nothing on this '+N.toLowerCase(),'Fine if you want it blank.');
    const iL=innerL(i),iR=innerR(i),lo=iL?-1:0,hi=iR?2:1;
    for(const e of p.els){const a=aabb(e);
      if(a.x1<lo||a.x0>hi||a.y1<0||a.y0>h){al(i,e,'err',(e.t==='i'?'Photo':'Text')+' is off the page','It will not print.');continue}
      if(e.t==='i'){const ph=P.get(e.id);
        if(!e.id||!ph){al(i,e,'err',e.id?'Photo file is missing':'Empty photo box','It will print as a gap. Add a photo or delete the box.');continue}
        if(ph.w){if(C){const r=ph.w/(imgGeom(e).w*1080);if(r<.98)al(i,e,r<.6?'err':'warn','Photo is enlarged',`Only ${Math.round(r*100)}% of the pixels this slide needs.`)}
          else{const d=Math.round(dpiOf(e));if(d<200)al(i,e,d<150?'err':'warn',`${d} DPI`,d<150?'Will look soft in print. Make it smaller or zoom out.':'Slightly low. 200 or more is safe.')}}
        if(C)continue;
        /* every edge that meets the trim has to reach the bleed edge */
        const ed=[['x0',a.x0,0,-1,iL],['y0',a.y0,0,-1,false],['x1',a.x1,1,1,iR],['y1',a.y1,h,1,false]],short=[];let cut=false,over=false;
        for(const[k,v,t,s,inner]of ed){const past=(v-t)*s;
          if(inner){if(past>tol/5&&past<b+tol&&b)over=k;const far=past-1;if(b&&far>-tol&&far<b-tol/5)short.push(k);continue}
          if(b){if(past>-tol&&past<b-tol/5)short.push(k)}else if(past>tol)cut=true;else if(past>-tol)edge++}
        if(short.length)al(i,e,'warn','Photo stops short of the bleed','Trimming could leave a white line at the edge.',e.rot?null:()=>{let{x,y,w,h:eh}=e,x1=x+w,y1=y+eh;if(short.includes('x0'))x=lo-b;if(short.includes('y0'))y=-b;if(short.includes('x1'))x1=hi+b;if(short.includes('y1'))y1=h+b;Object.assign(e,{x,y,w:x1-x,h:y1-y})});
        if(over)al(i,e,'warn','Photo slips over the gutter',`A thin strip lands on the facing page.`,e.rot?null:()=>{if(over==='x0'){e.w+=e.x;e.x=0}else e.w=1-e.x});
        /* wide photos survive the fold; a small one loses a visible slice */
        if(hid&&(iR&&a.x1>1+tol||iL&&a.x0<-tol)&&!over&&a.x1-a.x0<1.1)al(i,e,'warn','Small photo crosses the fold',`About ${S.set.fold} mm of it will be hidden by this binding.`);
        if(cut)al(i,e,'warn','Photo runs past the trim','The part outside the page is cut off.')}
      else{if(!e.text.trim())continue;const k=aabb(e,inkBox(e));
        if(DEMO.includes(e.text.trim()))al(i,e,'warn','Placeholder text',`“${e.text.trim()}” is still on the page.`);
        if(k.x0<lo-EPS||k.x1>hi+EPS||k.y0<-EPS||k.y1>h+EPS)al(i,e,'err','Text will be cut off','Some words cross the trim.');
        else if((iR&&k.x1>1+EPS)||(iL&&k.x0<-EPS))al(i,e,'warn','Text crosses the gutter','Words can disappear into the fold.');
        else if(hid&&(iR&&k.x1>1-hid||iL&&k.x0<hid))al(i,e,'warn','Text falls into the fold',`This binding hides about ${S.set.fold} mm where the pages meet.`);
        else if(k.x0<m-tol/5||k.x1>1-m+tol/5||k.y0<m-tol/5||k.y1>h-m+tol/5)al(i,e,'warn','Text inside the safe margin',`Closer than ${C?5:S.set.margin} mm to the edge.`)}}});
  if(edge&&!b)out.unshift({i:-1,sev:'warn',t:'Bleed is off',d:'Photos run to the page edge. Most print shops need 3 mm of bleed.',fix:()=>{S.set.bleed=3}});
  if(C&&S.pages.length>20)out.unshift({i:-1,sev:'warn',t:`${S.pages.length} slides`,d:'Instagram allows 20 per carousel.'});
  if(!C&&S.pages.length%2&&S.pages.length>1)out.unshift({i:-1,sev:'info',t:'Odd number of pages',d:'Bound books usually need an even count.'});
  return out}
/* ---------- icons ---------- */
const ICO={full:'M9.500 2.500h4v4M13.500 2.500L9 7M6.500 13.500h-4v-4M2.500 13.500L7 9',dock:'M2 3h12v10H2zM10 3v10',book:'M8 4C6.500 2.800 4.200 2.600 1.800 2.800v9.700c2.400-.2 4.700 0 6.200 1.200 1.500-1.200 3.800-1.400 6.200-1.200V2.800C11.800 2.600 9.500 2.800 8 4zM8 4v9.700',swap:'M3 5.500h9.500M10 3l2.500 2.500L10 8M13 10.500H3.500M6 8l-2.500 2.500L6 13',chev:'M4 6l4 4 4-4',undo:'M5.5 3L2.5 6l3 3M2.5 6H10a3.5 3.5 0 010 7H6',redo:'M10.5 3l3 3-3 3M13.5 6H6a3.5 3.5 0 000 7h4',moon:'M13 9.6A5.5 5.5 0 016.4 3a5.5 5.5 0 106.6 6.6z',help:'M8 14.2A6.2 6.2 0 108 1.8a6.2 6.2 0 000 12.4zM6.2 6.2a1.9 1.9 0 113 1.6c-.7.4-1.2.8-1.2 1.6M8 11.6v.1',out:'M8 10V2.5M5 5.2l3-2.7 3 2.7M2.8 9.5v3.2c0 .5.3.8.8.8h8.8c.5 0 .8-.3.8-.8V9.5',file:'M4 1.8h5L12.5 5v9.2H4zM9 1.8V5h3.5',folder:'M1.8 12.5V3.8h4l1.4 1.7h7v7z',zip:'M2.5 2.5h11v11h-11zM8 2.5v1.6M8 6v1.4M8 9.2h0M7 9.4h2v2H7z',save:'M2.5 2.5h8.6l2.4 2.4v8.6h-11zM5 2.5v3.2h5V2.5M5 13.5V9h6v4.5',plus:'M8 3v10M3 8h10',minus:'M3 8h10',wand:'M2.5 13.5l7-7M11 2v2.6M9.7 3.3h2.6M13 7v2M12 8h2M6 2.5v1.6M5.2 3.3h1.6',cursor:'M3.5 2.5l9 4.6-3.9 1.3-1.5 4z',crop:'M4.5 1.5v10h10M1.5 4.5h10v10',type:'M3 4.5V3h10v1.5M8 3v10M6.2 13h3.6',image:'M2 3h12v10H2zM2 11l3.5-3.5L8.5 10.500l2-2L14 11.500M10.500 6h.1',ruler:'M2 5h12v6H2zM5 5v2.500M8 5v3.500M11 5v2.500',grid:'M2.500 2.500h11v11h-11zM6.200 2.500v11M9.800 2.500v11M2.500 6.200h11M2.500 9.800h11',copy:'M5.500 5.500h8v8h-8zM10.500 5.500v-3h-8v8h3',trash:'M2.500 4.200h11M6 4.200V2.500h4v1.700M4 4.200l.6 9.300h6.800l.6-9.300M6.700 7v3.800M9.300 7v3.800',left:'M9.500 3.500L5 8l4.500 4.500',right:'M6.500 3.500L11 8l-4.500 4.500',x:'M4 4l8 8M12 4l-8 8',check:'M3 8.500l3.200 3L13 4.500',fliph:'M8 2v12M6 4.500v7H2zM10 4.500v7h4z',flipv:'M2 8h12M4.500 6h7V2zM4.500 10h7v4z',al:'M2.500 2v12M5 4.500h8v2.500H5zM5 9.500h5V12H5z',ac:'M8 2v12M3.500 4.500h9v2.500h-9zM5.500 9.500h5V12h-5z',ar:'M13.500 2v12M3 4.500h8v2.500H3zM6 9.500h5V12H6z',at:'M2 2.500h12M4.500 5v8H7V5zM9.500 5v5H12V5z',am:'M2 8h12M4.500 3.500v9H7v-9zM9.500 5.500v5H12v-5z',ab:'M2 13.500h12M4.500 3v8H7V3zM9.500 6v5H12V6z'};
const svg=n=>`<svg class="i" viewBox="0 0 16 16" aria-hidden="true"><path d="${ICO[n]}"/></svg>`;
const icons=r=>r.querySelectorAll('[data-i]').forEach(i=>i.outerHTML=svg(i.dataset.i));
const mk=(tag,p={},...c)=>{const e=document.createElement(tag);for(const k in p)k in e?e[k]=p[k]:e.setAttribute(k,p[k]);e.append(...c.filter(x=>x!=null));return e};
let tt=0;function toast(t,ms){const e=$('#toast');e.textContent=t||'';e.classList.toggle('show',!!t);clearTimeout(tt);if(t)tt=setTimeout(()=>e.classList.remove('show'),ms||3200)}
const ask=(t,b,ok)=>new Promise(r=>{const d=$('#dask');$('#askt').textContent=t;$('#askb').textContent=b;$('#asky').textContent=ok;d.returnValue='no';d.onclose=()=>r(d.returnValue==='yes');d.showModal()});
const narrow=matchMedia('(max-width:820px)');
const press=(b,v)=>b.setAttribute('aria-pressed',!!v);

/* ---------- view ---------- */
const cv=$('#cv'),cx=cv.getContext('2d'),stage=$('#stage'),V={s:400,x:0,y:0,fit:true,w:0,h:0};
let raf=0,guides=[],marq=null,COL={};
const redraw=()=>{raf||=requestAnimationFrame(()=>{raf=0;drawStage()})};
function colors(){const c=getComputedStyle(document.documentElement);for(const k of['acc','stage','mute','err'])COL[k]=c.getPropertyValue('--'+k).trim();redraw()}
function fit(){const n=groupOf(S.cur).length,b=bleedU(),px=narrow.matches?20:56,t=narrow.matches?30:44,d=narrow.matches?20:74;
  V.s=Math.max(20,Math.min((V.w-2*px)/(n+2*b),(V.h-t-d)/(pgH()+2*b)));V.x=(V.w-n*V.s)/2;V.y=t+(V.h-t-d-pgH()*V.s)/2}
function zoomTo(s,mx=V.w/2,my=V.h/2){s=clamp(s,40,12000);const k=s/V.s;V.x=mx-(mx-V.x)*k;V.y=my-(my-V.y)*k;V.s=s;V.fit=false;redraw()}
new ResizeObserver(()=>{V.w=stage.clientWidth;V.h=stage.clientHeight;redraw()}).observe(stage);

function drawStage(){if(!V.w||!S.pages.length)return;if(V.fit)fit();const r=devicePixelRatio||1,w=Math.round(V.w*r),h=Math.round(V.h*r);if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h}
  const x=cx,s=V.s,H=pgH(),b=bleedU(),g=groupOf(S.cur);x.setTransform(r,0,0,r,0,0);x.clearRect(0,0,V.w,V.h);
  const o={bmp:best,ui:true,hide:edit?.e,k:r};
  for(const q of viewSheets()){x.save();x.translate(V.x+q.x*s,V.y);
    x.save();x.shadowColor='rgba(0,0,0,.3)';x.shadowBlur=26*r;x.shadowOffsetY=7*r;x.fillStyle=q.ls[0].p.bg;x.fillRect(0,0,q.n*s,H*s);x.restore();
    paintSheet(x,q.ls,q.n,s,b,o);
    if(b){/* dim what the trimmer removes */x.save();x.beginPath();x.rect(-b*s,-b*s,(q.n+2*b)*s,(H+2*b)*s);x.rect(0,0,q.n*s,H*s);x.globalAlpha=S.guides?.55:1;x.fillStyle=COL.stage;x.fill('evenodd');x.restore()}
    x.restore()}
  const line=(c,d,f)=>{x.save();x.strokeStyle=c;x.lineWidth=1;x.setLineDash(d);x.beginPath();f();x.stroke();x.restore()},R=(a,c,w,h)=>x.rect(Math.round(a)+.5,Math.round(c)+.5,Math.round(w)-1,Math.round(h)-1);
  if(S.grid){const st=(isC()?5:10)/pw()*s;line('rgba(90,130,220,.28)',[],()=>g.forEach((_,k)=>{for(let a=st;a<s-1;a+=st){x.moveTo(V.x+k*s+a,V.y);x.lineTo(V.x+k*s+a,V.y+H*s)}for(let a=st;a<H*s-1;a+=st){x.moveTo(V.x+k*s,V.y+a);x.lineTo(V.x+(k+1)*s,V.y+a)}}))}
  if(S.guides){const m=safeU()*s;line('#0a94b8',[4,4],()=>g.forEach((_,k)=>R(V.x+k*s+m,V.y+m,s-2*m,H*s-2*m)));
    if(b){line('#d8392b',[],()=>R(V.x-b*s,V.y-b*s,(g.length+2*b)*s,(H+2*b)*s));line('rgba(20,22,26,.75)',[],()=>R(V.x,V.y,g.length*s,H*s))}}
  if(g.length>1)line(isC()?'#d8392b':'rgba(20,22,26,.35)',isC()?[6,5]:[],()=>g.slice(1).forEach((_,k)=>{const a=Math.round(V.x+(k+1)*s)+.5;x.moveTo(a,V.y);x.lineTo(a,V.y+H*s)}));
  if(g.length>1&&isC())line(COL.acc,[],()=>{x.lineWidth=2;R(V.x+dxOf(S.cur)*s,V.y,s,H*s)});
  /* selection */
  const ox=V.x+dxOf(S.cur)*s;x.save();x.strokeStyle=COL.acc;x.fillStyle='#fff';x.lineWidth=1.5;
  for(const e of S.sel){x.save();x.translate(ox+(e.x+e.w/2)*s,V.y+(e.y+e.h/2)*s);x.rotate((e.rot||0)*RAD);const w=e.w*s,h=e.h*s;
    if(S.tool==='c'&&e.t==='i'&&S.sel.length===1){const q=imgGeom(e);x.save();x.scale(e.fx?-1:1,e.fy?-1:1);x.rotate((e.st||0)*RAD);x.globalAlpha=.5;x.setLineDash([4,4]);x.strokeRect(q.x*s,q.y*s,q.w*s,q.h*s);x.restore();
      x.save();x.globalAlpha=.55;x.strokeStyle='#fff';x.lineWidth=1;x.beginPath();for(const k of[-1/6,1/6]){x.moveTo(k*w,-h/2);x.lineTo(k*w,h/2);x.moveTo(-w/2,k*h);x.lineTo(w/2,k*h)}x.stroke();x.restore()}
    x.strokeRect(-w/2,-h/2,w,h);
    if(S.sel.length===1&&!edit){for(const i of handles(e)){const[a,c]=HP[i];x.beginPath();x.roundRect((a-.5)*w-4,(c-.5)*h-4,8,8,2);x.fill();x.stroke()}
      x.beginPath();x.moveTo(0,-h/2);x.lineTo(0,-h/2-ROT+5);x.stroke();x.beginPath();x.arc(0,-h/2-ROT,5,0,7);x.fill();x.stroke()}
    x.restore()}
  if(S.sel.length>1){const u=union(S.sel.map(e=>aabb(e)));x.setLineDash([5,4]);x.strokeRect(ox+u.x0*s,V.y+u.y0*s,(u.x1-u.x0)*s,(u.y1-u.y0)*s);x.setLineDash([])}
  if(marq){x.globalAlpha=.12;x.fillStyle=COL.acc;const q=[ox+marq.x0*s,V.y+marq.y0*s,(marq.x1-marq.x0)*s,(marq.y1-marq.y0)*s];x.fillRect(...q);x.globalAlpha=1;x.lineWidth=1;x.strokeRect(...q)}
  x.restore();
  if(guides.length)line('#e0218a',[],()=>guides.forEach(q=>{if(q.x!=null){const a=Math.round(ox+q.x*s)+.5;x.moveTo(a,V.y-30);x.lineTo(a,V.y+H*s+30)}else{const a=Math.round(V.y+q.y*s)+.5;x.moveTo(V.x-30,a);x.lineTo(V.x+g.length*s+30,a)}}));
  if(edit)placeEd();
  $('#zpc').textContent=Math.round(s/(pw()/25.4*96)*100)+'%';thumbsLater()}
const ROT=24,handles=e=>e.t==='t'?[3,7]:[0,1,2,3,4,5,6,7];

/* ---------- filmstrip ---------- */
const TH=new WeakMap(),DIRTY=new Set();let thq=0;
const pname=i=>isC()?(i?String(i+1):'Cover'):isS()?(i===0?'Cover':i===S.pages.length-1&&i%2?'Back':String(i+1)):String(i+1);
const mark=p=>{for(const j of isS()?groupOf(S.pages.indexOf(p)):[S.pages.indexOf(p)])DIRTY.add(S.pages[j])};
function film(){const f=$('#film'),nodes=S.pages.map((p,i)=>{let b=TH.get(p);if(!b){b=mk('button',{className:'pgi',draggable:true},mk('canvas'),mk('span'));TH.set(p,b);DIRTY.add(p)}
    const g=isS()||p.pano?groupOf(i):[i];b.className='pgi'+(i===S.cur?' cur':'')+(i!==g.at(-1)?' join':'');b.children[1].textContent=pname(i);b.setAttribute('aria-label',(isC()?'Slide ':'Page ')+pname(i));i===S.cur?b.setAttribute('aria-current','page'):b.removeAttribute('aria-current');
    const h=Math.round(124*1);const w=Math.round(h/pgH());if(b.firstChild.width!==w){b.firstChild.width=w;b.firstChild.height=h;DIRTY.add(p)}
    b.onclick=()=>go(S.pages.indexOf(p));
    b.ondragstart=e=>{e.dataTransfer.setData('folio/page',String(S.pages.indexOf(p)));e.dataTransfer.effectAllowed='move'};
    const side=e=>{const r=b.getBoundingClientRect();return e.clientX>r.left+r.width/2},clr=()=>b.classList.remove('before','after');
    b.ondragover=e=>{if(!e.dataTransfer.types.includes('folio/page'))return;e.preventDefault();clr();b.classList.add(side(e)?'after':'before')};b.ondragleave=clr;
    b.ondrop=e=>{const v=e.dataTransfer.getData('folio/page');if(v==='')return;e.preventDefault();e.stopPropagation();clr();movePage(+v,S.pages.indexOf(p)+(side(e)?1:0))};
    return b});
  if(f.children.length!==nodes.length||nodes.some((n,i)=>f.children[i]!==n))f.replaceChildren(...nodes);
  $('#pl').disabled=S.cur===0;$('#pr').disabled=S.cur===S.pages.length-1;badges()}
function thumbsLater(){if(!thq&&DIRTY.size&&!drag)thq=setTimeout(thumbsNow,60)}
async function thumbsNow(){const t0=performance.now();for(const p of[...DIRTY].sort((a,b)=>Math.abs(S.pages.indexOf(a)-S.cur)-Math.abs(S.pages.indexOf(b)-S.cur))){DIRTY.delete(p);const i=S.pages.indexOf(p),b=TH.get(p);if(i<0||!b)continue;
    const c=b.firstChild,ls=layers(i);for(const l of ls)for(const e of l.p.els)if(e.t==='i'&&P.get(e.id)?.w){const k=e.id+'|'+(e.bw?1:0)+'|480';if(!BC.has(k)&&!await load(e.id,e.bw,480))for(let n=0;n<40&&PEND.has(k);n++)await new Promise(r=>setTimeout(r,25))}
    const x=c.getContext('2d'),W=c.height/pgH();x.setTransform(1,0,0,1,0,0);x.clearRect(0,0,c.width,c.height);paintSheet(x,ls,1,W,0,{ui:true,bmp:e=>BC.get(e.id+'|'+(e.bw?1:0)+'|480')||null})}
  thq=0;if(DIRTY.size)thumbsLater()}
function go(i){endEdit();if(i<0||i>=S.pages.length)return;S.cur=i;S.sel=[];V.fit=true;film();sync();tplSoon();redraw();TH.get(pg())?.scrollIntoView({block:'nearest',inline:'nearest'})}
function movePage(a,to){if(to>a)to--;if(a===to||a<0)return;endEdit();const cur=pg(),p=S.pages[a];reseat(()=>{S.pages.splice(a,1);S.pages.splice(to,0,p)});S.cur=S.pages.indexOf(cur);if(a===S.cur||cur===p)S.cur=to;S.sel=[];V.fit=true;if(isS())S.pages.forEach(q=>DIRTY.add(q));all();commit()}

/* ---------- library ---------- */
const TB=new Map();
function tray(){const u=used(),all=[...P.values()].filter(p=>!p.gone),s=$('#sort').value,only=$('#unp').checked,n=all.filter(p=>!u.has(p.id)).length;
  all.sort(s==='name'?(a,b)=>a.name.localeCompare(b.name,undefined,{numeric:true}):s==='date'?(a,b)=>(a.date||0)-(b.date||0)||a.t-b.t:(a,b)=>a.t-b.t);
  $('#drop').hidden=all.length>0;$('#lib').hidden=!all.length;$('#cnt').textContent=n?`${n} of ${all.length} not placed`:`All ${all.length} placed`;$('#auto').disabled=!n;
  $('#thumbs').replaceChildren(...all.filter(p=>!only||!u.has(p.id)).map(p=>{let d=TB.get(p.id);
    if(!d||d.firstChild.firstChild.src!==p.url){const b=mk('button',{className:'pk',draggable:true,title:p.name},mk('img',{src:p.url,alt:p.name,loading:'lazy',draggable:false}));b.onclick=()=>addPh(p.id);b.ondragstart=e=>{e.dataTransfer.setData('folio/photo',p.id);e.dataTransfer.effectAllowed='copy'};
      const r=mk('button',{className:'rm',title:'Remove from library'});r.setAttribute('aria-label','Remove '+p.name);r.innerHTML=svg('x');r.onclick=()=>{P.get(p.id).gone=true;idb('photos','readwrite',s=>s.delete(p.id));tray();toast('Photo removed from the library')};
      const t=mk('span',{className:'tick'});t.innerHTML=svg('check');d=mk('div',{className:'th'},b,r,t);TB.set(p.id,d)}
    d.classList.toggle('used',u.has(p.id));return d}));
  saveStat()}
const newImg=(id,x,y,w,h)=>{const e=mkImg(id,x,y,w,h);pg().els.push(e);S.sel=[e];return e};
function addPh(id,at){if(narrow.matches)return;const s=one();let hit=at?hitTest(at):s?.t==='i'?s:null;if(!at&&!hit)hit=pg().els.find(e=>e.t==='i'&&!e.id);
  if(hit?.t==='i'){hit.id=id;hit.z=1;hit.px=hit.py=.5;S.sel=[hit]}
  else{const p=P.get(id),ia=p.w/p.h,H=pgH();let w=.6,h=w/ia;if(h>H*.8){h=H*.8;w=h*ia}newImg(id,at?at.x-w/2:(1-w)/2,at?at.y-h/2:(H-h)/2,w,h)}
  touch();tray();sync();commit()}

/* ---------- pointer ---------- */
/* page coordinates of the active page; r is one CSS pixel */
const pt=ev=>{const b=cv.getBoundingClientRect(),a=ev.clientX-b.left,c=ev.clientY-b.top;return{x:(a-V.x)/V.s-dxOf(S.cur),y:(c-V.y)/V.s,r:1/V.s,a,c}};
const loc=(e,q)=>{const t=-(e.rot||0)*RAD,dx=q.x-e.x-e.w/2,dy=q.y-e.y-e.h/2;return{x:dx*Math.cos(t)-dy*Math.sin(t),y:dx*Math.sin(t)+dy*Math.cos(t)}};
const inside=(e,q)=>{const l=loc(e,q);return Math.abs(l.x)<=e.w/2&&Math.abs(l.y)<=e.h/2};
const hitTest=q=>pg().els.findLast(e=>inside(e,q));
function handleAt(e,q){const l=loc(e,q);if(Math.hypot(l.x,l.y+e.h/2+ROT*q.r)<9*q.r)return'rot';const t=8*q.r;return handles(e).find(i=>Math.abs(l.x-(HP[i][0]-.5)*e.w)<t&&Math.abs(l.y-(HP[i][1]-.5)*e.h)<t)??-1}
/* page under the pointer becomes active; returns the point in its coordinates */
function activate(q){const g=groupOf(S.cur);if(g.length<2)return q;const k=Math.floor(q.x+dxOf(S.cur));if(k<0||k>=g.length)return q;
  const abs=q.x+dxOf(S.cur);let to=g[k];
  if(isS())for(const j of[...g].reverse()){const l={...q,x:abs-g.indexOf(j)};if(S.pages[j].els.some(e=>inside(e,l))){to=j;break}}
  if(to!==S.cur){S.cur=to;S.sel=[];film();tplSoon()}return{...q,x:abs-dxOf(to)}}
function snaps(skip){const H=pgH(),b=bleedU(),m=safeU(),X=[0,.5,1,m,1-m],Y=[0,H/2,H,m,H-m];if(b){if(!innerL(S.cur))X.push(-b);if(!innerR(S.cur))X.push(1+b);Y.push(-b,H+b)}
  if(isS()&&groupOf(S.cur).length>1){X.push(...(innerL(S.cur)?[-1,-1-b]:[2,2+b]))}
  if(S.grid){const st=(isC()?5:10)/pw();for(let a=st;a<1;a+=st)X.push(a);for(let a=st;a<H;a+=st)Y.push(a)}
  for(const e of pg().els)if(!skip.includes(e)){const a=aabb(e);X.push(a.x0,(a.x0+a.x1)/2,a.x1);Y.push(a.y0,(a.y0+a.y1)/2,a.y1)}return{X,Y}}
const near=(vals,lines,t)=>{let b=null;for(const v of vals)for(const l of lines){const d=l-v;if(Math.abs(d)<t&&(!b||Math.abs(d)<Math.abs(b.d)-1e-9))b={d,l}}return b};
let space=false;
cv.onpointerdown=ev=>{if(narrow.matches)return;endEdit();cv.focus({preventScroll:true});let q=pt(ev);
  if(space||ev.button===1){drag={m:'pan',a:q.a,c:q.c,x:V.x,y:V.y};cv.setPointerCapture(ev.pointerId);cv.style.cursor='grabbing';return}
  if(ev.button)return;cv.setPointerCapture(ev.pointerId);
  const s=one();let hi=s?handleAt(s,q):-1;
  if(hi===-1){q=activate(q);let e=hitTest(q);if(s&&S.tool==='c'&&S.sel[0]===s&&inside(s,q))e=s;
    if(!e){if(!ev.shiftKey)S.sel=[];drag={m:'q',q,keep:[...S.sel]};sync();redraw();return}
    if(ev.shiftKey)S.sel=S.sel.includes(e)?S.sel.filter(a=>a!==e):[...S.sel,e];else if(!S.sel.includes(e))S.sel=[e];
    if(!S.sel.length){sync();redraw();return}}
  const e=S.sel[0];drag={m:hi==='rot'?'rot':hi>=0?'r':S.tool==='c'&&one()?.t==='i'?'p':'m',hi,q,o:S.sel.map(a=>({...a})),sn:snaps(S.sel),u:union(S.sel.map(a=>aabb(a)))};
  sync();redraw()};
cv.onpointermove=ev=>{const q=pt(ev);if(!drag){hover(q);return}
  if(drag.m==='pan'){V.x=drag.x+q.a-drag.a;V.y=drag.y+q.c-drag.c;V.fit=false;redraw();return}
  if(drag.m==='q'){marq={x0:Math.min(q.x,drag.q.x),y0:Math.min(q.y,drag.q.y),x1:Math.max(q.x,drag.q.x),y1:Math.max(q.y,drag.q.y)};const hit=pg().els.filter(e=>{const a=aabb(e);return a.x0<marq.x1&&a.x1>marq.x0&&a.y0<marq.y1&&a.y1>marq.y0});S.sel=[...new Set([...drag.keep,...hit])];redraw();return}
  let dx=q.x-drag.q.x,dy=q.y-drag.q.y;if(!drag.on&&Math.hypot(dx,dy)<3*q.r)return;drag.on=true;const e=S.sel[0],o=drag.o[0],t=7*q.r;guides=[];
  if(drag.m==='m'){if(ev.shiftKey)Math.abs(dx)>Math.abs(dy)?dy=0:dx=0;const u=drag.u;
    if(!ev.altKey){const a=near([u.x0+dx,(u.x0+u.x1)/2+dx,u.x1+dx],drag.sn.X,t),b=near([u.y0+dy,(u.y0+u.y1)/2+dy,u.y1+dy],drag.sn.Y,t);if(a){dx+=a.d;guides.push({x:a.l})}if(b){dy+=b.d;guides.push({y:b.l})}}
    S.sel.forEach((a,i)=>{a.x=drag.o[i].x+dx;a.y=drag.o[i].y+dy})}
  else if(drag.m==='p'){const g=imgGeom(o);let t=-(o.rot||0)*RAD,a=dx*Math.cos(t)-dy*Math.sin(t),b=dx*Math.sin(t)+dy*Math.cos(t);if(o.fx)a=-a;if(o.fy)b=-b;t=-(o.st||0)*RAD;const X=a*Math.cos(t)-b*Math.sin(t),Y=a*Math.sin(t)+b*Math.cos(t);
    if(g.ox>1e-6)e.px=clamp(o.px-X/g.ox,0,1);if(g.oy>1e-6)e.py=clamp(o.py-Y/g.oy,0,1)}
  else if(drag.m==='rot'){let a=Math.atan2(q.y-o.y-o.h/2,q.x-o.x-o.w/2)/RAD+90;a=((a+540)%360)-180;if(ev.shiftKey)a=Math.round(a/15)*15;else if(!ev.altKey){const n=Math.round(a/45)*45;if(Math.abs(a-n)<2)a=n}e.rot=a===-180?180:Math.round(a*10)/10}
  else resize(e,o,dx,dy,ev,t);
  touch(true);syncNums()};
function resize(e,o,dx,dy,ev,t){const[a,b]=HP[drag.hi],r=(o.rot||0)*RAD,c=Math.cos(r),s=Math.sin(r);let lx=dx*c+dy*s,ly=-dx*s+dy*c;
  if(!o.rot&&!ev.altKey&&!ev.shiftKey){if(a!==.5){const n=near([(a?o.x+o.w:o.x)+lx],drag.sn.X,t);if(n){lx+=n.d;guides.push({x:n.l})}}if(b!==.5&&o.t==='i'){const n=near([(b?o.y+o.h:o.y)+ly],drag.sn.Y,t);if(n){ly+=n.d;guides.push({y:n.l})}}}
  let w=a===0?o.w-lx:a===1?o.w+lx:o.w,h=b===0?o.h-ly:b===1?o.h+ly:o.h;
  if(ev.shiftKey&&a!==.5&&b!==.5){const k=o.w/o.h;if(Math.abs(w-o.w)>=Math.abs(h-o.h)*k)h=w/k;else w=h*k}
  w=Math.max(w,.02);h=Math.max(h,.02);e.w=w;if(o.t==='t'){fitH(e);h=e.h}else e.h=h;
  /* keep the opposite side where it was, also when rotated */
  const mx=(a===0?-1:a===1?1:0)*(w-o.w)/2,my=(o.t==='t'?1:b===0?-1:b===1?1:0)*(h-o.h)/2;e.x=o.x+o.w/2+mx*c-my*s-w/2;e.y=o.y+o.h/2+mx*s+my*c-h/2}
function up(){if(!drag)return;const d=drag;drag=null;marq=null;guides=[];cv.style.cursor='';
  if(d.on&&d.m==='m'&&isS()){/* a box dropped mostly on the facing page now belongs to it */const g=groupOf(S.cur),me=S.cur,mid=union(S.sel.map(e=>aabb(e))),c=(mid.x0+mid.x1)/2,k=dxOf(me)+(c<0?-1:c>1?1:0);
    if(k!==dxOf(me)&&g[k]!=null){const sh=k-dxOf(me),to=S.pages[g[k]];S.pages[me].els=S.pages[me].els.filter(e=>!S.sel.includes(e));S.sel.forEach(e=>e.x-=sh);to.els.push(...S.sel);S.cur=g[k];film()}}
  if(d.on)touch();sync();redraw();if(d.on)commit()}
cv.onpointerup=cv.onpointercancel=up;
const CUR=['nwse','ns','nesw','ew'];
function hover(q){if(space){cv.style.cursor='grab';return}const s=one(),h=s?handleAt(s,q):-1;if(h==='rot'){cv.style.cursor='grab';return}if(h>=0){const a=Math.round(((h*45+(s.rot||0))%180+180)%180/45)%4;cv.style.cursor=CUR[a]+'-resize';return}
  const e=hitTest(q);cv.style.cursor=!e?'':S.tool==='c'&&e.t==='i'?'move':e.t==='t'?'text':'default'}
cv.ondblclick=ev=>{if(narrow.matches)return;const e=one(),q=pt(ev);if(!e||!inside(e,q))return;if(e.t==='t')startEdit(e);else if(e.id)tool(S.tool==='c'?'v':'c');else $('#file').click()};
cv.addEventListener('wheel',ev=>{ev.preventDefault();const q=pt(ev),e=one();
  if(ev.ctrlKey||ev.metaKey){zoomTo(V.s*Math.exp(-ev.deltaY*.0022*(ev.deltaMode?16:1)),q.a,q.c);return}
  if(S.tool==='c'&&e?.t==='i'&&inside(e,q)){e.z=clamp(e.z-ev.deltaY*.002,1,4);touch();sync();later();return}
  if(V.fit)return;V.x-=ev.shiftKey?ev.deltaY:ev.deltaX;V.y-=ev.shiftKey?0:ev.deltaY;redraw()},{passive:false});
for(const el of[stage,$('#left')]){el.ondragover=e=>{const y=[...e.dataTransfer.types];if(y.includes('Files')||y.includes('folio/photo')&&el===stage){e.preventDefault();$('#left').classList.toggle('drag',y.includes('Files'))}};el.ondragleave=()=>$('#left').classList.remove('drag');
  el.ondrop=async e=>{e.preventDefault();$('#left').classList.remove('drag');const id=e.dataTransfer.getData('folio/photo');if(id&&el===stage)addPh(id,activate(pt(e)));else if(e.dataTransfer.files.length)add(e.dataTransfer.files)}}

/* ---------- edit text in place ---------- */
const ed=$('#ed');
function startEdit(e){endEdit();edit={e,was:e.text};S.sel=[e];ed.value=e.text;ed.hidden=false;placeEd();redraw();ed.focus();if(DEMO.includes(e.text))ed.select()}
function placeEd(){const e=edit.e,s=V.s,f=e.size*s,st=ed.style;setF(MC,e,s);MC.textBaseline='alphabetic';const m=MC.measureText('H'),A=m.fontBoundingBoxAscent,D=m.fontBoundingBoxDescent,shift=baseOf(e)*s-((e.lh*f-A-D)/2+A);
  Object.assign(st,{left:V.x+(dxOf(S.cur)+e.x)*s+'px',top:V.y+e.y*s+'px',width:e.w*s+1+'px',height:e.h*s+'px',font:`${e.italic?'italic ':''}${e.bold?700:400} ${f}px/${e.lh} ${fam(e.font)},serif`,letterSpacing:e.ls*f+'px',color:e.color,textAlign:e.align,transform:`rotate(${e.rot||0}deg) translateY(${shift}px)`})}
function endEdit(){if(!edit)return;const{e,was}=edit;edit=null;ed.hidden=true;if(!e.text.trim()){pg().els=pg().els.filter(q=>q!==e);S.sel=[];touch();sync()}if(e.text!==was)commit();redraw()}
ed.oninput=()=>{const e=edit.e;e.text=ed.value;fitH(e);touch();$('#txt').value=e.text;syncNums();later()};
ed.onblur=endEdit;ed.onkeydown=ev=>{if(ev.key==='Escape'){ev.preventDefault();cv.focus();endEdit()}ev.stopPropagation()};
function addText(role='body',go=true){if(narrow.matches)return;endEdit();const e=mkTxt(styleTxt(role)),m=Math.max(safeU(),.06);e.x=m;e.w=1-2*m;fitH(e);e.y=Math.max(m,(pgH()-e.h)/2);pg().els.push(e);S.sel=[e];tool('v');touch();sync();commit();fl(e.font).then(()=>{fitH(e);redraw();if(go)startEdit(e)})}

/* ---------- panels ---------- */
/* something on the current page changed: redraw now, record history when it settles */
function touch(live){for(const e of S.sel)syncPano(e);mark(pg());redraw();if(!live){sideLater();tplSoon()}}
let sl=0;const sideLater=()=>{clearTimeout(sl);sl=setTimeout(()=>{layList();dpiBox()},80)};
const mmv=v=>String(Math.round(v*pw()*10)/10);
function syncNums(){const e=one();if(!e)return;for(const k of['x','y','w','h'])setv('#f_'+k,mmv(e[k]));setv('#f_r',e.rot||0);if(e.t==='i'){for(const[r,o,v,f]of[['#zoom','#o_z',e.z,e.z.toFixed(2)+'×'],['#ppx','#o_x',e.px,Math.round(e.px*100)+'%'],['#ppy','#o_y',e.py,Math.round(e.py*100)+'%'],['#stz','#o_s',e.st||0,(e.st||0).toFixed(1)+'°']]){$(r).value=v;$(o).textContent=f}dpiBox()}}
const setv=(s,v)=>{const i=$(s);if(i!==document.activeElement)i.value=v};
function dpiBox(){const e=one();if(e?.t!=='i')return;const p=P.get(e.id),d=$('#dpi');if(!p?.w){d.textContent=e.id?'Missing':'Empty';$('#pinf').textContent=e.id?'':'Click a photo in the library to place it here.';return}
  const n=Math.round(dpiOf(e)),r=p.w/(imgGeom(e).w*1080),lv=isC()?(r<.6?'err':r<.98?'warn':'ok'):n<150?'err':n<200?'warn':'ok';d.replaceChildren(mk('span',{className:'dot '+lv}),isC()?`${Math.round(r*100)}% of needed pixels`:`${n} DPI`);
  $('#pinf').textContent=[p.name,`${p.w} × ${p.h}`,p.cam].filter(Boolean).join(', ')}
function layList(){const l=$('#lay'),els=[...pg().els].reverse();$('#lays').hidden=!els.length;l.replaceChildren(...els.map(e=>{const b=mk('button',{},mk('span',{textContent:e.t==='t'?e.text.split('\n')[0]||'Text':P.get(e.id)?.name||'Empty photo box'}));b.insertAdjacentHTML('afterbegin',svg(e.t==='t'?'type':'image'));b.onclick=()=>{S.sel=[e];sync();redraw()};return mk('li',{},b)}))}
function sync(){const n=S.sel.length,e=one();$('#props').hidden=!n;$('#pgp').hidden=!!n;
  const gp=groupOf(S.cur).map(pname),nm=isC()?'Slide':'Page';$('#where').textContent=(/\d/.test(gp[0])?nm+(gp.length>1?'s ':' '):'')+(gp.length>1?gp[0]+' to '+gp.at(-1):gp[0])+(isC()?`, ${pl(S.pages.length,'slide')}`:'');
  if(!n){const p=pg();$('#bg').value=p.bg;layList();$('#prt').hidden=$('#spn').hidden=isC();$('#pano').hidden=!isC();setv('#s_b',S.set.bleed);setv('#s_m',S.set.margin);setv('#s_p',S.set.paper);setv('#s_c',S.set.board);setv('#s_f',S.set.fold);$('#s_bd').value=S.set.bind;spine();return}
  $('#nums').hidden=!e;$('#dist').hidden=n<3;$('#ptl').textContent=e?(e.t==='i'?'Photo box':'Text box'):n+' selected';$('#imgp').hidden=e?.t!=='i';$('#txtp').hidden=e?.t!=='t';if(!e)return;syncNums();
  if(e.t==='i'){for(const k of['fx','fy','bw'])press($('#'+k),e[k]);$('#split').hidden=!isC()||!!e.pano||!e.id;if(!$('#split').hidden){const a=arOf(e)*pgH();setv('#spn_n',clamp(Math.round(a),2,10))}}
  else{setv('#txt',e.text);fontList();$('#font').value=e.font;setv('#sz',ptOf(e));$('#col').value=e.color;setv('#lh',e.lh);setv('#ls',e.ls);press($('#bold'),e.bold);press($('#ital'),e.italic);$$('[data-a]').forEach(b=>press(b,b.dataset.a===e.align))}}
function spine(){const sh=Math.ceil(S.pages.length/2),w=sh*S.set.paper+2*S.set.board,[,W,H]=dim(),b=S.set.bleed,f=v=>String(Math.round(v*10)/10);$('#spine').replaceChildren(mk('b',{textContent:`${f(w)} mm spine`}),mk('br'),mk('small',{textContent:`${pl(S.pages.length,'page')} on ${pl(sh,'sheet')}. A flat cover is ${f(2*W+w+2*b)} × ${f(H+2*b)} mm with bleed, before any wrap your printer adds.`}))}
function fontList(){const f=$('#font'),k=[...CF.keys()].join('|');if(f.dataset.k===k&&f.options.length)return;f.dataset.k=k;const g=(l,a)=>a.length?mk('optgroup',{label:l},...a.map(n=>mk('option',{textContent:n,value:n}))):null;f.replaceChildren(...[g('Your fonts',[...CF.keys()]),g('Book fonts',Object.keys(FONTS)),g('System fonts, exported as images',SYS)].filter(Boolean));
  $('#cfonts').replaceChildren(...[...CF.keys()].map(n=>{const s=mk('p',{textContent:n});s.style.cssText=`font:20px/1.5 "cf ${n.replace(/["\\]/g,'')}"`;return s}))}
function tabs(side,t){$$(`[data-tabs=${side}] [role=tab]`).forEach(b=>{const on=b.dataset.tab===t;b.setAttribute('aria-selected',on);b.tabIndex=on?0:-1});$$(`#${side} .pane`).forEach(p=>p.hidden=p.dataset.pane!==t);if(t==='layouts')tplList()}
$$('[role=tablist]').forEach(l=>{l.onclick=e=>{const b=e.target.closest('[role=tab]');if(b)tabs(l.dataset.tabs,b.dataset.tab)};l.onkeydown=e=>{const d=e.key==='ArrowRight'?1:e.key==='ArrowLeft'?-1:0;if(!d)return;const b=[...l.children],n=b[(b.indexOf(document.activeElement)+d+b.length)%b.length];n.focus();n.click();e.stopPropagation()}});
/* layout browser: kind of layout, number of photos, mirrored */
const LT={kind:'page',n:'',f:false};let tl=0;
const tplSoon=()=>{clearTimeout(tl);tl=setTimeout(tplList,60)};
function tplList(){clearTimeout(tl);const box=$('#tpls');if($('[data-pane=layouts]').hidden)return;
  $$('[data-lk]').forEach(b=>press(b,b.dataset.lk===LT.kind));press($('#lflip'),LT.f);$('#ln').value=LT.n;$('#ln').disabled=LT.kind==='words';
  const two=LT.kind==='spread',words=t=>!!(t.t&&(!t.n||t.k==='tx3'||t.k==='s1t')),note=$('#lnote');
  let l=LT.kind==='mine'?MINE:TPL.filter(t=>LT.kind==='words'?words(t)&&(!t.sp||isS()):!!t.sp===two&&!(words(t)&&!t.n));
  if(isC())l=l.filter(t=>!t.sp);if(LT.n&&LT.kind!=='words')l=l.filter(t=>LT.n==='6'?t.n>5:t.n===+LT.n);
  /* closest number of photos first, then the least cropping */
  const on=t=>(layTarget(t)||[]).flatMap(p=>p.els.filter(e=>e.t==='i'&&P.get(e.id)?.w).map(e=>e.id)),fitc=t=>{const ids=on(t);return!ids.length?0:(t.n<ids.length?10:0)+Math.abs(t.n-ids.length)*3+(t.n?cropCost(t,ids.slice(0,t.n)):1)};
  l=l.map((t,i)=>({t,i,c:fitc(t)})).sort((a,b)=>a.c-b.c||a.i-b.i).map(o=>o.t);
  const ids=on(two?TPL.find(t=>t.sp):TPL[0]);
  note.textContent=two&&isC()?'A carousel has no facing pages.':two&&!isS()?'These cover two facing pages. Switch to Spreads to use them.':two&&groupOf(S.cur).length<2?(S.cur?'Adds a facing page to this one.':'The cover is a single page. Pick an inside page.'):LT.kind==='mine'&&!MINE.length?'Arrange a page the way you like it, then save it here. Photos that cross the fold save both pages.':ids.length?'Best fit for your photos first.':'Applies to the current page.';
  $('#goS').hidden=!(two&&!isS()&&!isC());
  const foc=document.activeElement?.closest?.('#tpls')&&document.activeElement.dataset.k;box.classList.toggle('two',two);
  box.replaceChildren(...l.map(t=>{const W=40*(t.sp?2:1),h=40*pgH(),q=mk('button',{className:'tpl'}),id=on(t),i=t.sp?1:0,esc=s=>s.replace(/[&<>"]/g,c=>'&#'+c.charCodeAt(0)+';');q.dataset.k=t.k;
    const bx=slots(t,i,LT.f).map(([x,y,w,v],k)=>{const x0=Math.max(0,x),y0=Math.max(0,y),x1=Math.min(t.sp?2:1,x+w),y1=Math.min(pgH(),y+v),a=`x="${x0*40}" y="${y0*40}" width="${(x1-x0)*40}" height="${(y1-y0)*40}"`,u=id[k]&&P.get(id[k]).url;return u?`<image ${a} href="${esc(u)}" preserveAspectRatio="xMidYMid slice"/>`:`<rect class="slf" ${a}/>`}).join('');
    const tb=texts(t).map(r=>{const[x,y,w]=textRect(t,r,LT.f),c=r[5]==='center',n=r[0]==='body'?4:1,hh=r[0]==='title'?3.4:r[0]==='sub'?2.2:1.2;return Array.from({length:n},(_,k)=>{const ww=w*40*(r[0]==='title'?.7:k===n-1&&n>1?.5:.85);return`<rect class="cpf" x="${x*40+(c?(w*40-ww)/2:0)}" y="${y*40+k*2.4}" width="${ww}" height="${hh}"/>`}).join('')}).join('');
    q.innerHTML=`<svg viewBox="-1 -1 ${W+2} ${h+2}" aria-hidden="true"><rect class="pgf" width="${W}" height="${h}"/>${bx}${tb}${t.sp?`<path class="fold" d="M40 0V${h}"/>`:''}</svg><span></span>`;q.lastChild.textContent=t.name;q.onclick=()=>applyTpl(t,LT.f);
    if(LT.kind!=='mine')return q;const d=mk('button',{className:'rm',title:'Delete this layout'});d.setAttribute('aria-label','Delete layout '+t.name);d.innerHTML=svg('x');d.onclick=()=>dropLayout(t.k);return mk('div',{className:'mine'},q,d)}));
  if(foc)box.querySelector(`[data-k="${foc}"]`)?.focus({preventScroll:true})}
$$('[data-lk]').forEach(b=>b.onclick=()=>{LT.kind=b.dataset.lk;tplList()});$('#lflip').onclick=()=>{LT.f=!LT.f;tplList()};$('#ln').onchange=e=>{LT.n=e.target.value;tplList()};$('#lsave').onclick=()=>saveLayout();$('#goS').onclick=()=>$('[data-mode=spreads]').click();
function packList(){$('#packs').replaceChildren(...Object.entries(PACKS).map(([k,p])=>{const b=mk('button',{className:'pack'},mk('span',{className:'sw',textContent:'Ag'}),mk('span',{className:'tx'},mk('b',{textContent:p.name}),mk('small',{textContent:p.d})));b.firstChild.style.cssText=`background:${p.bg};color:${p.ink};font-family:${fam(p.head)},serif`;press(b,S.set.style===k);b.onclick=()=>applyPack(k);return b}))}
function typeList(){const p=pack();$('#types').replaceChildren(mk('h3',{textContent:'Add text'}),...Object.entries(TYPES).map(([k,[n,pt]])=>{const s=styleTxt(k),a=mk('span',{textContent:n});a.style.cssText=`font:${s.italic?'italic ':''}${Math.min(24,pt+5)}px/1.2 ${fam(s.font)},serif`;const b=mk('button',{className:'typ'},a,mk('small',{textContent:pt+' pt'}));b.onclick=()=>addText(k);return b}));[p.head,p.body,p.cap].forEach(fl)}

/* ---------- press check panel ---------- */
let ISS=[],ck=0;const RANK={err:0,warn:1,info:2};
const checkLater=()=>{clearTimeout(ck);ck=setTimeout(check,120)};
function check(){ISS=preflight();badges();verdict($('#verdict'),true);const by=new Map();for(const q of ISS){if(!by.has(q.i))by.set(q.i,[]);by.get(q.i).push(q)}
  $('#iss').replaceChildren(...[...by].flatMap(([i,l])=>[mk('h3',{textContent:i<0?'Whole book':/\d/.test(pname(i))?(isC()?'Slide ':'Page ')+pname(i):pname(i)}),mk('ul',{},...l.sort((a,b)=>RANK[a.sev]-RANK[b.sev]).map(q=>{const b=mk('button',{className:'go'},mk('span',{className:'dot '+q.sev}),mk('span',{},mk('b',{textContent:q.t}),mk('small',{textContent:q.d})));b.onclick=()=>{if(q.i<0)return;go(q.i);if(q.e&&pg().els.includes(q.e))S.sel=[q.e];sync();redraw()};
    const li=mk('li',{},b);if(q.fix){const f=mk('button',{textContent:q.i<0?'Turn on':'Fix'});f.setAttribute('aria-label','Fix: '+q.t);f.onclick=()=>fixAll([q]);li.append(f)}return li}))]))}
function fixAll(l){l.forEach(q=>{q.fix();if(q.i>=0){if(q.e){const s=S.sel;syncPano(q.e);S.sel=s}mark(S.pages[q.i])}});all();commit();check()}
const tally=()=>{const e=ISS.filter(q=>q.sev==='err').length,w=ISS.filter(q=>q.sev==='warn').length;return{e,w,lv:e?'err':w?'warn':'ok'}};
const pl=(n,s)=>`${n} ${s}${n===1?'':'s'}`;
function verdict(box,btn){const{e,w,lv}=tally(),blank=S.pages.every(p=>!p.els.length),fx=ISS.filter(q=>q.fix&&q.i>=0);box.replaceChildren(mk('b',{},mk('span',{className:'dot '+(blank?'info':lv)}),blank?'Nothing to check yet':e?`${pl(e,'problem')} to fix`:w?`${pl(w,'thing')} to look at`:isC()?'Ready to post':'Ready to print'),
  mk('small',{textContent:blank?'Add photos and Folio checks them as you work.':lv==='ok'?(isC()?'Every photo is sharp enough and text is clear of the edge.':'Resolution, bleed, margins and empty boxes all pass.'):e&&w?`And ${pl(w,'thing')} to look at.`:e?'These will show in the result.':'Probably fine, but worth a look.'}));
  if(btn&&fx.length>1)box.append(mk('button',{textContent:`Fix ${fx.length} bleed and gutter issues`,onclick:()=>fixAll(fx)}));
  if(btn)$('#pcb').replaceChildren(mk('span',{className:'dot '+(blank?'info':lv)}),blank?'Press check':e+w?pl(e+w,'issue'):isC()?'Ready to post':'Ready to print')}
function badges(){const w=new Map();for(const q of ISS)if(q.sev!=='info'&&(w.get(q.i)!=='err'))w.set(q.i,q.sev);S.pages.forEach((p,i)=>{const b=TH.get(p);if(!b)return;b.querySelector('.dot')?.remove();const s=w.get(i);if(s){const d=mk('span',{className:'dot '+s,title:s==='err'?'Has problems':'Has warnings'});b.append(d);b.setAttribute('aria-label',(isC()?'Slide ':'Page ')+pname(i)+(s==='err'?', has problems':', has warnings'))}})}

/* everything changed */
function all(){for(const p of S.pages)if(!TH.has(p))DIRTY.add(p);S.pages.forEach(p=>DIRTY.add(p));S.cur=clamp(S.cur,0,S.pages.length-1);
  $('#name').value=S.name;$$('[data-mode]').forEach(b=>press(b,b.dataset.mode===S.mode));
  $('#size').firstChild.textContent=sizeName();$('#size').disabled=isC();$('#bookb').hidden=isC();
  $('#legend').innerHTML=S.guides?(isC()||!S.set.bleed?'':'<span><i style="border-color:#d8392b"></i>Bleed</span><span><i style="border-color:var(--mute)"></i>Trim</span>')+(isC()&&groupOf(S.cur).length>1?'<span><i style="border-color:#d8392b;border-top-style:dashed"></i>Slide seam</span>':'')+'<span><i style="border-color:#0a94b8;border-top-style:dashed"></i>Safe margin</span>':'';
  cv.setAttribute('aria-label','Page canvas. Select boxes here or from the On this page list.');
  press($('#gd'),S.guides);press($('#gr'),S.grid);tray();film();sync();tplList();packList();typeList();fontList();checkLater();redraw()}
function tool(t){S.tool=t;$$('[data-tool]').forEach(b=>press(b,b.dataset.tool===t));redraw()}

/* ---------- controls ---------- */
$$('[data-tool]').forEach(b=>b.onclick=()=>tool(b.dataset.tool));
$('#t_txt').onclick=()=>addText();$('#t_box').onclick=()=>addBox();
function addBox(){const h=Math.min(.4,pgH()*.6);newImg(null,.25,(pgH()-h)/2,.5,h);touch();sync();commit()}
$('#gd').onclick=()=>{S.guides=!S.guides;all()};$('#gr').onclick=()=>{S.grid=!S.grid;all()};
$('#zi').onclick=()=>zoomTo(V.s*1.25);$('#zo').onclick=()=>zoomTo(V.s/1.25);$('#zpc').onclick=()=>{V.fit=true;redraw()};
$$('[data-add]').forEach(b=>b.onclick=()=>$('#file').click());$('#file').onchange=e=>{add(e.target.files);e.target.value=''};
$('#sort').onchange=$('#unp').onchange=tray;$('#auto').onclick=()=>autofill(+$('#dens').value);
const num=(id,fn)=>$(id).oninput=ev=>{const e=one(),v=parseFloat(ev.target.value);if(!e||isNaN(v))return;fn(e,v);touch();syncNums();later()};
for(const k of['x','y','w','h'])num('#f_'+k,(e,v)=>{if(k==='w'||k==='h')v=Math.max(1,v);e[k]=v/pw();if(e.t==='t')fitH(e)});
num('#f_r',(e,v)=>e.rot=((v+540)%360+360)%360-180);
num('#zoom',(e,v)=>e.z=v);num('#ppx',(e,v)=>e.px=v);num('#ppy',(e,v)=>e.py=v);num('#stz',(e,v)=>e.st=Math.abs(v)<.25?0:v);
$('#zoom').onpointerdown=()=>tool('c');
for(const k of['fx','fy','bw'])$('#'+k).onclick=()=>{const e=one();e[k]=!e[k];touch();sync();commit()};
$$('[data-al]').forEach(b=>b.onclick=()=>{const a=b.dataset.al,m=S.sel.length>1,u=m?union(S.sel.map(e=>aabb(e))):{x0:0,y0:0,x1:1,y1:pgH()};for(const e of S.sel){const q=aabb(e);
  if(a==='l')e.x+=u.x0-q.x0;if(a==='r')e.x+=u.x1-q.x1;if(a==='c')e.x+=(u.x0+u.x1-q.x0-q.x1)/2;if(a==='t')e.y+=u.y0-q.y0;if(a==='b')e.y+=u.y1-q.y1;if(a==='m')e.y+=(u.y0+u.y1-q.y0-q.y1)/2}touch();syncNums();commit()});
$$('[data-ds]').forEach(b=>b.onclick=()=>{const X=b.dataset.ds==='x',A=X?'x0':'y0',B=X?'x1':'y1',l=S.sel.map(e=>({e,q:aabb(e)})).sort((m,n)=>m.q[A]-n.q[A]),sum=l.reduce((t,o)=>t+o.q[B]-o.q[A],0),u=union(l.map(o=>o.q)),gap=(u[B]-u[A]-sum)/(l.length-1);let p=u[A];for(const o of l){o.e[X?'x':'y']+=p-o.q[A];p+=o.q[B]-o.q[A]+gap}touch();commit()});
function layer(a){const p=pg(),s=S.sel;if(!s.length)return;endEdit();
  if(a==='del'){p.els=p.els.filter(e=>!s.includes(e));if(!p.els.some(e=>e.pano))delete p.pano;S.sel=[]}
  else if(a==='dup'){const c=s.map(e=>{const{pano,...r}=e;return{...r,x:e.x+.03,y:e.y+.03}});p.els.push(...c);S.sel=c}
  else if(a==='front'||a==='back'){const r=p.els.filter(e=>!s.includes(e)),k=p.els.filter(e=>s.includes(e));p.els=a==='front'?[...r,...k]:[...k,...r]}
  else{const L=p.els,u=a==='up',ix=s.map(e=>L.indexOf(e)).sort((m,n)=>u?n-m:m-n);for(const i of ix){const j=u?i+1:i-1;if(j<0||j>=L.length||s.includes(L[j]))continue;[L[i],L[j]]=[L[j],L[i]]}}
  mark(p);touch();tray();sync();commit()}
$$('[data-ly]').forEach(b=>b.onclick=()=>layer(b.dataset.ly));
$$('[data-r]').forEach(b=>b.onclick=()=>{const e=one();if(e?.t!=='i')return;const r=b.dataset.r==='o'?arOf(e):+b.dataset.r,c=e.y+e.h/2;e.h=e.w/r;if(e.h>pgH()){e.w*=pgH()/e.h;e.h=pgH()}e.y=c-e.h/2;touch();syncNums();commit()});
$('#fillp').onclick=()=>{const e=one(),b=bleedU(),l=innerL(S.cur)?0:b,r=innerR(S.cur)?0:b;Object.assign(e,{x:-l,y:-b,w:1+l+r,h:pgH()+2*b,rot:0});touch();syncNums();commit()};
$('#rstc').onclick=()=>{Object.assign(one(),{z:1,px:.5,py:.5,st:0,fx:false,fy:false});touch();sync();commit()};
$('#spn_n').innerHTML=[2,3,4,5,6,7,8,9,10].map(n=>`<option value="${n}">${n} slides</option>`).join('');
$('#dosplit').onclick=()=>splitPano(one(),+$('#spn_n').value);
const tx=(id,ev,fn,now)=>$(id)[ev]=v=>{const e=one();if(e?.t!=='t')return;if(fn(e,v.target)===false)return;fitH(e);touch();syncNums();if(now){sync();commit()}else later()};
tx('#txt','oninput',(e,t)=>{e.text=t.value});
tx('#font','onchange',(e,t)=>{e.font=t.value;fl(e.font).then(()=>{fitH(e);touch();syncNums();commit()})},true);
tx('#sz','oninput',(e,t)=>{const v=parseFloat(t.value);if(!(v>=1))return false;e.size=ptU(v)});
tx('#col','oninput',(e,t)=>{e.color=t.value});
tx('#bold','onclick',e=>{e.bold=!e.bold},true);tx('#ital','onclick',e=>{e.italic=!e.italic},true);
tx('#lh','oninput',(e,t)=>{const v=parseFloat(t.value);if(!(v>0))return false;e.lh=v});
tx('#ls','oninput',(e,t)=>{const v=parseFloat(t.value);if(isNaN(v))return false;e.ls=v});
$$('[data-a]').forEach(b=>b.onclick=()=>{one().align=b.dataset.a;touch();sync();commit()});
$('#bg').oninput=e=>{pg().bg=e.target.value;mark(pg());redraw();later()};
$('#bgall').onclick=()=>{for(const p of S.pages)p.bg=pg().bg;all();commit()};
for(const[id,k,hi]of[['#s_b','bleed',20],['#s_m','margin',40],['#s_p','paper',3],['#s_c','board',5],['#s_f','fold',20]])$(id).oninput=e=>{const v=parseFloat(e.target.value);if(!(v>=0))return;k==='bleed'?setBleed(clamp(v,0,hi)):S.set[k]=clamp(v,0,hi);if(k==='bleed')tplSoon();spine();redraw();later()};
$('#addp').onclick=()=>{reseat(()=>S.pages.splice(S.cur+1,0,np()));S.cur++;S.sel=[];V.fit=true;all();commit()};
$('#dupp').onclick=()=>{const c=structuredClone(pg());delete c.pano;c.els.forEach(e=>delete e.pano);reseat(()=>S.pages.splice(S.cur+1,0,c));S.cur++;S.sel=[];V.fit=true;all();commit()};
$('#delp').onclick=()=>{endEdit();if(S.pages.length>1){reseat(()=>S.pages.splice(S.cur,1));S.cur=Math.max(0,S.cur-1)}else S.pages[0]=np();S.sel=[];V.fit=true;all();commit();toast('Page deleted. Ctrl+Z brings it back.')};
$('#pl').onclick=()=>movePage(S.cur,S.cur-1);$('#pr').onclick=()=>movePage(S.cur,S.cur+2);
/* A new page shape: pages that still follow a layout are laid out again. Others stretch to match; photos are re-cropped, never distorted.
   more() runs at the same moment, for a mode change */
function setSize(k,more){const h=pgH(),tr=tracked();if(typeof k==='string')S.size=k;else{S.size='custom';S.set.cw=k.w;S.set.ch=k.h}more?.();const r=pgH()/h,done=relay(tr);
  for(const p of S.pages)for(const e of p.els){if(done.has(e))continue;if(e.t==='i'){e.y*=r;e.h*=r}else{const c=(e.y+e.h/2)*r;fitH(e);e.y=c-e.h/2}}}
/* photos that reached the old bleed edge follow it to the new one */
function setBleed(v){const tr=tracked(),o=bleedU(),h=pgH();S.set.bleed=v;const n=bleedU(),done=relay(tr);if(!o)return;
  S.pages.forEach((p,i)=>{for(const e of p.els){if(e.t!=='i'||e.rot||done.has(e))continue;const at=(a,b)=>Math.abs(a-b)<.1/pw();let x0=e.x,y0=e.y,x1=e.x+e.w,y1=e.y+e.h;const hi=innerR(i)?2:1,lo=innerL(i)?-1:0;
    if(at(x0,lo-o))x0=lo-n;if(at(x1,hi+o))x1=hi+n;if(at(y0,-o))y0=-n;if(at(y1,h+o))y1=h+n;Object.assign(e,{x:x0,y:y0,w:x1-x0,h:y1-y0})}})}

/* ---------- page size dialog ---------- */
const mmText=(w,h)=>{const f=v=>String(Math.round(v*10)/10);return`${f(w)} × ${f(h)} mm`};
const sizeName=()=>{const[l,w,h,g]=dim();return S.size==='custom'?mmText(w,h):g==='Blurb'?'Blurb '+l.toLowerCase():/^A\d/.test(l)?l+' '+g.toLowerCase():l};
function pickSize(k){endEdit();const b=S.set.bleed;setSize(k);const bl=SIZES[k]?.[3]==='Blurb'&&Math.abs(b-3.175)>.01;if(bl)setBleed(3.175);S.sel=[];V.fit=true;all();commit();$('#dsize').close();toast(bl?'Page size changed. Bleed is now 3.2 mm, the amount Blurb trims.':'Page size changed')}
function sizeList(){const by={};for(const[k,v]of Object.entries(SIZES))if(v[3])(by[v[3]]||=[]).push([k,v]);const big=420;
  $('#szs').replaceChildren(...Object.entries(by).map(([g,l])=>mk('section',{},mk('h3',{textContent:g==='Blurb'?'Blurb, exact trim sizes':g}),mk('div',{className:'szg'},...l.map(([k,[n,w,h]])=>{const b=mk('button',{type:'button',className:'sz'}),f=44/big;b.innerHTML=`<svg viewBox="0 0 46 46" aria-hidden="true"><rect x="1" y="${45-h*f}" width="${w*f}" height="${h*f}"/></svg><span><b></b><small></small></span>`;b.querySelector('b').textContent=n;b.querySelector('small').textContent=mmText(w,h);press(b,S.size===k);b.onclick=()=>S.size===k?$('#dsize').close():pickSize(k);return b})))))}
const UN={mm:1,cm:10,in:25.4};let un='mm';
const cuIn=()=>[$('#cu_w'),$('#cu_h')].map(i=>parseFloat(i.value)*UN[un]);
function cuCheck(){const[w,h]=cuIn(),ok=w>=MINP-.01&&w<=MAXP+.01&&h>=MINP-.01&&h<=MAXP+.01,f=v=>Math.round(v/UN[un]*100)/100;$('#cu_go').disabled=!ok;$('#cu_n').textContent=ok?(un==='mm'?'':mmText(w,h)+'. ')+'Check that your printer offers this size.':`Each side can be ${f(MINP)} to ${f(MAXP)} ${un}.`}
function cuShow(w,h){const f=v=>String(Math.round(v/UN[un]*100)/100);$('#cu_w').value=f(w);$('#cu_h').value=f(h);cuCheck()}
$('#size').onclick=()=>{sizeList();cuShow(dim()[1],dim()[2]);$('#dsize').showModal();$('#szs [aria-pressed=true]')?.scrollIntoView({block:'nearest'})};
$('#cu_w').oninput=$('#cu_h').oninput=cuCheck;$('#cu_u').onchange=e=>{const[w,h]=cuIn();un=e.target.value;cuShow(w||200,h||200)};$('#cu_s').onclick=()=>{const[w,h]=cuIn();cuShow(h||200,w||200)};
for(const i of['#cu_w','#cu_h'])$(i).onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();$('#cu_go').click()}};
$('#cu_go').onclick=()=>{const[w,h]=cuIn().map(v=>Math.round(v*100)/100);pickSize({w,h})};
$$('[data-mode]').forEach(b=>b.onclick=()=>{const m=b.dataset.mode;if(m===S.mode)return;endEdit();if(m==='carousel'){S.set.was=S.size;setSize('ig',()=>S.mode=m)}else if(isC())setSize(S.set.was==='custom'||SIZES[S.set.was]&&S.set.was!=='ig'?S.set.was:'sq',()=>S.mode=m);else reseat(()=>{S.mode=m});S.sel=[];V.fit=true;all();commit()});
$('#name').oninput=e=>{S.name=e.target.value.trim()||'Untitled book';later()};
$('#undo').onclick=()=>travel(-1);$('#redo').onclick=()=>travel(1);
$('#pcb').onclick=()=>tabs('right','check');
$('#theme').onclick=()=>{const r=document.documentElement,d=getComputedStyle(r).colorScheme==='dark';r.dataset.theme=d?'light':'dark';try{localStorage.folioTheme=r.dataset.theme}catch{}colors()};
matchMedia('(prefers-color-scheme:dark)').addEventListener('change',colors);narrow.addEventListener('change',()=>{V.fit=true;S.sel=[];all()});
$('#s_bd').onchange=e=>{S.set.bind=e.target.value;S.set.fold=BIND[S.set.bind][1];sync();commit();check()};
let clip=[];
addEventListener('keyup',e=>{if(e.key===' '){space=false;if(!drag)cv.style.cursor=''}});
addEventListener('keydown',ev=>{const c=ev.ctrlKey||ev.metaKey,k=ev.key.toLowerCase(),done=()=>ev.preventDefault();
  if(document.querySelector('dialog:modal')||narrow.matches)return;
  if(c&&k==='s'){done();saveFolder();return}if(c&&k==='e'){done();$('#exp').click();return}
  const a=document.activeElement;if(a.closest('#dhelp'))return;const typing=a.matches('textarea,select,input:not([type=range]):not([type=checkbox]):not([type=color])');
  if(c&&!typing||c&&a.type==='number'){if(k==='z'){done();travel(ev.shiftKey?1:-1);return}if(k==='y'){done();travel(1);return}}
  if(typing)return;
  if(c){if(k==='a'){done();S.sel=[...pg().els];sync();redraw()}else if(k==='d'){done();layer('dup')}else if(k==='c'&&S.sel.length&&!getSelection().toString()){clip=structuredClone(S.sel)}else if(k==='v'&&clip.length){done();const n=structuredClone(clip);n.forEach(e=>{delete e.pano;e.x+=.02;e.y+=.02});clip=structuredClone(n);pg().els.push(...n);S.sel=n;touch();tray();sync();commit()}
    else if(k==='0'){done();V.fit=true;redraw()}else if(k==='='||k==='+'){done();zoomTo(V.s*1.25)}else if(k==='-'){done();zoomTo(V.s/1.25)}else if(k==='['){done();layer('back')}else if(k===']'){done();layer('front')}return}
  if(ev.altKey)return;
  if(k===' '&&(a===cv||a===document.body)){done();if(!space){space=true;if(!drag)cv.style.cursor='grab'}return}
  if(k==='pageup'){done();go(Math.min(...groupOf(S.cur))-1);return}if(k==='pagedown'){done();go(Math.max(...groupOf(S.cur))+1);return}
  if(k==='?'){done();openHelp('keys');return}
  if(k==='v'||k==='c')tool(k);else if(k==='t'){done();addText()}else if(k==='b')addBox();else if(k==='p'&&!isC())openPreview();else if(k===';')$('#gd').click();else if(k==='g')$('#gr').click();
  else if(k==='escape'){if(S.tool==='c')tool('v');else S.sel=[];sync();redraw()}
  else if(S.sel.length){if(k==='delete'||k==='backspace'){done();layer('del')}else if(k==='[')layer('down');else if(k===']')layer('up');else if(k==='enter'&&a===cv&&one()?.t==='t'){done();startEdit(one())}
    else if(k.startsWith('arrow')&&a.type!=='range'&&!a.closest('[role=tablist]')){done();const d=(ev.shiftKey?5:.5)/pw();for(const e of S.sel){if(k==='arrowleft')e.x-=d;if(k==='arrowright')e.x+=d;if(k==='arrowup')e.y-=d;if(k==='arrowdown')e.y+=d}touch();syncNums();later()}}
});
/* ---------- book preview ----------
   Leaves, not pages: leaf k shows page 2k on its front and page 2k+1 on its back, which is how the Spreads view pairs them.
   pos = leaves already turned to the left. A turning leaf is a strip of paper bent along its width, seen from above. */
const bk=$('#bk'),BX=bk.getContext('2d'),B={on:false,pos:0,lf:-1,a:0,dir:1,tex:new Map(),w:0,h:0,s:1,raf:0,anim:null,drag:null,job:0,run:false};
const leaves=()=>Math.ceil(S.pages.length/2);
const still=matchMedia('(prefers-reduced-motion:reduce)');
const bkDraw=()=>{B.raf||=requestAnimationFrame(t=>{B.raf=0;step(t);paintBook()})};
const bname=i=>i===0?'Cover':i===S.pages.length-1&&i%2?'Back cover':'Page '+(i+1);
function bkLabel(){const n=S.pages.length,L=leaves(),a=2*B.pos-1,c=2*B.pos,l=a>=0&&a<n?a:-1,r=c<n&&B.pos<L?c:-1;
  const t=l>0&&r>0?`Pages ${l+1} and ${r+1}`:r>=0?bname(r):l>=0?bname(l):'Back cover';$('#bk_l').textContent=t;$('#bk_r').value=B.pos;$('#bk_p').disabled=!B.pos;$('#bk_n').disabled=B.pos>=L;
  bk.setAttribute('aria-label',`The bound book, open at: ${t}. Use the arrow keys to turn pages.`)}
function bkInfo(){const sh=leaves(),w=sh*S.set.paper+2*S.set.board,f=Math.round(S.set.fold*10)/10,odd=S.pages.length%2;
  $('#bk_t').textContent=[S.set.cover==='hard'?`Spine about ${Math.round(w*10)/10} mm.`:`About ${Math.round(sh*S.set.paper*10)/10} mm thick.`,f?`The fold hides about ${f} mm. Binding varies, so ask your printer.`:'Layflat pages meet with nothing hidden.',odd?'The back is blank because the page count is odd.':''].join(' ')}
function openPreview(){if(isC())return;endEdit();if(H.h)commit();B.tex.clear();B.pos=Math.min(leaves(),Math.ceil(S.cur/2));B.lf=-1;B.anim=B.drag=null;B.on=true;$('#bk_r').max=leaves();
  $('#bk_b').value=S.set.bind;$('#bk_c').value=S.set.cover;$('#bk_f').value=S.set.fin;$('#dbook').showModal();bk.focus({preventScroll:true});bkSize();bkLabel();bkInfo();bkDraw()}
function bkSize(){B.w=bk.clientWidth;B.h=bk.clientHeight;if(!B.w||!B.h)return;const r=Math.min(2,devicePixelRatio||1);bk.width=Math.round(B.w*r);bk.height=Math.round(B.h*r);
  /* room for the cover overhang and for the leaf, which looks larger as it rises */
  B.s=Math.max(40,Math.min((B.w-(B.w<700?24:120))/2.1,(B.h-20)/(pgH()*1.2+.03)));const W=Math.min(1800,Math.ceil(B.s*r));if(W>(B.W||0)*1.15||W<(B.W||0)*.6)B.tex.clear();B.W=W;bkDraw()}
new ResizeObserver(()=>{if(B.on)bkSize()}).observe(bk);
$('#dbook').onclose=()=>{B.on=false;B.tex.clear();B.W=0;B.anim=null;cancelAnimationFrame(B.raf);B.raf=0;$('#bookb').focus()};

/* page pictures: the print painter at screen size, nearest pages first, distant ones dropped */
function tex(i){if(i<0||i>=S.pages.length)return null;const c=B.tex.get(i);if(c)return c;return TH.get(S.pages[i])?.firstChild||null}
/* photos come from the editor's own cache, so pages already seen are sharp at once */
async function bkPage(i,W){const ls=layers(i),m=new Map(),own=[];await Promise.all(ls.flatMap(l=>l.p.els).filter(e=>e.t==='i'&&P.get(e.id)?.w).map(async e=>{const p=P.get(e.id),big=imgGeom(e).w*W*Math.max(1,p.h/p.w),lv=LV.find(v=>v>=big*.9)||LV[2];
    let b=BC.get(e.id+'|'+(e.bw?1:0)+'|'+lv)||await load(e.id,e.bw,lv);if(!b){b=await decode(p,lv);if(e.bw)b=grey(b);own.push(b)}m.set(e,b)}));
  const c=mk('canvas',{width:W,height:Math.round(pgH()*W)});paintSheet(c.getContext('2d'),ls,1,W,0,{bmp:e=>m.get(e)});own.forEach(b=>b.close());return c}
async function bkFill(){if(B.run)return;B.run=true;try{while(B.on){const c=2*(B.lf>=0?B.lf:B.pos),W=B.W,want=[c,c-1,c+1,c+2,c-2,c-3,c+3,c+4].filter(i=>i>=0&&i<S.pages.length);
    for(const k of B.tex.keys())if(Math.abs(k-c)>9)B.tex.delete(k);const i=want.find(k=>!B.tex.has(k));if(i==null)break;
    let t;try{t=await bkPage(i,W)}catch{t=mk('canvas',{width:8,height:8})}if(B.on&&W===B.W){B.tex.set(i,t);bkDraw()}}}finally{B.run=false}}

/* ---------- turning ---------- */
const ease=t=>t<.5?2*t*t:1-(2-2*t)**2/2;
function step(t){const q=B.anim;if(!q)return;q.t0??=t;const k=clamp((t-q.t0)/q.ms,0,1);B.a=q.from+(q.to-q.from)*(q.soft?1-(1-k)**3:ease(k));if(k<1){bkDraw();return}land()}
function land(){const q=B.anim;B.anim=null;if(B.lf<0)return;B.pos=(q?q.to:B.a)>1.6?B.lf+1:B.lf;B.lf=-1;bkLabel();bkFill()}
function turn(d){if(B.anim)land();if(B.drag)return;const lf=d>0?B.pos:B.pos-1;if(lf<0||lf>=leaves())return;if(still.matches){B.pos+=d;bkLabel();bkDraw();bkFill();return}
  B.lf=lf;B.dir=d;B.a=d>0?0:Math.PI;B.anim={from:B.a,to:d>0?Math.PI:0,ms:760};bkDraw();bkFill()}
function jump(p){if(B.anim)land();p=clamp(p,0,leaves());const d=p-B.pos;if(!d)return;if(Math.abs(d)===1){turn(d);return}
  /* a long jump turns one leaf, and the rest go with it */
  B.pos=d>0?p-1:p+1;turn(Math.sign(d))}
const bx=e=>{const r=bk.getBoundingClientRect();return(e.clientX-r.left-B.w/2-shift()*B.s)/B.s};
bk.onpointerdown=e=>{if(e.button)return;if(B.anim)land();const x=bx(e),d=x>0?1:-1,lf=d>0?B.pos:B.pos-1;if(Math.abs(x)>1.15)return;if(lf<0||lf>=leaves())return;bk.setPointerCapture(e.pointerId);B.drag={x0:e.clientX,d,lf,moved:false,v:0,x:e.clientX,t:e.timeStamp,c:B.w/2+shift()*B.s}};
bk.onpointermove=e=>{const q=B.drag;if(!q)return;if(!q.moved&&Math.abs(e.clientX-q.x0)<5)return;if(still.matches){q.moved=true;return}if(!q.moved){q.moved=true;B.lf=q.lf;B.dir=q.d}
  const dt=Math.max(1,e.timeStamp-q.t);q.v+=(1-Math.exp(-dt/50))*((e.clientX-q.x)/dt-q.v);q.x=e.clientX;q.t=e.timeStamp;
  /* the free edge follows the pointer */
  const r=bk.getBoundingClientRect(),x=(e.clientX-r.left-q.c)/B.s;B.a=Math.acos(clamp(x/1.02,-1,1));bkDraw()};
bk.onpointerup=bk.onpointercancel=e=>{const q=B.drag;if(!q)return;B.drag=null;if(!q.moved||still.matches){if(e.type==='pointerup'&&(!q.moved||Math.sign(q.x0-e.clientX)===q.d))turn(q.d);return}
  q.v*=Math.exp(-(e.timeStamp-q.t)/50);const over=Math.abs(q.v)>.35?q.v<0:B.a>Math.PI/2,to=over?Math.PI:0;B.anim={from:B.a,to,ms:160+420*Math.abs(to-B.a)/Math.PI,soft:true};bkDraw()};
$('#bk_n').onclick=()=>turn(1);$('#bk_p').onclick=()=>turn(-1);$('#bk_r').oninput=e=>jump(+e.target.value);
$('#bookb').onclick=openPreview;$('#bk_x').onclick=()=>$('#dbook').close();
$('#bk_e').onclick=()=>{const i=clamp(B.pos?2*B.pos-1:0,0,S.pages.length-1);$('#dbook').close();go(i);cv.focus({preventScroll:true})};
$('#dbook').addEventListener('keydown',e=>{if(e.target.matches('select,input'))return;const k=e.key,d={ArrowRight:1,ArrowDown:1,PageDown:1,ArrowLeft:-1,ArrowUp:-1,PageUp:-1}[k];if(d){e.preventDefault();turn(d)}else if(k==='Home'){e.preventDefault();jump(0)}else if(k==='End'){e.preventDefault();jump(leaves())}else if(k===' '&&e.target===bk){e.preventDefault();turn(1)}});
$('#bk_b').onchange=e=>{S.set.bind=e.target.value;S.set.fold=BIND[S.set.bind][1];bkSet()};$('#bk_c').onchange=e=>{S.set.cover=e.target.value;bkSet()};$('#bk_f').onchange=e=>{S.set.fin=e.target.value;bkSet()};
function bkSet(){commit();sync();bkInfo();bkDraw()}

/* ---------- painting ---------- */
/* a closed book sits in the middle; it slides as the cover opens */
function shift(){const L=leaves(),u=B.lf>=0?B.lf+B.a/Math.PI:B.pos;return L<2?u-.5:u<1?(u-1)/2:u>L-1?(u-L+1)/2:0}
const CAM=7,FOLD={glued:[20,.5],sewn:[15,.36],flat:[3.5,.16]};
function paintBook(){if(!B.on||!B.w)return;const x=BX,r=bk.width/B.w,s=B.s,h=pgH(),mm=s/pw(),L=leaves(),hard=S.set.cover==='hard',t=B.lf>=0,nl=t?B.lf:B.pos,nr=t?L-B.lf-1:L-B.pos,ov=hard?3/pw():0;
  x.setTransform(r,0,0,r,0,0);x.clearRect(0,0,B.w,B.h);x.translate(Math.round((B.w/2+shift()*s)*r)/r,Math.round(B.h/2*r)/r);x.imageSmoothingQuality='high';
  const cov=S.pages[0].bg,hid=S.set.fold/2/pw(),out=i=>i===0||i>=2*L-1;       /* outside of the cover */
  const thick=n=>n?Math.max(1.5,((n-1)*S.set.paper+(hard?S.set.board:S.set.paper))*mm):0;
  for(const[side,n]of[[-1,nl],[1,nr]]){if(!n)continue;const T=thick(n),o=T*.5,i=side<0?2*nl-1:2*(t?nl+1:nl),outer=out(i),w=outer?1:1-hid,board=hard&&(n===1||outer);
    x.save();x.scale(side,1);
    /* the lowest board or sheet, with the shadow on the table */
    x.save();x.shadowColor='rgba(8,10,16,.42)';x.shadowBlur=34*r;x.shadowOffsetY=14*r;x.fillStyle=hard?cov:'#e9e9e6';x.beginPath();x.rect(0,(-h/2-ov)*s+o,(1+ov)*s+o,(h+2*ov)*s);x.fill();x.restore();
    if(hard){x.fillStyle='rgba(0,0,0,.14)';x.fillRect(0,(-h/2-ov)*s+o,(1+ov)*s+o,(h+2*ov)*s)}
    if(T>1.5&&n>1){/* page edges, seen at a slant */const e=w*s,y=h/2*s,tb=hard?Math.min(o*.5,S.set.board*mm*.5):0,k=o-tb;
      const g=x.createLinearGradient(e,0,e+Math.max(1,k),0);g.addColorStop(0,'#fbfbf9');g.addColorStop(1,'#cfcfca');x.fillStyle=g;x.beginPath();x.moveTo(e,-y);x.lineTo(e+k,-y+k);x.lineTo(e+k,y+k);x.lineTo(e,y);x.fill();
      const v=x.createLinearGradient(0,y,0,y+Math.max(1,k));v.addColorStop(0,'#f1f1ee');v.addColorStop(1,'#bdbdb8');x.fillStyle=v;x.beginPath();x.moveTo(0,y);x.lineTo(e,y);x.lineTo(e+k,y+k);x.lineTo(0,y+k);x.fill();
      x.strokeStyle='rgba(60,62,70,.2)';x.lineWidth=.5;x.beginPath();const m=Math.min(n,Math.floor(k/1.6));for(let j=1;j<m;j++){const q=k*j/m;x.moveTo(e+q,-y+q);x.lineTo(e+q,y+q);x.lineTo(0,y+q)}x.stroke()}
    x.restore();
    flat(x,side,i,s,h,w,board?ov:0,outer)}
  if(t)leaf(x,s,h,ov,hard,hid,out);
  x.setTransform(1,0,0,1,0,0)}
/* a page at rest. hidden part of the paper is simply not drawn */
function flat(x,side,i,s,h,w,ov,outer){const c=tex(i),W=(w+(outer?ov:0))*s,top=(-h/2-(outer?ov:0))*s,H=(h+(outer?2*ov:0))*s,l=side<0?-W:0;
  if(ov){x.fillStyle=S.pages[0].bg;x.fillRect(side<0?-(1+ov)*s:0,(-h/2-ov)*s,(1+ov)*s,(h+2*ov)*s);x.fillStyle='rgba(0,0,0,.1)';x.fillRect(side<0?-(1+ov)*s:0,(-h/2-ov)*s,(1+ov)*s,(h+2*ov)*s)}
  x.fillStyle=S.pages[i]?.bg||S.pages[0].bg;x.fillRect(l,top,W,H);
  if(c){const u=c.width*(outer?1:w);x.drawImage(c,side<0?0:c.width-u,0,u,c.height,l,top,W,H)}
  x.save();x.beginPath();x.rect(l,top,W,H);x.clip();
  if(outer){if(S.set.cover==='hard'){/* hinge of a hard cover */const a=side*8/pw()*s,g=x.createLinearGradient(a-4,0,a+4,0);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(.45,'rgba(0,0,0,.3)');g.addColorStop(.75,'rgba(255,255,255,.16)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(a-4,top,8,H)}
    const g=x.createLinearGradient(0,0,side*10/pw()*s,0);g.addColorStop(0,'rgba(0,0,0,.3)');g.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=g;x.fillRect(l,top,W,H)}
  else{const[d,k]=FOLD[S.set.bind],e=side*d/pw()*s,g=x.createLinearGradient(0,0,e,0);g.addColorStop(0,`rgba(8,10,18,${k})`);g.addColorStop(.3,`rgba(8,10,18,${k*.42})`);g.addColorStop(1,'rgba(8,10,18,0)');x.fillStyle=g;x.fillRect(l,top,W,H);
    if(S.set.bind!=='flat'){const q=x.createLinearGradient(e*.8,0,e*2.6,0);q.addColorStop(0,'rgba(255,255,255,0)');q.addColorStop(.4,'rgba(255,255,255,.09)');q.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=q;x.fillRect(l,top,W,H)}}
  if(S.set.fin==='gloss'){const g=x.createLinearGradient(l,top,l+W,top+H);g.addColorStop(.12,'rgba(255,255,255,0)');g.addColorStop(.34,'rgba(255,255,255,.17)');g.addColorStop(.46,'rgba(255,255,255,.05)');g.addColorStop(.62,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(l,top,W,H)}
  x.restore()}
/* the turning leaf: angle changes along its width, so the paper bows and its free edge leads */
function leaf(x,s,h,ov,hard,hid,out){const k=B.lf,a=B.a,sin=Math.sin(a),L=leaves(),board=hard&&(k===0||k===L-1),bend=board?0:.95*B.dir,F=2*k,V=2*k+1,outF=out(F),outV=out(V),len=board?1+ov:1-(outF||outV?0:hid),n=clamp(Math.round(len*s/3),30,240),O=board?ov:0;
  const pts=[[0,0]],ang=[];for(let j=0;j<n;j++){const u=(j+.5)/n,f=clamp(a+bend*sin*(u-.5)*1.5,0,Math.PI);ang.push(f);const p=pts[j];pts.push([p[0]+Math.cos(f)*len/n,p[1]+Math.sin(f)*len/n])}
  const px=bk.width/B.w,pr=([X,z])=>{const f=CAM/(CAM-z);return[Math.round(X*f*s*px)/px,f]},q=pts.map(pr),end=q[n];
  /* shadow on the pages below */
  const sd=end[0]>=0?1:-1,reach=Math.min(1,Math.abs(pts[n][0])+.3*sin)*s*sd,al=.34*sin+.04;if(Math.abs(reach)>2&&(sd<0?k>0:k<L-1)){const g=x.createLinearGradient(0,0,reach,0);g.addColorStop(0,`rgba(6,8,16,${al})`);g.addColorStop(.72,`rgba(6,8,16,${al*.75})`);g.addColorStop(1,'rgba(6,8,16,0)');x.fillStyle=g;x.fillRect(Math.min(0,reach),-h/2*s,Math.abs(reach),h*s)}
  const tf=tex(F),tv=tex(V),gl=S.set.fin==='gloss',cov=S.pages[0].bg,ord=ang.map((_,j)=>j).sort((m,o)=>pts[m][1]-pts[o][1]);
  for(const j of ord){const A=q[j],C=q[j+1],front=C[0]>A[0],l=Math.min(A[0],C[0]),w=Math.abs(C[0]-A[0]);if(w<.01)continue;const f=(A[1]+C[1])/2,i=front?F:V,c=front?tf:tv,outer=front?outF:outV,e=w,x0=l;
    const full=(h+2*O)*s*f,y=-full/2;
    if(board&&!outer){x.fillStyle=cov;x.fillRect(x0,y,e,full)}
    /* inside a hard cover the page stops short of the board */
    const s0=j/n*len,s1=(j+1)/n*len,in_=!outer&&O,H=in_?h*s*f:full,Y=-H/2,wid=in_?1:len;
    if(!in_||s1<=1){x.fillStyle=S.pages[i]?.bg||cov;x.fillRect(x0,Y,e,H);
      if(c){const span=board||outer?1:len,off=1-span,u0=off+s0/wid*span,u1=off+Math.min(1,s1/wid)*span,a0=(front?u0:1-u1)*c.width,sw=Math.max(.5,(u1-u0)*c.width);x.drawImage(c,clamp(a0,0,c.width-.5),0,Math.min(sw,c.width-a0),c.height,x0,Y,e,H)}}
    const tilt=1-Math.abs(Math.cos(ang[j])),near=Math.max(0,1-s0*pw()/16)*.22;x.fillStyle=`rgba(8,10,18,${Math.min(.62,.5*tilt+near)})`;x.fillRect(x0,y,e,full);
    const sp=Math.max(0,Math.cos(ang[j]-(front?.62:2.35)))**(gl?60:10)*(gl?.42:.07)*Math.min(1,sin*3);if(sp>.01){x.fillStyle=`rgba(255,255,255,${sp})`;x.fillRect(x0,y,e,full)}}
  /* paper edge */
  x.strokeStyle=board?'rgba(0,0,0,.35)':'rgba(255,255,255,.75)';x.lineWidth=board?Math.max(1.2,S.set.board*s/pw()*.6):1;const yy=(h/2+O)*s*end[1];x.beginPath();x.moveTo(end[0],-yy);x.lineTo(end[0],yy);x.stroke()}
/* ---------- help ----------
   One full-page dialog holds the whole guide, so opening it never disturbs the book underneath.
   Each topic: [id, group, title, one-line summary, search words, where "Show me" points, body].
   In a body: [icon|Label] or [Label] is a control as it looks in the app, ~Ctrl Z~ a key, {topic|words} a link. */
const HG={start:'Get started',make:'Make the book',finish:'Check, print and save',ref:'Look it up'};
const KEYS=[
['Pages and files',[['Export','Ctrl E'],['Save to a folder','Ctrl S'],['Preview the book','P'],['Previous page, next page','Page Up, Page Down'],['Open help','F1'],['Open this list','?']]],
['Tools',[['Select','V'],['Crop','C'],['Add text','T'],['Add photo box','B'],['Guides','; '],['Grid','G']]],
['Editing',[['Undo','Ctrl Z'],['Redo','Ctrl Shift Z, Ctrl Y'],['Select everything on the page','Ctrl A'],['Copy, paste','Ctrl C, Ctrl V'],['Duplicate','Ctrl D'],['Delete','Delete'],['Move by 0.5 mm','Arrow keys'],['Move by 5 mm','Shift Arrow keys'],['Edit the selected text','Enter']]],
['Layers',[['Backward, forward','[, ]'],['To back, to front','Ctrl [, Ctrl ]']]],
['View',[['Zoom in, zoom out','Ctrl +, Ctrl −'],['Zoom at the pointer','Ctrl scroll'],['Fit the page','Ctrl 0'],['Move around the page','Space drag']]],
['While dragging',[['Add to the selection','Shift click'],['Move in a straight line','Shift'],['Keep proportions from a corner','Shift'],['Rotate in 15° steps','Shift'],['Turn snapping off','Alt']]],
['In the book preview',[['Turn the page','Arrow keys, Space'],['First page, last page','Home, End'],['Close','Esc']]]];
const keyTable=()=>KEYS.map(([g,l])=>`<h2>${g}</h2><table class="hk"><tbody>${l.map(([a,b])=>`<tr><th scope="row">${a}</th><td>${b.trim().split(', ').map(k=>`<kbd>${k}</kbd>`).join(' ')}</td></tr>`).join('')}</tbody></table>`).join('');

const FIG={
map:`<figure><svg viewBox="0 0 640 330" role="img" aria-label="The Folio window with five numbered areas"><g class="f1"><rect x="1" y="1" width="638" height="328" rx="10"/></g><g class="f2"><rect x="2" y="2" width="636" height="34" rx="9"/><rect x="2" y="38" width="124" height="222"/><rect x="514" y="38" width="124" height="222"/><rect x="2" y="262" width="636" height="66" rx="9"/></g><g class="f3"><rect x="206" y="62" width="112" height="150"/><rect x="322" y="62" width="112" height="150"/><rect x="250" y="226" width="140" height="20" rx="7"/></g><g class="f4"><rect x="206" y="62" width="112" height="150"/><rect x="334" y="78" width="88" height="56"/><rect x="334" y="140" width="41" height="56"/><rect x="381" y="140" width="41" height="56"/></g><g class="f3">${[150,200,250,300,350,400].map(x=>`<rect x="${x}" y="276" width="38" height="38"/>`).join('')}</g><g class="fn">${[[320,19,1],[64,149,2],[320,137,3],[576,149,4],[64,295,5]].map(([x,y,n])=>`<circle cx="${x}" cy="${y}" r="15"/><text x="${x}" y="${y+7}">${n}</text>`).join('')}</g></svg></figure>`,
trim:`<figure><svg viewBox="0 0 640 300" role="img" aria-label="A page with three lines: the bleed edge outside, the trim line where the paper is cut, and the safe margin inside"><g class="f4"><rect x="150" y="10" width="340" height="280"/></g><g class="fl"><rect class="b" x="150" y="10" width="340" height="280"/><rect class="t" x="172" y="32" width="296" height="236"/><rect class="s" x="216" y="76" width="208" height="148"/></g><g class="fn"><path d="M96 24H150M96 150H172M544 150H424"/><circle cx="82" cy="24" r="15"/><text x="82" y="31">1</text><circle cx="82" cy="150" r="15"/><text x="82" y="157">2</text><circle cx="558" cy="150" r="15"/><text x="558" y="157">3</text></g></svg></figure>`,
fold:`<figure><svg viewBox="0 0 640 220" role="img" aria-label="Two facing pages. A strip along the fold in the middle is hidden by the binding"><g class="f3"><rect x="60" y="10" width="260" height="200"/><rect x="320" y="10" width="260" height="200"/></g><g class="f4"><rect x="60" y="50" width="520" height="120"/></g><rect class="hid" x="307" y="10" width="26" height="200"/><path class="fo" d="M320 10V210"/></svg><figcaption>The shaded strip at the fold is what the binding hides.</figcaption></figure>`};

const HT=[
['start','start','Make your first book','From a folder of photos to a file for the printer.','begin new tutorial quick start how to use basics first steps','left:photos|#auto,#drop',`
<p>Work through these steps once and you will have used every main part of Folio. You can change anything later.</p>
<ol class="steps">
<li><b>Pick the page size.</b> Click the size button at the top, next to [Carousel], and choose the size your printer offers. If you have not chosen a printer yet, 20 × 20 cm is a good start.</li>
<li><b>Choose Spreads.</b> Click [Spreads] at the top. You then see two facing pages at a time, the way a book opens.</li>
<li><b>Add your photos.</b> On the [Photos] tab, click [Choose photos], or drag the files onto the window.</li>
<li><b>Let Folio lay them out.</b> Click [wand|Auto-fill]. It places the photos in the order they were taken.</li>
<li><b>Adjust what you want to change.</b> Pick a different arrangement on the [Layouts] tab, or double-click a photo to crop it.</li>
<li><b>Save it to your computer.</b> Open [File] and choose [save|Save to a folder]. Until you do this, the book exists only in this browser.</li>
<li><b>Turn the pages.</b> Click [book|Preview] to see the book bound.</li>
<li><b>Check and export.</b> Open [Press check] and fix what it lists. Then click [out|Export] and choose [Print PDF].</li>
</ol>
<p>Next, see {tour|what each part of the window does}, or go straight to {export|sending the book to a printer}.</p>`],

['tour','start','Find your way around','What each part of the window is for.','window interface screen workspace panels toolbar where','',`
${FIG.map}
<ol class="keyed">
<li><b>Top bar.</b> The [File] menu, the book title, the save status, the page size, undo and redo, the press check result, [book|Preview] and [out|Export].</li>
<li><b>Library.</b> Your photos, the layouts, text and book styles.</li>
<li><b>Page.</b> Where you arrange things. The tools sit along the bottom edge.</li>
<li><b>Inspector.</b> [Design] shows settings for whatever is selected, or for the page when nothing is. [Press check] lists print problems.</li>
<li><b>Page strip.</b> Every page in order. Click one to open it, or drag it to move it.</li>
</ol>
<h2>On a phone or in a narrow window</h2>
<p>Editing needs a window wider than 820 pixels. On a smaller screen you can look through the pages, preview the book and export it.</p>
<h2>Light and dark</h2>
<p>Folio follows your computer's setting. [moon|] in the top bar switches it. The pages themselves do not change.</p>`],

['photos','make','Add and sort photos','Bring photos in, find them, remove them.','import upload jpeg png webp heic raw library drag drop unplaced missing file','left:photos|#lib,#drop',`
<ol class="steps">
<li>Open the [Photos] tab.</li>
<li>Click [plus|Add photos], or drag files from a folder onto the window.</li>
<li>Drag a photo onto the page. Drop it on an existing photo or an empty box to fill that one.</li>
</ol>
<p>You can also click a photo in the library. It fills the selected photo or the first empty box. If there is neither, it is added to the page.</p>
<h2>Which files work</h2>
<p>JPEG, PNG and WebP are the safe choices. HEIC and RAW files are skipped: convert them to JPEG first.</p>
<h2>Find the ones you have not used</h2>
<p>Photos already in the book are dimmed and ticked. Turn on [Unplaced only] to hide them. The sort menu orders the library by date, by name, or in the order you added them.</p>
<h2>Remove a photo</h2>
<p>To take a photo off the page, select it and press ~Delete~. It goes back to the library. To remove it from the library too, point at it and click [x|]. Only photos that are not on a page can be removed.</p>
<h2>Where your photos go</h2>
<p>They stay on this device. Folio does not upload them.</p>`],

['autofill','make','Auto-fill pages','Lay out a whole shoot at once.','automatic auto layout generate arrange density airy dense balanced magic','left:photos|#auto,#drop',`
<ol class="steps">
<li>On the [Photos] tab, choose how full the pages should be: [Airy pages], [Balanced] or [Dense pages].</li>
<li>Click [wand|Auto-fill].</li>
</ol>
<p>Folio places only the photos that are not in the book yet. They go on new pages after the ones you have filled, so pages you arranged yourself stay as they are.</p>
<h2>How it decides</h2>
<ul>
<li>Photos go in the order they were taken. A long gap between shots starts a new group.</li>
<li>In a group of four or more, the largest file opens the group on its own. Landscape photos are preferred.</li>
<li>Layouts are chosen so that your photos lose as little as possible to cropping.</li>
<li>In [Spreads], some layouts run across both pages.</li>
</ul>
<h2>Try a different result</h2>
<p>Press ~Ctrl Z~, choose another density and run it again. To change one page, pick another {layouts|layout} for it.</p>`],

['layouts','make','Use layouts','54 arrangements for pages and spreads, plus your own.','template preset grid arrangement mirror save spread words mine','left:layouts|#tpls',`
<ol class="steps">
<li>Click the page you want to change.</li>
<li>Open the [Layouts] tab and click a layout. Your photos move into it.</li>
</ol>
<p>The layouts that suit the photos on the page come first. If a layout has fewer places than you have photos, the extra ones go back to the library.</p>
<h2>The four kinds</h2>
<dl><dt>Page</dt><dd>One page at a time.</dd><dt>Spread</dt><dd>Two facing pages together. These need [Spreads] at the top, and an inside page, because the cover stands alone.</dd><dt>Words</dt><dd>Chapter openers, quotes and text pages.</dd><dt>Mine</dt><dd>Layouts you have saved.</dd></dl>
<p>Narrow the list with the photo count menu. [fliph|Mirror] flips every layout left to right.</p>
<h2>Save your own layout</h2>
<ol class="steps">
<li>Arrange a page the way you want it.</li>
<li>Click [plus|Save this page as a layout].</li>
</ol>
<p>It appears under [Mine] for every book you make in this browser. If a photo crosses the fold, both pages are saved as one layout. Your own layouts are kept in the browser, not in the book folder.</p>`],

['arrange','make','Move, resize and line up','Place photos and text exactly.','align rotate snap size position distribute layer order front back guides grid overlap select canvas zoom','right:design|[data-pane=design]',`
<p>Click something to select it. ~Shift~ click adds more, and dragging across an empty part of the page selects everything it touches.</p>
<dl>
<dt>Move</dt><dd>Drag it. The arrow keys move it 0.5 mm, or 5 mm with ~Shift~.</dd>
<dt>Resize</dt><dd>Drag a handle. Hold ~Shift~ on a corner to keep the proportions.</dd>
<dt>Rotate</dt><dd>Drag the round handle above it. Hold ~Shift~ for 15° steps.</dd>
<dt>Exact numbers</dt><dd>Type X, Y, W, H and the angle on the [Design] tab. Sizes are in millimeters.</dd>
</dl>
<h2>Line things up</h2>
<p>Edges snap to the page, the guides and other items as you drag. Hold ~Alt~ to turn this off for a moment. The align buttons on the [Design] tab line up one item with the page, or several items with each other. With several selected, [Space across] and [Space down] even out the gaps.</p>
<h2>Change what is in front</h2>
<p>Use [Back], [Down], [Up] and [Front] on the [Design] tab. If something is hidden behind a photo, click an empty part of the page and choose it under [On this page].</p>
<h2>See more or less</h2>
<p>~Ctrl~ and scroll zooms. ~Ctrl 0~ fits the page again. Hold ~Space~ and drag to move around. [ruler|] shows the print guides and [grid|] shows a grid that items snap to.</p>`],

['crop','make','Crop and adjust photos','Zoom, straighten, flip, black and white.','crop zoom straighten rotate flip black white monochrome reframe ratio fill full bleed dpi photo edit','right:design|[data-pane=design]',`
<ol class="steps">
<li>Double-click the photo, or select it and press ~C~.</li>
<li>Drag to move the photo inside its frame.</li>
<li>Scroll to zoom in or out.</li>
<li>Double-click again when you are done.</li>
</ol>
<p>Cropping never changes your original file. [Reset crop] brings the whole photo back.</p>
<h2>Adjust</h2>
<p>With a photo selected, the [Design] tab has sliders for zoom and position, [Straighten] for a tilted horizon (up to 15° each way), two [Flip] buttons and [B/W].</p>
<h2>Change the frame</h2>
<p>Under [Frame], choose 1:1, 4:5, 3:2 or 16:9. [Photo] uses the photo's own shape, so nothing is cropped. [Fill page] stretches the frame over the whole page and into the bleed.</p>
<h2>Watch the sharpness</h2>
<p>The number beside [Photo] is the print resolution. It falls as you zoom in or make the photo bigger. 200 DPI or more is safe. See {check|press check messages}.</p>`],

['text','make','Add text and fonts','Titles, captions and your own typefaces.','type font caption title typography ttf otf load typeface words letter spacing','left:text|#types',`
<ol class="steps">
<li>Open the [Text] tab and click [Title], [Subtitle], [Body text] or [Caption].</li>
<li>Type your words.</li>
<li>Click outside the box when you are done, or press ~Esc~.</li>
</ol>
<p>Double-click text to edit it again. Font, size, color, alignment, line height and spacing are on the [Design] tab while the text is selected.</p>
<h2>Use your own font</h2>
<ol class="steps">
<li>On the [Text] tab, click [plus|Load a font].</li>
<li>Choose a .ttf or .otf file.</li>
</ol>
<p>The font is saved with the book and embedded in the Print PDF. Georgia and Helvetica are listed as system fonts. They cannot be embedded, so text set in them is exported as 600 DPI images.</p>`],

['style','make','Set the look of the whole book','Four styles, plus page colors.','theme style gallery blank sheet journal night background color paper','left:style|#packs',`
<p>Open the [Style] tab and click a style.</p>
<dl><dt>Gallery</dt><dd>White page, Playfair titles.</dd><dt>Blank Sheet</dt><dd>Black and white photos, wide margins, typewriter captions.</dd><dt>Journal</dt><dd>Warm paper color, Garamond throughout.</dd><dt>Night</dt><dd>Black page, quiet sans serif type.</dd></dl>
<p class="note">A style changes every page. It replaces your fonts, text colors, page colors, and the black and white setting of every photo. Choose it early. ~Ctrl Z~ undoes it.</p>
<p>A style does not move anything. Layouts you apply afterwards use its margins.</p>
<h2>Change one page color</h2>
<p>Click an empty part of the page. On the [Design] tab, set [Page color]. [Use on all] copies it to every page.</p>`],

['pages','make','Work with pages and spreads','Add, move and pair pages.','add page delete duplicate move reorder facing cover back spread pairs odd even order','|#strip',`
<p>The strip along the bottom shows every page.</p>
<dl><dt>Open a page</dt><dd>Click it, or press ~Page Up~ and ~Page Down~.</dd><dt>Move a page</dt><dd>Drag it along the strip, or use the arrow buttons at the left of the strip.</dd><dt>Add, copy, delete</dt><dd>Use [plus|], [copy|] and [trash|]. They act on the current page. ~Ctrl Z~ brings a deleted page back.</dd></dl>
<h2>Pages or Spreads</h2>
<p>[Pages] shows one page at a time. [Spreads] shows facing pages side by side, which you need for photos that run across the fold. You can switch at any time.</p>
<h2>How pages pair up</h2>
<p>The first page is the cover and stands alone. Then 2 and 3 face each other, then 4 and 5, and so on. With an even number of pages, the last one is the back and stands alone too. Adding or removing one page moves every page after it to the other side of the fold, so do it before you fine-tune spreads.</p>`],

['size','make','Choose a page size','Standard sizes, Blurb sizes or your own.','dimension format square portrait landscape a4 a5 inches custom blurb width height','|#size',`
<ol class="steps">
<li>Click the size button at the top, next to [Carousel].</li>
<li>Pick a size. They are grouped into square, portrait, landscape and Blurb.</li>
</ol>
<p>For anything else, type a width and height under [Your own size], in mm, cm or inches. Each side can be 50 to 600 mm.</p>
<p>Check that your printer offers the size before you start. If you change it later, pages that still follow a layout are laid out again. On other pages the photos are re-cropped to fit, never distorted, so look through the book afterwards.</p>
<p>Choosing a Blurb size also sets the bleed to the 3.2 mm that Blurb trims.</p>`],

['carousel','make','Make an Instagram carousel','Numbered slides and seamless panoramas.','instagram social slides swipe panorama split post 4:5 1080 1350','|[data-mode=carousel]',`
<ol class="steps">
<li>Click [Carousel] at the top. Pages become 4:5 slides.</li>
<li>Add photos and arrange them as you would in a book. [wand|Auto-fill] puts one photo on each slide.</li>
<li>Click [out|Export] and choose [Instagram carousel].</li>
</ol>
<p>You get a ZIP of numbered 1080 × 1350 JPGs. Unpack it before you post.</p>
<h2>Split a panorama across slides</h2>
<ol class="steps">
<li>Select the photo.</li>
<li>On the [Design] tab, under [Split across slides], choose 2 to 10 slides.</li>
<li>Click [Split panorama].</li>
</ol>
<p>To shift the photo afterwards, crop it on any of those slides. The others follow.</p>
<p>Instagram allows 20 slides in a carousel. Press check warns you if you have more.</p>`],

['preview','finish','Preview the printed book','Turn the pages before you pay for them.','simulator simulate 3d flip turn binding cover hardcover softcover paper gloss matte','|#bookb',`
<p>Click [book|Preview], or press ~P~.</p>
<ul><li>Drag a page to turn it, or use the arrow keys or the slider.</li><li>Choose the binding, cover and paper at the top to match what you plan to order.</li><li>[Edit these pages] closes the preview and opens the pages you were looking at.</li></ul>
<h2>What to look for</h2>
<p>Look at the fold. Faces, eyes and words near the middle can disappear into the binding. Then flip through quickly and see whether the rhythm holds: too many full pages in a row, or two spreads that look the same.</p>
<p>The preview shows how the book will open. It cannot show exact print colors, so ask your printer for a proof if color matters. The fold is an estimate too. See {print|bleed, margins and the fold}.</p>
<p>The preview is for books, so it is not available for carousels.</p>`],

['export','finish','Export for a printer','Check the book, then make the PDF.','pdf print printer send order crop marks proof download lab cover spine file','|#exp',`
<ol class="steps">
<li>Open [Press check] on the right. Fix the red items, and look at each orange one. {check|What the messages mean}.</li>
<li>Ask your printer for their page size, bleed and cover template. If their bleed differs from 3 mm, change it under [Print setup] on the [Design] tab.</li>
<li>Click [out|Export].</li>
<li>Choose [Print PDF].</li>
<li>Leave [Crop marks] on unless your printer says not to include them.</li>
<li>Click [Export PDF], then open the file and page through it once.</li>
</ol>
<h2>Which file to choose</h2>
<dl><dt>Print PDF</dt><dd>Photos at their original quality and sharp text. Send this one to the printer.</dd><dt>Quick PDF</dt><dd>Each page as one 200 DPI image. Use it to share a proof, or if a printer rejects the first.</dd><dt>Instagram carousel</dt><dd>Numbered JPGs in a ZIP.</dd></dl>
<h2>Single pages or spreads</h2>
<p>In [Spreads], the export window also offers [Facing pages as one sheet]. Leave it off unless your printer asks for spreads.</p>
<h2>The cover</h2>
<p>Folio does not make a wraparound cover file. Under [Binding and spine] on the [Design] tab it works out the spine width and the size of a flat cover from your page count and paper. Printers use different paper and wraps, so always follow their cover template.</p>`],

['save','finish','Save, back up and reopen','Keep the book safe outside the browser.','backup folder zip open restore lost close autosave storage another computer move share clear','|#fileb',`
<p class="note">A new book exists only in this browser. Clearing the browser's data deletes it. Save it to a folder as soon as it matters to you.</p>
<h2>Save to a folder</h2>
<ol class="steps">
<li>Open [File] and choose [save|Save to a folder], or press ~Ctrl S~.</li>
<li>Pick an empty folder and allow Folio to write to it.</li>
</ol>
<p>From then on every change is saved there as you work. The folder holds the layout, your photos and your fonts. This works in Chrome and Edge. In browsers that cannot write to folders, Folio downloads a ZIP instead.</p>
<h2>Make a backup</h2>
<p>Choose [File], then [out|Download book as ZIP]. One file holds the whole book. Do this before big changes, because undo only goes back 100 steps and starts fresh when you reopen Folio.</p>
<h2>Open a book</h2>
<p>Choose [folder|Open book folder] or [zip|Open book ZIP] from the [File] menu. Folio holds one book at a time, so opening another replaces the current one. If the current book is not in a folder yet, Folio asks first.</p>
<h2>Move to another computer</h2>
<p>Copy the book folder or the ZIP across and open it there.</p>
<h2>When it says Reconnect</h2>
<p>The browser may ask for permission to the folder again after a restart. Click the status beside the title and allow it.</p>`],

['print','ref','Bleed, margins and the fold','The three lines on every page, and why they matter.','bleed trim safe margin gutter fold binding glued sewn layflat white edge spine cut guides lines','right:design|#prt',`
<p>Printers print on larger sheets and cut them down. The cut can be slightly off, so a page needs some spare image outside the cut and some space inside it.</p>
${FIG.trim}
<ol class="keyed">
<li><b>Bleed edge</b>, red in Folio. Photos that touch the edge of the page should run out to here. 3 mm is usual.</li>
<li><b>Trim</b>, gray. Where the paper is cut.</li>
<li><b>Safe margin</b>, blue and dashed. Keep text inside it. Folio starts at 10 mm.</li>
</ol>
<p>Change the numbers under [Print setup] on the [Design] tab. [ruler|] shows or hides the lines. They never print.</p>
<h2>The fold</h2>
${FIG.fold}
<p>The binding hides a strip where the pages meet. Folio estimates how much, across both pages:</p>
<table><thead><tr><th scope="col">Binding</th><th scope="col">Hidden</th><th scope="col">What it means</th></tr></thead><tbody><tr><th scope="row">Glued spine</th><td>5 mm</td><td>Hides the most. Keep faces and words away from the fold.</td></tr><tr><th scope="row">Sewn</th><td>3 mm</td><td>Opens flatter.</td></tr><tr><th scope="row">Layflat</th><td>0 mm</td><td>Nothing hidden. Best for photos across two pages.</td></tr></tbody></table>
<p>Choose the binding under [Binding and spine] on the [Design] tab. If your printer gives you a figure, type it in [Hidden].</p>`],

['check','ref','Press check messages','What each message means and what to do.','dpi resolution blurry soft low quality warning error problem issue red orange preflight placeholder empty gutter','right:check|[data-pane=check]',`
<p>Folio checks the book as you work. Red items will show in print, and orange ones are worth a look. Click an item to go to it. Some have a [Fix] button.</p>
<h2>Photos</h2>
<table><thead><tr><th scope="col">Message</th><th scope="col">What to do</th></tr></thead><tbody>
<tr><th scope="row">Under 150 DPI <i class="dot err"></i></th><td>The photo will look soft. Make it smaller, zoom out, or use a larger file.</td></tr>
<tr><th scope="row">150 to 199 DPI <i class="dot warn"></i></th><td>Slightly low. Often fine, but 200 or more is safe.</td></tr>
<tr><th scope="row">Photo is enlarged <i class="dot warn"></i></th><td>Carousels only. The photo has fewer pixels than the slide needs. Below 60% it turns red.</td></tr>
<tr><th scope="row">Empty photo box <i class="dot err"></i></th><td>Add a photo or delete the box.</td></tr>
<tr><th scope="row">Photo file is missing <i class="dot err"></i></th><td>The book refers to a photo that was not in its folder. Put the file back and reopen the book, or place another photo.</td></tr>
<tr><th scope="row">Photo is off the page <i class="dot err"></i></th><td>It will not print. Move it back or delete it.</td></tr></tbody></table>
<h2>Edges and fold</h2>
<table><thead><tr><th scope="col">Message</th><th scope="col">What to do</th></tr></thead><tbody>
<tr><th scope="row">Bleed is off <i class="dot warn"></i></th><td>Click [Turn on] to set 3 mm.</td></tr>
<tr><th scope="row">Photo stops short of the bleed <i class="dot warn"></i></th><td>The cut could leave a white line. Click [Fix], or use [Fill page].</td></tr>
<tr><th scope="row">Photo runs past the trim <i class="dot warn"></i></th><td>Bleed is set to 0, so the part outside the page is cut off. Set a bleed, or move the photo in.</td></tr>
<tr><th scope="row">Photo slips over the gutter <i class="dot warn"></i></th><td>A thin strip lands on the facing page. Click [Fix].</td></tr>
<tr><th scope="row">Small photo crosses the fold <i class="dot warn"></i></th><td>The binding would hide a visible slice. Move it to one side, or make it much wider.</td></tr></tbody></table>
<h2>Text</h2>
<table><thead><tr><th scope="col">Message</th><th scope="col">What to do</th></tr></thead><tbody>
<tr><th scope="row">Text will be cut off <i class="dot err"></i></th><td>Words cross the trim. Move them in.</td></tr>
<tr><th scope="row">Text is off the page <i class="dot err"></i></th><td>It will not print. Move it back or delete it.</td></tr>
<tr><th scope="row">Text crosses the gutter, or falls into the fold <i class="dot warn"></i></th><td>Move it away from the middle.</td></tr>
<tr><th scope="row">Text inside the safe margin <i class="dot warn"></i></th><td>It is too close to the edge. Move it inside the blue line.</td></tr>
<tr><th scope="row">Placeholder text <i class="dot warn"></i></th><td>Words such as “Title” are still there. Replace or delete them.</td></tr></tbody></table>
<h2>Whole book</h2>
<table><thead><tr><th scope="col">Message</th><th scope="col">What to do</th></tr></thead><tbody>
<tr><th scope="row">Odd number of pages <i class="dot info"></i></th><td>Bound books usually need an even count. Add or remove a page.</td></tr>
<tr><th scope="row">Nothing on this page <i class="dot info"></i></th><td>Fine if you want it blank.</td></tr>
<tr><th scope="row">More than 20 slides <i class="dot warn"></i></th><td>Instagram allows 20 per carousel.</td></tr></tbody></table>`],

['keys','ref','Keyboard shortcuts','Every key Folio listens for.','shortcut hotkey keyboard mac command cmd','',`<p>On a Mac, use ~Cmd~ where this list says ~Ctrl~.</p>${keyTable()}`],

['limits','ref','File types and limits','The numbers in one place.','maximum specification format limit size supported browser','',`
<table><tbody>
<tr><th scope="row">Photos</th><td>JPEG, PNG and WebP. Not HEIC or RAW.</td></tr>
<tr><th scope="row">Fonts</th><td>.ttf and .otf</td></tr>
<tr><th scope="row">Page sizes</th><td>${Object.keys(SIZES).length-1} built in, or your own from ${MINP} to ${MAXP} mm a side</td></tr>
<tr><th scope="row">Layouts</th><td>${TPL.length} built in, plus the ones you save</td></tr>
<tr><th scope="row">Bleed</th><td>0 to 20 mm, 3 mm to start</td></tr>
<tr><th scope="row">Safe margin</th><td>0 to 40 mm, 10 mm to start. 5 mm for carousels.</td></tr>
<tr><th scope="row">Crop zoom</th><td>Up to 4 times</td></tr>
<tr><th scope="row">Undo</th><td>100 steps, until you close Folio</td></tr>
<tr><th scope="row">Carousel slides</th><td>4:5, exported at 1080 × 1350 pixels</td></tr>
<tr><th scope="row">Folio version</th><td>2.0.0</td></tr>
<tr><th scope="row">Saving to a folder</th><td>Chrome and Edge. Other browsers save a ZIP.</td></tr>
</tbody></table>
<h2>Working offline</h2>
<p>Folio works without an internet connection. If you use it from a website, you need a connection the first time you open it. Your photos are not sent anywhere.</p>`],

['fix','ref','Fix a problem','Start from what you see.','trouble troubleshooting error help not working broken faq question stuck','',`
<h2>My photos were skipped</h2><p>They are probably HEIC, RAW or damaged files. Convert them to JPEG and add them again. On an iPhone, Settings, Camera, Formats, Most Compatible makes new photos JPEG.</p>
<h2>A photo looks blurry or says low DPI</h2><p>It has too few pixels for its printed size. Make it smaller, zoom out, or use the original file. Copies sent through chat apps are often shrunk.</p>
<h2>My book is gone</h2><p>Folio keeps the book in the browser you made it in. Check that you are using the same browser, on the same computer and not in a private window. If you saved it to a folder or a ZIP, open it from the [File] menu. If the browser's data was cleared and there is no saved copy, the book cannot be recovered.</p>
<h2>It says the browser storage is full</h2><p>The photos that did not fit will be lost when you close Folio. Choose [save|Save to a folder] now to keep them.</p>
<h2>The folder stopped saving</h2><p>If the status beside the title says Reconnect, click it and allow access. If the folder was moved or renamed, open it again from [File], [folder|Open book folder].</p>
<h2>I cannot edit anything</h2><p>The window is too narrow. Folio shows a view-only layout at 820 pixels and below. Make the window wider, or use a computer.</p>
<h2>I cannot use a spread layout</h2><p>Click [Spreads] at the top and go to an inside page. The cover is a single page.</p>
<h2>Export fails, or the fonts look wrong</h2><p>Save your book, reload Folio and try again. If you use Folio from a website, check your internet connection first.</p>
<h2>The printer rejected my PDF</h2><p>First compare their page size and bleed with yours. If those match, export a [Quick PDF] and send that.</p>
<h2>Something moved and I want it back</h2><p>Press ~Ctrl Z~ until it is right.</p>
<h2>I still need help</h2><p>Folio has no support desk. This guide is everything there is. For questions about paper, binding, color or delivery, ask your printer.</p>`]];

const hEsc=s=>s.replace(/[&<>"]/g,c=>'&#'+c.charCodeAt(0)+';');
/* only text between tags is marked up, so SVG and attributes are left alone */
const hBody=s=>s.replace(/(<[^>]*>)|\[([a-z]*)\|([^\]]*)\]|\[([A-Z][^\]]*)\]|~([^~]+)~|\{(\w+)\|([^}]+)\}/g,(m,tag,ic,l,l2,k,id,w)=>tag?tag:l2?`<b class="ui">${l2}</b>`:k?`<kbd>${k}</kbd>`:id?`<a href="#help/${id}">${w}</a>`:`<b class="ui${l?'':' only'}">${svg(ic)}${l||`<span class="vh">${HI[ic]}</span>`}</b>`);
const HI={moon:'The theme button',x:'the remove button',ruler:'The guides button',grid:'the grid button',plus:'add',copy:'duplicate',trash:'delete'};
const hslug=t=>t.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
const HELP=HT.map(([id,g,t,d,kw,show,b])=>{const body=hBody(b).replace(/<h2>(.*?)<\/h2>/g,(m,x)=>`<h2 id="h-${id}-${hslug(x)}">${x}</h2>`).replace(/<table(?! class)/g,'<table class="ht"'),box=document.createElement('template');box.innerHTML=body;
  /* search works on sections: the text before the first heading, then one per heading */
  const secs=[{h:'',a:'',x:''}];for(const n of box.content.childNodes){if(n.nodeName==='H2')secs.push({h:n.textContent,a:n.id,x:''});else if(n.nodeName!=='FIGURE'){const c=n.cloneNode(true);c.querySelectorAll?.('li,dt,dd,p,td,th').forEach(e=>e.append(' '));secs.at(-1).x+=' '+c.textContent}}
  for(const s of secs)s.x=s.x.replace(/\s+/g,' ').trim();return{id,g,t,d,kw,show,body,secs}});
const hTopic=id=>HELP.find(t=>t.id===id);
const hd=$('#dhelp'),hm=$('#hmain'),hq=$('#hq');

/* words people type for things Folio calls something else */
const HSYN={autofill:'auto',autolayout:'auto',picture:'photo',image:'photo',pic:'photo',template:'layout',gutter:'fold',spine:'binding',color:'color',colour:'color',monochrome:'black',grayscale:'black',blurry:'dpi',blur:'dpi',pixelated:'dpi',resolution:'dpi',backup:'save',hotkey:'shortcut',typeface:'font',simulator:'preview',insta:'instagram',delete:'delete',remove:'delete'};
const HSTOP=new Set('a an and are can change do does for how i in is it me my of on or the this to what when where why with'.split(' '));
function hSearch(q){const ws=(q.toLowerCase().match(/[\p{L}\p{N}]+/gu)||[]),w=ws.filter(x=>!HSTOP.has(x)),terms=(w.length?w:ws).map(x=>{const one=x.length>3?x.replace(/s$/,''):x;return[...new Set([one,HSYN[one]].filter(Boolean))]});if(!terms.length)return{terms:[],hits:[]};
  /* a whole word counts for more than the start of a longer one */
  const W='[\\p{L}\\p{N}]',at=(s,t)=>{const r=e=>new RegExp('(?<!'+W+')'+hStem(t)+e,'iu').test(s);return r('s?(?!'+W+')')?1.5:r('')?1:0},hits=[];
  for(const t of HELP)for(const s of t.secs){let sc=0,ok=true;for(const alts of terms){let b=0;alts.forEach((a,k)=>{const f=k?.6:1;b=Math.max(b,9*f*at(s.h,a),(s.h?3:10)*f*at(t.t,a),(s.h?1:8)*f*at(t.kw,a),(s.h?2.5:2)*f*at(s.x,a))});if(!b){ok=false;break}sc+=b}
    if(ok)hits.push({t,s,sc})}
  hits.sort((a,b)=>b.sc-a.sc);const n={};return{terms:terms.flat(),hits:hits.filter(h=>(n[h.t.id]=(n[h.t.id]||0)+1)<3).slice(0,12)}}
/* “fold” should not find “folder” */
const hStem=t=>t==='fold'?'fold(?!er)':t;
const hRe=terms=>new RegExp('(?<![\\p{L}\\p{N}])('+terms.slice().sort((a,b)=>b.length-a.length).map(hStem).join('|')+')[\\p{L}\\p{N}]*','giu');
/* plain text in, marked HTML out */
const hMark=(s,terms)=>{let o='',i=0;for(const m of s.matchAll(hRe(terms))){o+=hEsc(s.slice(i,m.index))+'<mark>'+hEsc(m[0])+'</mark>';i=m.index+m[0].length}return o+hEsc(s.slice(i))};
function hSnip(s,terms){const m=hRe(terms).exec(s);let a=m?Math.max(0,m.index-60):0;if(a)a=s.indexOf(' ',a)+1;let b=Math.min(s.length,a+150);if(b<s.length)b=s.lastIndexOf(' ',b);return(a?'… ':'')+s.slice(a,b)+(b<s.length?' …':'')}

const hLink=t=>`<li><a href="#help/${t.id}"><b>${t.t}</b><span>${t.d}</span></a></li>`;
const HTRY=['bleed','blurry photo','save a backup','spread layout','HEIC','cover'];
const hTry=()=>`<p class="try"><span>Try</span>${HTRY.map(q=>`<button type="button" data-q="${q}">${q}</button>`).join('')}</p>`;
let hcur=null,hback=null;
/* two forms: a panel docked beside the book (stays open while you work) or the full page */
let hmode='side',hside=false,hst=[];try{if(localStorage.folioHelp==='full')hmode='full'}catch{}
const HIC={start:'book',tour:'cursor',photos:'image',autofill:'wand',layouts:'grid',arrange:'al',crop:'crop',text:'type',style:'moon',pages:'copy',size:'swap',carousel:'right',preview:'book',export:'out',save:'save',print:'ruler',check:'check',keys:'type',limits:'file',fix:'help'};
/* topics that fit what is selected and open right now, with the reason */
function hNow(){const l=[],add=(id,why)=>{if(!l.some(q=>q[0]===id))l.push([id,why])},tab=n=>$(`[data-tabs=${n}] [aria-selected=true]`)?.dataset.tab,s=one(),{e,w}=tally();
  if(!live().length){add('start','No photos yet');add('photos','No photos yet');add('size','Best chosen first');return l}
  if(S.sel.length>1)add('arrange',S.sel.length+' items selected');else if(s)add(s.t==='i'?'crop':'text',s.t==='i'?(s.id?'A photo is selected':'A photo box is selected'):'Text is selected');
  if(tab('right')==='check'||e)add('check',e+w?pl(e+w,'issue')+' in press check':'Press check is open');
  const t=tab('left');if(t==='layouts')add('layouts','Layouts is open');else if(t==='text')add('text','Text is open');else if(t==='style')add('style','Style is open');else if(live().some(p=>!used().has(p.id)))add('autofill','Some photos are not placed');
  if(!DIR)add('save','This book is only in the browser');if(isC())add('carousel','You are making a carousel');if(s)add('arrange','Something is selected');if(!isC())add('preview','See it bound');add('export','When the book is ready');return l.slice(0,3)}
let hnk='';
function hNowList(){const l=hNow(),k=JSON.stringify(l),u=$('#hnow');if(!u||k===hnk&&u.children.length)return;hnk=k;const had=u.contains(document.activeElement);u.innerHTML=l.map(([id,why])=>`<li><a href="#help/${id}"><i>${svg(HIC[id])}</i><span><b>${hTopic(id).t}</b><small>${why}</small></span></a></li>`).join('');if(had)u.querySelector('a')?.focus()}
function hSideHome(){hm.innerHTML=`<div class="hsh"><h1 tabindex="-1" class="vh">Folio Help</h1><section class="now"><h2>For what you are doing now</h2><ul id="hnow"></ul></section>${Object.entries(HG).map(([g,n])=>`<section><h2>${n}</h2><ul>${HELP.filter(t=>t.g===g).map(t=>`<li><a href="#help/${t.id}">${svg(HIC[t.id])}${t.t}</a></li>`).join('')}</ul></section>`).join('')}</div>`;hnk='';hNowList()}
let hnt=0;for(const ev of['pointerup','keyup','change'])addEventListener(ev,()=>{if(!hside||!hd.open||!$('#hnow'))return;clearTimeout(hnt);hnt=setTimeout(hNowList,160)});
function hHome(){if(hside)return hSideHome();hm.innerHTML=`<div class="hhome"><h1 tabindex="-1">Folio Help</h1><p class="lead">Search above, or pick what you want to do.</p>${hTry()}<a class="first" href="#help/start"><span><b>New to Folio?</b> Make your first book in eight steps.</span>${svg('right')}</a><div class="hgroups">${Object.entries(HG).map(([g,n])=>`<section><h2>${n}</h2><ul>${HELP.filter(t=>t.g===g).map(hLink).join('')}</ul></section>`).join('')}</div></div>`}
function hArticle(t,terms){const i=HELP.indexOf(t),nx=HELP[i+1],toc=t.secs.length>5&&t.id!=='keys';
  hm.innerHTML=`<article><a class="up" href="#help">${svg('left')}All topics</a><h1 tabindex="-1">${t.t}</h1><p class="lead">${t.d}</p>${t.show?`<button type="button" class="show" data-show="${hEsc(t.show)}">${svg('cursor')}Show me where</button>`:''}${toc?`<ul class="toc">${t.secs.slice(1).map(s=>`<li><a href="#help/${t.id}/${s.a.slice(3+t.id.length)}">${s.h}</a></li>`).join('')}</ul>`:''}${t.body}${nx?`<a class="next" href="#help/${nx.id}"><span>Next</span><b>${nx.t}</b></a>`:''}</article>`;
  if(terms?.length){const re=hRe(terms),w=document.createTreeWalker(hm.querySelector('article'),NodeFilter.SHOW_TEXT),l=[];while(w.nextNode())if(!w.currentNode.parentElement.closest('svg,h1,.up,.next,.toc,.show,kbd,.vh'))l.push(w.currentNode);
    for(const n of l){re.lastIndex=0;if(!re.test(n.data))continue;const f=document.createElement('template');f.innerHTML=hMark(n.data,terms);n.replaceWith(f.content)}}}
function hResults(){const q=hq.value.trim(),{terms,hits}=hSearch(q);$('#hnav').hidden=true;$('#hbk').hidden=false;hm.scrollTop=0;
  hm.innerHTML=`<div class="hres"><h1 tabindex="-1">${hits.length?`Results for “${hEsc(q)}”`:`Nothing found for “${hEsc(q)}”`}</h1>${hits.length?`<ul>${hits.map(h=>`<li><a href="#help/${h.t.id}${h.s.a?'/'+h.s.a.slice(3+h.t.id.length):''}" data-hit><b>${hMark(h.s.h||h.t.t,terms)}</b><small>${h.s.h?h.t.t:HG[h.t.g]}</small><span>${hMark(hSnip(h.s.x||h.t.d,terms),terms)}</span></a></li>`).join('')}</ul>`:`<p class="lead">Use one or two plain words, such as “margin” or “font”. You can also start from {}</p>`.replace('{}','<a href="#help">all topics</a> or <a href="#help/fix">Fix a problem</a>.')+hTry()}</div>`;
  $('#hlive').textContent=hits.length?pl(hits.length,'result'):'No results'}
/* where: '', 'topic' or 'topic/section' */
function hShow(where,terms,focus=true){const[id,a]=where.split('/'),t=hTopic(id);hcur=where;
  $('#hbk').hidden=!hst.length&&!t;$('#hnav').hidden=!t;$$('#hnav a').forEach(l=>l.getAttribute('href')==='#help/'+id?l.setAttribute('aria-current','page'):l.removeAttribute('aria-current'));
  t?hArticle(t,terms):hHome();hm.scrollTop=0;const s=t&&a&&document.getElementById('h-'+id+'-'+a);if(s){s.tabIndex=-1;s.scrollIntoView({block:'start'});s.classList.add('at')}
  $('#hnav [aria-current]')?.scrollIntoView({block:'nearest'});if(focus)(s||hm.querySelector('h1')).focus({preventScroll:true})}

/* the address shows the topic, so Back works and a topic can be bookmarked */
const hHash=()=>{const m=/^#help(?:\/([\w-]+(?:\/[\w-]+)?))?$/.exec(location.hash);return m?m[1]||'':null};
let hdepth=0;
function hPush(w){if(FRAMED)return;try{history.pushState({help:++hdepth},'','#help'+(w?'/'+w:''))}catch{}}
/* a window that blocks the app (export, preview) needs the panel on top of it, so there it opens as a drawer */
const hOver=()=>$$('dialog[open]').some(d=>d!==hd&&d.matches(':modal'));
const hWide=matchMedia('(min-width:1280px)'),hRoot=document.documentElement;
function hForm(side){const modal=!side||hOver();if(hd.open)hd.close();hside=side;hd.classList.toggle('side',side);modal?hd.showModal():hd.show();hRoot.classList.toggle('hdock',side&&!modal);
  const x=$('#hxp'),t=side?'Open as a full page':'Dock beside your book';x.title=t;x.setAttribute('aria-label',t);x.innerHTML=svg(side?'full':'dock')+(side?'':'Dock to the side');x.hidden=narrow.matches;$('#helpb').setAttribute('aria-expanded','true')}
function openHelp(w='',o={}){const was=hd.open,side=o.full?false:was?hside:hmode==='side'&&!narrow.matches;
  if(!was){if(edit)endEdit();hback=document.activeElement;hdepth=0;hst=[]}
  if(!was||side!==hside||hOver()&&!hd.matches(':modal'))hForm(side);
  if(hq.value&&!o.terms||!was){hq.value='';$('#hqx').hidden=true}
  if(side){if(was&&w!==hcur&&hcur!=null){if(w)hst.push(hcur);else hst=[]}}else if(!o.silent&&(!was||w!==hcur))hPush(w);
  hShow(w,o.terms);if(!was&&!w&&matchMedia('(hover:hover)').matches)hq.focus()}
addEventListener('popstate',e=>{const w=hHash();hdepth=e.state?.help||0;if(w==null){hdepth=0;if(hd.open&&!hside)hd.close()}else{const d=hdepth;hq.value='';$('#hqx').hidden=true;openHelp(w,{silent:true,full:true});hdepth=d}});
function hStrip(){if(hHash()!=null)try{if(hdepth>0)history.go(-hdepth);else history.replaceState(null,'',location.pathname+location.search)}catch{}hdepth=0}
hd.addEventListener('close',()=>{/* changing form closes and reopens it */if(hd.open)return;hm.replaceChildren();hcur=null;hRoot.classList.remove('hdock');$('#helpb').setAttribute('aria-expanded','false');hStrip();
  if(hback?.isConnected&&hback.offsetParent)hback.focus({preventScroll:true});else if($('#helpb').offsetParent)$('#helpb').focus({preventScroll:true})});

$('#hnav').innerHTML=Object.entries(HG).map(([g,n])=>`<h2>${n}</h2><ul>${HELP.filter(t=>t.g===g).map(t=>`<li><a href="#help/${t.id}">${t.t}</a></li>`).join('')}</ul>`).join('');
hd.addEventListener('click',e=>{const a=e.target.closest('a[href^="#help"]'),q=e.target.closest('[data-q]'),s=e.target.closest('[data-show]');
  if(a){e.preventDefault();const terms=a.matches('[data-hit]')?hSearch(hq.value).terms:null;hq.value='';$('#hqx').hidden=true;const w=a.getAttribute('href').slice(6);if(w===hcur)hShow(w,terms);else openHelp(w,{terms})}
  else if(q){hq.value=q.dataset.q;hq.oninput();hq.focus()}else if(s)showMe(s.dataset.show)});
hq.oninput=()=>{const v=hq.value.trim();$('#hqx').hidden=!hq.value;v?hResults():(hShow(hcur||'',null,false),$('#hlive').textContent='')};
$('#hqx').onclick=()=>{hq.value='';hq.oninput();hq.focus()};
hq.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();hm.querySelector('[data-hit]')?.click()}else if(e.key==='ArrowDown'&&hq.value){e.preventDefault();hm.querySelector('[data-hit]')?.focus()}else if(e.key==='Escape'&&hq.value){e.preventDefault();e.stopPropagation();$('#hqx').click()}};
hm.addEventListener('keydown',e=>{if(!e.target.matches('[data-hit]')||!/^Arrow(Up|Down)$/.test(e.key))return;e.preventDefault();const l=[...hm.querySelectorAll('[data-hit]')],i=l.indexOf(e.target)+(e.key==='ArrowDown'?1:-1);i<0?hq.focus():l[i]?.focus()});
/* one Esc that clears the search must not also close the page */
hd.addEventListener('cancel',e=>{if(e.target===hd&&hq.value&&document.activeElement===hq){e.preventDefault();$('#hqx').click()}});
hd.addEventListener('keydown',e=>{if(e.key==='/'&&!e.target.matches('input')){e.preventDefault();hq.focus()}});
$('#hx').onclick=()=>hd.close();
/* a docked panel gets no Esc from the browser */
hd.addEventListener('keydown',e=>{if(e.key==='Escape'&&!e.defaultPrevented&&!hd.matches(':modal')){e.preventDefault();e.stopPropagation();hd.close()}});
$('#hbk').onclick=()=>{if(hq.value){hq.value='';hq.oninput();hm.querySelector('h1')?.focus({preventScroll:true});return}hShow(hst.pop()||'')};
function hSwitch(side){const q=hq.value,top=hm.scrollTop/Math.max(1,hm.scrollHeight);hForm(side);if(side)hStrip();else{hst=[];hPush(hcur)}if(q)hResults();else{hShow(hcur||'',null,false);hm.scrollTop=top*hm.scrollHeight}$('#hxp').focus()}
$('#hxp').onclick=()=>{hmode=hside?'full':'side';try{localStorage.folioHelp=hmode}catch{}hSwitch(hmode==='side')};
narrow.addEventListener('change',()=>{if(!hd.open)return;if(narrow.matches&&hside)hSwitch(false);else $('#hxp').hidden=narrow.matches});

/* close the guide and point at the control it talks about */
let spt=0;function showMe(where){const[tab,sel]=where.split('|');for(const d of['#dbook','#dexp'])if($(d).open&&!busy)$(d).close();
  /* the panel stays unless it would cover the control */
  if(hside&&(hWide.matches||!/^right:|#exp|#bookb/.test(where))){if(hd.matches(':modal'))hForm(true)}else{hback=null;hd.close()}if(tab){if(tab.startsWith('right:design')){S.sel=S.sel.slice(0,1);sync()}tabs(...tab.split(':'))}
  const el=sel.split(',').map(s=>$(s)).find(e=>e?.offsetParent);if(!el)return;$('.spot')?.classList.remove('spot');el.classList.add('spot');el.scrollIntoView({block:'nearest'});(el.matches('button')?el:el.querySelector('button,input,select'))?.focus({preventScroll:true});clearTimeout(spt);spt=setTimeout(()=>el.classList.remove('spot'),2600)}

/* the whole guide on paper, or as a PDF from the print window */
$('#hpr').onclick=()=>{const b=mk('div',{id:'hprint'});b.innerHTML=`<h1>Folio User Guide</h1><ol class="ptoc">${HELP.map(t=>`<li>${t.t}</li>`).join('')}</ol>`+HELP.map(t=>`<section><h1>${t.t}</h1><p class="lead">${t.d}</p>${t.body.replace(/ id="[^"]*"/g,'').replace(/<a [^>]*>(.*?)<\/a>/g,'$1')}</section>`).join('');
  document.body.append(b);const r=document.documentElement,title=document.title;r.classList.add('guide');document.title='Folio User Guide';const end=()=>{b.remove();r.classList.remove('guide');document.title=title};addEventListener('afterprint',end,{once:true});try{print()}catch{end()}};
if(FRAMED)$('#hpr').hidden=true;

$('#helpb').setAttribute('aria-expanded','false');$('#helpb').onclick=()=>hd.open&&hside?hd.close():openHelp();
$$('[data-help]').forEach(b=>b.onclick=()=>openHelp(b.dataset.help));
addEventListener('keydown',e=>{if(e.key==='F1'){e.preventDefault();if(hd.open){if(hside)hd.close()}else if(!$('#dask').open)openHelp()}});
if(hHash()!=null)openHelp(hHash(),{silent:true,full:true});

/* ---------- print PDF: original JPEG bytes, real text, trim and bleed boxes ---------- */
/* font bytes for an element, or null when there is no file for that exact style */
async function fontBytes(e){const c=CF.get(e.font);if(c)return e.bold||e.italic?null:c;const u=FONTS[e.font]?.[(e.bold?1:0)+(e.italic?2:0)];if(!u)return null;
  return fontFile(u).catch(()=>null)}
const need=(g,n)=>{if(!window[g])throw Error(`${n} did not load. Reload the page and try again`);return window[g]};
/* EXIF orientation: stored pixel position to upright position */
const OR=[null,(u,v)=>[u,v],(u,v)=>[1-u,v],(u,v)=>[1-u,1-v],(u,v)=>[u,1-v],(u,v)=>[v,u],(u,v)=>[1-v,u],(u,v)=>[1-v,1-u],(u,v)=>[v,1-u]];
function bookSheets(sheets){const out=[];for(let i=0;i<S.pages.length;i++){if(sheets&&isS()){const g=groupOf(i);if(g.length>1){out.push({n:2,ls:g.map((j,k)=>({p:S.pages[j],dx:k})),name:`${g[0]+1}-${g[1]+1}`});i++;continue}}out.push({n:1,ls:layers(i),name:String(i+1)})}return out}
async function buildPdf({raster,marks,sheets},on){
  const L=need('PDFLib','The PDF library'),K=72/25.4,U=pw()*K,H=pgH(),b=bleedU(),doc=await L.PDFDocument.create(),note={text:new Set(),photos:0};
  if(window.fontkit)doc.registerFontkit(fontkit);doc.setTitle(S.name);doc.setCreator('Folio');doc.setProducer('Folio (pdf-lib)');
  const N=L.PDFName.of.bind(L.PDFName),cm=(...m)=>L.concatTransformationMatrix(...m),q=L.pushGraphicsState,Q=L.popGraphicsState,rot=a=>{const t=a*RAD;return cm(Math.cos(t),Math.sin(t),-Math.sin(t),Math.cos(t),0,0)};
  const imgs=new Map(),fonts=new Map(),cf=(f,...a)=>f(...a.map(v=>+v.toFixed(5)));
  const blobJpg=async(c,qy)=>doc.embedJpg(await(await new Promise(r=>c.toBlob(r,'image/jpeg',qy))).arrayBuffer());
  async function image(e){const p=P.get(e.id),g=imgGeom(e);
    if(p.blob.type==='image/jpeg'&&!e.bw){const k=e.id;if(!imgs.has(k)){const u=new Uint8Array(await p.blob.arrayBuffer()),j=jpegInfo(u),im=await doc.embedJpg(u);await im.embed();
        /* keep the photo's own color profile */
        if(j?.icc&&[1,3,4].includes(j.comps))doc.context.lookup(im.ref).dict.set(N('ColorSpace'),doc.context.obj([N('ICCBased'),doc.context.register(doc.context.flateStream(j.icc,{N:j.comps}))]));
        imgs.set(k,{im,o:j?.o||1})}return imgs.get(k)}
    /* PNG, WebP and black and white photos are re-encoded at up to 300 DPI */
    const W=Math.min(p.w,Math.ceil(g.w*pw()/25.4*300)),k=e.id+'|'+e.bw+'|'+W;if(!imgs.has(k)){let m=await decode(p,Math.ceil(W*Math.max(1,p.h/p.w)));if(e.bw)m=grey(m);const c=document.createElement('canvas');c.width=m.width;c.height=m.height;const x=c.getContext('2d');x.drawImage(m,0,0);m.close();
      const s=document.createElement('canvas');s.width=s.height=48;const y=s.getContext('2d');y.drawImage(c,0,0,48,48);const d=y.getImageData(0,0,48,48).data;let alpha=false;if(p.blob.type!=='image/jpeg')for(let i=3;i<d.length;i+=4)if(d[i]<250){alpha=true;break}
      imgs.set(k,{im:alpha?await doc.embedPng(await(await new Promise(r=>c.toBlob(r,'image/png'))).arrayBuffer()):await blobJpg(c,.95),o:1});c.width=0}
    return imgs.get(k)}
  async function font(e){const k=[e.font,e.bold,e.italic,e.ls!==0].join();if(!fonts.has(k))fonts.set(k,(async()=>{try{if(!window.fontkit)return null;const y=await fontBytes(e);if(!y)return null;/* whole font on purpose: the subsetter drops glyphs from some fonts */const f=await doc.embedFont(y,{subset:false,features:e.ls?{liga:false,clig:false}:undefined}),m=f.embedder,pr=Object.getPrototypeOf(m.font.getGlyph(0));
    /* fontkit reads past the end of the file when the last glyph is blank */
    if(pr._getCBox&&!pr.safe){const o=pr._getCBox;pr.safe=true;pr._getCBox=function(...a){try{return o.apply(this,a)}catch{return{minX:0,minY:0,maxX:0,maxY:0,width:0,height:0}}}}
    /* widths and copy-paste text for exactly the glyphs on the page, ligatures included */
    f.used=new Map();m.glyphCache={access:()=>[...f.used.values()].sort((a,b)=>a.id-b.id)};f.cff=!!m.font.directory.tables['CFF '];if(f.cff)m.isCFF=()=>true;return f}catch{return null}})());return fonts.get(k)}
  async function text(page,e,ops){const f=await font(e),lines=linesOf(e),fk=f?.embedder?.font,feat=e.ls?{liga:false,clig:false}:undefined;let runs=null;
    try{if(f&&lines.every(l=>[...l].every(c=>fk.hasGlyphForCodePoint(c.codePointAt(0)))))runs=lines.map(l=>{const r=fk.layout(l,feat);r.positions.length&&r.glyphs.forEach(g=>g.advanceWidth);return r})}catch{}
    if(!runs){/* no font file: a 600 DPI image of the words */note.text.add(e.font);const W=pw()/25.4*600,m=e.size*.4,c=document.createElement('canvas');c.width=Math.ceil((e.w+2*m)*W);c.height=Math.ceil((e.h+2*m)*W);const x=c.getContext('2d');paintEl(x,{...e,x:m,y:m,rot:0},W,{bmp:()=>null});
      const im=await doc.embedPng(await(await new Promise(r=>c.toBlob(r,'image/png'))).arrayBuffer()),w=(e.w+2*m)*U,h=(e.h+2*m)*U;ops.push(q(),cf(cm,w,0,0,-h,-w/2,h/2),L.drawObject(page.node.newXObject('Im',im.ref)),Q());return}
    const name=page.node.newFontDictionary('F',f.ref),pt=e.size*U,base=baseOf(e),n=parseInt(e.color.slice(1),16);
    ops.push(L.setFillingRgbColor((n>>16)/255,(n>>8&255)/255,(n&255)/255));
    lines.forEach((l,i)=>{if(!l)return;setF(MC,e,1000);const w=MC.measureText(l).width/1000*U,run=runs[i],up=fk.unitsPerEm;
      /* kerning goes between glyphs; spacing absorbs any rest so every line is as wide as on screen */
      const lw=run.positions.reduce((a,c)=>a+c.xAdvance,0)/up*pt,tc=(w-lw)/run.glyphs.length,arr=L.PDFArray.withContext(doc.context);let cur='';
      run.glyphs.forEach((g,j)=>{f.used.set(g.id,g);cur+=g.id.toString(16).padStart(4,'0').toUpperCase();const k=(g.advanceWidth-run.positions[j].xAdvance)*1000/up;if(Math.abs(k)>.5&&j<run.glyphs.length-1){arr.push(L.PDFHexString.of(cur));arr.push(L.PDFNumber.of(Math.round(k*10)/10));cur=''}});if(cur)arr.push(L.PDFHexString.of(cur));
      const x=e.align==='left'?-e.w*U/2:e.align==='center'?-w/2:e.w*U/2-w,y=-e.h*U/2+(i*e.size*e.lh+base)*U;
      ops.push(q(),cf(cm,1,0,0,-1,x,y),L.beginText(),L.setFontAndSize(name,+pt.toFixed(4)),L.setCharacterSpacing(+tc.toFixed(4)),L.PDFOperator.of('TJ',[arr]),L.endText(),Q())})}
  const list=bookSheets(sheets);
  for(let i=0;i<list.length;i++){const{n,ls}=list[i];on(i/list.length,`Page ${list[i].name} of ${S.pages.length}`);
    const off=(b*U)+(marks?8*K:0),tw=n*U,th=H*U,pgw=tw+2*off,pgh=th+2*off,page=doc.addPage([pgw,pgh]),ops=[];
    page.setTrimBox(off,off,tw,th);page.setBleedBox(off-b*U,off-b*U,tw+2*b*U,th+2*b*U);
    ops.push(q(),cm(1,0,0,-1,off,off+th),cf(L.rectangle,-b*U,-b*U,(n+2*b)*U,(H+2*b)*U),L.clip(),L.endPath());
    if(raster){const c=await renderSheet(ls,n,pw()/25.4*200,b),im=await blobJpg(c,.92);c.width=0;ops.push(q(),cf(cm,(n+2*b)*U,0,0,-(H+2*b)*U,-b*U,(H+b)*U),L.drawObject(page.node.newXObject('Im',im.ref)),Q())}
    else{for(const l of ls){const v=parseInt(l.p.bg.slice(1),16);ops.push(L.setFillingRgbColor((v>>16)/255,(v>>8&255)/255,(v&255)/255),cf(L.rectangle,...bgRect(ls,l,b,H).map(a=>a*U)),L.fill())}
      for(const l of ls)for(const e of l.p.els){const a=aabb(e);if(a.x1+l.dx<-b||a.x0+l.dx>n+b||a.y1<-b||a.y0>H+b)continue;
        if(e.t==='i'&&!P.get(e.id)?.w)continue;ops.push(q(),cf(cm,1,0,0,1,(l.dx+e.x+e.w/2)*U,(e.y+e.h/2)*U));if(e.rot)ops.push(rot(e.rot));
        if(e.t==='i'){const{im,o}=await image(e),g=imgGeom(e),f=(u,v)=>{const[a,c]=OR[o](u,1-v);return[(g.x+a*g.w)*U,(g.y+c*g.h)*U]},O=f(0,0),A=f(1,0),B=f(0,1);note.photos++;
          ops.push(cf(L.rectangle,-e.w*U/2,-e.h*U/2,e.w*U,e.h*U),L.clip(),L.endPath());if(e.fx||e.fy)ops.push(cm(e.fx?-1:1,0,0,e.fy?-1:1,0,0));if(e.st)ops.push(rot(e.st));
          ops.push(cf(cm,A[0]-O[0],A[1]-O[1],B[0]-O[0],B[1]-O[1],O[0],O[1]),L.drawObject(page.node.newXObject('Im',im.ref)))}
        else if(e.text.trim())await text(page,e,ops);ops.push(Q())}}
    ops.push(Q());
    if(marks){const g=b*U+1.5*K,l=5*K,x0=off,y0=off,x1=off+tw,y1=off+th,ln=(a,c,d,e)=>ops.push(L.moveTo(a,c),L.lineTo(d,e),L.stroke());ops.push(q(),L.setStrokingCmykColor(1,1,1,1),L.setLineWidth(.25));
      for(const y of[y0,y1]){ln(x0-g,y,x0-g-l,y);ln(x1+g,y,x1+g+l,y)}for(const x of n===2?[x0,(x0+x1)/2,x1]:[x0,x1]){ln(x,y0-g,x,y0-g-l);ln(x,y1+g,x,y1+g+l)}ops.push(Q())}
    page.pushOperators(...ops);await new Promise(r=>setTimeout(r))}
  on(.97,'Writing the file');
  for(const y of fonts.values()){const f=await y;if(!f?.used.size)continue;await f.embed();if(f.cff)for(const[,o]of doc.context.enumerateIndirectObjects())if(o.dict?.get(N('Subtype'))===N('CIDFontType0C'))o.dict.set(N('Subtype'),N('OpenType'))}
return{blob:new Blob([await doc.save()],{type:'application/pdf'}),note}}

async function buildCarousel(on){const z=new(need('JSZip','The ZIP library'))(),k=Math.min(1080,1350/pgH());
  for(let i=0;i<S.pages.length;i++){on(i/S.pages.length,`Slide ${i+1} of ${S.pages.length}`);const c=await renderSheet(layers(i),1,k,0),o=document.createElement('canvas');o.width=1080;o.height=1350;const x=o.getContext('2d');x.fillStyle=S.pages[i].bg;x.fillRect(0,0,1080,1350);x.drawImage(c,(1080-c.width)/2,(1350-c.height)/2);z.file(`slide-${String(i+1).padStart(2,'0')}.jpg`,await new Promise(r=>o.toBlob(r,'image/jpeg',.95)))}
  return z.generateAsync({type:'blob'})}
async function saveFile(name,blob){const DL=await DLP;if(DL)try{return await DL.save({filename:name,data:blob})}catch(e){throw Object.assign(Error({declined:'Save cancelled.',rate_limited:'Another save is still open. Finish it, then try again.',too_large:'The file is too large to save here.'}[e?.code]||'This page is not allowed to save files here. '+(e?.message||'')),{code:e?.code})}
  if(FRAMED)throw Error('Saving files is turned off for visitors to this hosted copy. Ask whoever sent the link for the Folio.html file, which can save anywhere.');
  const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),6e4)}
const slug=()=>S.name.replace(/[\\/:*?"<>|\x00-\x1f]+/g,' ').trim().replace(/\s+/g,'-').slice(0,60)||'photobook';

/* ---------- export dialog ---------- */
const KIND={pdf:['Print PDF','Original photo quality, sharp selectable text, trim and bleed boxes. Send this one to the printer.'],quick:['Quick PDF','Every page as one 200 DPI image. Good for proofs and for printers that reject the first.'],car:['Instagram carousel','1080 × 1350 JPGs, numbered and zipped.']};
$('#xk').replaceChildren(...Object.entries(KIND).map(([k,[t,d]])=>mk('label',{className:'opt'},mk('input',{type:'radio',name:'xk',value:k}),mk('b',{textContent:t}),mk('small',{textContent:d}))));
const kind=()=>$('[name=xk]:checked')?.value;
function xsync(){const c=kind()==='car',[,w,h]=dim(),b=isC()?0:S.set.bleed;$('#xo').hidden=c;$('#x_sw').hidden=!isS();$('#x_i').textContent=`Trim ${w} × ${h} mm, ${b?b+' mm bleed on each side':'no bleed'}. Change bleed under Print setup.`;$('#x_go').textContent=c?'Export ZIP':'Export PDF'}
$('#xk').onchange=xsync;
$('#exp').onclick=()=>{endEdit();if(H.h)commit();$(`[name=xk][value=${isC()?'car':'pdf'}]`).checked=true;$('#x_m').checked=S.set.marks&&!isC();$('#x_s').checked=S.set.sheets;$('#x_p').hidden=true;check();verdict($('#x_v'));xsync();$('#dexp').showModal()};
let busy=false;$('#x_c').onclick=()=>$('#dexp').close();$('#dexp').oncancel=e=>{if(busy)e.preventDefault()};
$('#x_go').onclick=async()=>{if(busy)return;busy=true;const k=kind(),on=(v,t)=>{$('#x_pr').value=v;$('#x_pt').textContent=t};S.set.marks=$('#x_m').checked;S.set.sheets=$('#x_s').checked;commit();$('#x_go').disabled=$('#x_c').disabled=true;$('#x_p').hidden=false;
  try{on(0,'Getting ready');await needFonts();let m='Export finished.';
    if(k==='car')await saveFile(slug()+'-carousel.zip',await buildCarousel(on));
    else{const r=await buildPdf({raster:k==='quick',marks:S.set.marks,sheets:S.set.sheets},on);if(r.note.text.size)m=`Finished. ${[...r.note.text].join(', ')} could not be embedded, so that text was added as 600 DPI images.`;await saveFile(slug()+(k==='quick'?'-proof.pdf':'.pdf'),r.blob)}
    on(1,m)}
  catch(e){on(0,e?.code==='declined'?'Save cancelled.':'Export failed. '+(e?.message||e))}
  busy=false;$('#x_go').disabled=$('#x_c').disabled=false};

/* ---------- book files: a folder on disk, or the same layout in a ZIP ---------- */
const EXT={'image/jpeg':'jpg','image/png':'png','image/webp':'webp','image/avif':'avif','image/gif':'gif','image/bmp':'bmp'};
const pfile=p=>`${p.name.replace(/\.[^.]*$/,'').replace(/[^\w\- ]+/g,'_').slice(0,50)}-${p.id}.${EXT[p.blob.type]||'jpg'}`;
const live=()=>[...P.values()].filter(p=>!p.gone);
/* listed in the book but not found on opening; kept so the files can come back */
let LOST=[];
const ffile=n=>n.replace(/[^\w\- ]+/g,'_')+'.ttf';
const manifest=()=>JSON.stringify({app:'folio',...proj(),photos:[...live().map(p=>({id:p.id,name:p.name,t:p.t,file:pfile(p)})),...LOST],fonts:[...CF.keys()].map(n=>({name:n,file:ffile(n)}))},null,1);
let dt=0,writing=null;const dirLater=()=>{clearTimeout(dt);dt=setTimeout(syncDir,1200)};
async function put(dir,name,data){const f=await dir.getFileHandle(name,{create:true}),w=await f.createWritable();await w.write(data);await w.close()}
function syncDir(){clearTimeout(dt);return writing=(writing||Promise.resolve()).then(async()=>{if(!DIR?.ok)return;try{DIR.busy=true;saveStat();const ph=await DIR.h.getDirectoryHandle('photos',{create:true});
    if(!DIR.have){/* photo file names carry their id, so a file of the right length is already saved. A save cut short leaves an empty one */const on=new Map();for await(const[k,h]of ph.entries())if(h.kind==="file")on.set(k,(await h.getFile()).size);DIR.have=new Set(live().filter(p=>on.get(pfile(p))===p.blob.size).map(p=>p.id))}
    for(const p of live())if(!DIR.have.has(p.id)){await put(ph,pfile(p),p.blob);DIR.have.add(p.id)}
    if(CF.size){const fd=await DIR.h.getDirectoryHandle('fonts',{create:true});for(const[n,y]of CF)if(!DIR.have.has('f|'+n)){await put(fd,ffile(n),y);DIR.have.add('f|'+n)}}
    await put(DIR.h,'book.folio.json',manifest());DIR.busy=false;DIR.err=''}catch(e){DIR.busy=false;DIR.ok=false;DIR.err=e.message;toast('Could not write to the folder. Click the status next to the title to reconnect.',7000)}saveStat()})}
async function readDir(h){try{return JSON.parse(await(await(await h.getFileHandle('book.folio.json')).getFile()).text())}catch(e){if(e.name==='NotFoundError')return null;throw e}}
const pick=async()=>{try{return await showDirectoryPicker({id:'folio',mode:'readwrite'})}catch(e){if(e.name==='AbortError')return null;throw e}};
async function linkDir(h){DIR={h,ok:true,have:null};await idb('meta','readwrite',s=>s.put({h,id:S.id},'dir'));await syncDir()}
async function saveFolder(){endEdit();if(H.h)commit();if(FRAMED)return saveZip();
  if(DIR&&!DIR.ok){if(await DIR.h.requestPermission({mode:'readwrite'})==='granted'){DIR.ok=true;await syncDir();if(DIR.ok)toast('Reconnected and saved')}return}
  if(DIR){await syncDir();if(DIR.ok)toast('Saved to '+DIR.h.name);return}
  if(!window.showDirectoryPicker){toast('This browser cannot write to folders, so the book downloads as a ZIP.');return saveZip()}
  let h;try{h=await pick()}catch{toast('Folder access is blocked here, so the book downloads as a ZIP.');return saveZip()}if(!h)return;
  let old;try{old=await readDir(h)}catch{old={name:'an unreadable book'}}
  if(old&&old.id!==S.id&&!await ask('Replace the book in this folder?',`“${h.name}” already holds “${old.name||'another book'}”. Saving here overwrites its layout. Its photos stay in the folder.`,'Replace it'))return;
  await linkDir(h);if(DIR.ok)toast(`Saved to ${h.name}. Changes now save there as you work.`,5000)}
async function saveZip(){try{toast('Packing the book');const z=new(need('JSZip','The ZIP library'))();z.file('book.folio.json',manifest());for(const p of live())z.file('photos/'+pfile(p),p.blob,{compression:'STORE'});for(const[n,y]of CF)z.file('fonts/'+ffile(n),y);await saveFile(slug()+'.folio.zip',await z.generateAsync({type:'blob'}));toast('Book packed as a ZIP')}catch(e){toast(e.code==='declined'?'Save cancelled.':'Could not save. '+(e.message||e),6000)}}
const sureReplace=async()=>DIR?.ok||!live().length&&S.pages.every(p=>!p.els.length)||await ask('Replace the current book?','The book open now is only stored in this browser and will be deleted. Save it to a folder first if you want to keep it.','Replace it');
/* keep only fields we know, with safe types: book files can come from anywhere */
function clean(d){const n=(v,f,a=-1e3,b=1e3)=>Number.isFinite(v)?clamp(v,a,b):f,c=(v,f)=>/^#[0-9a-f]{6}$/i.test(v)?v:f,s=(v,f,m=80)=>typeof v==='string'?v.slice(0,m):f,set={...OLDSET(),...(d.set||{})},o=d.set?NEWSET():OLDSET();
  const mode=['pages','spreads','carousel'].includes(d.mode)?d.mode:d.size==='ig'?'carousel':'pages',real=k=>k==='custom'||Object.hasOwn(SIZES,k)&&k!=='ig',size=mode==='carousel'?'ig':real(d.size)?d.size:'sq',of=(v,o,f)=>o.includes(v)?v:f;
  return{id:s(d.id,uid()),name:s(d.name,'Untitled book'),mode,size,set:{bleed:n(set.bleed,o.bleed,0,20),margin:n(set.margin,10,0,40),paper:n(set.paper,.2,0,3),board:n(set.board,2,0,5),style:Object.hasOwn(PACKS,set.style)?set.style:'gallery',marks:!!set.marks,sheets:!!set.sheets,cw:n(set.cw,200,MINP,MAXP),ch:n(set.ch,200,MINP,MAXP),bind:Object.hasOwn(BIND,set.bind)?set.bind:'glued',fold:n(set.fold,5,0,20),cover:of(set.cover,['hard','soft'],'hard'),fin:of(set.fin,['matte','gloss'],'matte'),...(real(set.was)?{was:set.was}:{})},
    pages:(Array.isArray(d.pages)?d.pages:[]).map(p=>({bg:c(p.bg,'#ffffff'),...(typeof p.lay?.k==='string'?{lay:{k:p.lay.k.slice(0,40),...(p.lay.f?{f:true}:{})}}:{}),...(p.pano?{pano:{g:s(p.pano.g,''),i:n(p.pano.i,0,0,50),n:n(p.pano.n,1,1,50)}}:{}),els:(p.els||[]).filter(e=>e&&(e.t==='i'||e.t==='t')).map(e=>{const g={t:e.t,x:n(e.x,.1),y:n(e.y,.1),w:n(e.w,.5,.001),h:n(e.h,.5,.001),rot:n(e.rot,0,-360,360)};
      return e.t==='i'?{...g,id:s(e.id,null),z:n(e.z,1,1,4),px:n(e.px,.5,0,1),py:n(e.py,.5,0,1),st:n(e.st,0,-45,45),fx:!!e.fx,fy:!!e.fy,bw:!!e.bw,...(e.pano?{pano:s(e.pano,'')}:{})}
        :{...g,text:s(e.text,'',2e4),font:s(e.font,'Playfair Display').replace(/["\\;{}]/g,''),size:n(e.size,.05,.001,5),bold:!!e.bold,italic:!!e.italic,color:c(e.color,'#222222'),align:['left','center','right'].includes(e.align)?e.align:'left',lh:n(e.lh,1.2,.3,5),ls:n(e.ls,0,-1,3),...(TYPES[e.role]?{role:e.role}:{})}})}))}}
async function addFont(name,bytes,keep=true){name=name.replace(/["\\;{}]/g,'').slice(0,60);const f=new FontFace('cf '+name,bytes.slice(0));await f.load();document.fonts.add(f);CF.set(name,bytes);if(keep)await idb('meta','readwrite',s=>s.put([...CF],'fonts'));return name}
async function wipe(){endEdit();clearTimeout(H.h);H.h=0;clearTimeout(dt);if(writing)await writing;P.forEach(p=>URL.revokeObjectURL(p.url));P.clear();TB.clear();BC.clear();bytes=0;CF.clear();LOST=[];DIR=null;H.st=[];H.i=-1;S.sel=[];S.cur=0;V.fit=true;await idb('photos','readwrite',s=>s.clear());await idb('meta','readwrite',s=>{s.delete('fonts');return s.delete('dir')})}
/* read(path) gives a Blob or null. Everything is read before the current book is touched */
async function openBook(m,read){if(m?.app!=='folio'||!Array.isArray(m.pages))throw Error('This is not a Folio book');
  const ph=[],fo=[],lost=[];let miss=0;const safe=f=>typeof f==='string'&&/^[^\\/]+$/.test(f)&&f!=='..';const TY=Object.fromEntries(Object.entries(EXT).map(([a,b])=>[b,a]));
  await pool((m.photos||[]).filter(p=>safe(p.file)&&typeof p.id==='string'),4,async p=>{try{const b=await read('photos',p.file);if(!b)throw 0;const o={id:p.id,name:String(p.name||p.file),t:+p.t||0,blob:b.type?b:new Blob([b],{type:TY[p.file.split('.').pop()]||'image/jpeg'})};await enrich(o);ph.push(o)}catch{miss++;lost.push(p)}toast(`Opening: ${ph.length+miss} of ${m.photos.length} photos`)});
  for(const f of m.fonts||[])if(safe(f.file)){const b=await read('fonts',f.file).catch(()=>null);if(b)fo.push([f.name,await b.arrayBuffer()])}
  await wipe();LOST=lost;for(const o of ph){keepPhoto(o);await store(o.id).catch(()=>0)}for(const[n,b]of fo)await addFont(n,b).catch(()=>0);
  Object.assign(S,clean(m));if(!S.pages.length)S.pages=[np()];start();toast(miss?`Opened. ${miss} photo file${miss>1?'s are':' is'} missing.`:`Opened “${S.name}”`,miss?7000:0)}
async function openFolder(){if(!window.showDirectoryPicker){toast('This browser cannot open folders. Use Open book ZIP.');return}let h;try{h=await pick()}catch{toast('Folder access is blocked here. Use Open book ZIP.');return}if(!h)return;
  try{const m=await readDir(h);if(!m){toast('No book.folio.json in that folder.');return}if(!await sureReplace())return;await openBook(m,async(d,f)=>(await(await h.getDirectoryHandle(d)).getFileHandle(f)).getFile());
    await linkDir(h)}catch(e){toast('Could not open the book. '+(e.message||e),6000)}}
$('#zipf').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;try{const z=await need('JSZip','The ZIP library').loadAsync(f),j=z.file('book.folio.json');if(!j)throw Error('There is no book.folio.json inside');const m=JSON.parse(await j.async('string'));if(!await sureReplace())return;await openBook(m,async(d,n)=>z.file(d+'/'+n)?.async('blob')||null)}catch(x){toast('Could not open the book. '+(x.message||x),6000)}};
async function newBook(){if(!await sureReplace())return;await wipe();Object.assign(S,{id:uid(),name:'Untitled book',mode:'pages',size:'sq',set:NEWSET()});S.pages=[np()];start();tabs('left','photos')}
const FILE={new:newBook,open:openFolder,openzip:()=>$('#zipf').click(),save:saveFolder,savezip:saveZip,help:()=>openHelp(),keys:()=>openHelp('keys')};
$$('[data-f]').forEach(b=>b.onclick=()=>{try{$('#fmenu').hidePopover()}catch{}FILE[b.dataset.f]()});
$('#fmenu').addEventListener('toggle',e=>{if(e.newState==='open'){const r=$('#fileb').getBoundingClientRect();Object.assign(e.target.style,{left:r.left+'px',top:r.bottom+6+'px'})}});
$('#save').onclick=()=>saveFolder();let later_=false;$('#keepx').onclick=()=>{later_=true;saveStat()};
$('#addf').onclick=()=>$('#ffile').click();
$('#ffile').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;try{const n=await addFont(f.name.replace(/\.[^.]+$/,''),await f.arrayBuffer());if(DIR?.ok)dirLater();fontList();const s=one();if(s?.t==='t'){s.font=n;fitH(s);touch();sync();commit()}toast(`${n} is ready to use`)}catch{toast('That font file could not be read.')}};
function saveStat(){const b=$('#save'),t=DIR?(DIR.busy?'Saving to folder':DIR.ok?`Saved in ${DIR.h.name}`:`Reconnect ${DIR.h.name}`):saved?'Saved in this browser':'Not saved: browser storage is full';b.className='q'+(DIR&&!DIR.ok||!DIR&&!saved?' act':'');b.title=DIR?.ok?'Changes save to this folder':FRAMED?'Click to download the book as a ZIP':'Click to save to a folder';b.replaceChildren(mk('span',{textContent:t}));b.setAttribute('aria-label',t);b.insertAdjacentHTML('afterbegin',svg(DIR?'folder':'save'));$('#keep').hidden=later_||!!DIR||!live().length}

/* ---------- boot ---------- */
function start(){if(H.h)clearTimeout(H.h);H.h=0;H.st=[];H.i=-1;S.cur=0;S.sel=[];V.fit=true;all();commit();check();needFonts().then(()=>{refit();H.st[H.i]={j:snap(),cur:S.cur};S.pages.forEach(p=>DIRTY.add(p));redraw();checkLater()})}
if(FRAMED){$('#fmenu [data-f=open]').hidden=$('#fmenu [data-f=save]').hidden=true;$('#keep [data-f=save]').textContent='Download as ZIP'}
/* a sandboxed frame can refuse form submission, so dialog buttons close their dialog directly */
$$('dialog form button:not([type=button])').forEach(b=>b.addEventListener('click',e=>{e.preventDefault();b.closest('dialog').close(b.value)}));
(async()=>{icons(document);colors();tabs('left','photos');tabs('right','design');tool('v');all();fl('Playfair Display');
  const ph=await idb('photos','readonly',s=>s.getAll())||[];ph.sort((a,b)=>a.t-b.t);for(const o of ph)if(o.thumb&&o.w)keepPhoto(o);
  for(const[n,b]of await idb('meta','readonly',s=>s.get('fonts'))||[])await addFont(n,b,false).catch(()=>0);
  /* photos saved by v1.0 have no size or thumbnail yet */
  await pool(ph.filter(o=>!o.thumb||!o.w),4,async o=>{try{await enrich(o);keepPhoto(o);await idb('photos','readwrite',s=>s.put(o))}catch{}});
  MINE=await idb('meta','readonly',s=>s.get('layouts'))||[];
  const m=await idb('meta','readonly',s=>s.get('proj2'));if(m?.pages?.length)Object.assign(S,clean(m));
  const d=await idb('meta','readonly',s=>s.get('dir'));if(d?.h&&d.id===S.id){DIR={h:d.h,ok:false,have:null};try{DIR.ok=await d.h.queryPermission({mode:'readwrite'})==='granted'}catch{}}
  start();document.documentElement.dataset.ready='1'})();
/* website version only: offline copy and install support */
if('serviceWorker'in navigator&&location.protocol.startsWith('http'))navigator.serviceWorker.register('sw.js').catch(()=>{});
