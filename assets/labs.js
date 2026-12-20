/* UXD.guide: hands-on labs. Each .hx[data-lab] is built from its JSON in data-cfg.
   Types: choose (pick option(s)), select (pick chips), sort (put items in categories), order (put steps in order),
   contrast (WCAG colour check). Solved exercises are kept in this browser. */
(()=>{
const NS="http://www.w3.org/2000/svg";
const KEY="mg-labs";
const load=()=>{try{return new Set(JSON.parse(localStorage.getItem(KEY)||"[]"))}catch(e){return new Set()}};
const solved=load();
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify([...solved]))}catch(e){}};
const h=(t,a={},...k)=>{const e=document.createElement(t);for(const x in a){if(x==="class")e.className=a[x];else if(x==="text")e.textContent=a[x];else if(x==="html")e.innerHTML=a[x];else e.setAttribute(x,a[x])}k.flat().forEach(c=>c!=null&&e.append(c));return e};
const sv=(t,a={},...k)=>{const e=document.createElementNS(NS,t);for(const x in a)e.setAttribute(x,a[x]);k.flat().forEach(c=>c!=null&&e.append(c));return e};
const setEq=(a,b)=>a.size===b.size&&[...a].every(x=>b.has(x));
let uid=0;

/* ---------- graph drawing ---------- */
const R=15;
function pathFor(g,a,b,o={}){
  const A=g.nodes[a],B=g.nodes[b];let pts;
  const ax=A[0],ay=A[1],bx=B[0],by=B[1];
  const trim=(x1,y1,x2,y2,r1,r2)=>{const d=Math.hypot(x2-x1,y2-y1)||1,ux=(x2-x1)/d,uy=(y2-y1)/d;return[x1+ux*r1,y1+uy*r1,x2-ux*r2,y2-uy*r2]};
  if(o.via&&o.via.length){
    const P=[[ax,ay],...o.via,[bx,by]];
    const s=trim(P[0][0],P[0][1],P[1][0],P[1][1],R,0),e=trim(P[P.length-2][0],P[P.length-2][1],P[P.length-1][0],P[P.length-1][1],0,R+3);
    const m=[[s[0],s[1]],...P.slice(1,-1),[e[2],e[3]]];
    return{d:"M"+m.map(p=>p[0].toFixed(1)+" "+p[1].toFixed(1)).join(" L"),lx:P[1][0],ly:P[1][1]};
  }
  if(o.curve){
    const mx=(ax+bx)/2,my=(ay+by)/2,dx=bx-ax,dy=by-ay,d=Math.hypot(dx,dy)||1,nx=-dy/d,ny=dx/d,cx=mx+nx*o.curve*2,cy=my+ny*o.curve*2;
    const s=trim(ax,ay,cx,cy,R,0),e=trim(cx,cy,bx,by,0,R+3);
    return{d:`M${s[0].toFixed(1)} ${s[1].toFixed(1)} Q${cx.toFixed(1)} ${cy.toFixed(1)} ${e[2].toFixed(1)} ${e[3].toFixed(1)}`,lx:cx,ly:cy};
  }
  const t=trim(ax,ay,bx,by,R,R+3);
  return{d:`M${t[0].toFixed(1)} ${t[1].toFixed(1)} L${t[2].toFixed(1)} ${t[3].toFixed(1)}`,lx:(ax+bx)/2,ly:(ay+by)/2};
}
function makeGraph(g,{edges,onNode,label}={}){
  const id="mk"+(++uid);
  const s=sv("svg",{viewBox:`0 0 ${g.w} ${g.h}`,class:"hx-svg",role:"img","aria-label":label||"graph"});
  s.style.maxWidth=Math.min(640,Math.round(g.w*1.7))+"px";
  s.append(sv("defs",{},sv("marker",{id,viewBox:"0 0 10 10",refX:"9",refY:"5",markerUnits:"userSpaceOnUse",markerWidth:"10",markerHeight:"10",orient:"auto-start-reverse"},sv("path",{d:"M1 1 L9 5 L1 9 Z",fill:"currentColor"}))));
  const eg=sv("g",{class:"hx-edges",fill:"none"}),ng=sv("g",{class:"hx-nodes"});
  s.append(eg,ng);
  const nodes={};
  Object.entries(g.nodes).forEach(([k,[x,y,t]])=>{
    const n=sv("g",{class:"hx-node","data-id":k,tabindex:onNode?"0":"-1"},sv("circle",{cx:x,cy:y,r:R}),sv("text",{x:x,y:y+4,"text-anchor":"middle"}));
    n.lastChild.textContent=t||k;
    if(onNode){n.addEventListener("click",()=>onNode(k));n.addEventListener("keydown",e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();onNode(k)}})}
    ng.append(n);nodes[k]=n;
  });
  const draw=list=>{
    eg.textContent="";
    const have=new Set(list.map(e=>e[0]+">"+e[1]));
    list.forEach(([a,b,o])=>{
      o=Object.assign({},o||{});
      if(!o.via&&!o.curve&&have.has(b+">"+a))o.curve=14;
      const p=pathFor(g,a,b,o);
      const path=sv("path",{d:p.d,"marker-end":`url(#${id})`,class:"hx-edge","data-e":a+">"+b});
      eg.append(path);
      if(o.label){const t=sv("text",{x:p.lx+(o.dx||8),y:p.ly-4,class:"hx-elabel"});t.textContent=o.label;eg.append(t)}
    });
  };
  draw(edges||g.edges||[]);
  return{svg:s,nodes,draw};
}

