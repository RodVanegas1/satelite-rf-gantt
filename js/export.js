"use strict";
/* =====================================================================
   EXPORTACIÓN
   1) Respaldo CIFRADO: ZIP con AES-256 (zip.js). Contraseña aleatoria NUEVA por cada exportación.
   2) Agenda para compartir: texto (WhatsApp), .ics (calendario), .html y PDF. Sin notas ni detalles internos.
   ===================================================================== */
if(typeof zip!=="undefined")zip.configure({useWebWorkers:false});

/* ---------- contraseña ---------- */
const PW_ALPHA="ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789"; // 57 símbolos, sin ambiguos (0 O 1 l I)
function genPassword(){
  const n=PW_ALPHA.length, max=Math.floor(256/n)*n; let out="";            // muestreo con rechazo: sin sesgo
  while(out.length<24){ const b=crypto.getRandomValues(new Uint8Array(32)); for(const x of b){ if(x<max&&out.length<24)out+=PW_ALPHA[x%n] } }
  return out.match(/.{6}/g).join("-");
}

/* ---------- ZIP cifrado ---------- */
async function buildZip(files,pw){
  const w=new zip.ZipWriter(new zip.BlobWriter("application/zip"),{password:pw,encryptionStrength:3,keepOrder:true,level:6});   // 3 = AES-256
  for(const [name,text] of Object.entries(files))await w.add(name,new zip.TextReader(text));
  return await w.close();
}
async function readZip(blob,pw){
  const r=new zip.ZipReader(new zip.BlobReader(blob));
  try{ const out={}; for(const e of await r.getEntries()){ if(e.directory)continue; out[e.filename]=await e.getData(new zip.TextWriter(),{password:pw}) } return out }
  finally{ await r.close() }
}
const sha256=async blob=>{ try{ const h=await crypto.subtle.digest("SHA-256",await blob.arrayBuffer()); return [...new Uint8Array(h)].map(b=>b.toString(16).padStart(2,"0")).join("") }catch{ return "" } };
function download(blob,name){ const a=document.createElement("a"); a.href=URL.createObjectURL(blob); a.download=name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(()=>URL.revokeObjectURL(a.href),60000) }
const stamp=()=>{ const d=new Date(),p=n=>String(n).padStart(2,"0"); return `${d.getFullYear()}${p(d.getMonth()+1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}` };
const learnOf=()=>typeof learnLog!=="undefined"?learnLog:[];
function exportPayload(o={}){
  const manifest={app:"satelite-rf-gantt",format:2,room:CFG.room,exported:new Date().toISOString(),by:who()||"(sin nombre)",counts:{tasks:Object.keys(tasks).length,files:Object.keys(files).length,knowledge:Object.keys(kb).length}};
  const f={
    "gantt.json":JSON.stringify({manifest,tasks:Object.values(tasks),files:Object.values(files),syn},null,1),
    "conocimiento.json":JSON.stringify(Object.values(kb),null,1),
    "bitacora.json":JSON.stringify({actividad:localLog,aprendizaje:learnOf(),salud:healLog},null,1),
    "LEEME.txt":`Respaldo del Gantt RF (formato ${manifest.format})\nExportado: ${manifest.exported}\nPor: ${manifest.by}\n\ngantt.json        tareas, hitos, dependencias, metadatos de archivos y síntesis\nconocimiento.json base de conocimiento de los nodos (investigación, análisis, avances)\nbitacora.json     historial de actividad, aprendizaje de los nodos y salud\n${o.texts?"textos.json       texto extraído de los archivos subidos\n":""}\nCifrado: AES-256. La contraseña es única para este ZIP y no se guarda en ningún sitio.\nPara restaurar: botón «Importar» del Gantt.\n`
  };
  if(o.texts)f["textos.json"]=JSON.stringify(ftext);
  return f;
}
const xd=()=>$("#xdlg");
function openX(html,lock){ const d=xd(); $("#x_body").innerHTML=html; d.dataset.lock=lock?"1":""; d.oncancel=e=>{ if(d.dataset.lock==="1")e.preventDefault() }; if(!d.open)d.showModal(); return d }
const closeX=()=>{ xd().dataset.lock=""; xd().close() };

