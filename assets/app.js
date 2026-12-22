/* ============================================================
   FluentDesk — NÚCLEO (estado, XP, racha, router, voz)
   ============================================================ */
"use strict";

/* ---------- ESTADO PERSISTENTE ---------- */
const SAVE_KEY = "fluentdesk_v1";
const DEFAULT_STATE = {
  xp: 0,
  streak: 0,
  lastDay: null,          // "YYYY-MM-DD" local del último día CON ACTIVIDAD
  daysActive: 0,
  wordsTapped: [],        // palabras exploradas (no favoritas)
  favorites: [],          // [{w, es}] guardadas explícitamente
  readingsDone: [],       // ids de lecturas y libros completados
  bookPos: {},            // bookId -> índice de párrafo donde ibas
  quizScores: {},         // readingId -> {correct, total}
  pronScores: [],         // [{word, ok, self, score, ts}] solo automáticos
  pronSelf: [],           // autoevaluaciones [{word, ok, ts}]
  pronDrillsDone: [],
  phraseState: {},        // id -> {box, due, seen, streak}
  challengeBest: {},
};
let S = loadState();

function loadState(){
  try{
    const raw = localStorage.getItem(SAVE_KEY);
    if(raw){ return Object.assign(structuredClone(DEFAULT_STATE), JSON.parse(raw)); }
  }catch(e){}
  return structuredClone(DEFAULT_STATE);
}
function save(){
  try{ localStorage.setItem(SAVE_KEY, JSON.stringify(S)); }
  catch(e){ toast("No pude guardar: almacenamiento lleno o bloqueado", "bad"); }
}