/* ---------- shell for one lab ---------- */
function shell(root,cfg,render){
  const lid=root.dataset.id,ex=cfg.exercises||[];
  const tabs=h("div",{class:"hx-tabs",role:"tablist"});
  const body=h("div",{class:"hx-body"});
  const meta=h("p",{class:"mono hx-count"});
  root.append(h("div",{class:"hx-head"},h("span",{class:"hx-tag mono",text:"Hands-on"}),meta),tabs,body);
  let cur=0;
  const key=i=>lid+":"+i;
  const paintTabs=()=>{
    tabs.textContent="";
    ex.forEach((e,i)=>{
      const b=h("button",{type:"button",class:"hx-tab"+(i===cur?" on":"")+(solved.has(key(i))?" ok":""),role:"tab","aria-selected":i===cur,text:cfg.noTabs?"New problem":String(i+1)});
      b.onclick=()=>{cur=i;go()};tabs.append(b);
    });
    const n=ex.filter((e,i)=>solved.has(key(i))).length;
    meta.textContent=cfg.noTabs?`${ex.filter((e,i)=>solved.has(key(i))).length?"Solved":"Unsolved"}`:`${n} / ${ex.length} solved`;
  };
  const go=()=>{body.textContent="";paintTabs();render(body,ex[cur],{done:()=>{solved.add(key(cur));save();paintTabs()},next:()=>{cur=(cur+1)%ex.length;go()},index:cur,count:ex.length})};
  go();
  return{go};
}
const feedback=()=>h("div",{class:"hx-fb","aria-live":"polite"});
const say=(fb,ok,msg,extra)=>{fb.className="hx-fb "+(ok===true?"good":ok===false?"bad":"");fb.innerHTML="";fb.append(h("p",{html:msg}));if(extra)fb.append(h("p",{class:"hx-why",html:extra}))};
const btns=(...a)=>h("div",{class:"hx-btns"},...a);
const btn=(t,f,c="chip")=>{const b=h("button",{type:"button",class:c,text:t});b.onclick=f;return b};

