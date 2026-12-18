/* LANDGENOME source-pass 2.5D compositor. Real cutouts + depth-weighted motion. */
(function(){
'use strict';
const canvas=document.getElementById('depth-canvas'),stage=document.getElementById('vision'),frame=stage.querySelector('.photo-frame'),photo=document.getElementById('hero-img');
const prefers=matchMedia('(prefers-reduced-motion: reduce)'),clamp=x=>Math.max(0,Math.min(1,x)),smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)};
let ready=false,p=0,cover=0,intro=0,active=false,original=false,ctx,analCtx,normal,analytical,layers=[];const W=2048,H=1152;const off=document.createElement('canvas');
function load(f){return new Promise((resolve,reject)=>{const im=new Image();im.onload=()=>{(im.decode?im.decode().catch(()=>{}):Promise.resolve()).then(()=>{window.dispatchEvent(new Event("lg-asset-ready"));resolve(im)})};im.onerror=()=>reject(Error('Could not load '+f));im.src=(window.LG_ASSET||{})[f]||'assets/'+f})}
async function init(){if(prefers.matches||ready)return;try{ctx=canvas.getContext('2d',{alpha:false});analCtx=off.getContext('2d',{alpha:false});if(!ctx||!analCtx)throw Error('Canvas unavailable');const [n,a,ls]=await Promise.all([load('hero-clean.webp'),load('hero-analytical.webp'),Promise.all(window.LG_LAYERS.map(async l=>({...l,normal:await load('layer-'+l.name+'.webp'),analytical:await load('layer-'+l.name+'-analytical.webp')})))]);normal=n;analytical=a;layers=ls;ready=true;stage.dataset.renderer='canvas2d';render(p)}catch(err){stage.dataset.renderer='fallback';console.warn('LANDGENOME image fallback:',err.message);render(p)}}
function paint(c,w,h,q,isAnal){
 // Pull back from the garden; the near foliage is a separate depth plane.
 const travel=1-smooth(.02,.84,q), zoom=1+.48*travel;
 const base=Math.max(w/W,h/H),scale=base*zoom;
 const x=(w-W*scale)/2+.035*W*scale*travel,y=(h-H*scale)/2;
 c.setTransform(1,0,0,1,0,0);c.fillStyle='#101a15';c.fillRect(0,0,w,h);c.setTransform(scale,0,0,scale,x,y);
 c.drawImage(isAnal?analytical:normal,0,0,W,H);
 for(const l of layers){
  const near=Math.max(0,(l.depth-.28)/.72);
  // Expand the foreground about the right edge, so it enters from outside
  // the crop during the pullback. Keep the reconstructed background covered.
  const k=l.name==='foliage'?1+.075*travel:1+.012*near*travel;
  const ax=l.name==='foliage'?W:l.x+l.w/2, ay=l.name==='foliage'?H/2:l.y+l.h/2;
  const dx=l.name==='foliage'?-12*travel:0;
  c.drawImage(isAnal?l.analytical:l.normal,ax+(l.x-ax)*k+dx,ay+(l.y-ay)*k,l.w*k,l.h*k);
 }c.setTransform(1,0,0,1,0,0);
}
function draw(q){if(!ready||!active||original||prefers.matches)return;const rect=frame.getBoundingClientRect(),r=Math.min(devicePixelRatio||1,1.5,1920/Math.max(rect.width,1),1200/Math.max(rect.height,1));const w=Math.max(1,Math.round(rect.width*r)),h=Math.max(1,Math.round(rect.height*r));if(canvas.width!==w||canvas.height!==h){canvas.width=off.width=w;canvas.height=off.height=h}paint(ctx,w,h,q,false);const tint=.18*(1-smooth(.02,.24,q));if(tint>.001){paint(analCtx,w,h,q,true);ctx.globalAlpha=tint;ctx.drawImage(off,0,0);ctx.globalAlpha=1}}
function render(q,c=cover,i=intro){p=clamp(q);cover=clamp(c);intro=clamp(i);const fr=stage.getBoundingClientRect(),frameRect=frame.getBoundingClientRect();active=fr.bottom>0&&fr.top<innerHeight&&frameRect.bottom>0;const r=prefers.matches;
 const entry=r?smooth(.25,1,intro):smooth(.02,.20,p),exit=smooth(0,.36,cover),isOriginal=original||r;
 const copy=entry*(1-exit);stage.style.setProperty('--scene-veil','0');stage.style.setProperty('--scene-copy',String(copy));stage.style.setProperty('--scene-lift',`${-38*exit}px`);stage.classList.toggle('inspect-original',original);
 const controls=stage.querySelector('.vision-controls');const hide=copy<.05||cover>.48;controls.dataset.hidden=String(hide);controls.inert=hide;
 const use=ready&&!isOriginal&&p<.90&&active;canvas.style.opacity=use?String(1-smooth(.84,.90,p)):'0';photo.style.transform=(!ready&&!isOriginal&&active)?`scale(${1+.018*Math.sin(Math.PI*p)}) translateX(${.35*Math.sin(Math.PI*p)}%)`:'none';if(use)draw(p);
 const fa=document.documentElement.lang==='fa';let label=r||original?(fa?'رندر اصلی':'ORIGINAL RENDER'):!ready?(fa?'نمایش تصویری':'IMAGE PREVIEW'):p<.26?(fa?'نمای نزدیک باغ':'GARDEN CLOSE-UP'):p<.62?(fa?'عقب‌نشینی دوربین':'CAMERA PULLBACK'):p<.90?(fa?'پارالکس عمق‌محور':'DEPTH PARALLAX'):(fa?'رندر نهایی':'BEAUTY RENDER');document.getElementById('angle').textContent=label;document.getElementById('vision-progress').style.transform=`scaleX(${r?1:p})`;const btn=document.getElementById('vision-mode');btn.textContent=original?(fa?'بازگشت به حرکت':'Resume motion'):(fa?'رندر اصلی':'Original render');btn.setAttribute('aria-pressed',String(original));
}
window.LGParallax={render,ready:()=>ready};document.getElementById('vision-mode').addEventListener('click',()=>{original=!original;render(p)});prefers.addEventListener?.('change',()=>{if(!prefers.matches&&!ready)init();render(p)});new MutationObserver(()=>render(p)).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});window.LGParallax.initialized=init();
})();
