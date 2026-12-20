/* UXD.guide: lecture-slide rail.
   Shows the lecture slides that belong to the current page. A slide turns grey and gets a tick once you have
   scrolled to its section. You can also tick or untick slides by hand. Progress is kept in this browser. */
(()=>{
const rail=document.getElementById("rail"), col=document.querySelector(".rightcol");
const D=window.MG_SLIDES; if(!D)return;
const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
const KD="mg-slides", KO="mg-slides-off";
const load=k=>{try{return new Set(JSON.parse(localStorage.getItem(k)||"[]"))}catch(e){return new Set()}};
const save=(k,s)=>{try{localStorage.setItem(k,JSON.stringify([...s]))}catch(e){}};
let done=load(KD), off=load(KO);
const items=rail?$$(".sl",rail):[];
const base=(window.MG&&MG.base)||"";

/* tabs and drawer */
if(col){
  const set=t=>{col.dataset.tab=t;$$(".rc-tabs button",col).forEach(b=>b.setAttribute("aria-pressed",b.dataset.t===t));try{localStorage.setItem("mg-rc-tab",t)}catch(e){}};
  $$(".rc-tabs button",col).forEach(b=>b.onclick=()=>set(b.dataset.t));
  const saved=(()=>{try{return localStorage.getItem("mg-rc-tab")}catch(e){return null}})(); if(saved==="toc"||saved==="rail")set(saved);
  const fab=$("#railFab"), scrim=$("#rcScrim"), closeB=$("#rcClose"), fabT=$("#railFabT");
  const setOpen=o=>{col.classList.toggle("open",o);document.body.classList.toggle("rc-open",o);if(fab)fab.setAttribute("aria-expanded",o);if(fabT)fabT.textContent=o?"Close ✕":"Slides"};
  if(scrim)scrim.onclick=()=>setOpen(false);
  if(closeB)closeB.onclick=()=>setOpen(false);
  /* swipe the panel to the right to close it */
  let sx=null;col.addEventListener("touchstart",e=>{sx=e.touches[0].clientX},{passive:true});
  col.addEventListener("touchend",e=>{if(sx!==null&&e.changedTouches[0].clientX-sx>90&&col.classList.contains("open"))setOpen(false);sx=null},{passive:true});
  /* the drawer starts right under the (two-row, on phones) header */
  const fit=()=>{const t=$(".top");document.documentElement.style.setProperty("--hh",(t?Math.round(t.getBoundingClientRect().height):76)+"px")};
  fit();addEventListener("resize",fit);
  if(fab)fab.onclick=()=>setOpen(!col.classList.contains("open"));
  addEventListener("keydown",e=>{if(e.key==="Escape"&&col.classList.contains("open")&&!$(".lightbox.open"))setOpen(false)});
  col.addEventListener("click",e=>{if(e.target.closest("a[href^='#']")&&matchMedia("(max-width:1399px)").matches)setOpen(false)});
}

/* counts and bar */
function paint(){
  items.forEach(el=>{const d=done.has(el.dataset.id);el.classList.toggle("done",d);$(".chk",el).setAttribute("aria-pressed",d)});
  const n=items.filter(el=>done.has(el.dataset.id)).length;
  const c=$("#railCount");if(c)c.textContent=`${n} / ${items.length}`;
  const bar=$("#railBar");if(bar)bar.style.width=(items.length?100*n/items.length:0)+"%";
  const all=$("#railAll");if(all)all.textContent=`All chapters: ${D.ids.filter(i=>done.has(i)).length} / ${D.ids.length}`;
  const fn=$("#railFabN");if(fn&&items.length)fn.textContent=`${n}/${items.length}`;
}
const setDone=(id,v)=>{if(v){done.add(id);off.delete(id)}else{done.delete(id);off.add(id)}save(KD,done);save(KO,off);paint()};

/* scroll tracking: a section is passed once its top has reached 40% of the window */
if(items.length){
  const secs=$$("main section.blk[id]");
  const order=new Map(secs.map((s,i)=>[s.id,i]));
  const cnt=new Map(),slot=new Map();
  items.forEach(el=>{const k=cnt.get(el.dataset.sec)||0;slot.set(el,k);cnt.set(el.dataset.sec,k+1)});
  let tick=false,lastSec=-2,hover=false;
  if(rail){rail.addEventListener("pointerenter",()=>hover=true);rail.addEventListener("pointerleave",()=>hover=false)}
  /* the slides of the section being read slide to the top of the panel */
  const follow=()=>{
    if(hover||!col||col.dataset.tab!=="rail")return;
    if(col.scrollHeight<=col.clientHeight+4&&!col.classList.contains("open"))return;
    const first=items.find(el=>order.get(el.dataset.sec)===lastSec);if(!first)return;
    const g=first.getBoundingClientRect().top-col.getBoundingClientRect().top;
    col.scrollTo({top:col.scrollTop+g-70,behavior:matchMedia("(prefers-reduced-motion:reduce)").matches?"auto":"smooth"});
  };
  const track=()=>{
    tick=false;
    const line=innerHeight*.4;let last=-1;
    secs.forEach((s,i)=>{if(s.offsetParent!==null&&s.getBoundingClientRect().top<line)last=i});
    if(scrollY+innerHeight>=document.documentElement.scrollHeight-4&&secs.length)last=secs.length-1;
    let changed=false;
    if(last!==lastSec){lastSec=last;follow()}
    items.forEach(el=>{
      const i=order.get(el.dataset.sec);
      el.classList.toggle("on",i===last);
      if(i===undefined||done.has(el.dataset.id)||off.has(el.dataset.id))return;
      let hit=i<last;
      if(i===last){  /* inside this section: tick its slides one by one as you read down it */
        const r=secs[i].getBoundingClientRect(),k=slot.get(el),m=cnt.get(el.dataset.sec);
        const p=Math.min(1,Math.max(0,(line-r.top)/Math.max(1,r.height*.85)));
        hit=p>=k/m;
      }
      if(hit){done.add(el.dataset.id);changed=true}
    });
    if(changed){save(KD,done);paint()}
  };
  addEventListener("scroll",()=>{if(!tick){tick=true;requestAnimationFrame(track)}},{passive:true});
  addEventListener("resize",track);
  setTimeout(track,350);
  rail.addEventListener("click",e=>{
    const el=e.target.closest(".sl");if(!el)return;
    if(e.target.closest(".chk")){setDone(el.dataset.id,!done.has(el.dataset.id));return}
    if(e.target.closest(".zoom"))openBox(items.indexOf(el));
  });
  $("#railReset").onclick=()=>{
    if(!confirm("Reset slide progress on every page?"))return;
    done=new Set();off=new Set();save(KD,done);save(KO,off);paint();track();
  };
  paint();
}else if(rail){paint()}

/* lightbox */
let box,idx=0;
function openBox(i){
  if(!box){
    box=document.createElement("div");box.className="lightbox";box.setAttribute("role","dialog");box.setAttribute("aria-label","Lecture slide");
    box.innerHTML='<img alt=""><div class="cap"><span class="mono"></span><b></b></div><div class="nav"><button type="button" data-a="p">← Previous</button><a data-a="g" href="#">Go to section</a><button type="button" data-a="n">Next →</button><button type="button" data-a="c">Close</button></div>';
    document.body.appendChild(box);
    box.addEventListener("click",e=>{const a=e.target.closest("[data-a]");if(a){const k=a.dataset.a;if(k==="p")show(idx-1);else if(k==="n")show(idx+1);else if(k==="c")close();else if(k==="g")close()}else if(e.target===box||e.target.tagName==="IMG")close()});
    addEventListener("keydown",e=>{if(!box.classList.contains("open"))return;if(e.key==="Escape")close();else if(e.key==="ArrowLeft")show(idx-1);else if(e.key==="ArrowRight")show(idx+1)});
  }
  box.classList.add("open");show(i);
}
function show(i){
  idx=(i+items.length)%items.length;const el=items[idx],src=$("img",el).src;
  $("img",box).src=src;$("img",box).alt=$("img",el).alt;
  $(".mono",box).textContent=`CHAPTER ${el.dataset.ch} · SLIDE ${el.dataset.n}`;$("b",box).textContent=el.dataset.t;
  $("[data-a=g]",box).href="#"+el.dataset.sec;
}
function close(){box.classList.remove("open")}
})();