/* ---------- pick: click nodes of a graph ---------- */
function labPick(root,cfg){
  shell(root,cfg,(body,e,c)=>{
    const sel=new Set(),ans=new Set(e.answer.map(String));
    body.append(h("p",{class:"hx-q",html:e.prompt}));
    const gr=makeGraph(cfg.graph,{label:cfg.label,onNode:k=>{if(k===String(e.changed)||locked)return;sel.has(k)?sel.delete(k):sel.add(k);paint()}});
    let locked=false;
    const fb=feedback();
    const paint=()=>Object.entries(gr.nodes).forEach(([k,n])=>{n.classList.toggle("sel",sel.has(k));n.classList.toggle("chg",k===String(e.changed));["good","bad","miss"].forEach(x=>n.classList.remove(x))});
    paint();
    const check=()=>{
      locked=true;const wrong=[...sel].filter(x=>!ans.has(x)),miss=[...ans].filter(x=>!sel.has(x));
      Object.entries(gr.nodes).forEach(([k,n])=>{if(sel.has(k)&&ans.has(k))n.classList.add("good");else if(sel.has(k))n.classList.add("bad");else if(ans.has(k))n.classList.add("miss")});
      if(!wrong.length&&!miss.length){say(fb,true,"Correct.",e.explain);c.done()}
      else say(fb,false,`${wrong.length?wrong.length+" wrong (red). ":""}${miss.length?miss.length+" missed (dashed). ":""}`,e.explain);
    };
    const reset=()=>{locked=false;sel.clear();paint();fb.className="hx-fb";fb.textContent=""};
    body.append(gr.svg,btns(btn("Check",check,"chip primary"),btn("Clear",reset),btn("Next",c.next)),fb);
  });
}

/* ---------- slice: click lines of code ---------- */
function labSlice(root,cfg){
  shell(root,cfg,(body,e,c)=>{
    const sel=new Set(),ans=new Set(e.answer);let locked=false;
    body.append(h("p",{class:"hx-q",html:e.prompt}));
    if(e.trace)body.append(h("p",{class:"hx-trace",html:"<b>History:</b> "+e.trace}));
    const pre=h("div",{class:"hx-code",role:"group","aria-label":"Program lines"});
    const rows={};
    e.code.forEach((t,i)=>{
      const n=i+1,skip=(e.skip||[]).includes(n),crit=n===e.crit;
      const r=h("button",{type:"button",class:"hx-line"+(skip?" skip":"")+(crit?" crit":"")+(e.ran&&!e.ran.includes(n)?" noran":""),disabled:skip?"":null});
      if(!skip)r.removeAttribute("disabled");else r.disabled=true;
      r.append(h("span",{class:"n",text:String(n).padStart(2," ")}),h("span",{class:"t",text:t}),crit?h("span",{class:"mark mono",text:"criterion"}):"");
      if(!skip)r.onclick=()=>{if(locked)return;sel.has(n)?sel.delete(n):sel.add(n);r.classList.toggle("sel",sel.has(n))};
      pre.append(r);rows[n]=r;
    });
    const fb=feedback();
    const check=()=>{
      locked=true;const wrong=[...sel].filter(x=>!ans.has(x)),miss=[...ans].filter(x=>!sel.has(x));
      Object.entries(rows).forEach(([k,r])=>{k=+k;r.classList.remove("good","bad","miss");if(sel.has(k)&&ans.has(k))r.classList.add("good");else if(sel.has(k))r.classList.add("bad");else if(ans.has(k))r.classList.add("miss")});
      if(!wrong.length&&!miss.length){say(fb,true,"Correct. Slice = lines "+[...ans].sort((a,b)=>a-b).join(", ")+".",e.explain);c.done()}
      else say(fb,false,`${wrong.length?wrong.length+" line(s) should not be there (red). ":""}${miss.length?miss.length+" missing (dashed). ":""}`,e.explain);
    };
    const reset=()=>{locked=false;sel.clear();Object.values(rows).forEach(r=>r.classList.remove("sel","good","bad","miss"));fb.className="hx-fb";fb.textContent=""};
    body.append(pre,btns(btn("Check",check,"chip primary"),btn("Clear",reset),btn("Next",c.next)),fb);
  });
}

