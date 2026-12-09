/* Visor de documentos tipo Word: páginas A4 con paginación real + evidencia de avance */
function mdInline(s){ s=esc(s); return s.replace(/`([^`]+)`/g,"<code>$1</code>").replace(/\*\*([^*]+)\*\*/g,"<b>$1</b>").replace(/(^|[^*])\*([^*\s][^*]*)\*/g,"$1<i>$2</i>") }
function mdBlocks(t){ const L=String(t).replace(/\r/g,"").split("\n"), B=[]; let i=0;
  while(i<L.length){ const l=L[i];
    if(!l.trim()){ i++; continue }
    let m=l.match(/^(#{1,4})\s+(.*)$/); if(m){ B.push(`<h${m[1].length}>${mdInline(m[2])}</h${m[1].length}>`); i++; continue }
    if(/^\s*(---+|\*\*\*+)\s*$/.test(l)){ B.push("<hr>"); i++; continue }
    if(/^```/.test(l)){ const c=[]; i++; while(i<L.length&&!/^```/.test(L[i]))c.push(L[i++]); i++; B.push(`<pre>${esc(c.join("\n"))}</pre>`); continue }
    if(/^\s*\|.*\|\s*$/.test(l)){ const rows=[]; while(i<L.length&&/^\s*\|.*\|\s*$/.test(L[i]))rows.push(L[i++]);
      const cells=r=>r.trim().replace(/^\||\|$/g,"").split("|").map(c=>c.trim()); const head=cells(rows[0]); const body=rows.slice(1).filter(r=>!/^\s*\|?[\s:|-]+\|?\s*$/.test(r)).map(cells);
      for(let k=0;k<Math.max(1,body.length);k+=2)B.push(`<table><thead><tr>${head.map(c=>`<th>${mdInline(c)}</th>`).join("")}</tr></thead><tbody>${body.slice(k,k+2).map(r=>`<tr>${r.map(c=>`<td>${mdInline(c)}</td>`).join("")}</tr>`).join("")}</tbody></table>`); continue }
    if(/^\s*([-*•]|\d+[.)])\s+/.test(l)){ const ord=/^\s*\d/.test(l), it=[]; while(i<L.length&&/^\s*([-*•]|\d+[.)])\s+/.test(L[i]))it.push(L[i++].replace(/^\s*([-*•]|\d+[.)])\s+/,"")); B.push(`<${ord?"ol":"ul"}>${it.map(x=>`<li>${mdInline(x)}</li>`).join("")}</${ord?"ol":"ul"}>`); continue }
    if(/^>\s?/.test(l)){ const q=[]; while(i<L.length&&/^>\s?/.test(L[i]))q.push(L[i++].replace(/^>\s?/,"")); B.push(`<blockquote>${mdInline(q.join(" "))}</blockquote>`); continue }
    const p=[]; while(i<L.length&&L[i].trim()&&!/^(#{1,4}\s|\s*\||```|\s*([-*•]|\d+[.)])\s|>)/.test(L[i]))p.push(L[i++]); B.push(`<p>${mdInline(p.join(" "))}</p>`) }
  return B }
const DOC_CSS=`.pg{width:794px;height:1123px;background:#fff;color:#1a1a1a;margin:0 auto 22px;padding:76px 80px;box-sizing:border-box;box-shadow:0 4px 24px rgba(0,0,0,.45);position:relative;overflow:hidden;font:12.5pt/1.5 Cambria,Georgia,"Times New Roman",serif}
.pg h1{font:700 22pt Calibri,Arial,sans-serif;margin:0 0 10px;color:#1f3864}.pg h2{font:700 15pt Calibri,Arial,sans-serif;margin:16px 0 6px;color:#2f5496}.pg h3,.pg h4{font:700 12.5pt Calibri,Arial,sans-serif;margin:12px 0 4px;color:#2f5496}
.pg p{margin:0 0 9px;text-align:justify}.pg ul,.pg ol{margin:0 0 9px;padding-left:24px}.pg li{margin:2px 0}.pg hr{border:0;border-top:1px solid #bbb;margin:12px 0}
.pg table{width:100%;border-collapse:collapse;margin:6px 0 10px;font:10pt Calibri,Arial,sans-serif}.pg th{background:#d9e2f3;text-align:left}.pg th,.pg td{border:1px solid #9aa7bd;padding:4px 6px;vertical-align:top}
.pg code,.pg pre{font:10pt Consolas,monospace;background:#f1f3f6}.pg pre{padding:8px;white-space:pre-wrap}.pg blockquote{margin:0 0 9px;padding-left:12px;border-left:3px solid #9aa7bd;color:#444}
.pg .pn{position:absolute;bottom:34px;left:0;right:0;text-align:center;font:9pt Calibri,Arial,sans-serif;color:#777}.pg .dh{position:absolute;top:34px;left:80px;right:80px;font:9pt Calibri,Arial,sans-serif;color:#888;border-bottom:1px solid #ddd;padding-bottom:3px}`;
function docPages(text,title){ const blocks=mdBlocks(text); const m=document.createElement("div"); m.className="pg"; m.style.cssText="position:absolute;left:-9999px;top:0;height:auto;overflow:visible"; document.body.appendChild(m);
  const maxH=1123-76-92, pages=[[]]; let h=0;
  for(const b of blocks){ m.innerHTML=b; const bh=m.scrollHeight-152+8; if(h+bh>maxH&&pages[pages.length-1].length){ pages.push([]); h=0 } pages[pages.length-1].push(b); h+=bh }
  m.remove(); return pages.map((p,i)=>`<div class="pg"><div class="dh">${esc(title)}</div>${p.join("")}<div class="pn">Página ${i+1} de ${pages.length}</div></div>`) }
