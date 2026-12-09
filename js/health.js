"use strict";
/* =====================================================================
   AUTODIAGNÓSTICO Y AUTORREPARACIÓN
   - healData(): valida y repara los DATOS (fechas, avances, dependencias, ciclos…)
   - recover(): si el render falla → 1) repara datos 2) restaura última copia sana 3) modo seguro
   - selfTest(): batería de pruebas; si algo falla intenta reparar el estado y repite
   Límite honesto: repara datos y estado, no modifica su propio código.
   ===================================================================== */
const DATE_RE=/^\d{4}-\d{2}-\d{2}$/;
const okDate=s=>{ if(typeof s!=="string"||!DATE_RE.test(s))return false; const n=Date.parse(s+"T00:00:00Z"); return !isNaN(n)&&new Date(n).toISOString().slice(0,10)===s };
const TYPES=["task","ms","mt"], STATUSES=["auto","done","active","risk","todo","plan"], KBTYPES=["research","analysis","synthesis","fact","progress","fundamental","decision"];
const clone=o=>JSON.parse(JSON.stringify(o));
const toArr=x=>Array.isArray(x)?x:(x&&typeof x==="object"?Object.values(x):[]);
const asObj=x=>Array.isArray(x)?Object.fromEntries(x.map((v,i)=>[v&&v.id?v.id:"r"+i,v]).filter(([,v])=>v)):(x&&typeof x==="object"?x:{});
const depsOf=t=>toArr(t&&t.deps).filter(x=>typeof x==="string");

let healLog=[]; try{ healLog=lsGet("heal",[]); if(!Array.isArray(healLog))healLog=[] }catch{ healLog=[] }
function logHealth(kind,msg){ healLog.push({t:Date.now(),kind,msg:String(msg).slice(0,300)}); healLog=healLog.slice(-60); lsSet("heal",healLog); if(typeof renderHealth==="function"&&document.querySelector("#p-sa.on"))renderHealth() }

function cycleIn(T){ const st={},path=[]; let cyc=null;
  const dfs=id=>{ if(cyc)return; st[id]=1; path.push(id);
    for(const d of depsOf(T[id])){ if(!T[d])continue; if(st[d]===1){cyc=path.slice(path.indexOf(d)).concat(d);return} if(!st[d])dfs(d); if(cyc)return }
    path.pop(); st[id]=2 };
  Object.keys(T).forEach(id=>{ if(!st[id]&&!cyc)dfs(id) }); return cyc }