function openExport(){
  openX(`<h3 style="margin:0 0 4px">🔐 Exportar respaldo cifrado</h3>
  <p class="note" style="margin:0 0 8px">Se genera un ZIP con cifrado AES-256 y una <b>contraseña nueva y aleatoria</b> solo para este archivo. La contraseña se muestra una vez y no se guarda en ningún lado.</p>
  <label class="ck"><input type="checkbox" id="ex_txt" checked> Incluir el texto extraído de los archivos subidos (existe solo en este navegador)</label>
  <p class="note">Incluye: tareas e hitos, dependencias, metadatos de archivos, base de conocimiento de los nodos y bitácora.</p>
  <div class="btns"><span class="sp" style="flex:1"></span><button type="button" id="ex_cancel">Cancelar</button><button type="button" class="primary" id="ex_go">Generar ZIP cifrado</button></div>`);
  $("#ex_cancel").onclick=closeX;
  $("#ex_go").onclick=async()=>{
    const btn=$("#ex_go"); btn.disabled=true; btn.textContent="Cifrando…";
    try{
      const pw=genPassword(), blob=await buildZip(exportPayload({texts:$("#ex_txt").checked}),pw), name=`gantt-rf-${stamp()}.zip`, h=await sha256(blob);
      download(blob,name); sync.log("exportó un respaldo cifrado (ZIP)");
      openX(`<h3 style="margin:0 0 4px">✅ ZIP cifrado generado</h3>
      <p class="note" style="margin:0 0 8px"><b>${esc(name)}</b> · ${(blob.size/1024).toFixed(0)} KB · AES-256</p>
      <div class="pw" id="ex_pw">${esc(pw)}</div>
      <div class="btns"><button type="button" class="primary" id="ex_copy">📋 Copiar contraseña</button></div>
      <div class="warnbox">⚠️ Esta contraseña <b>solo sirve para este ZIP</b> y no se puede recuperar: si la pierdes, el respaldo no se puede abrir. Guárdala en un gestor de contraseñas y compártela <b>por un canal distinto</b> al del archivo.</div>
      ${h?`<p class="note" style="word-break:break-all">SHA-256 del ZIP (para verificar integridad): ${h}</p>`:""}
      <div class="btns"><span style="flex:1"></span><button type="button" id="ex_done">Ya guardé la contraseña</button></div>`,true);
      $("#ex_copy").onclick=async()=>{ await copyText(pw); toast("Contraseña copiada") };
      $("#ex_done").onclick=()=>{ if(confirm("¿Seguro? Después de cerrar no se podrá volver a ver esta contraseña."))closeX() };
    }catch(e){ console.error(e); btn.disabled=false; btn.textContent="Generar ZIP cifrado"; toast("No se pudo generar el ZIP: "+(e.message||e)); logHealth("fallo",`exportación: ${e.message||e}`) }
  };
}
async function copyText(t){ try{ await navigator.clipboard.writeText(t) }catch{ const a=document.createElement("textarea"); a.value=t; a.style.cssText="position:fixed;opacity:0"; document.body.appendChild(a); a.select(); try{document.execCommand("copy")}catch{} a.remove() } }