function docView(id){ const f=files[id], t=ftext[id]; if(!f||!t){ toast("Sin texto extraído"); return }
  const title=String(f.name).replace(/\.[^.]+$/,"").replace(/_/g," "); let z=+(localStorage.getItem("gantt.zoom")||1);
  let o=$("#dv"); if(!o){ o=document.createElement("div"); o.id="dv"; document.body.appendChild(o) } o.style.cssText="position:fixed;inset:0;z-index:70;background:#3b3f4a;display:flex;flex-direction:column";
  const pages=docPages(t,title);
  o.innerHTML=`<style>${DOC_CSS}</style><div style="display:flex;gap:8px;align-items:center;padding:8px 14px;background:#202430;border-bottom:1px solid #000;color:#e5e7eb;flex-wrap:wrap"><b style="font-size:14px">📄 ${esc(f.name)}</b><span class="note" style="margin:0">${pages.length} página(s) · ${esc(f.by||"")}${f.ver?" · v"+f.ver:""}</span><span style="flex:1"></span>
   <button class="mini" id="dv_m">−</button><span id="dv_z" style="min-width:42px;text-align:center"></span><button class="mini" id="dv_p">+</button>
   <button class="mini" id="dv_e">✏ Editar</button><button class="mini" id="dv_w">⬇ Word</button><button class="mini" id="dv_pdf">🖨 PDF</button><button class="mini" id="dv_c">✕ Cerrar</button></div>
   <div id="dv_s" style="flex:1;overflow:auto;padding:22px 0"><div id="dv_pg" style="transform-origin:top center">${pages.join("")}</div></div>`;
  const apply=()=>{ $("#dv_z").textContent=Math.round(z*100)+"%"; $("#dv_pg").style.zoom=z };
  $("#dv_m").onclick=()=>{ z=Math.max(.4,z-.1); localStorage.setItem("gantt.zoom",z); apply() }; $("#dv_p").onclick=()=>{ z=Math.min(1.6,z+.1); localStorage.setItem("gantt.zoom",z); apply() }; apply();
  $("#dv_c").onclick=()=>o.remove(); $("#dv_e").onclick=()=>{ o.remove(); openEditor(id) };
  const full=()=>`<!doctype html><html lang="es"><head><meta charset="utf-8"><title>${esc(title)}</title><style>${DOC_CSS}@media print{body{background:#fff}.pg{margin:0;box-shadow:none;page-break-after:always}}body{background:#fff}.pg{margin:0 auto}</style></head><body>${pages.join("")}</body></html>`;
  $("#dv_w").onclick=()=>download(new Blob(["﻿"+full()],{type:"application/msword"}),title.replace(/[^\w\- ]+/g,"")+".doc");
  $("#dv_pdf").onclick=()=>printHTML(full());
}
document.addEventListener("keydown",e=>{ if(e.key==="Escape"){ const o=$("#dv"); if(o&&!document.querySelector("dialog[open]"))o.remove() } });
function renderEvid(){ const el=$("#p-ev"); if(!el||!el.classList.contains("on"))return; evidPull().then(l=>{ el.innerHTML=`<h4>📈 Evidencia de avance de los nodos (en vivo)</h4><p class="note">Cada acción de los nodos queda registrada aquí y en la nube. El avance de las tareas solo sube con evidencia: documentos generados, formulario y datos confirmados.</p>`+evidHtml(l,60) }) }
setInterval(renderEvid,6000);
(()=>{ const s=document.createElement("style"); s.textContent=DOC_CSS; document.head.appendChild(s) })();
