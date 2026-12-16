import { PDFJS_LIB, PDFJS_WORKER } from './generated/pdfjs';

/**
 * HTML for the pdf.js WebView. The same page runs in two modes:
 *  - "extract": headless, returns positioned text lines per page (feeds reflow + detection)
 *  - "view": renders original pages lazily as canvases (used for papers and "Original" mode)
 * pdf.js is inlined as strings and loaded via blob URLs, so it works fully offline.
 *
 * Messages RN -> page: {type:'chunk', data, last} (base64 PDF in pieces), {type:'goto', page}, {type:'extract'}
 * Messages page -> RN: {type:'ready'|'opened'|'progress'|'pages'|'page'|'tap'|'error', ...}
 */
export function buildPdfHtml(
  mode: 'extract' | 'view',
  opts: { bg?: string; startPage?: number; dark?: boolean; crop?: boolean } = {}
) {
  const lib = JSON.stringify(PDFJS_LIB).replace(/<\/script/gi, '<\\/script');
  const worker = JSON.stringify(PDFJS_WORKER).replace(/<\/script/gi, '<\\/script');
  return `<!DOCTYPE html><html><head><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=5">
<style>html,body{margin:0;padding:0;background:${opts.bg ?? '#F5EFE4'};-webkit-tap-highlight-color:transparent}
.pg{position:relative;margin:0 auto 10px;background:#fff;box-shadow:0 1px 4px rgba(0,0,0,.12)}
.pg canvas{display:block;width:100%;height:100%}${opts.dark ? '.pg{background:#222}.pg canvas{filter:invert(.88) hue-rotate(180deg)}' : ''}</style></head><body><div id="root"></div>
<script>const LIB=${lib};const WORKER=${worker};</script>
<script>
const MODE=${JSON.stringify(mode)};const CROP=${opts.crop ? 'true' : 'false'};const START=${Number(opts.startPage ?? 1)};
const post=(m)=>window.ReactNativeWebView.postMessage(JSON.stringify(m));
window.onerror=(e)=>post({type:'error',message:String(e)});
let parts=[];let pdf=null;let lib=null;
async function boot(){
  const libUrl=URL.createObjectURL(new Blob([LIB],{type:'text/javascript'}));
  lib=await import(libUrl);
  // Run the pdf.js worker code on this page's thread ("fake worker"). Module workers from blob
  // URLs are unreliable in an opaque-origin WebView, and this page is already off the RN thread.
  globalThis.pdfjsWorker=await import(URL.createObjectURL(new Blob([WORKER],{type:'text/javascript'})));
  lib.GlobalWorkerOptions.workerSrc='fake-worker.mjs';
  post({type:'ready'});
}
function b64(s){const bin=atob(s);const u=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)u[i]=bin.charCodeAt(i);return u;}
async function open(){
  const bytes=b64(parts.join(''));parts=[];
  pdf=await lib.getDocument({data:bytes,isEvalSupported:false,fontExtraProperties:true}).promise;
  let outline=[];
  try{const o=await pdf.getOutline();if(o)outline=await flatOutline(o,0);}catch(e){}
  post({type:'opened',pages:pdf.numPages,outline});
  if(MODE==='extract')extract();else view();
}
async function flatOutline(items,depth){const out=[];for(const it of items){let page=null;try{let d=it.dest;if(typeof d==='string')d=await pdf.getDestination(d);if(d)page=(await pdf.getPageIndex(d[0]))+1;}catch(e){}
  out.push({title:it.title,page,depth});if(it.items&&it.items.length&&depth<2)out.push(...await flatOutline(it.items,depth+1));}return out;}
async function extract(){
  const pages=[];const OPS=lib.OPS;
  for(let n=1;n<=pdf.numPages;n++){
    const p=await pdf.getPage(n);const vp=p.getViewport({scale:1});
    // Operator list first: it loads the fonts, so real font names (…-Bold) are available for bold detection.
    let images=0;try{const ol=await p.getOperatorList();for(const f of ol.fnArray)if(f===OPS.paintImageXObject||f===OPS.paintInlineImageXObject||f===OPS.paintImageMaskXObject)images++;}catch(e){}
    const fontNames={};const realName=(id)=>{if(id in fontNames)return fontNames[id];let n='';try{if(p.commonObjs.has(id))n=(p.commonObjs.get(id)||{}).name||'';}catch(e){}return fontNames[id]=n;};
    const tc=await p.getTextContent();const items=[];
    for(const it of tc.items){if(!it.str||!it.str.trim()&&!it.hasEOL)continue;const t=it.transform;const fs=Math.hypot(t[2],t[3])||Math.abs(t[3])||10;
      const style=tc.styles[it.fontName]||{};const fam=(style.fontFamily||'')+' '+it.fontName+' '+realName(it.fontName);
      items.push({s:it.str,x:t[4],y:vp.height-t[5],w:it.width,fs,b:/bold|black|heavy|semibold/i.test(fam)});}
    items.sort((a,b)=>Math.abs(a.y-b.y)<Math.max(a.fs,b.fs)*0.4?a.x-b.x:a.y-b.y);
    const lines=[];let cur=null;
    for(const it of items){
      if(cur&&Math.abs(it.y-cur.yb)<Math.max(it.fs,cur.fontSize)*0.4&&it.x>=cur.x+cur.w-2&&it.x-(cur.x+cur.w)<it.fs*2.5){
        const gap=it.x-(cur.x+cur.w);cur.text+=(gap>it.fs*0.15&&!cur.text.endsWith(' ')&&!it.s.startsWith(' ')?' ':'')+it.s;cur.w=it.x+it.w-cur.x;cur.fontSize=Math.max(cur.fontSize,it.fs);cur.bold=cur.bold&&it.b;
      }else{cur={text:it.s,x:it.x,y:it.y-it.fs,yb:it.y,w:it.w,h:it.fs,fontSize:it.fs,bold:it.b};lines.push(cur);}
    }
    pages.push({page:n,width:vp.width,height:vp.height,images,lines:lines.map(l=>({text:l.text.replace(/\\s+/g,' ').trim(),x:l.x,y:l.y,w:l.w,h:l.h,fontSize:Math.round(l.fontSize*10)/10,bold:l.bold})).filter(l=>l.text)});
    p.cleanup();
    if(n%5===0||n===pdf.numPages)post({type:'progress',done:n,total:pdf.numPages});
    // Send in batches so big books don't push one giant message through the bridge.
    if(pages.length>=25){post({type:'batch',pages:pages.splice(0,pages.length)});}
  }
  let cover=null;
  try{const p=await pdf.getPage(1);const b=p.getViewport({scale:1});const vp=p.getViewport({scale:360/b.width});const c=document.createElement('canvas');c.width=vp.width;c.height=vp.height;
    const ctx=c.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,c.width,c.height);await p.render({canvasContext:ctx,viewport:vp}).promise;cover=c.toDataURL('image/jpeg',0.8).split(',')[1];}catch(e){}
  post({type:'pages',pages,cover});
}
// ---- viewer ----
const rendered=new Map();let io=null;
let crop={x:0,w:0};
// Margin crop: one horizontal crop for the whole document (from the text on the first pages),
// so page heights stay consistent and scrolling never jumps. Capped so figures aren't cut.
async function findCrop(base){
  let minX=Infinity,maxX=-Infinity;
  for(let n=1;n<=Math.min(pdf.numPages,8);n++){const p=await pdf.getPage(n);const vp=p.getViewport({scale:1});const tc=await p.getTextContent();
    for(const it of tc.items){if(!it.str||!it.str.trim())continue;const t=lib.Util.transform(vp.transform,it.transform);minX=Math.min(minX,t[4]);maxX=Math.max(maxX,t[4]+it.width);}}
  if(!isFinite(minX))return {x:0,w:base.width};
  const pad=10;let x=Math.max(0,minX-pad);let r=Math.min(base.width,maxX+pad);
  x=Math.min(x,base.width*0.18);r=Math.max(r,base.width*0.82);
  return {x,w:r-x};
}
async function view(){
  const root=document.getElementById('root');const W=document.documentElement.clientWidth||window.innerWidth;
  const first=await pdf.getPage(1);const r=first.getViewport({scale:1});
  crop=CROP?await findCrop(r):{x:0,w:r.width};
  for(let n=1;n<=pdf.numPages;n++){const d=document.createElement('div');d.className='pg';d.id='p'+n;d.dataset.n=n;d.style.width=W+'px';d.style.height=(W*r.height/crop.w)+'px';root.appendChild(d);}
  io=new IntersectionObserver((es)=>{for(const e of es){const n=+e.target.dataset.n;if(e.isIntersecting)render(n);else if(rendered.has(n)&&Math.abs(n-currentPage)>3)unrender(n);}},{rootMargin:'150% 0px'});
  document.querySelectorAll('.pg').forEach(el=>io.observe(el));
  if(START>1)goto(START);
  let t=null;window.addEventListener('scroll',()=>{clearTimeout(t);t=setTimeout(report,120);});
  document.addEventListener('click',(e)=>post({type:'tap',x:e.clientX/window.innerWidth}));
}
let currentPage=1;
function report(){const mid=window.scrollY+window.innerHeight/2;for(const el of document.querySelectorAll('.pg')){if(el.offsetTop+el.offsetHeight>mid){const n=+el.dataset.n;if(n!==currentPage){currentPage=n;post({type:'page',page:n,total:pdf.numPages});}break;}}}
async function render(n){if(rendered.has(n))return;rendered.set(n,true);const p=await pdf.getPage(n);const el=document.getElementById('p'+n);
  const dpr=Math.min(window.devicePixelRatio||1,2.5);const base=p.getViewport({scale:1});
  const cw=crop.w&&crop.w<=base.width?crop.w:base.width;const cx=crop.w&&crop.w<=base.width?crop.x:0;
  const s=el.clientWidth/cw;const vp=p.getViewport({scale:s*dpr,offsetX:-cx*s*dpr});
  el.style.height=(base.height*s)+'px';
  const c=document.createElement('canvas');c.width=Math.round(cw*s*dpr);c.height=Math.round(base.height*s*dpr);el.appendChild(c);
  await p.render({canvasContext:c.getContext('2d'),viewport:vp}).promise;}
function unrender(n){const el=document.getElementById('p'+n);el.innerHTML='';rendered.delete(n);}
function goto(n){const el=document.getElementById('p'+n);if(el)window.scrollTo(0,el.offsetTop);currentPage=n;}
function onMsg(ev){let m;try{m=JSON.parse(ev.data);}catch(e){return;}
  if(m.type==='chunk'){parts.push(m.data);if(m.last)open().catch(e=>post({type:'error',message:String(e&&e.message||e)}));}
  else if(m.type==='goto')goto(m.page);}
document.addEventListener('message',onMsg);window.addEventListener('message',onMsg);
boot().catch(e=>post({type:'error',message:'boot: '+String(e&&e.message||e)}));
</script></body></html>`;
}