/* ---------- edges: draw a CFG, then count V(G) ---------- */
function labEdges(root,cfg){
  shell(root,cfg,(body,e,c)=>{
    const want=e.edges.map(x=>x[0]+">"+x[1]),style={};e.edges.forEach(x=>style[x[0]+">"+x[1]]=x[2]||{});
    const mine=[];let from=null,solvedEdges=false;
    body.append(h("p",{class:"hx-q",html:e.prompt}));
    const row=h("div",{class:"hx-split"});
    if(e.code)row.append(h("div",{class:"hx-code static"},...e.code.map((t,i)=>h("div",{class:"hx-line static"},h("span",{class:"n",text:String(i+1).padStart(2," ")}),h("span",{class:"t",text:t})))));
    else if(e.desc)row.append(h("ul",{class:"hx-desc"},...e.desc.map(t=>h("li",{html:t}))));
    const fb=feedback();
    const gr=makeGraph(e.graph,{label:"Control flow graph to draw",onNode:k=>{
      if(solvedEdges)return;
      if(from===null){from=k}else if(from===k){from=null}
      else{const key=from+">"+k,i=mine.indexOf(key);if(i>=0)mine.splice(i,1);else mine.push(key);from=null}
      paint();
    }});
    const paint=()=>{
      gr.draw(mine.map(k=>{const [a,b]=k.split(">");return[a,b,style[k]||{}]}));
      Object.entries(gr.nodes).forEach(([k,n])=>n.classList.toggle("sel",k===from));
    };
    paint();
    row.append(gr.svg);
    body.append(row,h("p",{class:"hx-hint",text:"Click a node, then the node it flows to, to add an arrow. Click the same pair again to remove it."}));
    const vg=h("div",{class:"hx-vg"});
    const check=()=>{
      const s=new Set(mine),w=new Set(want),extra=mine.filter(k=>!w.has(k)),miss=want.filter(k=>!s.has(k));
      if(!extra.length&&!miss.length){
        solvedEdges=true;say(fb,true,"All "+want.length+" edges are right. Now count: V(G) = E − N + 2.",e.explain);
        const N=Object.keys(e.graph.nodes).length,E=want.length,v=E-N+2;
        const inp=h("input",{type:"number",inputmode:"numeric",class:"hx-in","aria-label":"V(G)"});
        const out=h("span",{class:"hx-vgfb"});
        vg.textContent="";vg.append(h("label",{},"V(G) = ",inp),btn("Check V(G)",()=>{
          if(+inp.value===v){out.textContent=`✓ ${E} − ${N} + 2 = ${v}`;out.className="hx-vgfb good";c.done()}
          else{out.textContent=`E = ${E} edges and N = ${N} nodes, so V(G) = ${E} − ${N} + 2.`;out.className="hx-vgfb bad"}
        }),out);
        Object.values(gr.nodes).forEach(n=>n.classList.add("good"));
      }else{
        say(fb,false,`${extra.length?extra.length+" arrow(s) should not be there. ":""}${miss.length?miss.length+" arrow(s) missing. ":""}You have drawn ${mine.length} of ${want.length}.`);
      }
    };
    const reveal=()=>{mine.splice(0,mine.length,...want);from=null;paint()};
    body.append(btns(btn("Check",check,"chip primary"),btn("Undo",()=>{if(!solvedEdges){mine.pop();from=null;paint()}}),btn("Clear",()=>{if(!solvedEdges){mine.length=0;from=null;paint()}}),btn("Show answer",reveal),btn("Next",c.next)),fb,vg);
  });
}

