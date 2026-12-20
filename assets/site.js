/* UXD.guide — shared script. Every page loads this once, last in <body>.
   Data comes from window.MG (set per page) and the per-language data files. */
{
const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
const esc=t=>String(t).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
/* Unicode super/subscripts to <sup>/<sub>, same rules as the build's typeset.py */
const TS_SUP="⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻⁼⁽⁾ⁿⁱᵃᵇᶜᵈᵉᶠᵍʰʲᵏˡᵐᵒᵖʳˢᵗᵘᵛʷˣʸᶻ",TS_SUPV="0123456789+−=()niabcdefghjklmoprstuvwxyz",TS_SUB="₀₁₂₃₄₅₆₇₈₉₊₋₌₍₎ₐₑₒₓₕₖₗₘₙₚₛₜᵢⱼᵣᵤᵥ",TS_SUBV="0123456789+−=()aeoxhklmnpstijruv";
const ts=h=>String(h).replace(/[ḠĒ]/g,c=>`<span class="ol">${c==="Ḡ"?"G":"E"}</span>`).replace(/(\S)\u0304/g,'<span class="ol">$1</span>')
  .replace(new RegExp(`[${TS_SUP}]+`,"g"),m=>"<sup>"+[...m].map(c=>TS_SUPV[TS_SUP.indexOf(c)]).join("")+"</sup>")
  .replace(new RegExp(`[${TS_SUB}]+`,"g"),m=>"<sub>"+[...m].map(c=>TS_SUBV[TS_SUB.indexOf(c)]).join("")+"</sub>");

const MG=window.MG||{}, T=MG.t||{}, root=document.documentElement;
const store={get(k){try{return localStorage.getItem(k)}catch(e){return null}},set(k,v){try{localStorage.setItem(k,v)}catch(e){}}};
const reduce=matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ---------- theme ---------- */
{const t=store.get("mg-theme");if(t)root.dataset.theme=t;else if(matchMedia("(prefers-color-scheme: dark)").matches)root.dataset.theme="dark";
 const b=$("#theme");if(b)b.onclick=()=>{root.dataset.theme=root.dataset.theme==="dark"?"light":"dark";store.set("mg-theme",root.dataset.theme)};}

/* ---------- side menu ---------- */
const side=$("#side"),scrim=$("#scrim"),mb=$("#menuBtn");
const setMenu=o=>{if(!side)return;side.classList.toggle("open",o);scrim.classList.toggle("on",o);mb&&mb.setAttribute("aria-expanded",o)};
if(mb)mb.onclick=()=>setMenu(!side.classList.contains("open"));
if(scrim)scrim.onclick=()=>setMenu(false);

/* ---------- hide or show the sidebar on desktop ---------- */
{const R=document.documentElement,desk=matchMedia("(min-width:1080px)");
 const sync=()=>{if(!mb)return;if(desk.matches){const h=R.classList.contains("side-hidden");mb.setAttribute("aria-expanded",String(!h));mb.setAttribute("aria-label",h?"Show topics":"Hide topics");mb.title=h?"Show topics":"Hide topics"}else{mb.setAttribute("aria-label","Open topics");mb.removeAttribute("title");mb.setAttribute("aria-expanded",String(!!side&&side.classList.contains("open")))}};
 if(mb)mb.onclick=()=>{if(desk.matches){const h=!R.classList.contains("side-hidden");R.classList.toggle("side-hidden",h);try{localStorage.setItem("mg-side",h?"1":"0")}catch(e){}sync()}else setMenu(!side.classList.contains("open"))};
 try{desk.addEventListener("change",sync)}catch(e){desk.addListener&&desk.addListener(sync)}
 sync()}
{const cur=$(".part a[aria-current]");if(cur&&side&&innerWidth>=1080){const r=cur.getBoundingClientRect();if(r.top>innerHeight*.7)side.scrollTop=r.top-innerHeight/2}}

/* ---------- reading depth ---------- */
{const q=$("#lvQuick"),f=$("#lvFull");
 const set=on=>{document.body.classList.toggle("quick",on);if(q){q.setAttribute("aria-pressed",on);f.setAttribute("aria-pressed",!on)}store.set("mg-depth",on?"quick":"full")};
 if(q){q.onclick=()=>set(true);f.onclick=()=>set(false);set(store.get("mg-depth")==="quick")}}

/* ---------- tables: label cells for phone layout ---------- */
$$(".tbl-wrap").forEach(w=>{const t=$("table",w);if(!t)return;const hr=t.tHead&&t.tHead.rows[0];if(!hr)return;
  let cols=0;[...hr.cells].forEach(c=>cols+=c.colSpan);
  if(cols>4||w.classList.contains("noscroll-off"))return;
  w.classList.add("stack");
  [...t.tBodies].forEach(b=>[...b.rows].forEach(r=>{let i=0;[...r.cells].forEach(c=>{let k=0,lab="";for(const h of hr.cells){if(i>=k&&i<k+h.colSpan){lab=h.textContent.trim();break}k+=h.colSpan}
    c.dataset.l=lab;if(!c.querySelector(":scope>span.cv")){const s=document.createElement("span");s.className="cv";while(c.firstChild)s.appendChild(c.firstChild);c.appendChild(s)}i+=c.colSpan})}))});

/* ---------- glossary tooltips ---------- */
const GL=window.MG_GLOSS||{};
const pop=document.createElement("div");pop.className="tip-pop";pop.setAttribute("role","tooltip");document.body.appendChild(pop);
let popFor=null,shownAt=0,shownY=0,touchAt=0;
const showTip=el=>{const g=GL[el.dataset.g];if(!g)return;if(popFor!==el)shownAt=Date.now();popFor=el;shownY=scrollY;
  pop.innerHTML=`<b>${esc(g.t)}</b>${esc(g.d)}${g.u?` <a href="${esc(MG.base+g.u)}">${esc(T.more||"More")} →</a>`:""}`;pop.classList.add("on");
  const r=el.getBoundingClientRect(),w=pop.offsetWidth,h=pop.offsetHeight;
  let x=Math.min(Math.max(10,r.left+r.width/2-w/2),innerWidth-w-10),y=r.top-h-10;if(y<80)y=r.bottom+10;
  pop.style.left=x+"px";pop.style.top=y+"px"};
const hideTip=()=>{pop.classList.remove("on");popFor=null};
$$("dfn[data-g]").forEach(d=>{d.tabIndex=0;d.addEventListener("mouseenter",()=>showTip(d));d.addEventListener("focus",()=>showTip(d));
  d.addEventListener("pointerdown",e=>{if(e.pointerType!=="mouse")touchAt=Date.now()});
  d.addEventListener("mouseleave",()=>{if(Date.now()-touchAt<1500)return;setTimeout(()=>{if(!pop.matches(":hover"))hideTip()},120)});d.addEventListener("blur",()=>setTimeout(()=>{if(!pop.contains(document.activeElement))hideTip()},120));
  d.addEventListener("click",e=>{e.stopPropagation();(popFor===d&&Date.now()-shownAt>450)?hideTip():showTip(d)})});
pop.addEventListener("mouseleave",hideTip);
document.addEventListener("click",e=>{if(popFor&&!pop.contains(e.target))hideTip()});
addEventListener("scroll",()=>{if(popFor&&Math.abs(scrollY-shownY)>60)hideTip()},{passive:true});

/* ---------- search ---------- */
{const q=$("#q"),res=$("#res"),IDX=window.MG_INDEX||[];let sel=-1;
 if(q){if(innerWidth<600)q.placeholder="Search";
  const norm=s=>s.toLowerCase().normalize("NFKD").replace(/[̀-ͯ]/g,"");
  const run=()=>{const v=norm(q.value.trim());sel=-1;if(!v){res.classList.remove("on");return}
    const words=v.split(/\s+/);
    const hits=IDX.map(e=>{const t=norm(e.t),d=norm(e.d||"");let s=0;for(const w of words){if(t===w)s+=10;else if(t.startsWith(w))s+=6;else if(t.includes(w))s+=4;else if(d.includes(w))s+=1;else return null}
      return [s+(e.k==="topic"?1:0),e]}).filter(Boolean).sort((a,b)=>b[0]-a[0]).slice(0,9);
    res.innerHTML=hits.length?hits.map(([,e])=>`<a href="${esc(MG.base+e.u)}"><span class="kind">${esc(T["k_"+e.k]||e.k)}</span><b>${esc(e.t)}</b>${e.d?`<small>${esc(e.d.slice(0,120))}</small>`:""}</a>`).join("")
      :`<div class="none"><small>${esc((T.noHits||"No match for “%s”.").replace("%s",q.value))}</small></div>`;
    res.classList.add("on")};
  q.addEventListener("input",run);q.addEventListener("focus",run);
  q.addEventListener("keydown",e=>{const a=$$("a",res);if(!a.length)return;
    if(e.key==="ArrowDown"||e.key==="ArrowUp"){e.preventDefault();sel=(sel+(e.key==="ArrowDown"?1:-1)+a.length)%a.length;a.forEach((x,i)=>x.classList.toggle("sel",i===sel));a[sel].scrollIntoView({block:"nearest"})}
    if(e.key==="Enter"){e.preventDefault();(a[sel]||a[0]).click()}});
  document.addEventListener("click",e=>{if(!e.target.closest(".search"))res.classList.remove("on")});
  addEventListener("keydown",e=>{if(e.key==="/"&&document.activeElement.tagName!=="INPUT"&&document.activeElement.tagName!=="TEXTAREA"){e.preventDefault();q.focus()}});
 }}
addEventListener("keydown",e=>{if(e.key==="Escape"){setMenu(false);hideTip();const r=$("#res");r&&r.classList.remove("on")}});

/* ---------- practice: show / hide all ---------- */
$$("[data-open-all]").forEach(b=>b.onclick=()=>$$(b.dataset.openAll==="1"?".q details":".q details").forEach(d=>d.open=b.dataset.openAll==="1"));

/* ---------- quizzes ---------- */
const quiz=(el,items)=>{let got=0,done=0;const sc=el.parentElement.querySelector(".score")||el.closest("section")?.querySelector(".score");
  el.innerHTML=items.map((x,i)=>`<div class="qz" data-i="${i}"><p>${x.q}</p><div class="opts">${x.o.map((o,j)=>`<button type="button" data-j="${j}"><span class="l">${"ABCDE"[j]}</span><span>${o}</span></button>`).join("")}</div><div class="fb" aria-live="polite"></div></div>`).join("");
  el.addEventListener("click",e=>{const b=e.target.closest(".opts button");if(!b)return;const qd=b.closest(".qz"),x=items[+qd.dataset.i];if(qd.dataset.done)return;
    qd.dataset.done=1;done++;const ok=+b.dataset.j===x.a;if(ok)got++;
    $$(".opts button",qd).forEach(o=>{if(+o.dataset.j===x.a)o.classList.add("right")});if(!ok)b.classList.add("wrong");
    const fb=$(".fb",qd);fb.innerHTML=`<b class="${ok?"ok":"no"}">${ok?(T.right||"Correct."):(T.wrong||"Not quite.")}</b> ${x.w}${x.from?` <a href="${esc(x.from)}">${esc(x.fromT)}</a>`:""}`;fb.classList.add("on");
    if(sc)sc.textContent=`${got} / ${items.length}`})};
$$(".quiz[data-quiz]").forEach(el=>{try{quiz(el,JSON.parse(el.dataset.quiz))}catch(e){el.textContent="Quiz failed to load."}});

/* ---------- hero ghost: shrink until it touches no text ---------- */
{const g=$(".hero .ghost");if(g){const hero=g.parentElement;
 const fit=()=>{g.style.fontSize="";g.style.display="";if(getComputedStyle(g).display==="none")return;
  const texts=[...hero.querySelectorAll(".crumb>*,h1,.lede,.meta>*,.layers")].flatMap(e=>{const r=document.createRange();r.selectNodeContents(e);return[...r.getClientRects(),e.getBoundingClientRect()].filter(x=>x.width)});
  let fs=parseFloat(getComputedStyle(g).fontSize);
  const hit=()=>{const b=g.getBoundingClientRect();return texts.some(t=>t.left<b.right+12&&b.left-12<t.right&&t.top<b.bottom+6&&b.top-6<t.bottom)};
  let n=0;while(hit()&&fs>40&&n<40){fs*=.9;g.style.fontSize=fs+"px";n++}
  if(hit())g.style.display="none"};
 fit();addEventListener("resize",fit);document.fonts&&document.fonts.ready.then(fit)}}

/* ---------- reveal, progress, toc ---------- */
{const els=$$(".reveal");
 if("IntersectionObserver" in window&&!reduce){const io=new IntersectionObserver(es=>es.forEach(en=>{if(en.isIntersecting){en.target.classList.add("in");io.unobserve(en.target)}}),{threshold:.04,rootMargin:"0px 0px -5% 0px"});els.forEach(s=>io.observe(s))}
 else els.forEach(s=>s.classList.add("in"));
 if(location.hash)els.forEach(s=>s.classList.add("in"));
 const prog=$("#prog"),links=$$("#toc a");
 const onScroll=()=>{const h=document.documentElement;if(prog)prog.style.width=(h.scrollTop/((h.scrollHeight-h.clientHeight)||1)*100)+"%";
   let cur="";for(const a of links){const s=document.getElementById(a.getAttribute("href").slice(1));if(s&&s.offsetParent!==null&&s.getBoundingClientRect().top<170)cur=a.getAttribute("href")}
   links.forEach(a=>a.classList.toggle("on",a.getAttribute("href")===cur))};
 addEventListener("scroll",onScroll,{passive:true});onScroll();}

/* =====================================================================
   WIDGETS — each reads its own data-* and builds inside its element
   ===================================================================== */
const W={};
const stepper=(id,val,min=0,max=999,label="")=>`<div class="num-in"><label for="${id}">${label}</label><div class="stepper"><button type="button" data-st="-1" aria-label="minus">−</button><input id="${id}" type="number" inputmode="numeric" min="${min}" max="${max}" value="${val}"><button type="button" data-st="1" aria-label="plus">+</button></div></div>`;
const wireSteppers=(el,cb)=>{$$(".stepper",el).forEach(s=>{const i=$("input",s);$$("button",s).forEach(b=>b.onclick=()=>{const v=Math.min(+i.max,Math.max(+i.min,(+i.value||0)+ +b.dataset.st));i.value=v;cb()});i.addEventListener("input",cb)})};
const num=(el,id)=>{const v=+$("#"+id,el).value;return isFinite(v)?v:0};
const r3=v=>Math.round(v*1000)/1000;
function gcd(a,b){a=Math.abs(a);b=Math.abs(b);while(b){[a,b]=[b,a%b]}return a||1}
const frac=(n,d)=>{if(!d)return "undefined";const g=gcd(n,d);n/=g;d/=g;return d===1?String(n):`${n}/${d} ≈ ${r3(n/d)}`};

/* --- cyclomatic complexity explorer --- */
W["cc-explorer"]=el=>{
 const EX=[
  {name:"Straight line",code:[["read(x);",1],["y = x * 2;",2],["print(y);",3]],nodes:{1:[140,60],2:[140,160],3:[140,260]},edges:[[1,2],[2,3]],dec:[]},
  {name:"If–else",code:[["read(score);",1],["<k>if</k> (score >= 50)",2,1],["  grade = \"Pass\";",3],["<k>else</k>",0],["  grade = \"Fail\";",4],["print(grade);",5]],
   nodes:{1:[140,36],2:[140,104],3:[75,180],4:[205,180],5:[140,262]},edges:[[1,2],[2,3],[2,4],[3,5],[4,5]],dec:[2]},
  {name:"Loop with an if",code:[["s = 0;",1],["<k>while</k> (i < n) {",2,1],["  <k>if</k> (a[i] > 0)",3,1],["    s += a[i];",4],["  <k>else</k> s -= 1;",5],["  i++;",6],["}",0],["<k>return</k> s;",7]],
   nodes:{1:[120,26],2:[120,86],3:[120,148],4:[80,204],5:[160,204],6:[120,256],7:[236,300]},edges:[[1,2],[2,3],[3,4],[3,5],[4,6],[5,6],[6,2,[-4,170]],[2,7,[262,96]]],dec:[2,3]},
  {name:"strncat (real code)",code:[["<k>char</k> *temp = dest;",1],["<k>if</k> (count) {",1,1],["  <k>while</k> (*dest)",2,1],["    dest++;",3],["  <k>while</k> ((*dest++ = *src++)) {",4,1],["    <k>if</k> (--count == 0) {",5,1],["      *dest = '\\0'; <k>break</k>;",6],["    }",0],["  }",0],["}",0],["<k>return</k> temp;",7]],
   nodes:{1:[120,28],2:[120,92],3:[36,92],4:[120,164],5:[120,228],6:[208,262],7:[120,300]},edges:[[1,2],[2,3,[78,64]],[3,2,[78,120]],[2,4],[4,5],[5,6],[5,4,[166,196]],[6,7],[4,7,[-6,232]],[1,7,[272,166]]],dec:[1,2,4,5]}];
 el.innerHTML=`<div class="tabs" role="tablist">${EX.map(x=>`<button type="button" role="tab">${esc(x.name)}</button>`).join("")}</div>
  <div class="lab-body"><div class="code" aria-label="Program code"></div><div class="graph"><svg viewBox="0 0 280 320" role="img" aria-label="Control flow graph"></svg></div></div>
  <div class="modes"><button class="chip" data-m="e" type="button">Count edges and nodes</button><button class="chip" data-m="d" type="button">Count decisions</button><span class="calc-line" aria-live="polite"></span></div>
  <div class="readout"><div><b data-r="n">0</b><span class="mono">nodes n</span></div><div><b data-r="e">0</b><span class="mono">edges e</span></div><div><b data-r="d">0</b><span class="mono">decisions</span></div><div class="key"><b data-r="v">0</b><span class="mono">V(g)</span></div></div>`;
 const svg=$("svg",el),codeEl=$(".code",el),R=13,rd=k=>$(`[data-r="${k}"]`,el);let cur=0,timers=[],mode=null;
 const pt=(a,b,d)=>{const dx=b[0]-a[0],dy=b[1]-a[1],L=Math.hypot(dx,dy);return[a[0]+dx/L*d,a[1]+dy/L*d]};
 const path=(e,ex)=>{const A=ex.nodes[e[0]],B=ex.nodes[e[1]],f=v=>v.toFixed(1);if(e[2]){const C=e[2],s=pt(A,C,R),t=pt(B,C,R+3);return`M${f(s[0])} ${f(s[1])} Q${C[0]} ${C[1]} ${f(t[0])} ${f(t[1])}`}const s=pt(A,B,R),t=pt(B,A,R+3);return`M${f(s[0])} ${f(s[1])} L${f(t[0])} ${f(t[1])}`};
 const clear=()=>{timers.forEach(clearTimeout);timers=[]};
 const mid="mgah"+Math.random().toString(36).slice(2,7);
 function render(i){clear();cur=i;const ex=EX[i];
  $$(".tabs button",el).forEach((b,j)=>b.setAttribute("aria-selected",j===i));
  codeEl.innerHTML=ex.code.map(c=>`<div data-n="${c[1]}"${c[2]?' data-d="1"':""}><span class="cl">${esc(c[0]).replace(/&lt;k&gt;(.*?)&lt;\/k&gt;/g,'<span class="k">$1</span>')}</span></div>`).join("");
  svg.innerHTML=`<defs><marker id="${mid}" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0 10 5 0 10z" fill="context-stroke"/></marker></defs><g class="draw">${ex.edges.map((e,k)=>`<path class="g-e" d="${path(e,ex)}" marker-end="url(#${mid})" style="--dl:${k*60}ms"/>`).join("")}</g>`+
   Object.entries(ex.nodes).map(([id,p])=>`<g class="g-n" data-n="${id}" tabindex="0" role="button" aria-label="Node ${id}"><circle cx="${p[0]}" cy="${p[1]}" r="${R}"/><text x="${p[0]}" y="${p[1]}">${id}</text></g>`).join("");
  $$(".g-e",svg).forEach(p=>p.style.setProperty("--len",Math.ceil(p.getTotalLength())));
  const n=Object.keys(ex.nodes).length,e=ex.edges.length,d=ex.dec.length;
  rd("n").textContent=n;rd("e").textContent=e;rd("d").textContent=d;rd("v").textContent=e-n+2;
  $(".calc-line",el).innerHTML=`${e} − ${n} + 2 = <b>${e-n+2}</b> · ${d} + 1 = <b>${d+1}</b>`;
  setMode(null);
  const hl=(nn,on)=>{if(!+nn)return;$$(`.g-n[data-n="${nn}"]`,svg).forEach(g=>g.classList.toggle("hl",on));$$(`div[data-n="${nn}"]`,codeEl).forEach(l=>l.classList.toggle("hl",on))};
  [...$$(".g-n",svg),...$$("div",codeEl)].forEach(x=>{const nn=x.dataset.n;x.addEventListener("mouseenter",()=>hl(nn,true));x.addEventListener("mouseleave",()=>hl(nn,false));x.addEventListener("focus",()=>hl(nn,true));x.addEventListener("blur",()=>hl(nn,false));
   x.addEventListener("click",()=>{$$(".hl",el).forEach(z=>z.classList.remove("hl"));hl(nn,true)})})}
 function setMode(m){clear();mode=m;$$(".modes .chip",el).forEach(c=>c.classList.toggle("on",c.dataset.m===m));el.classList.toggle("show-d",m==="d");
  $$(".lit,.dec",svg).forEach(x=>x.classList.remove("lit","dec"));const ex=EX[cur],sp=reduce?0:140;
  if(m==="e"){const es=$$(".g-e",svg),ns=$$(".g-n",svg);let c=0;rd("e").textContent=0;rd("n").textContent=0;
   ns.forEach((g,k)=>timers.push(setTimeout(()=>{g.classList.add("lit");rd("n").textContent=k+1},k*sp)));const off=ns.length*sp+(reduce?0:150);
   es.forEach((p,k)=>timers.push(setTimeout(()=>{p.classList.add("lit");rd("e").textContent=++c},off+k*sp)));
   timers.push(setTimeout(()=>ns.forEach(g=>g.classList.remove("lit")),off+es.length*sp+600))}
  if(m==="d"){rd("d").textContent=0;ex.dec.forEach((id,k)=>timers.push(setTimeout(()=>{const g=$(`.g-n[data-n="${id}"]`,svg);g&&g.classList.add("dec");rd("d").textContent=k+1},k*(reduce?0:220))))}}
 $$(".modes .chip",el).forEach(c=>c.onclick=()=>setMode(mode===c.dataset.m?null:c.dataset.m));
 $$(".tabs button",el).forEach((b,i)=>b.onclick=()=>render(i));
 render(+(el.dataset.start||1));
};

/* --- CC risk slider --- */
W["cc-risk"]=el=>{
 const BANDS=[[4,"Simple","Low risk"],[10,"Well-structured and stable","Low risk"],[20,"More complex","Moderate risk"],[50,"Complex, worrisome","High risk"],[100,"Error-prone, untestable","Very high risk"]];
 el.innerHTML=`<div class="lab-pad"><div class="risk-top"><div><div class="big" data-o="v">8</div><span class="mono">cyclomatic complexity</span></div><div class="verdict"><b data-o="b"></b><span data-o="r"></span></div></div>
  <div class="track"><div class="bands" aria-hidden="true"><i style="width:3.5%;background:var(--ok);opacity:.5"></i><i style="width:6.1%;background:var(--ok);opacity:.85"></i><i style="width:10.1%;background:var(--amber)"></i><i style="width:30.3%;background:#df5a2c"></i><i style="width:50%;background:var(--red)"></i></div>
  <input type="range" min="1" max="100" value="8" aria-label="Cyclomatic complexity value"></div>
  <div class="scale" aria-hidden="true"><span style="left:0">1</span><span style="left:9.1%">10</span><span style="left:19.2%">20</span><span style="left:49.5%">50</span><span style="left:100%">100</span></div>
  <div class="fixrow"><span class="mono">bad fix probability</span><div class="meter"><i></i></div><b data-o="f"></b></div></div>`;
 const inp=$("input",el),o=k=>$(`[data-o="${k}"]`,el);
 const fix=v=>v<=10?[5,"5%"]:v>=20&&v<=30?[20,"20%"]:v>50&&v<95?[40,"40%"]:v>=95?[60,"≈ 60% (approaching 100)"]:[0,"not listed for this range"];
 const up=()=>{const v=+inp.value,b=BANDS.find(x=>v<=x[0]),f=fix(v);o("v").textContent=v;o("b").textContent=b[1];o("r").textContent=b[2];$(".meter i",el).style.width=f[0]+"%";o("f").textContent=f[1]};
 inp.oninput=up;up();
};

/* --- inheritance tree (DIT, NOC, NAC, NDC) --- */
W["tree"]=el=>{
 const N={A:[150,30],J:[380,30],B:[70,105],K:[380,105],D:[70,180],C:[290,180],E:[30,255],F:[110,255],G:[220,255],H:[290,255],I:[360,255]};
 const P={A:[],J:[],B:["A"],K:["J"],D:["B"],C:["A","K"],E:["D"],F:["D"],G:["C"],H:["C"],I:["C"]};
 const EDGES=[[70,91,138,45,1],[290,166,162,45,1],[380,91,380,45,1],[70,166,70,120,1],[290,166,380,120,1],[30,241,30,218,0],[110,241,110,218,0],[30,218,110,218,0],[70,218,70,195,1],[220,241,220,218,0],[290,241,290,218,0],[360,241,360,218,0],[220,218,360,218,0],[290,218,290,195,1]];
 const mid="mgtri"+Math.random().toString(36).slice(2,7);
 el.innerHTML=`<div class="tree-wrap"><div class="lab-pad"><svg viewBox="0 0 440 285" role="img" aria-label="Inheritance tree"><defs><marker id="${mid}" viewBox="0 0 12 12" refX="11" refY="6" markerWidth="11" markerHeight="11" orient="auto-start-reverse"><path d="M1 1 L11 6 L1 11 Z" fill="var(--card)" stroke="var(--ink)" stroke-width="1.5"/></marker></defs>
  <g fill="none" stroke="var(--ink)" stroke-width="1.6">${EDGES.map(e=>`<line x1="${e[0]}" y1="${e[1]}" x2="${e[2]}" y2="${e[3]}"${e[4]?` marker-end="url(#${mid})"`:""}/>`).join("")}</g>
  ${Object.keys(N).map(k=>`<g class="node" data-k="${k}" tabindex="0" role="button" aria-label="Class ${k}"><rect x="${N[k][0]-23}" y="${N[k][1]-14}" width="46" height="28" rx="5"/><text x="${N[k][0]}" y="${N[k][1]+6}" text-anchor="middle">${k}</text></g>`).join("")}</svg>
  <div class="legend"><span><i style="background:var(--red);border-color:var(--red)"></i>selected</span><span><i style="background:var(--blue-soft);border-color:var(--blue)"></i>ancestors</span><span><i style="background:var(--amber-soft);border-color:var(--amber)"></i>descendants</span></div></div>
  <div class="tree-side" aria-live="polite"><div class="mono">Class</div><div class="big" data-o="k">C</div>
  <div class="readout" style="border:1px solid var(--hair);border-radius:14px;margin-top:14px"><div><b data-o="dit"></b><span class="mono">DIT</span></div><div><b data-o="noc"></b><span class="mono">NOC</span></div><div><b data-o="nac"></b><span class="mono">NAC</span></div><div class="key"><b data-o="ndc"></b><span class="mono">NDC</span></div></div>
  <div class="why-t" data-o="why"></div></div></div>`;
 const anc=k=>{const s=[];(function w(x){P[x].forEach(p=>{if(!s.includes(p)){s.push(p);w(p)}})})(k);return s};
 const kids=k=>Object.keys(P).filter(c=>P[c].includes(k));
 const desc=k=>{const s=[];(function w(x){kids(x).forEach(c=>{if(!s.includes(c)){s.push(c);w(c)}})})(k);return s};
 const dit=k=>P[k].length?1+Math.max(...P[k].map(dit)):0;
 const o=k=>$(`[data-o="${k}"]`,el);
 const pick=k=>{const a=anc(k),d=desc(k),ch=kids(k);
  $$(".node",el).forEach(g=>{const x=g.dataset.k;g.setAttribute("class","node"+(x===k?" sel":a.includes(x)?" anc":d.includes(x)?" desc":""))});
  o("k").textContent=k;o("dit").textContent=dit(k);o("noc").textContent=ch.length;o("nac").textContent=a.length;o("ndc").textContent=d.length;
  o("why").innerHTML=`<b>Ancestors:</b> ${a.join(", ")||"none"}<br><b>Children:</b> ${ch.join(", ")||"none"}<br><b>All descendants:</b> ${d.join(", ")||"none"}`};
 $$(".node",el).forEach(g=>{g.onclick=()=>pick(g.dataset.k);g.onkeydown=e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();pick(g.dataset.k)}}});
 pick("C");
};

