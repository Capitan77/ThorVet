import {demoApi} from './demo-api.js';
import {esc,dateTime} from './ui.js';
const root=document.querySelector('#messages');
const titles={verify:'Verificar cuenta',reset:'Recuperar contraseña',invite:'Activar acceso',email:'Confirmar cambio de correo'};
async function load(){try{const {mail}=await demoApi('mailbox');root.innerHTML=mail.map(m=>`<article class="card stack"><div class="row between wrap"><h3>${esc(titles[m.kind]||m.kind)}</h3><span class="muted small">${esc(dateTime(m.created))}</span></div><p class="muted break">Para: ${esc(m.to)}</p><a class="btn" href="./#${esc(m.route)}">Abrir enlace de prueba</a></article>`).join('')||'<div class="card">No hay mensajes todavía. Registra una cuenta de prueba o solicita recuperación desde ThorVet.</div>';}catch(e){root.textContent=e.message;}}
document.querySelector('#reload').addEventListener('click',load);load();