/* ---------- cc: count E, N, V(G) of a drawn CFG ---------- */
function labCC(root,cfg){
  shell(root,cfg,(body,e,c)=>{
    body.append(h("p",{class:"hx-q",html:e.prompt}),makeGraph(e.graph,{label:"CFG"}).svg);
    const mk=(l)=>h("input",{type:"number",inputmode:"numeric",class:"hx-in","aria-label":l});
    const iE=mk("edges"),iN=mk("nodes"),iV=mk("V(G)"),fb=feedback();
    const N=Object.keys(e.graph.nodes).length,E=e.graph.edges.length,V=E-N+2;
    const check=()=>{
      const ok=[+iE.value===E,+iN.value===N,+iV.value===V];
      [iE,iN,iV].forEach((i,k)=>i.classList.toggle("bad",!ok[k]&&i.value!==""));
      if(ok.every(Boolean)){say(fb,true,`E = ${E}, N = ${N}, V(G) = ${E} − ${N} + 2 = ${V}. So there are ${V} independent paths.`,e.explain);c.done()}
      else say(fb,false,"Count again: E = arrows, N = circles, then V(G) = E − N + 2.");
    };
    body.append(h("div",{class:"hx-fields"},h("label",{},"E = ",iE),h("label",{},"N = ",iN),h("label",{},"V(G) = ",iV)),btns(btn("Check",check,"chip primary"),btn("Next",c.next)),fb);
  });
}

/* ---------- metrics: random impact-analysis problems ---------- */
function labMetrics(root,cfg){
  const lid=root.dataset.id;
  const rnd=(a,b)=>a+Math.floor(Math.random()*(b-a+1));
  const parse=v=>{v=String(v).trim();if(!v)return NaN;if(v.endsWith("%"))return parseFloat(v)/100;if(v.includes("/")){const[a,b]=v.split("/");return parseFloat(a)/parseFloat(b)}return parseFloat(v)};
  const wrap=h("div",{class:"hx-body"}),meta=h("p",{class:"mono hx-count"});
  root.append(h("div",{class:"hx-head"},h("span",{class:"hx-tag mono",text:"Hands-on"}),meta),wrap);
  let streak=0;
  const gen=()=>{
    wrap.textContent="";
    const S=rnd(12,24),all=Array.from({length:S},(_,i)=>"R"+(i+1)).sort(()=>Math.random()-.5);
    const a=rnd(3,6),AIS=all.slice(0,a),k=rnd(1,a),c=rnd(1,4);
    const CIS=[...AIS.slice(0,k),...all.slice(a,a+c)];
    const inter=k,sA=a,sC=CIS.length;
    const want={recall:inter/sA,precision:inter/sC,incl:inter===sA?1:0,sharp:sC/S,adh:sA/sC};
    const srt=l=>[...l].sort((x,y)=>+x.slice(1)-+y.slice(1)).join(", ");
    wrap.append(h("p",{class:"hx-q",html:`|System| = <b>${S}</b>. Candidate impact set <b>CIS</b> = {${srt(CIS)}}. Actual impact set <b>AIS</b> = {${srt(AIS)}}. Compute the five measures (decimals, fractions or percentages are fine; two decimals is enough).`}));
    const fields=[["recall","Recall"],["precision","Precision"],["incl","Inclusiveness (1 or 0)"],["sharp","Sharpness"],["adh","Adherence"]];
    const ins={};
    const grid=h("div",{class:"hx-fields col"});
    fields.forEach(([k,l])=>{ins[k]=h("input",{type:"text",inputmode:"decimal",class:"hx-in wide","aria-label":l});grid.append(h("label",{},l+" = ",ins[k]))});
    const fb=feedback();
    const check=()=>{
      let good=0;
      fields.forEach(([k])=>{const v=parse(ins[k].value),ok=Math.abs(v-want[k])<0.011;ins[k].classList.toggle("bad",!ok);ins[k].classList.toggle("ok",ok);if(ok)good++});
      if(good===5){say(fb,true,"All five correct.",`|CIS ∩ AIS| = ${inter}, |AIS| = ${sA}, |CIS| = ${sC}. Recall ${inter}/${sA}, precision ${inter}/${sC}, sharpness ${sC}/${S}, adherence ${sA}/${sC}.`);streak++;solved.add(lid+":0");save();meta.textContent=`${streak} solved in a row`}
      else{say(fb,false,`${good} of 5 right. Red boxes need another look. |CIS ∩ AIS| is the set of entities in both.`);streak=0;meta.textContent="Keep trying"}
    };
    const show=()=>{fields.forEach(([k])=>{ins[k].value=want[k].toFixed(2)});say(fb,null,`|CIS ∩ AIS| = ${inter}, |AIS| = ${sA}, |CIS| = ${sC}, |System| = ${S}.`)};
    wrap.append(grid,btns(btn("Check",check,"chip primary"),btn("Show answer",show),btn("New problem",gen)),fb);
  };
  meta.textContent="Random problems";
  gen();
}