/* --- cohesion calculator --- */
W["cohesion"]=el=>{
 const presets={"Example class":"m1: a1 a2\nm2: a1\nm3: a3\nm4: a4\ncalls: m2>m3, m4>m3","TCC vs LCC example":"m1: a1 a2\nm2: a1 a3\nm3: a3\nm4: a4","Practice Q31":"m1: a1 a2\nm2: a2 a3\nm3: a4\nm4: a4\nm5: a5\ncalls: m3>m5"};
 el.innerHTML=`<div class="lab-pad calc-grid"><div><label class="mono" for="coh-in">Class description</label><textarea id="coh-in" class="ta" spellcheck="false"></textarea>
  <p class="mono" style="margin:8px 0">one method per line as m1: a1 a2 · calls as calls: m2&gt;m3 · unused attributes as attrs: a5</p>
  <div class="toolbar">${Object.keys(presets).map(k=>`<button type="button" class="chip" data-p="${esc(k)}">${esc(k)}</button>`).join("")}</div></div>
  <div><table class="kv"><tbody></tbody></table></div></div>`;
 const ta=$("textarea",el),out=$("tbody",el);
 function calc(text){const sets={},order=[],calls=[];let extra=[];
  text.split(/\n/).forEach(l=>{l=l.trim();if(!l)return;const m=l.match(/^([^:]+):\s*(.*)$/);if(!m)return;const k=m[1].trim(),v=m[2].trim();
   if(/^calls$/i.test(k)){v.split(/[,\s]+/).filter(Boolean).forEach(p=>{const ab=p.split(/->|>/);if(ab[0]&&ab[1])calls.push([ab[0].trim(),ab[1].trim()])});return}
   if(/^attrs$/i.test(k)){extra=v.split(/[,\s]+/).filter(Boolean);return}
   if(!sets[k])order.push(k);sets[k]=new Set(v.split(/[,\s]+/).filter(Boolean))});
  calls.forEach(c=>c.forEach(x=>{if(!sets[x]){sets[x]=new Set();order.push(x)}}));
  const n=order.length,attrs=new Set(extra);order.forEach(k=>sets[k].forEach(a=>attrs.add(a)));const A=attrs.size,pairs=n*(n-1)/2;
  const inter=(s,t)=>{let c=0;s.forEach(x=>{if(t.has(x))c++});return c};
  const uf=()=>{const p={};order.forEach(k=>p[k]=k);const f=x=>p[x]===x?x:(p[x]=f(p[x]));return{f,u:(a,b)=>{p[f(a)]=f(b)}}};
  const comps=u=>{const g={};order.forEach(k=>{const r=u.f(k);(g[r]=g[r]||[]).push(k)});return Object.values(g)};
  let Q=0,Pn=0;const u3=uf(),u4=uf();
  for(let i=0;i<n;i++)for(let j=i+1;j<n;j++){const a=order[i],b=order[j];if(inter(sets[a],sets[b])){Q++;u3.u(a,b);u4.u(a,b)}else Pn++}
  calls.forEach(c=>u4.u(c[0],c[1]));
  const exp={};order.forEach(k=>{const seen=new Set([k]),st=[k],s=new Set(sets[k]);while(st.length){const x=st.pop();calls.forEach(c=>{if(c[0]===x&&!seen.has(c[1])){seen.add(c[1]);st.push(c[1]);sets[c[1]].forEach(z=>s.add(z))}})}exp[k]=s});
  let T=0;const ul=uf();for(let i=0;i<n;i++)for(let j=i+1;j<n;j++){if(inter(exp[order[i]],exp[order[j]])){T++;ul.u(order[i],order[j])}}
  let L=0;for(let i=0;i<n;i++)for(let j=i+1;j<n;j++)if(ul.f(order[i])===ul.f(order[j]))L++;
  let S=0;order.forEach(k=>S+=sets[k].size);
  let cn=0,cd=1;for(let i=0;i<n;i++)for(let j=i+1;j<n;j++){const x1=sets[order[i]],x2=sets[order[j]],un=new Set([...x1,...x2]).size;if(un){const a=inter(x1,x2);cn=cn*un+a*cd;cd=cd*un;const g=gcd(cn,cd);cn/=g;cd/=g}}
  return{n,A,pairs,P:Pn,Q,L3:comps(u3),L4:comps(u4),S,T,L,L5:n>1&&A?[n*A-S,A*(n-1)]:null,Coh:n&&A?[S,n*A]:null,CC:pairs?[cn,cd*pairs]:null}}
 const grp=c=>c.map(g=>"{"+g.map(esc).join(", ")+"}").join(" ");
 const f=x=>x?frac(x[0],x[1]):"undefined";
 const run=()=>{const r=calc(ta.value);if(r.n<2){out.innerHTML=`<tr><td colspan="2">Add at least two methods, e.g. <code>m1: a1 a2</code></td></tr>`;return}
  const rows=[["m · a · pairs",`${r.n} · ${r.A} · ${r.pairs}`],["LCOM1 = |P|",r.P],["LCOM2",`${Math.max(r.P-r.Q,0)} (|P| ${r.P} − |Q| ${r.Q})`],["LCOM3",`${r.L3.length} ${grp(r.L3)}`],["LCOM4",`${r.L4.length} ${grp(r.L4)}`],
   ["Σp(Aᵢ)",r.S],["LCOM5",f(r.L5)],["Coh",f(r.Coh)],["TCC",frac(r.T,r.pairs)],["LCC",frac(r.L,r.pairs)],["CC",f(r.CC)]];
  out.innerHTML=rows.map(x=>`<tr><td>${x[0]}</td><td>${x[1]}</td></tr>`).join("")};
 ta.value=presets["Example class"];run();ta.addEventListener("input",run);
 $$("[data-p]",el).forEach(b=>b.onclick=()=>{ta.value=presets[b.dataset.p];run()});
};

