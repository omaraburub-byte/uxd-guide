/* UXD.guide: overall progress, saved in this browser (localStorage), per device.
   Counts the lecture slides you have ticked plus the topics you have read to the end. */
(()=>{
const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
const get=k=>{try{return new Set(JSON.parse(localStorage.getItem(k)||"[]"))}catch(e){return new Set()}};
const put=(k,s)=>{try{localStorage.setItem(k,JSON.stringify([...s]))}catch(e){}};
const slugOf=h=>(h.split("#")[0].split("?")[0].split("/").pop()||"index.html").replace(/\.html$/,"");
const topics=$$("#side .part li a").map(a=>({slug:slugOf(a.getAttribute("href")),el:a}));
const parts=$$("#side .part").map(p=>({name:$("h4",p).textContent.replace(/^PART\s*\d+\s*/i,"").trim(),num:($("h4 .mono",p)||{}).textContent||"",slugs:$$("li a",p).map(a=>slugOf(a.getAttribute("href")))}));
const NS=(window.MG_SLIDES&&MG_SLIDES.ids||[]).length;
const here=slugOf(location.pathname);
let read=get("mg-read");

/* mark this topic as read once you reach the end of the page */
if(topics.some(t=>t.slug===here)){
  const check=()=>{
    if(innerHeight+scrollY>=document.documentElement.scrollHeight-320&&!read.has(here)){read.add(here);put("mg-read",read);paint()}
  };
  addEventListener("scroll",check,{passive:true});setTimeout(check,600);
}

const pageSlides=(window.MG_SLIDES&&MG_SLIDES.pages)||{};
function ringPaint(sl){
  $$("#side .part").forEach(pt=>{
    const slugs=$$("li a",pt).map(a=>slugOf(a.getAttribute("href")));
    let tot=0,got=0;
    slugs.forEach(sg=>{tot++;if(read.has(sg))got++;(pageSlides[sg]||[]).forEach(i=>{tot++;if(sl.has(i))got++})});
    const pc=tot?Math.round(100*got/tot):0;
    const fg=$(".ring .fg",pt);if(fg)fg.style.strokeDashoffset=String(100-pc);
    pt.classList.toggle("full",pc>=100);
    const nm=($(".nm",pt)||{}).textContent||"";
    $("h4",pt).title=`${nm}: ${pc}%`;pt.dataset.pc=pc;
  });
}
function paint(){
  read=get("mg-read");
  const sl=get("mg-slides"),ids=(window.MG_SLIDES&&MG_SLIDES.ids)||[];
  const sd=ids.filter(i=>sl.has(i)).length, tr=topics.filter(t=>read.has(t.slug)).length;
  const tot=NS+topics.length, pct=tot?Math.round(100*(sd+tr)/tot):0;
  const chip=$("#progChip");if(chip){chip.textContent=pct+"%";chip.classList.toggle("full",pct>=100)}
  topics.forEach(t=>t.el.classList.toggle("read",read.has(t.slug)));
  ringPaint(sl);
  const P=$("#pcPct");if(P){
    P.textContent=pct+"%";$("#pcBar").style.width=pct+"%";
    const labs=get("mg-labs").size;
    $("#pcLine").textContent=`Slides ${sd} / ${NS} · Topics ${tr} / ${topics.length} · Lab exercises solved ${labs}`;
    $("#pcParts").innerHTML=parts.map(p=>{const n=p.slugs.filter(s=>read.has(s)).length;
      return `<li class="${n===p.slugs.length?"ok":""}"><span class="mono">${p.num}</span><b>${p.name}</b><i>${n} / ${p.slugs.length}</i></li>`}).join("");
  }
}
const R=$("#pcReset");
if(R)R.onclick=()=>{if(!confirm("Reset all progress saved on this device?"))return;["mg-read","mg-slides","mg-slides-off"].forEach(k=>{try{localStorage.removeItem(k)}catch(e){}});read=new Set();paint();location.reload()};
/* shrinkable panels (wide screens): the choice is remembered on this device */
const ROOT=document.documentElement;
const mini=(btn,cls,key,label)=>{
  if(!btn)return;
  const sync=()=>{const on=ROOT.classList.contains(cls);btn.setAttribute("aria-expanded",String(!on));btn.setAttribute("aria-label",(on?"Expand ":"Shrink ")+label);btn.title=on?"Expand":"Shrink"};
  btn.onclick=()=>{const on=!ROOT.classList.contains(cls);ROOT.classList.toggle(cls,on);try{localStorage.setItem(key,on?"1":"0")}catch(e){}sync()};
  sync();
};
mini($("#sideMini"),"side-mini","mg-side-mini","topics panel");
mini($("#rcMini"),"rc-mini","mg-rc-mini","side panel");
$$("#side .part h4").forEach(h=>h.addEventListener("click",e=>{if(ROOT.classList.contains("side-mini")){e.preventDefault();ROOT.classList.remove("side-mini");try{localStorage.setItem("mg-side-mini","0")}catch(x){}const b=$("#sideMini");if(b)b.setAttribute("aria-label","Shrink topics panel")}}));
addEventListener("storage",paint);
paint();setInterval(paint,1500);
})();