/* ---------- importación ---------- */
function importZipDialog(file){
  openX(`<h3 style="margin:0 0 4px">🔓 Importar respaldo cifrado</h3><p class="note" style="margin:0 0 8px">${esc(file.name)} · ${(file.size/1024).toFixed(0)} KB</p>
  <label>Contraseña de este ZIP</label><input id="im_pw" type="password" autocomplete="off" placeholder="XXXXXX-XXXXXX-XXXXXX-XXXXXX"><label class="ck"><input type="checkbox" id="im_show"> Mostrar</label>
  <div class="note" id="im_err" style="color:var(--rd);min-height:16px"></div>
  <div class="btns"><span style="flex:1"></span><button type="button" id="im_cancel">Cancelar</button><button type="button" class="primary" id="im_go">Abrir</button></div>`);
  $("#im_show").onchange=e=>$("#im_pw").type=e.target.checked?"text":"password"; $("#im_cancel").onclick=closeX; setTimeout(()=>$("#im_pw").focus(),50);
  const go=async()=>{ const pw=$("#im_pw").value.trim(); if(!pw){$("#im_err").textContent="Escribe la contraseña.";return} $("#im_go").disabled=true; $("#im_err").textContent="";
    let data; try{ data=await readZip(file,pw) }catch(e){ $("#im_go").disabled=false; $("#im_err").textContent="Contraseña incorrecta o archivo dañado."; return }
    try{ importPreview(parseBackup(data)) }catch(e){ $("#im_go").disabled=false; $("#im_err").textContent="El archivo se abrió pero no es un respaldo válido: "+(e.message||e) } };
  $("#im_go").onclick=go; $("#im_pw").onkeydown=e=>{ if(e.key==="Enter")go() };
}
function parseBackup(data){
  if(!data["gantt.json"])throw new Error("falta gantt.json");
  const g=JSON.parse(data["gantt.json"]); if(!g||typeof g!=="object")throw new Error("gantt.json ilegible");
  if(g.manifest&&g.manifest.app!=="satelite-rf-gantt")throw new Error("no pertenece a esta aplicación");
  const kbArr=data["conocimiento.json"]?JSON.parse(data["conocimiento.json"]):[];
  const d={tasks:g.tasks,files:g.files,kb:Object.fromEntries(toArr(kbArr).filter(k=>k&&k.id).map(k=>[k.id,k])),syn:g.syn||{}};
  const rep=healData(d);
  return {d,rep,manifest:g.manifest||{},texts:data["textos.json"]?JSON.parse(data["textos.json"]):null};
}
function importPreview(p){
  const {d,rep,manifest}=p;
  openX(`<h3 style="margin:0 0 4px">Respaldo listo para importar</h3>
  <p class="note" style="margin:0 0 8px">Exportado ${manifest.exported?new Date(manifest.exported).toLocaleString("es-SV"):"(fecha desconocida)"} por ${esc(manifest.by||"?")}</p>
  <div class="syn">${Object.keys(d.tasks).length} tareas e hitos · ${Object.keys(d.files).length} archivos · ${Object.keys(d.kb).length} entradas de conocimiento${rep.length?`\n🛠 ${rep.length} dato(s) se repararon automáticamente al leerlo`:""}</div>
  <label class="ck"><input type="radio" name="im_mode" value="merge" checked> <span><b>Combinar</b>: añade lo que falta y conserva lo más reciente</span></label>
  <label class="ck"><input type="radio" name="im_mode" value="replace"> <span><b>Reemplazar</b> tareas y archivos por los del respaldo (el conocimiento siempre se combina)</span></label>
  <div class="btns"><span style="flex:1"></span><button type="button" id="im_cancel2">Cancelar</button><button type="button" class="primary" id="im_apply">Importar</button></div>`);
  $("#im_cancel2").onclick=closeX;
  $("#im_apply").onclick=()=>{ if(!guard(()=>$("#im_apply").click()))return; const mode=document.querySelector('input[name=im_mode]:checked').value; applyImport(p,mode); closeX() };
}
function applyImport(p,mode){
  const {d}=p, nT=Object.keys(d.tasks).length;
  if(mode==="replace"){ Object.keys(tasks).forEach(id=>{ if(!d.tasks[id])sync.del("tasks",id) }); Object.keys(files).forEach(id=>{ if(!d.files[id])sync.del("files",id) }); tasks=d.tasks; files=d.files; syn=Object.assign({},d.syn) }
  else{ for(const [id,t] of Object.entries(d.tasks)){ const c=tasks[id]; if(!c||(+t.upd||0)>(+c.upd||0))tasks[id]=t } for(const [id,f] of Object.entries(d.files))if(!files[id])files[id]=f; syn=Object.assign({},d.syn,syn) }
  for(const [id,k] of Object.entries(d.kb)){ if(!kb[id]||(+k.t||0)>(+kb[id].t||0))kb[id]=k }
  if(p.texts&&typeof p.texts==="object"){ ftext=Object.assign({},ftext,p.texts); lsSet("ftext",ftext) }
  heal(); saveAll(); lsSet("kb",kb);
  Object.values(tasks).forEach(t=>sync.put("tasks",t.id,t)); Object.values(files).forEach(f=>sync.put("files",f.id,f)); Object.values(kb).forEach(k=>sync.put("kb",k.id,k));
  sync.log(`importó un respaldo (${mode==="replace"?"reemplazo":"combinación"}): ${nT} tareas`); refresh(); toast("Respaldo importado");
}
$("#exp").onclick=openExport;
$("#imp").onclick=()=>{ if(!guard(()=>$("#imp").click()))return; $("#file").click() };
$("#file").onchange=async e=>{ const f=e.target.files[0]; e.target.value=""; if(!f)return;
  if(/\.zip$/i.test(f.name)||f.type==="application/zip"){ importZipDialog(f); return }
  try{ const j=JSON.parse(await f.text()); const d={tasks:Array.isArray(j)?j:j.tasks,files:Array.isArray(j)?{}:j.files,kb:{},syn:{}}; if(!d.tasks)throw new Error("sin tareas"); const rep=healData(d); importPreview({d,rep,manifest:j.manifest||{},texts:null}) }
  catch(err){ toast("Archivo no válido: se espera un .zip cifrado de este Gantt") } };