/* --- package instability + package cohesion --- */
W["instability"]=el=>{
 el.innerHTML=`<div class="lab-pad"><div class="grid-in">${stepper("ins-ca",3,0,99,"Ca · classes outside that depend in")}${stepper("ins-ce",1,0,99,"Ce · classes inside that depend out")}</div>
  <div class="risk-top" style="margin-top:20px"><div><div class="big" data-o="i"></div><span class="mono">instability I = Ce / (Ca + Ce)</span></div><div class="verdict"><b data-o="v"></b><span data-o="s"></span></div></div>
  <div class="track" style="height:22px;margin:18px 0 6px"><div class="bands" style="inset:6px 0 auto 0"><i style="width:100%;background:linear-gradient(90deg,var(--ok),var(--amber),var(--red))"></i></div><span data-o="dot" style="position:absolute;top:0;width:22px;height:22px;border-radius:50%;background:var(--bg);border:2px solid var(--ink);transform:translateX(-50%);transition:left .35s"></span></div>
  <div class="scale" style="margin:0"><span style="left:0;transform:none">0 · stable</span><span style="left:100%;transform:translateX(-100%)">unstable · 1</span></div></div>`;
 const o=k=>$(`[data-o="${k}"]`,el);
 const up=()=>{const ca=num(el,"ins-ca"),ce=num(el,"ins-ce");if(ca+ce===0){o("i").textContent="—";o("v").textContent="No couplings";o("s").textContent="I is undefined when Ca + Ce = 0";o("dot").style.left="50%";return}
  const I=ce/(ca+ce);o("i").textContent=frac(ce,ca+ce).split(" ≈")[0];o("dot").style.left=(I*100)+"%";
  o("v").textContent=I===0?"Completely stable":I===1?"Completely unstable":I<.5?"Leaning stable":I>.5?"Leaning unstable":"In the middle";
  o("s").textContent=I<.5?"Many classes depend on it, so changing it is a lot of work":I>.5?"It depends on others; few depend on it":"Equal pull in and out"};
 wireSteppers(el,up);up();
};
W["pkg-cohesion"]=el=>{
 el.innerHTML=`<div class="lab-pad"><div class="grid-in">${stepper("pc-n",5,1,60,"n · classes in the package")}${stepper("pc-c",6,0,999,"actual class couplings (directed)")}</div>
  <div class="risk-top" style="margin-top:18px"><div><div class="big" data-o="c"></div><span class="mono">cohesion = couplings / n(n − 1)</span></div><div class="verdict"><b data-o="max"></b><span>maximum possible couplings</span></div></div>
  <div class="meter" style="margin-top:16px"><i></i></div></div>`;
 const o=k=>$(`[data-o="${k}"]`,el);
 const up=()=>{const n=num(el,"pc-n"),c=num(el,"pc-c"),mx=n*(n-1);o("max").textContent=mx;
  if(!mx){o("c").textContent="—";$(".meter i",el).style.width="0";return}
  const v=Math.min(c,mx)/mx;o("c").textContent=r3(v);$(".meter i",el).style.width=(v*100)+"%";if(c>mx)o("c").textContent="> max"};
 wireSteppers(el,up);up();
};