/* ---------- reparación de datos (pura: trabaja sobre el objeto que recibe) ---------- */
function healData(d){
  const rep=[], R=(kind,id,msg)=>rep.push({kind,id,msg}), today=n2d(TODAY);
  const src=asObj(d.tasks), T={}; let n=0;
  for(const [k,t0] of Object.entries(src)){
    n++;
    if(!t0||typeof t0!=="object"||Array.isArray(t0)){ R("task",k,"entrada vacía o inválida descartada"); continue }
    const t={...t0}, ch=[];
    if(t.id!==k){ if(t.id!==undefined)ch.push("id"); t.id=k }
    if(typeof t.name!=="string"||!t.name.trim()){ t.name=k; ch.push("nombre") } else if(t.name.length>300){ t.name=t.name.slice(0,300); ch.push("nombre largo") }
    if(!TYPES.includes(t.type)){ t.type="task"; ch.push("tipo") }
    if(typeof t.group!=="string"||!t.group.trim()){ t.group="Sin fase"; ch.push("fase") }
    let s=typeof t.start==="string"?t.start.slice(0,10):t.start, e=typeof t.end==="string"?t.end.slice(0,10):t.end;
    const sv=okDate(s), ev=okDate(e);
    if(!sv&&!ev){ s=e=today; ch.push("fechas") } else if(!sv){ s=e; ch.push("inicio") } else if(!ev){ e=s; ch.push("fin") }
    if(e<s){ [s,e]=[e,s]; ch.push("fechas invertidas") }
    if(t.type!=="task"&&e!==s){ e=s; ch.push("hito con duración") }
    t.start=s; t.end=e;
    const pn=Number(t.progress); if(t.progress!==undefined&&t.progress!==""&&(!isFinite(pn)||pn<0||pn>100))ch.push("avance");
    t.progress=isFinite(pn)?Math.max(0,Math.min(100,Math.round(pn))):0;
    if(t.status!==undefined&&!STATUSES.includes(t.status)){ t.status="auto"; ch.push("estado") }
    t.owner=typeof t.owner==="string"?t.owner.slice(0,120):""; t.notes=typeof t.notes==="string"?t.notes.slice(0,4000):"";
    t.order=Number.isFinite(+t.order)?+t.order:n;
    if(t.upd!==undefined&&!Number.isFinite(+t.upd))delete t.upd;
    if(t0.deps!==undefined){ const raw=depsOf(t0); const clean=[...new Set(raw.filter(x=>x&&x!==k))]; if(clean.length!==raw.length)ch.push("dependencias duplicadas/propias"); t.deps=clean }
    if(ch.length)R("task",k,ch.join(", "));
    T[k]=t;
  }
  for(const t of Object.values(T)){ if(!t.deps)continue; const ok=t.deps.filter(x=>T[x]); if(ok.length!==t.deps.length){ R("task",t.id,`dependencias inexistentes quitadas (${t.deps.filter(x=>!T[x]).join(", ")})`); t.deps=ok } }
  for(let i=0;i<80;i++){ const c=cycleIn(T); if(!c)break; const x=c[c.length-2], dd=c[c.length-1]; T[x].deps=T[x].deps.filter(z=>z!==dd); R("task",x,`ciclo roto (${c.join(" → ")}): se quitó ${x} → ${dd}`) }
  d.tasks=T;

  const groups=new Set(Object.values(T).map(t=>t.group)), g0=[...groups].sort()[0]||"Sin fase", F={};
  for(const [k,f0] of Object.entries(asObj(d.files))){
    if(!f0||typeof f0!=="object"){ R("file",k,"archivo inválido descartado"); continue }
    const f={...f0}, ch=[]; f.id=k;
    if(typeof f.name!=="string"||!f.name){ f.name=k; ch.push("nombre") }
    if(typeof f.group!=="string"||!groups.has(f.group)){ f.group=g0; ch.push("sección") }
    f.size=Number.isFinite(+f.size)?+f.size:0; f.added=Number.isFinite(+f.added)?+f.added:Date.now(); f.by=typeof f.by==="string"?f.by:""; f.summary=typeof f.summary==="string"?f.summary:"";
    const fa=f.facts&&typeof f.facts==="object"?f.facts:{}, nf={};
    for(const key of ["freq","freqMHz","power","orbit","dates","models","orgs"]){ const a=toArr(fa[key]); nf[key]=key==="freqMHz"?a.map(Number).filter(Number.isFinite):a.map(String) }
    f.facts=nf; if(ch.length)R("file",k,ch.join(", ")); F[k]=f;
  }
  d.files=F;

  const K0=asObj(d.kb), K={}; let dropped=0;
  for(const [k,e0] of Object.entries(K0)){
    if(!e0||typeof e0!=="object"||typeof e0.text!=="string"||!e0.text.trim()){ dropped++; continue }
    const e={...e0}; e.id=k; e.type=KBTYPES.includes(e.type)?e.type:"research"; e.title=String(e.title||e.topic||k).slice(0,200); e.topic=String(e.topic||e.title).slice(0,200);
    e.text=e.text.slice(0,2500); e.t=Number.isFinite(+e.t)?+e.t:Date.now(); e.tasks=toArr(e.tasks).map(String); K[k]=e;
  }
  if(dropped)R("kb","*",`${dropped} entrada(s) de conocimiento inválidas descartadas`);
  d.kb=K;

  const S={}; for(const [k,v] of Object.entries(asObj(d.syn))){ if(v&&typeof v==="object"&&typeof v.text==="string")S[k]=v }
  d.syn=S;
  return rep;
}
/* validador estricto: devuelve la lista de problemas que quedan (vacía = datos sanos) */
function validate(d){
  const pr=[], T=d.tasks||{}, ids=new Set(Object.keys(T));
  for(const [k,t] of Object.entries(T)){ const P=m=>pr.push(k+": "+m);
    if(!t||typeof t!=="object"){ P("no es objeto"); continue }
    if(t.id!==k)P("id distinto de la clave"); if(typeof t.name!=="string"||!t.name.trim())P("sin nombre"); if(!TYPES.includes(t.type))P("tipo inválido"); if(typeof t.group!=="string"||!t.group)P("sin fase");
    if(!okDate(t.start)||!okDate(t.end))P("fechas inválidas"); else if(t.end<t.start)P("fin anterior al inicio");
    const p=Number(t.progress); if(!isFinite(p)||p<0||p>100)P("avance fuera de rango");
    if(t.status!==undefined&&!STATUSES.includes(t.status))P("estado inválido");
    for(const x of depsOf(t)){ if(x===k)P("depende de sí misma"); else if(!ids.has(x))P("dependencia inexistente "+x) } }
  const c=cycleIn(T); if(c)pr.push("ciclo: "+c.join(" → "));
  const groups=new Set(Object.values(T).map(t=>t&&t.group));
  for(const [k,f] of Object.entries(d.files||{})){ if(!f||typeof f!=="object")pr.push("archivo "+k+" inválido"); else if(!groups.has(f.group))pr.push("archivo "+k+" sin sección") }
  return pr;
}
/* repara el estado global y lo guarda */
function heal(){
  const d={tasks,files,kb,syn}; let rep;
  try{ rep=healData(d) }catch(e){ console.error("heal falló",e); logHealth("fallo",String(e.message||e)); return [] }
  tasks=d.tasks; files=d.files; kb=d.kb; syn=d.syn;
  if(rep.length){ saveAll(); lsSet("kb",kb); logHealth("reparación",`${rep.length} ajuste(s): `+rep.slice(0,4).map(r=>r.id+" · "+r.msg).join(" | ")) }
  return rep;
}
function preLoadCheck(){ /* si algún dato guardado no es JSON válido, se aparta una copia y no se pierde silenciosamente */
  ["tasks","files","syn","kb","ftext","log","snap","heal"].forEach(k=>{ const key="gantt2."+CFG.room+"."+k, raw=localStorage.getItem(key); if(raw==null)return;
    try{ JSON.parse(raw) }catch{ try{localStorage.setItem(key+".corrupt",raw)}catch{} localStorage.removeItem(key); logHealth("dato corrupto",`«${k}» no era JSON válido; se apartó una copia y se recuperó desde la última copia sana`) } });
}

