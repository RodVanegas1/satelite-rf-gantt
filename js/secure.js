/* Sin cifrado al entrar: la nube guarda datos legibles. El cifrado queda SOLO en la exportación (ZIP AES-256, clave nueva por exportación). */
const sec={ key:null, migrate:false, plainSeen:0,
 async ready(){ return true },
 async enc(v){ return v },
 async dec(v){ return {v,fail:false} },
 async room(d){ return d },
 forget(){ try{localStorage.removeItem("gantt.key")}catch{} }
};
async function secMigrate(){}
try{localStorage.removeItem("gantt.key")}catch{}