/* --- class stability (CSM) --- */
W["csm"]=el=>{
 const PROPS=["Class access-level","Class interface name","Inherited class name","Class variable","Class variable access-level","Method signature","Method access-level","Method body"];
 const PRE={"JPanel example":[[1,1],[2,1],[1,1],[3,3],[3,2],[3,2],[3,2],[3,1]],"Practice Q38":[[1,1],[2,1],[1,1],[3,2],[3,1],[4,3],[4,3],[4,3]]};
 el.innerHTML=`<div class="lab-head"><span class="mono">max possible change · number unchanged</span><div class="toolbar" style="margin:0">${Object.keys(PRE).map(k=>`<button class="chip" type="button" data-p="${esc(k)}">${esc(k)}</button>`).join("")}</div></div>
  <div class="tbl-wrap" style="margin:0;border:0;border-radius:0"><table><thead><tr><th>Property</th><th class="c">Max</th><th class="c">Unchanged</th><th class="c">Stab</th></tr></thead><tbody>
  ${PROPS.map((p,i)=>`<tr><td>${p}</td><td class="c"><input class="sel" style="width:64px;text-align:center" type="number" min="0" max="99" data-mx="${i}" aria-label="${p} maximum"></td><td class="c"><input class="sel" style="width:64px;text-align:center" type="number" min="0" max="99" data-un="${i}" aria-label="${p} unchanged"></td><td class="c" data-s="${i}"></td></tr>`).join("")}</tbody></table></div>
  <div class="readout"><div><b data-o="sum"></b><span class="mono">Σ stab</span></div><div><b data-o="cnt"></b><span class="mono">properties</span></div><div class="key"><b data-o="st"></b><span class="mono">class stability</span></div></div>`;
 const set=a=>{a.forEach((v,i)=>{$(`[data-mx="${i}"]`,el).value=v[0];$(`[data-un="${i}"]`,el).value=v[1]});up()};
 const up=()=>{let s=0,c=0;PROPS.forEach((p,i)=>{const mx=+$(`[data-mx="${i}"]`,el).value||0,un=Math.min(+$(`[data-un="${i}"]`,el).value||0,mx),cell=$(`[data-s="${i}"]`,el);
   if(mx>0){const v=un/mx;s+=v;c++;cell.textContent=frac(un,mx).split(" ≈")[0]+(mx>1&&un%mx?` (${r3(v)})`:"")}else cell.textContent="n/a"});
  $(`[data-o="sum"]`,el).textContent=r3(s);$(`[data-o="cnt"]`,el).textContent=c;$(`[data-o="st"]`,el).textContent=c?r3(s/c):"—"};
 $$("input",el).forEach(i=>i.addEventListener("input",up));$$("[data-p]",el).forEach(b=>b.onclick=()=>set(PRE[b.dataset.p]));
 set(PRE["JPanel example"]);
};