/* ---------- ESCAPE (FD-01) ---------- */
function esc(s){
  return String(s).replace(/[&<>"']/g, c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
}

/* ---------- FECHA LOCAL / RACHA (FD-04) ---------- */
function dayKey(d=new Date()){
  return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");
}
function markActivity(){
  const t = dayKey();
  if(S.lastDay === t) return;          // ya registrada hoy
  const y = dayKey(new Date(Date.now()-864e5));
  S.streak = (S.lastDay===y) ? S.streak+1 : 1;  // consecutivo suma; día omitido reinicia a 1
  S.lastDay = t;
  S.daysActive += 1;
  save();
}

/* ---------- XP / NIVELES ---------- */
function addXP(n, note){
  markActivity();
  const before = levelOf(S.xp);
  S.xp += n;
  const after = levelOf(S.xp);
  save();
  flyXP(n);
  if(after > before){
    setTimeout(()=>toast(`¡Nivel ${after} alcanzado! Sigue así.`, "good"), 900);
  }
  if(note) toast(note, "good");
  refreshTopStats();
}
function levelOf(xp){ return 1 + Math.floor(Math.sqrt(xp/40)); }
function xpForLevel(l){ return 40*(l-1)*(l-1); }

function flyXP(n){
  const el = document.getElementById("xpFly");
  el.textContent = `+${n} XP`;
  const x = 60 + Math.random()*120, y = window.innerHeight - 180;
  el.style.left = x+"px"; el.style.top = y+"px";
  el.hidden = false;
  el.style.animation = "none"; void el.offsetWidth;
  el.style.animation = "";
  setTimeout(()=>el.hidden = true, 1200);
}

/* ---------- TOAST ---------- */
function toast(msg, kind=""){
  const wrap = document.getElementById("toastWrap");
  const t = document.createElement("div");
  t.className = "toast "+kind;
  t.textContent = msg;
  wrap.appendChild(t);
  setTimeout(()=>{ t.classList.add("out"); setTimeout(()=>t.remove(), 320); }, 3200);
}

/* ---------- ROUTER ---------- */
let currentView = "home";
function navigate(view){
  currentView = view;
  document.querySelectorAll(".view").forEach(v=>v.classList.remove("active"));
  document.getElementById("view-"+view).classList.add("active");
  document.querySelectorAll(".rail-link, .tab").forEach(b=>
    b.classList.toggle("active", b.dataset.view===view));
  // FD-06: cambiar de vista cancela voz, karaoke y reconocimiento
  stopSpeak();
  if(typeof Reading!=="undefined" && Reading.stopSession) Reading.stopSession();
  if(typeof Pron!=="undefined" && Pron.cancel) Pron.cancel();
  if(typeof Phrases!=="undefined" && Phrases.cancelTimers) Phrases.cancelTimers();
  wordPop.hidden = true;
  if(view==="home") renderHome();
  if(view==="reading") Reading.renderList();
  if(view==="pronunciation") Pron.render();
  if(view==="phrases") Phrases.render();
  if(view==="stats") Stats.render();
  window.scrollTo({top:0});
}
document.addEventListener("click", e=>{
  const nav = e.target.closest("[data-view]");
  if(nav && nav.dataset.view){ navigate(nav.dataset.view); }
});

/* ---------- TTS (voz) ---------- */
let VOICE = null;
const VOICE_KEY = "fd_voice";
let VOICE_SETTINGS = {name:null, rate:1, pitch:1};
try{ Object.assign(VOICE_SETTINGS, JSON.parse(localStorage.getItem(VOICE_KEY)||"{}")); }catch(e){}

function allVoices(){
  return ("speechSynthesis" in window) ? speechSynthesis.getVoices() : [];
}
function isNatural(v){
  return /natural|neural|enhanced|premium|siri|libby|aria|jenny|sonia|emma|samantha|zira|guy|google (us|uk) english/i.test(v.name)
      || (v.localService === true && /^en/i.test(v.lang));
}
function pickVoice(){
  const vs = allVoices();
  if(VOICE_SETTINGS.name){
    const saved = vs.find(v=>v.name===VOICE_SETTINGS.name);
    if(saved){ VOICE = saved; return; }
  }
  const en = vs.filter(v=>/^en/i.test(v.lang));
  VOICE = en.find(v=>isNatural(v) && /en[-_]US/i.test(v.lang))
       || en.find(v=>isNatural(v))
       || en.find(v=>/en[-_]US/i.test(v.lang))
       || en[0] || null;
}
if("speechSynthesis" in window){
  pickVoice();
  speechSynthesis.onvoiceschanged = ()=>{ pickVoice(); renderVoiceModal(); };
  // Firefox puede tardar en cargar las voces y no disparar el evento: sondeo
  let polls = 0;
  const poll = ()=>{
    if(allVoices().length || polls>12){ pickVoice(); renderVoiceModal(); return; }
    polls++; setTimeout(poll, 500);
  };
  poll();
}
function speak(text, rate, onEnd){
  if(!("speechSynthesis" in window)){ toast("Tu navegador no soporta voz sintética."); onEnd&&onEnd(); return null; }
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = (VOICE && VOICE.lang) || "en-US";
  u.rate = (rate!=null ? rate : (VOICE_SETTINGS.rate!=null ? VOICE_SETTINGS.rate : 1));
  u.pitch = (VOICE_SETTINGS.pitch!=null ? VOICE_SETTINGS.pitch : 1);
  if(VOICE){ try{ u.voice = VOICE; }catch(e){ /* objeto de voz inválido: usamos la predeterminada */ } }
  if(onEnd) u.onend = onEnd;
  speechSynthesis.speak(u);
  return u;
}
function stopSpeak(){ if("speechSynthesis" in window) speechSynthesis.cancel(); }

/* ---------- PANEL DE AJUSTES DE VOZ ---------- */
const voiceGear = document.getElementById("voiceGear");
let voiceModal = null;
voiceGear.addEventListener("click", ()=>{ voiceModal ? closeVoiceModal() : openVoiceModal(); });

function openVoiceModal(){
  if(voiceModal) return;
  voiceModal = document.createElement("div");
  voiceModal.className = "modal-overlay";
  voiceModal.id = "voiceModal";
  voiceModal.setAttribute("role","dialog");
  voiceModal.setAttribute("aria-modal","true");
  voiceModal.setAttribute("aria-label","Ajustes de voz");
  document.body.appendChild(voiceModal);
  renderVoiceModal();
}
function closeVoiceModal(){
  if(!voiceModal) return;
  voiceModal.remove(); voiceModal = null;
}
function renderVoiceModal(){
  if(!voiceModal) return;
  const vs = allVoices();
  const en = vs.filter(v=>/^en/i.test(v.lang));
  const pool = en.length ? en : vs;
  const sorted = [...pool].sort((a,b)=>{
    const aUS = /en[-_]US/i.test(a.lang)?1:0, bUS = /en[-_]US/i.test(b.lang)?1:0;
    const aL = a.localService===true?1:0, bL = b.localService===true?1:0;
    return (bUS-aUS) || (bL-aL);
  });
  const options = sorted.map(v=>`
    <option value="${esc(v.name)}" ${VOICE && v.name===VOICE.name?"selected":""}>
      ${esc(v.name)} — ${esc(v.lang)}${v.localService===true?" · SISTEMA":""}
    </option>`).join("");
  voiceModal.innerHTML = `
    <div class="voice-modal">
      <div class="vm-kicker">ajustes de estudio</div>
      <h3 class="vm-title">Voz del lector</h3>
      ${vs.length===0 ? `
        <p class="vm-empty">Tu navegador aún no reporta voces instaladas.<br>
        <b>En Firefox las voces naturales vienen del sistema operativo</b>: instala voces en inglés en los ajustes de tu SO (Windows: Configuración → Hora e idioma → Voz; macOS: Ajustes → Accesibilidad → Contenido leído) y recarga la página.</p>`
      : `
        <label class="vm-label">voz</label>
        <select id="vmSelect" class="vm-select" aria-label="Elegir voz">${options}</select>
        <div class="vm-natural">Las marcadas <b>· SISTEMA</b> vienen de tu sistema operativo (suelen sonar más naturales); el resto son voces en línea del navegador. Escucha la muestra y quédate con la que mejor suene — no todas las locales son humanas ni todas las remotas robóticas.</div>`}
      <div class="vm-slider-row">
        <label class="vm-label">velocidad <b id="vmRateVal">${(VOICE_SETTINGS.rate!=null?VOICE_SETTINGS.rate:1).toFixed(2)}×</b></label>
        <input type="range" id="vmRate" min="0.6" max="1.4" step="0.05" value="${VOICE_SETTINGS.rate!=null?VOICE_SETTINGS.rate:1}">
      </div>
      <div class="vm-slider-row">
        <label class="vm-label">tono <b id="vmPitchVal">${(VOICE_SETTINGS.pitch!=null?VOICE_SETTINGS.pitch:1).toFixed(2)}</b></label>
        <input type="range" id="vmPitch" min="0.7" max="1.3" step="0.05" value="${VOICE_SETTINGS.pitch!=null?VOICE_SETTINGS.pitch:1}">
      </div>
      <div class="vm-actions">
        <button class="btn btn-teal" id="vmTest">🔊 escuchar muestra</button>
        <button class="btn btn-primary" id="vmSave">guardar</button>
      </div>
      <div class="vm-note">Estos ajustes se aplican a todo: lectura karaoke, frases y laboratorio.</div>
    </div>`;
  voiceModal.addEventListener("click", e=>{ if(e.target===voiceModal) closeVoiceModal(); });
  const sel = voiceModal.querySelector("#vmSelect");
  if(sel) sel.onchange = ()=>{
    VOICE_SETTINGS.name = sel.value;
    pickVoice();
  };
  const rateI = voiceModal.querySelector("#vmRate");
  rateI.oninput = ()=>{ VOICE_SETTINGS.rate = parseFloat(rateI.value); voiceModal.querySelector("#vmRateVal").textContent = VOICE_SETTINGS.rate.toFixed(2)+"×"; };
  const pitchI = voiceModal.querySelector("#vmPitch");
  pitchI.oninput = ()=>{ VOICE_SETTINGS.pitch = parseFloat(pitchI.value); voiceModal.querySelector("#vmPitchVal").textContent = VOICE_SETTINGS.pitch.toFixed(2); };
  voiceModal.querySelector("#vmTest").onclick = ()=>{
    VOICE_SETTINGS.name = sel ? sel.value : VOICE_SETTINGS.name;
    speak("Hello! This is how I will read your English books and phrases. Pretty natural, right?", null);
  };
  voiceModal.querySelector("#vmSave").onclick = ()=>{
    if(sel) VOICE_SETTINGS.name = sel.value;
    localStorage.setItem(VOICE_KEY, JSON.stringify(VOICE_SETTINGS));
    pickVoice();
    toast("Voz guardada: " + (VOICE ? VOICE.name : "predeterminada"), "good");
    closeVoiceModal();
  };
}

/* ---------- UTILIDADES DE PALABRAS ---------- */
function stripWord(w){ return w.replace(/[^a-zA-Z'’-]/g,"").toLowerCase(); }
function lookup(word){
  const w = stripWord(word);
  if(!w) return null;
  const direct = DICT[w] || DICT[word.trim().toLowerCase()] || DICT[word];
  if(direct) return {en:w, es:direct};
  // formas simples
  if(w.endsWith("s") && DICT[w.slice(0,-1)]) return {en:w, es:DICT[w.slice(0,-1)]};
  if(w.endsWith("ed") && DICT[w.slice(0,-2)]) return {en:w, es:DICT[w.slice(0,-2)]};
  if(w.endsWith("ed") && DICT[w.slice(0,-1)]) return {en:w, es:DICT[w.slice(0,-1)]};
  if(w.endsWith("ing") && DICT[w.slice(0,-3)]) return {en:w, es:DICT[w.slice(0,-3)]+" (gerundio)"};
  if(w.endsWith("ing") && DICT[w.slice(0,-3)+"e"]) return {en:w, es:DICT[w.slice(0,-3)+"e"]+" (gerundio)"};
  if(w.endsWith("ies") && DICT[w.slice(0,-3)+"y"]) return {en:w, es:DICT[w.slice(0,-3)+"y"]};
  return null;
}

/* ---------- POPOVER DE PALABRA ---------- */
const wordPop = document.getElementById("wordPop");
function openWordPop(word, anchor){
  const clean = stripWord(word);
  if(!clean) return;
  const entry = lookup(word);
  const note = PRON_NOTES[clean];
  const isFav = S.favorites.some(f=>f.w===clean);
  const rect = anchor.getBoundingClientRect();
  wordPop.innerHTML = `
    <div class="wp-word" lang="en">${esc(clean)}</div>
    <div class="wp-es">${entry ? esc(entry.es) : "sin traducción en el diccionario local"}</div>
    ${note ? `<div class="wp-note">${esc(note)}</div>` : ""}
    <div>
      <button class="wp-speak" data-say="${esc(clean)}">🔊 ESCUCHAR</button>
      ${entry && !isFav ? `<button class="wp-save" data-save="${esc(clean)}" data-es="${esc(entry.es)}">★ guardar</button>` : ""}
      ${isFav ? `<span class="wp-faved">★ en favoritos</span>` : ""}
    </div>`;
  positionPop(rect);
  wordPop.hidden = false;
  if(!S.wordsTapped.includes(clean)){
    S.wordsTapped.push(clean); save();
  }
}
function positionPop(rect){
  const W = 280, H = wordPop.offsetHeight || 150;
  let left = Math.min(rect.left, window.innerWidth - W - 14);
  let top = rect.bottom + 10;
  if(top + H > window.innerHeight - 20) top = rect.top - H - 10;
  wordPop.style.left = Math.max(10,left)+"px";
  wordPop.style.top = Math.max(10,top)+"px";
}
wordPop.addEventListener("click", e=>{
  const say = e.target.closest("[data-say]");
  if(say){ speak(say.dataset.say); return; }
  const sv = e.target.closest("[data-save]");
  if(sv){
    const w = sv.dataset.save, es = sv.dataset.es;
    if(!S.favorites.some(f=>f.w===w)){
      S.favorites.push({w, es}); save();
      toast(`«${w}» guardada en favoritos`, "good");
    }
    wordPop.hidden = true;
    return;
  }
  if(e.target===wordPop) wordPop.hidden = true;
});
document.addEventListener("keydown", e=>{  // FD P2: Escape cierra popover y modal
  if(e.key==="Escape"){
    wordPop.hidden = true;
    if(voiceModal) closeVoiceModal();
  }
});
document.addEventListener("click", e=>{
  if(!wordPop.hidden && !wordPop.contains(e.target) && !e.target.closest(".rword")){
    wordPop.hidden = true;
  }
});
window.addEventListener("scroll", ()=>{ wordPop.hidden = true; }, {passive:true});

/* ---------- HOME (FD-05: cifras derivadas) ---------- */
function curatedDone(){ return READINGS.filter(r=>S.readingsDone.includes(r.id)).length; }
function booksDone(){ return S.readingsDone.filter(id=>String(id).startsWith("b")).length; }
function refreshTopStats(){
  const due = Phrases.dueCount();
  document.getElementById("hmXp").textContent = S.xp;
  document.getElementById("hmLevel").textContent = levelOf(S.xp);
  document.getElementById("hmStreak").textContent = S.streak;
  document.getElementById("hmDue").textContent = due;
  document.getElementById("railStreakNum").textContent = S.streak;
}
function renderHome(){
  refreshTopStats();
  const grid = document.querySelector(".home-grid");
  const due = Phrases.dueCount();
  const deckCount = [...new Set(PHRASES.map(p=>p.deck))].length;
  const auto = S.pronScores.filter(r=>!r.self);
  const pronAvg = auto.length
    ? Math.round(auto.slice(-12).filter(r=>r.ok).length / Math.min(auto.length,12) * 100) : null;
  grid.innerHTML = `
    <button class="taller t-teal" data-view="reading">
      <span class="taller-num">TALLER Nº 1</span>
      <div class="taller-ico">¶</div>
      <div class="taller-name">Lectura viva</div>
      <p class="taller-desc">${READINGS.length} relatos por niveles y tu propia biblioteca de libros. Toca cualquier palabra y aparece su traducción con nota fonética. Lee con la voz guía tipo karaoke y gana XP con el quiz.</p>
      <div class="taller-stat">${curatedDone()}/${READINGS.length} relatos completados${Reading.loadBooks().length ? " · "+booksDone()+" libros leídos" : ""}</div>
    </button>
    <button class="taller t-terra" data-view="pronunciation">
      <span class="taller-num">TALLER Nº 2</span>
      <div class="taller-ico">✧</div>
      <div class="taller-name">Laboratorio de voz</div>
      <p class="taller-desc">El micrófono te escucha y te dice si entendió la palabra. Pares mínimos diseñados para hispanohablantes: ship/sheep, think/sink, very/berry…</p>
      <div class="taller-stat">${pronAvg!==null ? "reconocimiento reciente: "+pronAvg+"%" : "aún sin intentos"}</div>
    </button>
    <button class="taller t-gold" data-view="phrases">
      <span class="taller-num">TALLER Nº 3</span>
      <div class="taller-ico">❝</div>
      <div class="taller-name">Frases que se quedan</div>
      <p class="taller-desc">${PHRASES.length} frases reales en ${deckCount} mazos, con repetición espaciada: cada frase regresa justo antes de que la olvides. Escúchala, dila, apruébala.</p>
      <div class="taller-stat">${due > 0 ? due+" frases esperan repaso" : "sin frases vencidas ahora"}</div>
    </button>`;
}

/* ---------- RESET (FD-02: alcance claro + oferta de respaldo) ---------- */
document.getElementById("resetBtn").addEventListener("click", ()=>{
  if(S.xp>0 && confirm("¿Quieres descargar un respaldo de tu progreso ANTES de reiniciar?\n\n(acepta = descargar, cancela = seguir sin respaldo)")){
    if(typeof Stats!=="undefined" && Stats.exportBackup) Stats.exportBackup();
    setTimeout(askReset, 1200);
  } else {
    askReset();
  }
  function askReset(){
    if(confirm("¿Reiniciar el progreso?\n\nSe borran: XP, racha, frases y su historial, vocabulario y favoritos.\nSe conservan: tus libros importados y la voz elegida.")){
      localStorage.removeItem(SAVE_KEY);
      S = structuredClone(DEFAULT_STATE);
      save(); refreshTopStats(); renderHome();
      toast("Progreso reiniciado. Tus libros siguen en la biblioteca.", "bad");
    }
  }
});

/* ---------- ARRANQUE ---------- */
function boot(){
  renderHome();
  navigate("home");
}
if(document.readyState==="loading") document.addEventListener("DOMContentLoaded", boot);
else boot();
