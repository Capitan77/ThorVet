// No backend, account, API key, or subscription is required. SQLite runs in WebAssembly.
const VERSION='1.13.0';
const SOURCES=[`https://cdn.jsdelivr.net/npm/sql.js@${VERSION}/dist/`,`https://unpkg.com/sql.js@${VERSION}/dist/`];
let engine;
async function fetchAsset(url){
 const cache=globalThis.caches?await caches.open('thorvet-sqljs-'+VERSION).catch(()=>null):null;
 const cached=await cache?.match(url);if(cached)return cached;
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),12000);
 try{const response=await fetch(url,{signal:controller.signal});if(!response.ok)throw Error('Archivo no disponible');if(cache)await cache.put(url,response.clone()).catch(()=>{});return response;}finally{clearTimeout(timer);}
}
async function createEngine(){
 if(!globalThis.crypto?.subtle)throw Error('Abre ThorVet desde el enlace HTTPS de GitHub Pages.');
 for(const base of SOURCES){let scriptURL;
  try{
   const [js,wasm]=await Promise.all([fetchAsset(base+'sql-wasm.js'),fetchAsset(base+'sql-wasm.wasm')]);
   const [source,bytes]=await Promise.all([js.text(),wasm.arrayBuffer()]);
   if(!source.includes('initSqlJs')||new Uint8Array(bytes)[0]!==0||new Uint8Array(bytes)[1]!==97)throw Error('Recursos SQLite inválidos');
   scriptURL=URL.createObjectURL(new Blob([source],{type:'text/javascript'}));
   await new Promise((resolve,reject)=>{const tag=document.createElement('script');tag.src=scriptURL;tag.onload=()=>{tag.remove();resolve();};tag.onerror=()=>{tag.remove();reject(Error('No se pudo cargar SQLite'));};document.head.append(tag);});
   return await globalThis.initSqlJs({wasmBinary:new Uint8Array(bytes)});
  }catch(error){console.warn('Motor SQLite: intento de carga fallido',base,error.message);}finally{if(scriptURL)URL.revokeObjectURL(scriptURL);}
 }
 throw Error('No se pudo cargar el motor de datos gratuito. Comprueba la conexión y vuelve a intentar.');
}
export function loadEngine(){return engine??=(createEngine().catch(e=>{engine=null;throw e;}));}
const DB='thorvet-pages-demo-v1';
export function openLocal(){return new Promise((resolve,reject)=>{const r=indexedDB.open(DB,1);r.onupgradeneeded=()=>r.result.createObjectStore('state');r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(Error('No se pudo abrir el almacenamiento de este navegador.'));r.onblocked=()=>reject(Error('Cierra otras pestañas de ThorVet e inténtalo de nuevo.'));});}
export function readLocal(db){return new Promise((resolve,reject)=>{const tx=db.transaction('state','readonly'),r=tx.objectStore('state').get('clinic');r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(Error('No se pudieron leer los datos guardados.'));});}
export function writeLocal(db,value){return new Promise((resolve,reject)=>{const tx=db.transaction('state','readwrite');tx.objectStore('state').put(value,'clinic');tx.oncomplete=()=>resolve();tx.onerror=tx.onabort=()=>reject(Error('No se guardaron los cambios. Revisa el espacio y los permisos de almacenamiento.'));});}