/* --- function points --- */
W["fp"]=el=>{
 const TY=[["External inputs",[3,4,6]],["External outputs",[4,5,7]],["External inquiries",[3,4,6]],["External files",[7,10,15]],["Internal files",[5,7,10]]];
 const F=["Backup and recovery","Data communications","Distributed functions","Performance","Heavily used configuration","On-line data entry","Operational ease","On-line update","Complex interface","Complex processing","Reusability","Installation ease","Multiple sites","Facilitate change"];
 const PRE={"Spelling checker (all average)":{c:[[0,2,0],[0,3,0],[0,2,0],[0,2,0],[0,1,0]],f:[3,3,0,5,0,3,3,3,0,5,0,0,0,3]},
  "Spelling checker (2 complex)":{c:[[0,2,0],[0,2,1],[0,2,0],[0,2,0],[0,0,1]],f:[3,3,0,5,0,3,3,3,0,5,0,0,0,3]},
  "Practice Q17":{c:[[0,4,0],[0,4,2],[3,0,0],[0,1,0],[0,2,0]],f:[3,3,3,5,3,3,3,3,3,3,3,3,0,3]}};
 el.innerHTML=`<div class="lab-head"><span class="mono">counts by complexity · technical factors 0–5</span><div class="toolbar" style="margin:0">${Object.keys(PRE).map(k=>`<button class="chip" type="button" data-p="${esc(k)}">${esc(k)}</button>`).join("")}</div></div>
  <div class="tbl-wrap" style="margin:0;border:0;border-radius:0"><table><thead><tr><th>Item type</th><th class="c">Simple</th><th class="c">Average</th><th class="c">Complex</th><th class="c">Points</th></tr></thead><tbody>
  ${TY.map((t,i)=>`<tr><td>${t[0]}</td>${t[1].map((w,j)=>`<td class="c"><input class="sel" style="width:58px;text-align:center" type="number" min="0" max="99" value="0" data-c="${i}-${j}" aria-label="${t[0]} ${["simple","average","complex"][j]}"><div class="mono">×${w}</div></td>`).join("")}<td class="c" data-row="${i}"></td></tr>`).join("")}</tbody></table></div>
  <details class="more" style="margin:12px 16px"><summary>Technical complexity factors (ΣF = <span data-o="sf"></span>)</summary><div class="in"><div class="grid-in">${F.map((f,i)=>`<div class="num-in"><label for="fpf${i}">F${i+1} ${f}</label><select class="sel" id="fpf${i}" data-f="${i}">${[0,1,2,3,4,5].map(v=>`<option${v===3?" selected":""}>${v}</option>`).join("")}</select></div>`).join("")}</div></div></details>
  <div class="readout"><div><b data-o="ufc"></b><span class="mono">UFC</span></div><div><b data-o="tcf"></b><span class="mono">TCF</span></div><div class="key"><b data-o="fp"></b><span class="mono">FP</span></div></div>`;
 const up=()=>{let ufc=0;TY.forEach((t,i)=>{let r=0;t[1].forEach((w,j)=>r+=(+$(`[data-c="${i}-${j}"]`,el).value||0)*w);$(`[data-row="${i}"]`,el).textContent=r;ufc+=r});
  let sf=0;F.forEach((f,i)=>sf+=+$(`[data-f="${i}"]`,el).value);const tcf=.65+.01*sf;
  $(`[data-o="sf"]`,el).textContent=sf;$(`[data-o="ufc"]`,el).textContent=ufc;$(`[data-o="tcf"]`,el).textContent=tcf.toFixed(2);$(`[data-o="fp"]`,el).textContent=r3(ufc*tcf)};
 const set=p=>{p.c.forEach((r,i)=>r.forEach((v,j)=>$(`[data-c="${i}-${j}"]`,el).value=v));p.f.forEach((v,i)=>$(`[data-f="${i}"]`,el).value=v);up()};
 $$("input,select",el).forEach(i=>i.addEventListener("input",up));$$("[data-p]",el).forEach(b=>b.onclick=()=>set(PRE[b.dataset.p]));
 set(PRE["Spelling checker (2 complex)"]);
};