/* =====================================================================
   AGENDA (cronograma para compartir)
   ===================================================================== */
const STATUS_ES={done:"Completado",active:"En curso",risk:"Atrasado",todo:"Pendiente",plan:"Estimado"};
function agendaItems(o={}){
  let L=Object.values(tasks);
  if(o.scope==="open")L=L.filter(t=>prog(t)<100);
  else if(o.scope==="next30")L=L.filter(t=>d2n(t.end)>=TODAY&&d2n(t.start)<=TODAY+30&&prog(t)<100);
  else if(o.scope==="group")L=L.filter(t=>t.group===o.group);
  if(o.milestones===false)L=L.filter(t=>!isMs(t));
  return L.map(t=>({name:String(t.name||t.id),start:t.start,end:t.end,ms:isMs(t),tentative:t.type==="mt",owner:t.owner||"",status:STATUS_ES[eff(t)]||""}))
    .sort((a,b)=>a.start.localeCompare(b.start)||a.end.localeCompare(b.end)||a.name.localeCompare(b.name));
}
const fmtD=(s,y)=>new Date(Date.parse(s+"T00:00:00Z")).toLocaleDateString("es",{day:"numeric",month:"short",...(y?{year:"numeric"}:{}),timeZone:"UTC"});
function rangeLabel(it){ if(it.start===it.end)return fmtD(it.start); const a=new Date(Date.parse(it.start+"T00:00:00Z")),b=new Date(Date.parse(it.end+"T00:00:00Z"));
  return a.getUTCMonth()===b.getUTCMonth()&&a.getUTCFullYear()===b.getUTCFullYear()?`${a.getUTCDate()}–${fmtD(it.end)}`:`${fmtD(it.start)} – ${fmtD(it.end)}` }
function weeksOf(items){ const W=new Map(); for(const it of items){ const n=d2n(it.start), mon=n-((new Date(n*DAY).getUTCDay()+6)%7); if(!W.has(mon))W.set(mon,[]); W.get(mon).push(it) }
  return [...W.entries()].sort((a,b)=>a[0]-b[0]).map(([mon,L])=>({mon,label:`Semana del ${fmtD(n2d(mon))} al ${fmtD(n2d(mon+6))}`,L})) }