/* ---------- select: regression test selection ---------- */
function labSelect(root,cfg){
  shell(root,cfg,(body,e,c)=>{
    const sel=new Set(),ans=new Set(e.answer);
    body.append(h("p",{class:"hx-q",html:e.prompt}));
    const tests=h("div",{class:"hx-tests"}),fb=feedback();let locked=false;
    const bs={};
    cfg.tests.forEach(t=>{const b=h("button",{type:"button",class:"hx-test",text:t});b.onclick=()=>{if(locked)return;sel.has(t)?sel.delete(t):sel.add(t);b.classList.toggle("sel",sel.has(t))};tests.append(b);bs[t]=b});
    const check=()=>{
      locked=true;const wrong=[...sel].filter(x=>!ans.has(x)),miss=[...ans].filter(x=>!sel.has(x));
      cfg.tests.forEach(t=>{bs[t].classList.remove("good","bad","miss");if(sel.has(t)&&ans.has(t))bs[t].classList.add("good");else if(sel.has(t))bs[t].classList.add("bad");else if(ans.has(t))bs[t].classList.add("miss")});
      if(!wrong.length&&!miss.length){say(fb,true,e.ok||("Correct: Tr = {"+[...ans].join(", ")+"}."),e.explain);c.done()}
      else say(fb,false,`${wrong.length?wrong.length+" test(s) not needed (red). ":""}${miss.length?miss.length+" test(s) missing (dashed). ":""}`,e.explain);
    };
    const reset=()=>{locked=false;sel.clear();Object.values(bs).forEach(b=>b.classList.remove("sel","good","bad","miss"));fb.className="hx-fb";fb.textContent=""};
    body.append(tests,btns(btn("Check",check,"chip primary"),btn("Clear",reset),btn("Next",c.next)),fb);
  });
}


/* ---------- choose: pick the right option(s), optionally with a code snippet ---------- */
function labChoose(root,cfg){
  shell(root,cfg,(body,e,c)=>{
    const multi=!!e.multi,ans=new Set(e.answer),sel=new Set();let locked=false;
    body.append(h("p",{class:"hx-q",html:e.prompt}));
    if(e.code)body.append(h("div",{class:"hx-code static"},...e.code.map((t,i)=>h("div",{class:"hx-line static"},h("span",{class:"n",text:String(i+1).padStart(2," ")}),h("span",{class:"t",text:t})))));
    const list=h("div",{class:"hx-opts",role:multi?"group":"radiogroup"}),bs=[];
    const order=e.options.map((_,i)=>i);
    if(!e.fixed)for(let i=order.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[order[i],order[j]]=[order[j],order[i]]}  /* the right answer is not always A */
    order.forEach((i,pos)=>{
      const o=e.options[i];
      const b=h("button",{type:"button","data-i":i,class:"hx-opt"+(Array.isArray(o)?" codeopt":""),role:multi?"checkbox":"radio","aria-checked":"false"},
        h("span",{class:"k mono",text:String.fromCharCode(65+pos)}),
        Array.isArray(o)?h("span",{class:"t pre",text:o.join("\n")}):h("span",{class:"t",html:o}));
      b.onclick=()=>{if(locked)return;
        if(multi){sel.has(i)?sel.delete(i):sel.add(i)}else{sel.clear();sel.add(i)}
        bs.forEach(x=>{const k=+x.dataset.i;x.classList.toggle("sel",sel.has(k));x.setAttribute("aria-checked",sel.has(k))})};
      list.append(b);bs.push(b);
    });
    const fb=feedback();
    const check=()=>{
      if(!sel.size){say(fb,null,"Choose an answer first.");return}
      locked=true;const wrong=[...sel].filter(x=>!ans.has(x)),miss=[...ans].filter(x=>!sel.has(x));
      bs.forEach(b=>{const i=+b.dataset.i;b.classList.remove("good","bad","miss");if(sel.has(i)&&ans.has(i))b.classList.add("good");else if(sel.has(i))b.classList.add("bad");else if(ans.has(i))b.classList.add("miss")});
      if(!wrong.length&&!miss.length){say(fb,true,"Correct.",e.explain);c.done()}
      else say(fb,false,multi?`${wrong.length?wrong.length+" wrong (red). ":""}${miss.length?miss.length+" missed (dashed). ":""}`:"Not quite. The right answer is outlined.",e.explain);
    };
    const reset=()=>{locked=false;sel.clear();bs.forEach(b=>{b.classList.remove("sel","good","bad","miss");b.setAttribute("aria-checked","false")});fb.className="hx-fb";fb.textContent=""};
    body.append(list,btns(btn("Check",check,"chip primary"),btn("Clear",reset),btn("Next",c.next)),fb);
  });
}


