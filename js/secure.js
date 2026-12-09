/* Cifrado de extremo a extremo para la base en la nube: Firebase solo guarda texto cifrado (AES-256-GCM).
   La clave se deriva (PBKDF2-SHA256, 250 000 iteraciones) de la «clave del equipo», que NO se guarda en la nube ni en el repo. */
const sec={key:null,migrate:false,plainSeen:0,
 _b64(buf){ let s="",a=new Uint8Array(buf); for(let i=0;i<a.length;i+=0x8000)s+=String.fromCharCode.apply(null,a.subarray(i,i+0x8000)); return btoa(s) },
 _unb64(t){ const b=atob(t),u=new Uint8Array(b.length); for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i); return u },
 async derive(pass){ const km=await crypto.subtle.importKey("raw",new TextEncoder().encode(pass),"PBKDF2",false,["deriveKey"]);
  this.key=await crypto.subtle.deriveKey({name:"PBKDF2",salt:new TextEncoder().encode("satelite-rf:"+CFG.room),iterations:250000,hash:"SHA-256"},km,{name:"AES-GCM",length:256},false,["encrypt","decrypt"]) },
 async enc(v){ if(!this.key)return v; const iv=crypto.getRandomValues(new Uint8Array(12)); const ct=await crypto.subtle.encrypt({name:"AES-GCM",iv},this.key,new TextEncoder().encode(JSON.stringify(v))); return {_e:1,iv:this._b64(iv),ct:this._b64(ct)} },
 async dec(v){ if(!v||typeof v!=="object"||!v._e)return {v,plain:true}; if(!this.key)return {v:null,fail:true};
  try{ const pt=await crypto.subtle.decrypt({name:"AES-GCM",iv:this._unb64(v.iv)},this.key,this._unb64(v.ct)); return {v:JSON.parse(new TextDecoder().decode(pt))} }catch{ return {v:null,fail:true} } },
 genPass(){ const A="ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789", out=[]; const r=new Uint32Array(40); crypto.getRandomValues(r); for(const x of r){ if(x>=Math.floor(4294967296/A.length)*A.length)continue; out.push(A[x%A.length]); if(out.length===24)break } return out.join("").replace(/(.{6})(?=.)/g,"$1-") },
 /* descifra todas las colecciones de la sala; cuenta valores en claro (para migrarlos) y fallos */
 async room(d){ if(!d||typeof d!=="object")return d; let fails=0;
  for(const col of ["tasks","files","syn","ftext","kb","forms","log","queue","presence"]){ const c=d[col]; if(!c||typeof c!=="object")continue; const o={};
   for(const [id,val] of Object.entries(c)){ const r=await this.dec(val); if(r.fail){ fails++; continue } if(r.plain)this.plainSeen++; o[id]=r.v } d[col]=o }
  d._fails=fails; return d },
 async ask(msg){ return new Promise(res=>{ const html=`<h3>🔐 Clave del equipo</h3><p class="note">${msg||"La base en la nube guarda todo cifrado. Escribe la clave del equipo (la que compartió quien creó la base)."}</p>
   <input id="sk_in" type="password" placeholder="Clave del equipo" style="width:100%" autocomplete="off"><div class="nstat" style="margin-top:8px"><button class="mini primary" id="sk_ok">Entrar</button><button class="mini" id="sk_new">Soy el primero: generar una clave nueva</button><button class="mini" id="sk_skip">Trabajar sin la nube</button></div><div id="sk_out" class="syn" style="display:none;margin-top:8px"></div>`;
   const d=openX(html,true); const done=v=>{ d.dataset.lock=""; if(d.open)d.close(); res(v) };
   $("#sk_ok").onclick=()=>{ const v=$("#sk_in").value.trim(); if(v.length<8){ toast("La clave debe tener al menos 8 caracteres"); return } done(v) };
   $("#sk_new").onclick=()=>{ const p=this.genPass(); const o=$("#sk_out"); o.style.display="block"; o.innerHTML=`Clave generada (se muestra UNA vez, guárdala y compártela solo con el equipo por un canal privado):<br><b style="font-size:15px;user-select:all">${esc(p)}</b><br><button class="mini primary" id="sk_use" style="margin-top:6px">La guardé, usar esta clave</button>`; $("#sk_use").onclick=()=>done(p) };
   $("#sk_skip").onclick=()=>done(null) }) },
 /* devuelve true si la nube quedó lista para usarse */
 async ready(root){ const base=`${root}/${encodeURIComponent(CFG.room)}`;
  if(!window.crypto||!crypto.subtle){ sync.st("● este navegador no permite cifrar","err"); return false }
  let pass=localStorage.getItem("gantt.key"); if(!pass){ pass=await this.ask(); if(!pass)return false }
  for(let tries=0;tries<3;tries++){
   await this.derive(pass); let chk=null; try{ const r=await fetch(`${base}/meta/check.json`); chk=await r.json() }catch{ return false }
   if(!chk){ await fetch(`${base}/meta/check.json`,{method:"PUT",body:JSON.stringify(await this.enc("ok:"+CFG.room))}); this.migrate=true; localStorage.setItem("gantt.key",pass); return true }
   const r=await this.dec(chk); if(!r.fail&&r.v==="ok:"+CFG.room){ localStorage.setItem("gantt.key",pass); return true }
   localStorage.removeItem("gantt.key"); pass=await this.ask("Esa clave no abre la base. Inténtalo de nuevo."); if(!pass)return false }
  return false },
 forget(){ localStorage.removeItem("gantt.key"); this.key=null }
};
async function secMigrate(){ /* sube todo lo local/en claro ya cifrado y borra el historial en claro */
  const b=sync.base; if(!b)return; await fetch(`${b}/log.json`,{method:"DELETE"}).catch(()=>{});
  await Promise.all([...Object.values(tasks).map(t=>sync.put("tasks",t.id,t)),...Object.values(files).map(f=>sync.put("files",f.id,f)),...Object.values(kb).map(k=>sync.put("kb",k.id,k)),...Object.keys(ftext).map(i=>sync.put("ftext",i,ftext[i])),...Object.entries(syn).map(([k,v])=>sync.put("syn",k,v))]);
  if(typeof forms!=="undefined")await Promise.all(Object.keys(forms).map(k=>{ const f=F03.find(x=>x.id===k); return f&&!f.local?sync.put("forms",k.replace(/\./g,"_"),forms[k]):null }));
  sec.migrate=false; sec.plainSeen=0; sync.log("cifró toda la base en la nube (AES-256-GCM)","sistema") }