function buildText(items,title,o={}){
  const out=[`📅 ${title}`,`Agenda al ${fmtD(n2d(TODAY),true)}`,""];
  if(!items.length)out.push("(sin actividades en esta selección)");
  for(const w of weeksOf(items)){ out.push(`*${w.label}*`); for(const it of w.L)out.push(`${it.ms?"◆":"•"} ${rangeLabel(it)} — ${it.name}${o.owner&&it.owner?` (${it.owner})`:""}${o.status&&it.status?` · ${it.status}`:""}${it.tentative?" · por confirmar":""}`); out.push("") }
  return out.join("\n").trim()+"\n";
}
const icsEsc=s=>String(s).replace(/\\/g,"\\\\").replace(/;/g,"\\;").replace(/,/g,"\\,").replace(/\r?\n/g,"\\n");
function icsFold(line){ const enc=new TextEncoder(); if(enc.encode(line).length<=75)return line; const out=[]; let cur="",len=0;
  for(const ch of line){ const b=enc.encode(ch).length; if(len+b>75){ out.push(cur); cur=" "+ch; len=1+b } else { cur+=ch; len+=b } } out.push(cur); return out.join("\r\n") }
const hash32=s=>{ let h=5381; for(let i=0;i<s.length;i++)h=((h<<5)+h+s.charCodeAt(i))>>>0; return h.toString(16) };
function buildICS(items,title,o={}){
  const ymd=s=>s.replace(/-/g,""), now=new Date().toISOString().replace(/[-:]/g,"").replace(/\.\d+Z$/,"Z"), L=["BEGIN:VCALENDAR","VERSION:2.0","PRODID:-//Gantt RF Satelite//ES","CALSCALE:GREGORIAN","METHOD:PUBLISH","X-WR-CALNAME:"+icsEsc(title)];
  items.forEach((it,i)=>{ const desc=[o.owner&&it.owner?"Responsable: "+it.owner:"",o.status&&it.status?"Estado: "+it.status:""].filter(Boolean).join("\n");
    L.push("BEGIN:VEVENT",`UID:${i}-${hash32(it.name+it.start+it.end)}@satelite-rf-gantt`,`DTSTAMP:${now}`,`DTSTART;VALUE=DATE:${ymd(it.start)}`,`DTEND;VALUE=DATE:${ymd(n2d(d2n(it.end)+1))}`,`SUMMARY:${icsEsc((it.ms?"◆ ":"")+it.name)}`);
    if(desc)L.push("DESCRIPTION:"+icsEsc(desc)); L.push("TRANSP:TRANSPARENT"); if(it.tentative)L.push("STATUS:TENTATIVE"); L.push("END:VEVENT") });
  L.push("END:VCALENDAR"); return L.map(icsFold).join("\r\n")+"\r\n";
}
function buildAgendaHTML(items,title,o={}){
  const rows=weeksOf(items).map(w=>`<h2>${esc(w.label)}</h2><table>${w.L.map(it=>`<tr><td class="d">${it.ms?"◆ ":""}${esc(rangeLabel(it))}</td><td>${esc(it.name)}${it.tentative?' <em>(por confirmar)</em>':""}</td>${o.owner?`<td class="o">${esc(it.owner)}</td>`:""}${o.status?`<td class="s">${esc(it.status)}</td>`:""}</tr>`).join("")}</table>`).join("");
  return `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(title)} · Agenda</title>
<style>body{font:15px/1.45 system-ui,-apple-system,Segoe UI,Roboto,sans-serif;color:#1b2433;max-width:820px;margin:28px auto;padding:0 18px}h1{font-size:22px;margin:0}p.s{color:#667085;margin:2px 0 18px}h2{font-size:13px;text-transform:uppercase;letter-spacing:.6px;color:#4b5b78;margin:22px 0 6px;border-bottom:2px solid #e3e6eb;padding-bottom:4px}table{width:100%;border-collapse:collapse}td{padding:6px 8px;border-bottom:1px solid #eef0f4;vertical-align:top}td.d{white-space:nowrap;width:1%;font-weight:600}td.o,td.s{color:#4b5b78;font-size:13px;white-space:nowrap}@media print{body{margin:0}h2{break-after:avoid}tr{break-inside:avoid}}</style></head><body>
<h1>${esc(title)}</h1><p class="s">Agenda al ${esc(fmtD(n2d(TODAY),true))}</p>${rows||"<p>Sin actividades en esta selección.</p>"}</body></html>`;
}
function printHTML(html){ const f=document.createElement("iframe"); f.style.cssText="position:fixed;right:0;bottom:0;width:0;height:0;border:0"; document.body.appendChild(f); f.srcdoc=html;
  f.onload=()=>{ try{ f.contentWindow.focus(); f.contentWindow.print() }catch{ toast("No se pudo abrir la impresión") } setTimeout(()=>f.remove(),60000) } }