/* ---------- sort: put each item into a category ---------- */
function labSort(root,cfg){
  shell(root,cfg,(body,e,c)=>{
    const cats=e.cats||cfg.cats,pick=e.items.map(()=>-1);let locked=false;
    body.append(h("p",{class:"hx-q",html:e.prompt}));
    const rows=h("div",{class:"hx-sort"}),fb=feedback(),rs=[];
    e.items.forEach((it,i)=>{
      const bt=cats.map((n,k)=>{const b=h("button",{type:"button",class:"hx-cat",text:n,"aria-pressed":"false"});b.onclick=()=>{if(locked)return;pick[i]=k;bt.forEach((x,j)=>{x.classList.toggle("sel",j===k);x.setAttribute("aria-pressed",j===k)})};return b});
      const r=h("div",{class:"hx-srow"},h("span",{class:"hx-st",html:it.t}),h("span",{class:"hx-cats"},...bt));
      rows.append(r);rs.push({r,bt});
    });
    const check=()=>{
      if(pick.some(x=>x<0)){say(fb,null,"Choose a category for every item first.");return}
      locked=true;let bad=0;
      e.items.forEach((it,i)=>{const ok=pick[i]===it.c;if(!ok)bad++;rs[i].r.classList.remove("good","bad");rs[i].r.classList.add(ok?"good":"bad");rs[i].bt.forEach((b,k)=>{b.classList.toggle("ans",k===it.c&&!ok)})});
      if(!bad){say(fb,true,"All "+e.items.length+" correct.",e.explain);c.done()}else say(fb,false,bad+" wrong (red). The right category is outlined.",e.explain);
    };
    const reset=()=>{locked=false;pick.fill(-1);rs.forEach(x=>{x.r.classList.remove("good","bad");x.bt.forEach(b=>{b.classList.remove("sel","ans");b.setAttribute("aria-pressed","false")})});fb.className="hx-fb";fb.textContent=""};
    body.append(rows,btns(btn("Check",check,"chip primary"),btn("Clear",reset),btn("Next",c.next)),fb);
  });
}