/* --- number of test cases --- */
W["testcases"]=el=>{
 const fld=[["tc-b","Budget ($)",4000000],["tc-p","% for test preparation",10],["tc-c","Cost per test case ($)",250],["tc-h","Hours per test case",4],["tc-w","Weeks available",25],["tc-wh","Hours per week",40],["tc-s","Staff",5]];
 el.innerHTML=`<div class="lab-pad"><div class="grid-in">${fld.map(f=>`<div class="num-in"><label for="${f[0]}">${f[1]}</label><input class="sel" id="${f[0]}" type="number" min="0" value="${f[2]}"></div>`).join("")}</div></div>
  <div class="readout"><div><b data-o="c"></b><span class="mono">by budget</span></div><div><b data-o="t"></b><span class="mono">by time</span></div><div class="key"><b data-o="n"></b><span class="mono">N = min</span></div></div>`;
 const up=()=>{const v=k=>num(el,k);const nc=v("tc-c")?Math.floor(v("tc-b")*v("tc-p")/100/v("tc-c")):0,nt=v("tc-h")?Math.floor(v("tc-w")*v("tc-wh")*v("tc-s")/v("tc-h")):0;
  $(`[data-o="c"]`,el).textContent=nc.toLocaleString("en");$(`[data-o="t"]`,el).textContent=nt.toLocaleString("en");$(`[data-o="n"]`,el).textContent=Math.min(nc,nt).toLocaleString("en")};
 $$("input",el).forEach(i=>i.addEventListener("input",up));up();
};