/* ---------- copias sanas y recuperación ---------- */
let _lastSnap=0, attempts=0;
function markGood(){ const now=Date.now(); if(now-_lastSnap<60000)return; if(validate({tasks,files}).length)return; _lastSnap=now;
  try{ let sn=lsGet("snap",[]); if(!Array.isArray(sn))sn=[]; sn.push({t:now,tasks,files,syn}); while(sn.length>5)sn.shift(); lsSet("snap",sn) }catch(e){ console.warn("snapshot",e) } }
function restoreSnapshot(){
  let sn=lsGet("snap",[]); if(!Array.isArray(sn))return false;
  for(let i=sn.length-1;i>=0;i--){ const s=sn[i]; const d={tasks:clone(s.tasks||{}),files:clone(s.files||{}),kb,syn:s.syn||{}};
    try{ healData(d); if(Object.keys(d.tasks).length&&!validate(d).length){ tasks=d.tasks; files=d.files; syn=d.syn; saveAll(); logHealth("restauración","copia sana del "+new Date(s.t).toLocaleString("es-SV")); return true } }catch{} }
  return false }
function recoverOk(){ attempts=0; const b=$("#safe"); if(b)b.remove() }
function recover(err){
  attempts++; const msg=String(err&&err.message||err); console.error("[gantt] fallo:",err); logHealth("fallo",msg);
  try{
    if(attempts===1){ const r=heal(); toast("🛠 Autorreparación: datos revisados"+(r.length?` (${r.length} ajuste${r.length>1?"s":""})`:"")) }
    else if(attempts===2){ if(restoreSnapshot())toast("🛠 Se restauró la última copia sana de los datos"); else heal() }
    else { safeMode(err); return }
    if(typeof sync!=="undefined"&&sync.base)Object.values(tasks).forEach(t=>sync.put("tasks",t.id,t));
  }catch(e2){ console.error(e2); safeMode(e2); return }
  setTimeout(()=>refreshNow(),0);
}
function safeMode(err){
  let b=$("#safe"); if(!b){ b=document.createElement("div"); b.id="safe"; document.body.prepend(b) }
  b.innerHTML=`<b>🛡 Modo seguro:</b><span>La app encontró un error que no pudo reparar sola (${esc(String(err&&err.message||err).slice(0,120))}). Tus datos siguen guardados.</span><span class="sp"></span><button id="sf_re">Reintentar</button><button id="sf_rs" class="danger">Restablecer datos iniciales</button>`;
  $("#sf_re").onclick=()=>{ attempts=0; b.remove(); refreshNow() };
  $("#sf_rs").onclick=()=>{ if(confirm("Se reemplazan los datos de este navegador por el cronograma inicial. ¿Continuar?")){ tasks={}; SEED.forEach(t=>tasks[t.id]=clone(t)); files={}; syn={}; saveAll(); location.reload() } };
}
let _inHeal=false;
function softHeal(){ if(_inHeal)return; _inHeal=true; try{ const r=heal(); if(r.length){ refresh(); toast(`🛠 Autorreparación: ${r.length} ajuste(s) de datos`) } }finally{ _inHeal=false } }
const OWN=/(app|health|export|nodes)\.js|index\.html/;
window.addEventListener("error",e=>{ if(!e.filename||!OWN.test(e.filename))return; logHealth("error no capturado",e.message); softHeal() });
window.addEventListener("unhandledrejection",e=>{ const m=String(e.reason&&e.reason.message||e.reason); logHealth("promesa rechazada",m); softHeal() });