function openAgenda(){
  const groups=[...new Set(Object.values(tasks).map(t=>t.group))].sort();
  openX(`<h3 style="margin:0 0 4px">📅 Exportar agenda</h3>
  <p class="note" style="margin:0 0 6px">Versión simple para compartir: fecha, actividad, responsable y estado. <b>No incluye</b> notas, dependencias, archivos ni conocimiento de los nodos. No va cifrada.</p>
  <div class="two"><div><label>Qué incluir</label><select id="ag_scope"><option value="all">Todo el cronograma</option><option value="open">Solo lo pendiente</option><option value="next30">Próximos 30 días</option><option value="group">Una fase…</option></select></div>
  <div><label>Fase</label><select id="ag_group" disabled>${groups.map(g=>`<option>${esc(g)}</option>`).join("")}</select></div></div>
  <label>Título</label><input id="ag_title" value="${esc(CFG.projectTitle)}" maxlength="80">
  <div style="display:flex;gap:16px;flex-wrap:wrap;margin-top:4px"><label class="ck"><input type="checkbox" id="ag_ms" checked> Hitos</label><label class="ck"><input type="checkbox" id="ag_owner" checked> Responsable</label><label class="ck"><input type="checkbox" id="ag_status" checked> Estado</label></div>
  <h4 style="margin:10px 0 4px;font-size:12px;color:var(--mute);text-transform:uppercase;letter-spacing:.6px">Vista previa</h4>
  <pre id="ag_prev" style="max-height:200px;overflow:auto;white-space:pre-wrap;font-size:12px;background:rgba(255,255,255,.04);border:1px solid var(--line);border-radius:10px;padding:10px;margin:0"></pre>
  <div class="btns"><button type="button" class="primary" id="ag_copy">📋 Copiar texto (WhatsApp)</button><button type="button" id="ag_ics">📆 Calendario .ics</button><button type="button" id="ag_html">🌐 Página .html</button><button type="button" id="ag_pdf">🖨 PDF / imprimir</button><span style="flex:1"></span><button type="button" id="ag_close">Cerrar</button></div>`);
  const cur=()=>{ const o={scope:$("#ag_scope").value,group:$("#ag_group").value,milestones:$("#ag_ms").checked,owner:$("#ag_owner").checked,status:$("#ag_status").checked}, title=$("#ag_title").value.trim()||CFG.projectTitle; return {o,title,items:agendaItems(o)} };
  const upd=()=>{ $("#ag_group").disabled=$("#ag_scope").value!=="group"; const {o,title,items}=cur(); $("#ag_prev").textContent=buildText(items,title,o) };
  ["#ag_scope","#ag_group","#ag_ms","#ag_owner","#ag_status"].forEach(s=>$(s).onchange=upd); $("#ag_title").oninput=upd; upd();
  $("#ag_copy").onclick=async()=>{ const {o,title,items}=cur(); await copyText(buildText(items,title,o)); toast("Agenda copiada: pégala en WhatsApp o correo") };
  $("#ag_ics").onclick=()=>{ const {o,title,items}=cur(); download(new Blob([buildICS(items,title,o)],{type:"text/calendar"}),`agenda-${stamp()}.ics`) };
  $("#ag_html").onclick=()=>{ const {o,title,items}=cur(); download(new Blob([buildAgendaHTML(items,title,o)],{type:"text/html"}),`agenda-${stamp()}.html`) };
  $("#ag_pdf").onclick=()=>{ const {o,title,items}=cur(); printHTML(buildAgendaHTML(items,title,o)) };
  $("#ag_close").onclick=closeX;
}
$("#agenda").onclick=openAgenda;
