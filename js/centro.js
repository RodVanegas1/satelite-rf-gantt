/* Centro de nodos (pantalla grande) + interior privado cifrado (clave solo del dueño) */
let _cn={sel:"sint",inner:null,innerKey:null};
const b64d=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
async function decInterior(key){
  const r=await fetch("data/interior.enc.json?"+Date.now(),{cache:"no-store"}); if(!r.ok)throw new Error("no se pudo cargar el archivo");
  const j=await r.json(); const base=await crypto.subtle.importKey("raw",new TextEncoder().encode(String(key).trim().toUpperCase()),"PBKDF2",false,["deriveKey"]);
  const k=await crypto.subtle.deriveKey({name:"PBKDF2",salt:b64d(j.salt),iterations:j.iter,hash:"SHA-256"},base,{name:"AES-GCM",length:256},false,["decrypt"]);
  const pt=await crypto.subtle.decrypt({name:"AES-GCM",iv:b64d(j.iv)},k,b64d(j.ct)); return JSON.parse(new TextDecoder().decode(pt));
}
function cnOpen(){
  let o=$("#cn"); if(!o){ o=document.createElement("div"); o.id="cn"; document.body.appendChild(o) }
  o.style.cssText="position:fixed;inset:0;z-index:50;background:#0a1020;color:var(--ink);display:flex;flex-direction:column;overflow:hidden";
  document.body.style.overflow="hidden"; cnRender(); if(!cnOpen._t)cnOpen._t=setInterval(()=>{ if($("#cn")&&$("#cn").style.display!=="none")evidPull().then(()=>cnRender(true)) },5000) }
function cnClose(){ const o=$("#cn"); if(o)o.style.display="none"; document.body.style.overflow="" }
function cnNet(id){ const d=_cn.inner&&_cn.inner.nodos[id]; if(!d)return ""; const cols=[d.entradas,...d.capas,d.salidas]; const W=720,H=300,cw=W/cols.length, work=ns[id]&&ns[id].status==="work"; const P=[];
  cols.forEach((c,i)=>{ const col=[]; c.forEach((t,j)=>col.push({x:cw*i+cw/2,y:H/(c.length+1)*(j+1),t})); P.push(col) });
  let g=""; for(let i=0;i<P.length-1;i++)for(const a of P[i])for(const b of P[i+1])g+=`<line x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}" stroke="${work?"rgba(34,211,238,.55)":"rgba(120,150,210,.22)"}" stroke-width="${work?1.6:1}"/>`;
  P.forEach((col,i)=>col.forEach(n=>{ const c=i===0?"#a78bfa":i===P.length-1?"#34d399":"#22d3ee"; g+=`<circle cx="${n.x}" cy="${n.y}" r="9" fill="#0e1527" stroke="${c}" stroke-width="2.2"/><text x="${n.x}" y="${n.y+22}" text-anchor="middle" fill="#cbd5e1" style="font-size:10px">${esc(clip(n.t,28))}</text>` }));
  const names=["Entradas",...d.capas.map((_,i)=>"Capa "+(i+1)),"Salidas"]; names.forEach((t,i)=>g+=`<text x="${cw*i+cw/2}" y="12" text-anchor="middle" fill="#64748b" style="font-size:10px">${t}</text>`);
  return `<svg viewBox="0 0 ${W} ${H+10}" style="width:100%;height:auto;background:#0e1527;border-radius:10px">${g}</svg>` }