/* ---------- batería de pruebas ---------- */
function withData(d,fn){ const sv={tasks,files,kb,syn}; tasks=d.tasks||{}; files=d.files||{}; kb=d.kb||{}; syn=d.syn||{}; try{ return fn() }finally{ tasks=sv.tasks; files=sv.files; kb=sv.kb; syn=sv.syn } }
const mk=(id,s,e,o={})=>({id,name:id,group:"G",type:"task",start:s,end:e,progress:0,status:"auto",owner:"x",notes:"",deps:[],order:0,...o});
const bytesIncludes=(u8,str)=>{ const p=new TextEncoder().encode(str); outer:for(let i=0;i<=u8.length-p.length;i++){ for(let j=0;j<p.length;j++)if(u8[i+j]!==p[j])continue outer; return true } return false };
const D=o=>n2d(TODAY+o);

const TESTS=[
 ["Datos actuales válidos y coherentes",()=>{ const d=clone({tasks,files,kb,syn}), pr=validate(d), rep=healData(d);
   if(pr.length||rep.length){ heal(); return {fixed:true,detail:`${Math.max(pr.length,rep.length)} problema(s) reparados en los datos reales: ${(pr[0]||rep[0].msg).slice(0,90)}`} }
   return `${Object.keys(tasks).length} tareas y ${Object.keys(files).length} archivos revisados`}],
 ["Reparación de datos corruptos",()=>{
   const bad={tasks:{A:{id:"A",name:"",type:"zzz",group:null,start:"2026-13-45",end:"basura",progress:"abc",status:"x",deps:{0:"B",1:"A",2:"NOEXISTE"}},B:{id:"B",name:"B",start:"2026-12-10",end:"2026-12-01",progress:250,deps:["A"]},C:null,D:"texto",E:{name:"sin id",start:"2026-12-05"}},
     files:{f1:{name:"x.txt",group:"inexistente",facts:null},f2:5},kb:{k1:{text:""},k2:{text:"ok",type:"???"}},syn:{s1:5}};
   const rep=healData(bad), pr=validate(bad); if(pr.length)throw new Error("quedaron problemas: "+pr.slice(0,3).join("; "));
   if(healData(bad).length)throw new Error("la reparación no es estable (no idempotente)");
   return `${rep.length} reparaciones; datos válidos y estables después`}],
 ["Motor en cadena (dependencias)",()=>withData({tasks:{A:mk("A",D(2),D(12),{progress:50}),B:mk("B",D(4),D(7),{deps:["A"]}),C:mk("C",D(8),D(10),{deps:["B"]})}},()=>{
   const ch=autoSchedule(true), A=tasks.A,B=tasks.B,C=tasks.C;
   if(d2n(B.end)<d2n(A.end))throw new Error("B termina antes que su base A"); if(d2n(C.end)<d2n(B.end))throw new Error("C termina antes que B");
   if(d2n(B.end)-d2n(B.start)!==3)throw new Error("B cambió de duración"); if(autoSchedule(true).length)throw new Error("no es idempotente");
   return `${ch.length} tareas reprogramadas, duración conservada`})],
 ["Alertas: atrasos, ciclos y orden",()=>withData({tasks:{A:mk("A",D(-20),D(-10),{progress:20}),B:mk("B",D(1),D(3),{deps:["A"]})}},()=>{
   const al=analyze(); if(!al.some(a=>a.sev==="err"&&a.id==="A"))throw new Error("no detectó la tarea atrasada");
   tasks.A.deps=["B"]; tasks.B.deps=["A"]; if(!findCycle())throw new Error("no detectó el ciclo"); if(autoSchedule(true).length)throw new Error("reprogramó con un ciclo presente");
   return "detecta atrasos y ciclos; no reprograma con ciclos"})],
 ["Hitos heredan el avance",()=>withData({tasks:{A:mk("A",D(1),D(3),{progress:100}),B:mk("B",D(1),D(3),{progress:50}),M:mk("M",D(9),D(9),{type:"ms",deps:["A","B"]})}},()=>{
   if(prog(tasks.M)!==75)throw new Error("esperaba 75 y obtuvo "+prog(tasks.M)); return "hito = promedio de sus tareas (75%)"})],
 ["Extracción y síntesis de archivos",()=>{
   const f=extractFacts("El transceptor opera en 435 MHz con 1 W. Órbita de 520 km. Envío el 2027-03-15. Modelo ISIS-ANTS1.");
   if(!f.freqMHz.includes(435))throw new Error("no detectó 435 MHz"); if(!f.power.some(x=>/1 W/.test(x)))throw new Error("no detectó la potencia"); if(!f.orbit.includes("520 km"))throw new Error("no detectó la órbita");
   if(!f.dates.includes("2027-03-15"))throw new Error("no detectó la fecha"); if(!f.models.includes("ISIS-ANTS1"))throw new Error("no detectó el modelo");
   const sm=summarize("Frase relevante sobre la frecuencia de enlace del satélite. ".repeat(200)); if(!sm||sm.length>1800)throw new Error("síntesis fuera de rango");
   summarize(""); extractFacts(""); return "frecuencia, potencia, órbita, fecha y modelo; textos vacíos sin errores"}],
 ["Nombre obligatorio",()=>{ for(const bad of ["","a","  ","Anónimo","anonimo","motor","nodo","1234"])if(validName(bad))throw new Error("aceptó «"+bad+"»");
   for(const ok of ["Rodrigo Vanegas","Ana","José Pérez"])if(!validName(ok))throw new Error("rechazó «"+ok+"»"); return "rechaza vacíos y nombres genéricos; acepta nombres reales"}],
 ["Escala y zoom",()=>{ if(unitFor(60)!=="day"||unitFor(17)!=="week"||unitFor(4)!=="month"||unitFor(1)!=="quarter")throw new Error("unidades incorrectas");
   if(!(sliderToPx(0)<sliderToPx(50)&&sliderToPx(50)<sliderToPx(100)))throw new Error("slider no monótono"); const keep=pxd;
   try{ for(const px of [PXMIN,2,6,17,40,PXMAX]){ pxd=px; const tk=ticks(TODAY-30,TODAY+400); if(!tk.length||tk.length>800)throw new Error(`marcas fuera de rango a ${px}px (${tk.length})`); for(let i=1;i<tk.length;i++)if(tk[i][0]<=tk[i-1][0])throw new Error("marcas desordenadas") } }finally{ pxd=keep }
   return "zoom continuo, unidades automáticas y ≤800 marcas"}],
 ["Render con datos extremos",()=>{ const keep=pxd; const sets=[{},{A:mk("A","2020-01-01","2040-12-31")},{A:mk("A",D(0),D(0))}];
   try{ for(const T of sets)withData({tasks:T},()=>{ for(const px of [PXMIN,3,17,40,PXMAX]){ pxd=px; render(analyze()); if(!$("#wrap .canvas"))throw new Error("sin lienzo") } }) }finally{ pxd=keep; refreshNow() }
   return "vacío, 20 años de rango y una sola tarea en todos los zooms"}],
 ["Cifrado de la nube (AES-256-GCM)",async()=>{ const old=sec.key; try{ await sec.derive("prueba-de-clave-123"); const v={a:"dato confidencial",n:[1,2,3]}; const e=await sec.enc(v);
   if(!e._e||JSON.stringify(e).includes("confidencial"))throw new Error("el dato cifrado contiene texto en claro");
   const r=await sec.dec(e); if(JSON.stringify(r.v)!==JSON.stringify(v))throw new Error("no se recupera el dato original");
   const e2=await sec.enc(v); if(e2.ct===e.ct||e2.iv===e.iv)throw new Error("se repite el IV: cifrado débil");
   const t=JSON.parse(JSON.stringify(e)); t.ct=t.ct.slice(0,-4)+(t.ct.slice(-4)==="AAAA"?"BBBB":"AAAA"); if(!(await sec.dec(t)).fail)throw new Error("acepta datos alterados");
   await sec.derive("otra-clave-distinta-9"); if(!(await sec.dec(e)).fail)throw new Error("una clave incorrecta abre el dato");
   const room=await sec.room({tasks:{x:e,y:{id:"y"}}}); sec.plainSeen=0;
   return "cifra, detecta alteraciones, rechaza claves incorrectas y no repite IV" } finally { sec.key=old } }],
 ["Pedidos de los nodos",()=>{ const bak=JSON.stringify(queue), bt=JSON.stringify(tasks), sp=sync.put, sl=sync.log; sync.put=async()=>{}; sync.log=()=>{}; try{ const t0=Object.values(tasks).find(x=>!isMs(x)); const e={id:"Q-test",target:"general",text:`progreso ${t0.id} ${(prog(t0)+1)%100}`,by:"Prueba",t:Date.now(),u:Date.now(),status:"pendiente"}; queue["Q-test"]=e; qRun(e);
   if(e.status!=="hecho")throw new Error("no ejecutó un comando válido: "+e.res); const e2={id:"Q-t2",target:"general",text:"haz algo raro",by:"Prueba",t:Date.now(),u:Date.now(),status:"pendiente"}; qRun(e2); if(e2.status!=="revisar")throw new Error("debió dejar el pedido libre para una persona");
   return "ejecuta comandos y deja a una persona lo que no entiende" } finally { sync.put=sp; sync.log=sl; queue=JSON.parse(bak); tasks=JSON.parse(bt); qSave(); saveAll() } }],
 ["Almacenamiento local",()=>{ try{ localStorage.setItem("__t","1"); if(localStorage.getItem("__t")!=="1")throw 0; localStorage.removeItem("__t") }catch{ throw new Error("el navegador no permite guardar datos locales (¿modo privado?): los cambios se perderán al cerrar") } return "lectura y escritura correctas"}],
 ["Contraseñas del ZIP: aleatorias y únicas",()=>{ if(typeof genPassword!=="function")throw new Error("módulo de exportación no cargado"); const S=new Set();
   for(let i=0;i<300;i++){ const p=genPassword(); if(!/^[A-Za-z0-9]{6}(-[A-Za-z0-9]{6}){3}$/.test(p))throw new Error("formato inesperado: "+p); S.add(p) }
   if(S.size!==300)throw new Error("se repitieron contraseñas"); return `300 generadas, todas distintas · ≈${Math.round(24*Math.log2(PW_ALPHA.length))} bits`}],
 ["ZIP cifrado AES-256 (ida y vuelta)",async()=>{ if(typeof zip==="undefined")throw new Error("zip.js no cargó"); const pw=genPassword(), marker="MARCA-SECRETA-"+Math.random().toString(36).slice(2);
   const blob=await buildZip({"gantt.json":JSON.stringify({marker})},pw), u8=new Uint8Array(await blob.arrayBuffer()), dv=new DataView(u8.buffer);
   if(dv.getUint32(0,true)!==0x04034b50)throw new Error("no es un ZIP válido"); if(!(dv.getUint16(6,true)&1))throw new Error("la entrada no está marcada como cifrada"); if(dv.getUint16(8,true)!==99)throw new Error("no usa cifrado AES");
   const nl=dv.getUint16(26,true), el=dv.getUint16(28,true); let off=30+nl, strength=null; for(;off<30+nl+el;){ const id=dv.getUint16(off,true), sz=dv.getUint16(off+2,true); if(id===0x9901)strength=dv.getUint8(off+8); off+=4+sz }
   if(strength!==3)throw new Error("fuerza AES inesperada: "+strength+" (se esperaba 3 = AES-256)");
   if(bytesIncludes(u8,marker))throw new Error("el texto plano aparece dentro del ZIP");
   const back=await readZip(blob,pw); if(JSON.parse(back["gantt.json"]).marker!==marker)throw new Error("el contenido descifrado no coincide");
   let rej=false; try{ await readZip(blob,genPassword()) }catch{ rej=true } if(!rej)throw new Error("se abrió con una contraseña incorrecta");
   return "AES-256 · sin texto plano · contraseña incorrecta rechazada"}],
 ["Agenda: .ics válido y sin detalles internos",()=>{ const secret="NOTA-INTERNA-"+Math.random().toString(36).slice(2);
   return withData({tasks:{A:mk("A",D(1),D(4),{name:"Tarea; con, símbolos ñ",notes:secret,owner:"Ana"}),M:mk("M",D(5),D(5),{type:"ms",notes:secret,name:"Hito largo "+"x".repeat(120)})}},()=>{
     const it=agendaItems({scope:"all"}); if(it.length!==2)throw new Error("esperaba 2 elementos y hay "+it.length);
     const o={owner:true,status:true}, ics=buildICS(it,"Prueba",o), txt=buildText(it,"Prueba",o), html=buildAgendaHTML(it,"Prueba",o);
     const L=ics.split("\r\n"); if(L[0]!=="BEGIN:VCALENDAR"||L[L.length-2]!=="END:VCALENDAR")throw new Error("estructura VCALENDAR incorrecta");
     if((ics.match(/BEGIN:VEVENT/g)||[]).length!==2||(ics.match(/END:VEVENT/g)||[]).length!==2)throw new Error("eventos desbalanceados");
     for(const l of L)if(new TextEncoder().encode(l).length>75)throw new Error("línea sin plegar (>75 bytes)");
     if(!/\\,/.test(ics)||!/\\;/.test(ics))throw new Error("no escapó comas o punto y coma");
     const s=ics.match(/DTSTART;VALUE=DATE:(\d{8})/g), e=ics.match(/DTEND;VALUE=DATE:(\d{8})/g); if(!s||!e||s.length!==2)throw new Error("fechas ausentes");
     for(const x of [ics,txt,html])if(x.includes(secret))throw new Error("se filtraron notas internas en la agenda");
     return "estructura, plegado, escape y privacidad correctos (.ics, texto y HTML)"})}],
 ["Nodos: base de conocimiento y búsqueda",async()=>{ if(typeof kbUpsert!=="function")throw new Error("módulo de nodos no cargado");
   withData({tasks:{},files:{},kb:{}},()=>{ kbUpsert({type:"research",topic:"t",title:"t",text:"x".repeat(5000),url:"https://e.org/a"},{quiet:true}); kbUpsert({type:"research",topic:"t",title:"t",text:"otra",url:"https://e.org/a"},{quiet:true});
     const n=Object.keys(kb).length; if(n!==1)throw new Error("no deduplica ("+n+")"); if(Object.values(kb)[0].text.length>1500)throw new Error("no limita el tamaño"); if(!Array.isArray(fundamentals()))throw new Error("fundamentos no calculables") });
   const fake=(map)=>async url=>{ for(const k in map)if(url.includes(k)){ const v=map[k]; if(v==="net")throw new TypeError("Failed to fetch"); return {ok:v.ok!==false,status:v.status||200,json:async()=>v.body} } return {ok:false,status:404,json:async()=>({})} };
   const okR=await wikiLookup("UHF",fake({"list=search":{body:{query:{search:[{title:"UHF"}]}}},"page/summary":{body:{title:"Ultra alta frecuencia",type:"standard",extract:"La ultra alta frecuencia (UHF) es la banda del espectro entre 300 MHz y 3 GHz.",content_urls:{desktop:{page:"https://es.wikipedia.org/wiki/UHF"}}}}}));
   if(!okR.ok||!/300 MHz/.test(okR.text))throw new Error("no interpretó una respuesta correcta");
   const dis=await wikiLookup("x",fake({"list=search":{body:{query:{search:[{title:"X"}]}}},"page/summary":{body:{title:"X",type:"disambiguation",extract:"X puede referirse a:"}}})); if(dis.ok)throw new Error("aceptó una página de desambiguación");
   const off=await wikiLookup("x",fake({"wikipedia":"net"})); if(off.ok||!off.offline)throw new Error("no manejó la falta de red");
   const e404=await wikiLookup("x",fake({})); if(e404.ok)throw new Error("no manejó 404");
   return "deduplica, limita tamaño, interpreta Wikipedia y tolera desambiguación, 404 y falta de red"}],
];
let lastTest=lsGet("lastTest",null);
async function selfTest(opts={}){
  const run=async([name,fn])=>{ const t0=performance.now(); try{ const r=await fn(), o=typeof r==="string"?{detail:r}:(r||{}); return {name,ok:true,fixed:!!o.fixed,detail:o.detail||"",ms:Math.round(performance.now()-t0)} }catch(e){ return {name,ok:false,fixed:false,detail:String(e&&e.message||e),ms:Math.round(performance.now()-t0)} } };
  const out=[]; for(const t of TESTS)out.push(await run(t));
  const failed=out.filter(r=>!r.ok);
  if(failed.length&&opts.repair!==false){            // autorreparación: arregla datos/estado y repite SOLO lo que falló
    const rep=heal(); if(validate({tasks,files}).length)restoreSnapshot(); refreshNow();
    for(const r of failed){ const again=await run(TESTS.find(t=>t[0]===r.name)); if(again.ok){ Object.assign(r,{ok:true,fixed:true,detail:`falló («${r.detail.slice(0,80)}») y se reparó solo (${rep.length} ajuste(s) de datos)`}) } }
  }
  lastTest={t:Date.now(),results:out}; lsSet("lastTest",lastTest);
  const bad=out.filter(r=>!r.ok).length, fx=out.filter(r=>r.fixed).length;
  if(bad)logHealth("autodiagnóstico",`${bad} prueba(s) con fallo: `+out.filter(r=>!r.ok).map(r=>r.name).join(", ")); else if(fx)logHealth("autodiagnóstico",`${fx} reparación(es) automática(s)`);
  renderHealth(); return out;
}
function renderHealth(){
  const el=$("#p-sa"); if(!el)return; const lt=lastTest, res=lt?lt.results:[], bad=res.filter(r=>!r.ok).length, fx=res.filter(r=>r.fixed).length, auto=localStorage.getItem("gantt.autotest")!=="0";
  let sn=lsGet("snap",[]); if(!Array.isArray(sn))sn=[];
  const badge=$("#saN"); if(badge)badge.textContent=!lt?"":bad?"⛔":fx?"🔧":"✓";
  if(!el.classList.contains("on"))return;
  el.innerHTML=`<h4>Autodiagnóstico</h4>
  <div class="nstat"><button class="mini primary" id="sa_run">▶ Ejecutar pruebas</button><label class="tog"><input type="checkbox" id="sa_auto" ${auto?"checked":""}> automático cada 10 min</label></div>
  ${lt?`<div class="al ${bad?"err":fx?"warn":"go"}" style="cursor:default"><i>${bad?"⛔":fx?"🔧":"🟢"}</i><div>${res.length-bad} de ${res.length} pruebas correctas${fx?` · ${fx} reparada(s) automáticamente`:""}${bad?` · ${bad} con fallo`:""}<br><small style="color:var(--mute)">${new Date(lt.t).toLocaleString("es-SV")}</small></div></div>`:`<div class="empty">Aún no se han ejecutado las pruebas.</div>`}
  ${res.map(r=>`<div class="testrow"><i>${r.ok?(r.fixed?"🔧":"✅"):"❌"}</i><div><b>${esc(r.name)}</b><br><small style="color:var(--mute)">${esc(r.detail)} · ${r.ms} ms</small></div></div>`).join("")}
  <h4>Reparaciones y fallos recientes</h4>${healLog.length?healLog.slice().reverse().slice(0,12).map(e=>`<div class="testrow"><i>${e.kind==="reparación"||e.kind==="restauración"?"🔧":e.kind==="autodiagnóstico"?"🧪":"⚠️"}</i><div><b>${esc(e.kind)}</b> · ${esc(e.msg)}<br><small style="color:var(--mute)">${new Date(e.t).toLocaleString("es-SV")}</small></div></div>`).join(""):`<div class="empty">Sin incidencias.</div>`}
  <h4>Copias sanas automáticas</h4><p class="note" style="margin:0 0 6px">${sn.length} copia(s) en este navegador${sn.length?` · la última del ${new Date(sn[sn.length-1].t).toLocaleString("es-SV")}`:""}. Se usan solas si los datos se dañan.</p>
  <button class="mini" id="sa_rs" ${sn.length?"":"disabled"}>Restaurar la última copia sana</button>
  <p class="note">Qué hace y qué no: vigila y repara <b>datos</b> (fechas, avances, dependencias, ciclos, archivos, conocimiento) y se recupera de errores de pantalla. No puede corregir su propio código: si una prueba falla y no se arregla con datos, queda marcada ❌ aquí y en el historial.</p>`;
  $("#sa_run").onclick=async e=>{ e.target.disabled=true; e.target.textContent="Ejecutando…"; await selfTest(); };
  $("#sa_auto").onchange=e=>{ localStorage.setItem("gantt.autotest",e.target.checked?"1":"0") };
  const rs=$("#sa_rs"); if(rs)rs.onclick=()=>{ if(!guard(()=>rs.click()))return; if(confirm("Se reemplazan los datos actuales de este navegador por la última copia sana. ¿Continuar?")){ if(restoreSnapshot()){ if(sync.base)Object.values(tasks).forEach(t=>sync.put("tasks",t.id,t)); sync.log("restauró la última copia sana de los datos"); refresh(); toast("Copia restaurada") } else toast("No hay una copia válida") } };
}
window.addEventListener("DOMContentLoaded",()=>{
  setInterval(()=>{ if(!dragging)softHeal() },60000);                                   // vigilancia continua de los datos
  setTimeout(()=>{ if(localStorage.getItem("gantt.autotest")!=="0")selfTest().then(r=>{ const b=r.filter(x=>!x.ok).length; if(b)toast(`🧪 Autodiagnóstico: ${b} prueba(s) con fallo (ver 🛡 Salud)`) }) },4000);
  setInterval(()=>{ if(localStorage.getItem("gantt.autotest")!=="0")selfTest().then(r=>{ const b=r.filter(x=>!x.ok).length,f=r.filter(x=>x.fixed).length; if(b)toast(`🧪 Autodiagnóstico: ${b} prueba(s) con fallo`); else if(f)toast(`🛠 Autodiagnóstico: ${f} reparación(es) automática(s)`) }) },600000);
});