/* ---------- order: put steps in the right order ---------- */
function labOrder(root,cfg){
  shell(root,cfg,(body,e,c)=>{
    const n=e.items.length,idx=e.items.map((_,i)=>i);let seq=[],locked=false;
    for(let i=n-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[idx[i],idx[j]]=[idx[j],idx[i]]}
    body.append(h("p",{class:"hx-q",html:e.prompt}));
    const pool=h("div",{class:"hx-pool"}),line=h("ol",{class:"hx-line-o"}),fb=feedback(),bs={};
    const paint=()=>{line.textContent="";seq.forEach(i=>line.append(h("li",{html:e.items[i]})));Object.entries(bs).forEach(([i,b])=>{b.disabled=seq.includes(+i)})};
    idx.forEach(i=>{const b=h("button",{type:"button",class:"hx-opt hx-step",html:e.items[i]});b.onclick=()=>{if(locked)return;seq.push(i);paint()};pool.append(b);bs[i]=b});
    const check=()=>{
      if(seq.length<n){say(fb,null,"Place all "+n+" steps first.");return}
      locked=true;const ok=seq.every((x,k)=>x===k);
      if(ok){say(fb,true,"Correct order.",e.explain);c.done()}else say(fb,false,seq.filter((x,k)=>x!==k).length+" step(s) in the wrong place. Correct order: "+e.items.map((t,k)=>(k+1)+". "+t.replace(/<[^>]+>/g,"")).join("  ·  "),e.explain);
    };
    const reset=()=>{locked=false;seq=[];paint();fb.className="hx-fb";fb.textContent=""};
    const undo=()=>{if(locked)return;seq.pop();paint()};
    body.append(h("p",{class:"mono hx-cap",text:"Click the steps in order, first to last."}),pool,line,btns(btn("Check",check,"chip primary"),btn("Undo",undo),btn("Clear",reset),btn("Next",c.next)),fb);
  });
}

/* ---------- contrast: does this colour pair pass WCAG AA? ---------- */
function labContrast(root,cfg){
  const lum=hex=>{const v=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255).map(x=>x<=.03928?x/12.92:Math.pow((x+.055)/1.055,2.4));return .2126*v[0]+.7152*v[1]+.0722*v[2]};
  const ratio=(a,b)=>{const x=lum(a),y=lum(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05)};
  shell(root,cfg,(body,e,c)=>{
    const need=e.large?3:4.5,r=ratio(e.fg,e.bg),pass=r>=need;let locked=false;
    body.append(h("p",{class:"hx-q",html:e.prompt||"Does this colour pair meet WCAG AA?"}));
    const sample=h("div",{class:"hx-swatch",style:`background:${e.bg};color:${e.fg}`,html:e.large?"<b style='font-size:1.7rem'>Large heading text</b>":"Body text at normal size: the quick brown fox."});
    body.append(sample,h("p",{class:"mono hx-cap",text:`Text ${e.fg} on ${e.bg} · ${e.large?"large text (needs 3 : 1)":"normal text (needs 4.5 : 1)"}`}));
    const fb=feedback(),opts=h("div",{class:"hx-opts"}),bs=[];
    [["Passes AA",true],["Fails AA",false]].forEach(([t,v])=>{const b=h("button",{type:"button",class:"hx-opt"},h("span",{class:"t",text:t}));b.onclick=()=>{if(locked)return;locked=true;const ok=v===pass;b.classList.add(ok?"good":"bad");
      say(fb,ok,(ok?"Correct. ":"Not quite. ")+`The contrast ratio is <b>${r.toFixed(2)} : 1</b>, and ${need} : 1 is needed, so it ${pass?"passes":"fails"}.`,e.explain);if(ok)c.done()};opts.append(b);bs.push(b)});
    const reset=()=>{locked=false;bs.forEach(b=>b.classList.remove("good","bad"));fb.className="hx-fb";fb.textContent=""};
    body.append(opts,btns(btn("Try again",reset),btn("Next",c.next)),fb);
  });
}

const T={sort:labSort,order:labOrder,contrast:labContrast,choose:labChoose,pick:labPick,slice:labSlice,edges:labEdges,cc:labCC,metrics:labMetrics,select:labSelect};
document.querySelectorAll(".hx[data-lab]").forEach(el=>{
  try{const cfg=JSON.parse(el.dataset.cfg||"{}");(T[el.dataset.lab]||(()=>{}))(el,cfg)}catch(err){el.textContent="This lab could not load.";console.error(err)}
});
})();