/* --- coverage: grade program --- */
W["coverage"]=el=>{
 const L=[["S1","read(score);"],["D1","if (score >= 90)"],["S3","  grade = \"A\";"],["D2","else if (score >= 50)"],["S5","  grade = \"Pass\";"],["S6","else grade = \"Fail\";"],["S7","print(grade);"]];
 const run=s=>{const st=["S1","D1"],br=[];if(s>=90){st.push("S3");br.push("D1-T")}else{br.push("D1-F");st.push("D2");if(s>=50){st.push("S5");br.push("D2-T")}else{st.push("S6");br.push("D2-F")}}st.push("S7");return{st,br}};
 let tests=[95,70];
 el.innerHTML=`<div class="lab-head"><span class="mono">tests</span><div class="toolbar" style="margin:0" data-o="tests"></div></div>
  <div class="lab-pad calc-grid"><div><div class="code" style="border-radius:12px;border:0" data-o="code"></div></div>
  <div><div class="num-in"><label for="cov-add">Add a test score (0–100)</label><div style="display:flex;gap:8px"><input class="sel" id="cov-add" type="number" min="0" max="100" value="30" style="width:100px"><button class="chip red" type="button" data-o="add">Add test</button></div></div>
  <div style="margin-top:14px" class="mono">branches taken</div><div class="toolbar" data-o="br"></div></div></div>
  <div class="readout"><div><b data-o="s"></b><span class="mono">statements</span></div><div class="key"><b data-o="b"></b><span class="mono">branches</span></div></div>`;
 const o=k=>$(`[data-o="${k}"]`,el);
 const up=()=>{const S=new Set(),B=new Set();tests.forEach(t=>{const r=run(t);r.st.forEach(x=>S.add(x));r.br.forEach(x=>B.add(x))});
  o("tests").innerHTML=tests.length?tests.map((t,i)=>`<button class="chip on" type="button" data-i="${i}" aria-label="Remove test ${t}">score ${t} ✕</button>`).join(""):`<span class="mono">none yet</span>`;
  o("code").innerHTML=L.map(l=>`<div class="${S.has(l[0])?"hl":""}"><span class="cl"><b style="color:var(--red);font-weight:600">${l[0]}</b>  ${esc(l[1])}</span></div>`).join("");
  o("br").innerHTML=["D1-T","D1-F","D2-T","D2-F"].map(b=>`<span class="chip${B.has(b)?" on":""}">${b}</span>`).join("");
  o("s").textContent=`${S.size}/7 · ${Math.round(S.size/7*1000)/10}%`;o("b").textContent=`${B.size}/4 · ${B.size/4*100}%`;
  $$("[data-i]",o("tests")).forEach(b=>b.onclick=()=>{tests.splice(+b.dataset.i,1);up()})};
 o("add").onclick=()=>{const v=Math.max(0,Math.min(100,+$("#cov-add",el).value||0));if(!tests.includes(v))tests.push(v);up()};
 up();
};

/* --- detection-strategy checker --- */
W["smells"]=el=>{
 const S={
  "God Class":{m:[["ATFD",8],["WMC",52],["TCC",.25]],t:[["FEW",3],["VERY HIGH (WMC)",47],["ONE THIRD",.33]],c:(m,t)=>[["ATFD > FEW",m.ATFD>t.FEW],["WMC ≥ VERY HIGH",m.WMC>=t["VERY HIGH (WMC)"]],["TCC < ONE THIRD",m.TCC<t["ONE THIRD"]]],all:true},
  "Feature Envy":{m:[["ATFD",9],["LAA",.18],["FDP",2]],t:[["FEW",3],["ONE THIRD",.33]],c:(m,t)=>[["ATFD > FEW",m.ATFD>t.FEW],["LAA < ONE THIRD",m.LAA<t["ONE THIRD"]],["FDP ≤ FEW",m.FDP<=t.FEW]],all:true},
  "Data Class":{m:[["WOC",.2],["NOPA",4],["NOAM",6],["WMC",10]],t:[["ONE THIRD",.33],["FEW",3],["MANY",5],["HIGH (WMC)",31],["VERY HIGH (WMC)",47]],
   c:(m,t)=>{const s=m.NOPA+m.NOAM;return[["WOC < ONE THIRD",m.WOC<t["ONE THIRD"]],["NOPA+NOAM > FEW and WMC < HIGH",s>t.FEW&&m.WMC<t["HIGH (WMC)"]],["NOPA+NOAM > MANY and WMC < VERY HIGH",s>t.MANY&&m.WMC<t["VERY HIGH (WMC)"]]]},
   verdict:r=>r[0][1]&&(r[1][1]||r[2][1])}};
 let cur="God Class";
 el.innerHTML=`<div class="tabs" role="tablist">${Object.keys(S).map(k=>`<button type="button" role="tab" data-k="${k}">${k}</button>`).join("")}</div><div class="lab-pad calc-grid"><div data-o="in"></div><div><div class="mono">conditions</div><div class="fire" data-o="out"></div><div style="margin-top:14px;font-size:1.15rem;font-weight:700" data-o="v"></div></div></div>`;
 const o=k=>$(`[data-o="${k}"]`,el);
 const render=()=>{const s=S[cur];$$(".tabs button",el).forEach(b=>b.setAttribute("aria-selected",b.dataset.k===cur));
  o("in").innerHTML=`<div class="mono" style="margin-bottom:8px">metric values</div><div class="grid-in">${s.m.map(x=>`<div class="num-in"><label for="sm-${x[0]}">${x[0]}</label><input class="sel" type="number" step="any" id="sm-${x[0]}" data-m="${x[0]}" value="${x[1]}"></div>`).join("")}</div>
   <div class="mono" style="margin:16px 0 8px">thresholds</div><div class="grid-in">${s.t.map((x,i)=>`<div class="num-in"><label for="st-${i}">${x[0]}</label><input class="sel" type="number" step="any" id="st-${i}" data-t="${esc(x[0])}" value="${x[1]}"></div>`).join("")}</div>`;
  $$("input",o("in")).forEach(i=>i.addEventListener("input",up));up()};
 const up=()=>{const s=S[cur],m={},t={};$$("[data-m]",el).forEach(i=>m[i.dataset.m]=+i.value);$$("[data-t]",el).forEach(i=>t[i.dataset.t]=+i.value);
  const r=s.c(m,t),v=s.verdict?s.verdict(r):r.every(x=>x[1]);
  o("out").innerHTML=r.map(x=>`<div class="${x[1]?"on":""}"><span>${esc(x[0])}</span><span>${x[1]?"TRUE":"false"}</span></div>`).join("");
  o("v").innerHTML=v?`<span class="badline">Detected: ${cur}</span>`:`<span class="okline">Not a ${cur}</span>`};
 $$(".tabs button",el).forEach(b=>b.onclick=()=>{cur=b.dataset.k;render()});render();
};

/* --- scale explorer --- */
W["scales"]=el=>{
 const SC=[["Nominal","any one-to-one mapping","fault type, programming language",["mode","frequency counts"]],
  ["Ordinal","any monotonic increasing mapping","failure severity, complexity ranks",["mode","frequency counts","median","percentiles","order (< and >)"]],
  ["Interval","M′ = aM + b, a > 0","°C / °F temperature, calendar dates",["mode","frequency counts","median","percentiles","order (< and >)","mean","standard deviation","differences (+ and −)"]],
  ["Ratio","M′ = aM, a > 0","LOC, time in ms, size in TB",["mode","frequency counts","median","percentiles","order (< and >)","mean","standard deviation","differences (+ and −)","ratios (× and ÷)","true zero"]],
  ["Absolute","M′ = M (only identity)","number of failures, number of people",["everything ratio allows","the value itself is fixed: counting only"]]];
 let cur=1;
 el.innerHTML=`<div class="tabs" role="tablist">${SC.map((s,i)=>`<button type="button" role="tab" data-i="${i}">${s[0]}</button>`).join("")}</div><div class="lab-pad"><div class="calc-grid"><div><div class="mono">admissible transformation</div><div style="font-size:1.25rem;font-weight:700;margin:4px 0 14px" data-o="t"></div><div class="mono">examples</div><p data-o="e"></p></div><div><div class="mono">what is meaningful</div><div class="toolbar" data-o="ok"></div></div></div></div>`;
 const o=k=>$(`[data-o="${k}"]`,el);
 const r=()=>{const s=SC[cur];$$(".tabs button",el).forEach((b,i)=>b.setAttribute("aria-selected",i===cur));o("t").textContent=s[1];o("e").textContent=s[2];o("ok").innerHTML=s[3].map(x=>`<span class="chip on">${esc(x)}</span>`).join("")};
 $$(".tabs button",el).forEach(b=>b.onclick=()=>{cur=+b.dataset.i;r()});r();
};