function cnRender(soft){
  const o=$("#cn"); if(!o)return; const N=NODES.find(n=>n.id===_cn.sel)||NODES[0], s=ns[N.id]; const act=document.activeElement;
  if(soft&&act&&o.contains(act)&&/INPUT|TEXTAREA/.test(act.tagName))return; if(soft&&$("#cb_cv")&&(_cn.tk=(_cn.tk||0)+1)%6)return;
  const docs=Object.values(files).sort((a,b)=>(b.upd||b.added||0)-(a.upd||a.added||0));
  const learn=learnLog.filter(l=>l.node===N.id).slice(-6).reverse();
  const inner=_cn.inner?(()=>{ const d=_cn.inner.nodos[N.id]; return d?`${cerebroHtml(N.id,_cn.mode||"nodo")}<h4>Arquitectura (capas)</h4>${cnNet(N.id)}<p class="note"><b>Reglas:</b> ${esc(d.reglas)}<br><b>Aprende:</b> ${esc(d.aprende)}</p>`:"" })():
   `<div class="nstat"><input id="cn_key" type="password" autocomplete="off" placeholder="Clave de acceso privada" style="flex:1"><button class="mini primary" id="cn_unlock">🔓 Abrir interior</button></div><p class="note">El interior está cifrado: solo se abre con la clave del dueño.</p>`;
  o.innerHTML=`<div style="display:flex;align-items:center;gap:10px;padding:10px 16px;border-bottom:1px solid var(--line)"><b style="font-size:16px">🧠 Centro de nodos</b><span class="note" style="margin:0">${who()?"Trabajando como "+esc(who()):"Escribe tu nombre arriba para dar indicaciones"}</span><span style="flex:1"></span><button class="mini" id="cn_ex">🔍 Explorador</button>${_cn.inner?'<button class="mini" id="cn_lock">🔒 Cerrar interior</button>':""}<button class="mini" id="cn_close">✕ Volver</button></div>
  <div style="flex:1;display:grid;grid-template-columns:230px minmax(0,1fr) 330px;gap:12px;padding:12px;min-height:0">
   <div style="overflow:auto">${NODES.map(n=>`<div class="nrow ${ns[n.id].status==="work"?"work":""}" data-n="${n.id}" style="cursor:pointer;${n.id===N.id?"outline:2px solid #22d3ee;":""}"><span class="ic">${n.icon}</span><span class="dotw"></span><div style="flex:1;min-width:0"><b>${esc(n.name)}</b><div class="note" style="margin:0">${esc(ns[n.id].doing)}</div></div></div>`).join("")}</div>
   <div style="overflow:auto"><h3 style="margin:0">${N.icon} ${esc(N.name)} <small style="color:var(--mute)">· ${esc(s.status)}</small></h3><p class="note">${esc(N.desc)}</p>
    ${estadoHtml()}<h4>Dar indicaciones a este nodo</h4><div class="nstat"><input id="cn_in" placeholder="Ej.: progreso T-020 60 · campo 2.8: modelo X · investiga GMSK" style="flex:1" maxlength="600"><button class="mini primary" id="cn_send">Enviar</button></div>
    <h4>Lo último que aprendió</h4>${learn.length?learn.map(l=>`<div class="note" style="margin:2px 0">${esc(ago(l.t))} · ${esc(l.msg)}</div>`).join(""):'<p class="note">Aún nada.</p>'}
    <h4>📈 Evidencia de avance (todos los nodos, en vivo)</h4><div style="max-height:220px;overflow:auto">${evidHtml(window._evid,25)}</div>
    <h4>🧠 Interior (privado)</h4>${inner}
    ${_cn.inner?`<h4>Conocimiento guardado</h4><ul class="note">${_cn.inner.conocimiento.map(k=>`<li>${esc(k)}</li>`).join("")}</ul><p class="note">${esc(_cn.inner.aviso)}</p>`:""}</div>
   <div style="overflow:auto"><h4 style="margin-top:0">📄 Documentos (${docs.length})</h4>${docs.map(f=>`<div class="fund" style="padding:6px 8px"><div class="top"><b style="font-size:12px;word-break:break-word">${esc(f.name)}</b></div><div class="note" style="margin:2px 0">${esc(f.group||"")} · ${esc(f.by||"")} ${f.ver?"· v"+f.ver:""}</div><button class="mini" data-v="${esc(f.id)}">👁 Ver</button> <button class="mini" data-e="${esc(f.id)}">✏ Editar</button></div>`).join("")}</div></div>`;
  $("#cn_close").onclick=cnClose; $("#cn_ex").onclick=()=>exOpen(); const lk=$("#cn_lock"); if(lk)lk.onclick=()=>{ _cn.inner=null; cnRender() };
  o.querySelectorAll("[data-n]").forEach(e=>e.onclick=()=>{ _cn.sel=e.dataset.n; cnRender() });
  o.querySelectorAll("[data-v]").forEach(e=>e.onclick=()=>viewText(e.dataset.v)); o.querySelectorAll("[data-e]").forEach(e=>e.onclick=()=>openEditor(e.dataset.e));
  $("#cn_send").onclick=()=>{ const v=$("#cn_in").value; if(v.trim().length<3)return toast("Escribe la indicación"); qAdd(N.id,v); $("#cn_in").value=""; toast("Indicación enviada a "+N.name) };
  $("#cn_in").onkeydown=e=>{ if(e.key==="Enter")$("#cn_send").click() };
  const cvx=$("#cb_cv"); if(cvx){ const keep=_cn.mode||"nodo"; if(!(_cb.cv===cvx))cerebroStart(cvx,keep,N.id); $("#cb_n").onclick=()=>{ _cn.mode="nodo"; cnRender() }; $("#cb_u").onclick=()=>{ _cn.mode="uni"; cnRender() } }
  const u=$("#cn_unlock"); if(u){ const go=async()=>{ try{ _cn.inner=await decInterior($("#cn_key").value); cnRender() }catch{ toast("Clave incorrecta"); } }; u.onclick=go; $("#cn_key").onkeydown=e=>{ if(e.key==="Enter")go() } }
}
window.addEventListener("DOMContentLoaded",()=>{ const h=$("#nd_big_btn"); if(h)h.onclick=cnOpen; const x=$("#ex_btn"); if(x)x.onclick=()=>exOpen(); document.addEventListener("keydown",e=>{ if(e.key==="Escape"&&$("#cn")&&$("#cn").style.display!=="none"&&!document.querySelector("dialog[open]"))cnClose() }) });