/* --- flashcards --- */
W["flashcards"]=el=>{
 const D=window.MG_CARDS||[];const cats=[...new Set(D.map(c=>c[0]))];
 let known=new Set(JSON.parse(store.get("mg-known")||"[]")),pool=[],i=0,only=false,cat="all";
 el.innerHTML=`<div class="fc-ctrl"><div class="toolbar" style="margin:0"><select class="sel" aria-label="Topic"><option value="all">All topics</option>${cats.map(c=>`<option>${esc(c)}</option>`).join("")}</select><button class="chip" type="button" data-a="only" aria-pressed="false">Only cards to review</button></div><span class="mono" data-o="cnt"></span></div>
  <div class="fc"><div class="fc-card" tabindex="0" role="button" aria-label="Flip card"><div class="fc-face"><span class="mono" data-o="cat"></span><div class="fq" data-o="q"></div><span class="mono">tap to flip</span></div><div class="fc-face back"><span class="mono" data-o="cat2"></span><div class="fa" data-o="a"></div><div class="fnote" data-o="n"></div></div></div></div>
  <div class="fc-ctrl"><div class="toolbar" style="margin:0"><button class="chip" type="button" data-a="prev">← Previous</button><button class="chip" type="button" data-a="next">Next →</button><button class="chip" type="button" data-a="shuf">Shuffle</button></div><div class="toolbar" style="margin:0"><button class="chip" type="button" data-a="again">Review again</button><button class="chip red" type="button" data-a="ok">I know it</button></div></div>
  <div class="meter" style="margin-top:14px"><i></i></div>`;
 const o=k=>$(`[data-o="${k}"]`,el),card=$(".fc-card",el);
 const build=()=>{pool=D.map((c,k)=>k).filter(k=>(cat==="all"||D[k][0]===cat)&&(!only||!known.has(k)));i=Math.min(i,Math.max(0,pool.length-1));show()};
 const show=()=>{card.classList.remove("flip");const k=pool[i];
  $(".meter i",el).style.width=(D.length?known.size/D.length*100:0)+"%";
  if(k===undefined){o("q").textContent="All done here.";o("cat").textContent="";o("a").textContent="";o("n").textContent="";o("cnt").textContent=`${known.size} of ${D.length} known`;return}
  const c=D[k];o("cat").textContent=c[0];o("cat2").textContent=c[0]+(known.has(k)?" · known":"");o("q").textContent=c[1];o("a").textContent=c[2];o("n").textContent=c[3]||"";
  o("cnt").textContent=`${i+1} / ${pool.length} · ${known.size} of ${D.length} known`};
 card.onclick=()=>card.classList.toggle("flip");card.onkeydown=e=>{if(e.key===" "||e.key==="Enter"){e.preventDefault();card.classList.toggle("flip")}};
 const save=()=>store.set("mg-known",JSON.stringify([...known]));
 $(".sel",el).onchange=e=>{cat=e.target.value;i=0;build()};
 $$("[data-a]",el).forEach(b=>b.onclick=()=>{const a=b.dataset.a,k=pool[i];
  if(a==="only"){only=!only;b.setAttribute("aria-pressed",only);i=0;build();return}
  if(a==="prev")i=(i-1+pool.length)%Math.max(1,pool.length);
  if(a==="next")i=(i+1)%Math.max(1,pool.length);
  if(a==="shuf"){for(let x=pool.length-1;x>0;x--){const y=Math.floor(Math.random()*(x+1));[pool[x],pool[y]]=[pool[y],pool[x]]}i=0}
  if(a==="ok"&&k!==undefined){known.add(k);save();if(only){build();return}i=(i+1)%pool.length}
  if(a==="again"&&k!==undefined){known.delete(k);save();i=(i+1)%pool.length}
  show()});
 addEventListener("keydown",e=>{if(!el.isConnected||/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName))return;if(e.key==="ArrowRight"){$('[data-a="next"]',el).click()}if(e.key==="ArrowLeft"){$('[data-a="prev"]',el).click()}});
 build();
};

/* --- test me: random mixed quiz --- */
W["testme"]=el=>{
 const ALL=window.MG_QUIZ||[];const parts=[...new Set(ALL.map(q=>q.p))];
 el.innerHTML=`<div class="lab-head"><span class="mono">${ALL.length} questions in the bank</span><div class="toolbar" style="margin:0"><select class="sel" aria-label="Part"><option value="all">All parts</option>${parts.map(p=>`<option>${esc(p)}</option>`).join("")}</select><button class="chip red" type="button">New set of 10</button></div></div><div class="lab-pad"><div class="sh" style="margin:0"><span class="score"></span></div><div class="quiz"></div></div>`;
 const go=()=>{const p=$(".sel",el).value;const pool=ALL.filter(q=>p==="all"||q.p===p).slice();for(let x=pool.length-1;x>0;x--){const y=Math.floor(Math.random()*(x+1));[pool[x],pool[y]]=[pool[y],pool[x]]}
  const set=pool.slice(0,10).map(q=>({...q,from:MG.base+q.u,fromT:"→ "+q.tt}));const qe=$(".quiz",el);const fresh=qe.cloneNode(false);qe.replaceWith(fresh);$(".score",el).textContent="";quiz(fresh,set)};
 $(".chip",el).onclick=go;$(".sel",el).onchange=go;go();
};

$$("[data-widget]").forEach(el=>{const f=W[el.dataset.widget];if(f){try{f(el)}catch(e){console.error(e);el.innerHTML='<div class="lab-pad">This tool could not load.</div>'}}});
/* apply ts() to text that labs and widgets write after load */
{const RX=new RegExp(`[${TS_SUP}${TS_SUB}ḠĒ\u0304]`),SKIPT=/^(SCRIPT|STYLE|TEXTAREA|OPTION|SELECT|INPUT|TITLE)$/;
 const fix=root=>{if(!root||!root.nodeType)return;const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT,{acceptNode:n=>{if(!RX.test(n.nodeValue))return 2;for(let p=n.parentNode;p&&p!==document;p=p.parentNode){if(p.namespaceURI&&p.namespaceURI!=="http://www.w3.org/1999/xhtml")return 2;if(SKIPT.test(p.nodeName))return 2}return 1}});
  const list=[];while(w.nextNode())list.push(w.currentNode);
  list.forEach(n=>{const t=document.createElement("template");t.innerHTML=ts(esc(n.nodeValue));n.replaceWith(t.content)})};
 const run=()=>{fix(document.body);new MutationObserver(ms=>{for(const m of ms){if(m.type==="characterData")fix(m.target.parentNode||document.body);else m.addedNodes.forEach(n=>{if(n.nodeType===3)fix(n.parentNode);else if(n.nodeType===1)fix(n)})}}).observe(document.body,{childList:true,subtree:true,characterData:true})};
 document.readyState==="loading"?document.addEventListener("DOMContentLoaded",run):run()}
}
