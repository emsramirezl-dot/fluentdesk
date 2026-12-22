/* ============================================================
   FluentDesk — NÚCLEO (estado, XP, racha, router, voz)
   ============================================================ */
"use strict";

/* ---------- ESTADO PERSISTENTE ---------- */
const SAVE_KEY = "fluentdesk_v1";
const DEFAULT_STATE = {
  xp: 0,
  streak: 0,
  lastDay: null,          // "YYYY-MM-DD" del último día con actividad
  daysActive: 0,
  wordsTapped: [],        // palabras consultadas en lectura
  readingsDone: [],       // ids de lecturas completadas
  quizScores: {},         // readingId -> {correct, total}
  pronScores: [],         // [{word, score, ts}]
  pronDrillsDone: [],
  phraseState: {},        // id -> {box, due, seen, streak}
  phrasesMastered: 0,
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
function save(){ localStorage.setItem(SAVE_KEY, JSON.stringify(S)); }

/* ---------- FECHA / RACHA ---------- */
function todayKey(){ return new Date().toISOString().slice(0,10); }
function checkStreak(){
  const t = todayKey();
  if(S.lastDay === t) return;
  const yesterday = new Date(Date.now()-864e5).toISOString().slice(0,10);
  if(S.lastDay === null) S.streak = 0;
  else if(S.lastDay !== yesterday) S.streak = 0; // se rompió la racha
  S.lastDay = t;
  S.daysActive += 1;
  save();
}

/* ---------- XP / NIVELES ---------- */
function addXP(n, note){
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
function pickVoice(){
  const vs = speechSynthesis.getVoices();
  VOICE = vs.find(v=>/en[-_]US/i.test(v.lang) && /female|samantha|zira|aria|jenny/i.test(v.name))
       || vs.find(v=>/en[-_]US/i.test(v.lang))
       || vs.find(v=>/^en/i.test(v.lang)) || null;
}
if("speechSynthesis" in window){
  pickVoice();
  speechSynthesis.onvoiceschanged = pickVoice;
}
function speak(text, rate=1, onEnd){
  if(!("speechSynthesis" in window)){ toast("Tu navegador no soporta voz sintética."); onEnd&&onEnd(); return; }
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = "en-US"; u.rate = rate; u.pitch = 1;
  if(VOICE) u.voice = VOICE;
  if(onEnd) u.onend = onEnd;
  speechSynthesis.speak(u);
}
function stopSpeak(){ if("speechSynthesis" in window) speechSynthesis.cancel(); }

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
let popPin = null;
function openWordPop(word, anchor){
  const clean = stripWord(word);
  const entry = lookup(word);
  const note = PRON_NOTES[clean];
  if(!entry && !note) { speak(word); return; } // solo escuchar
  const rect = anchor.getBoundingClientRect();
  popPin = anchor;
  wordPop.innerHTML = `
    <div class="wp-word">${clean}</div>
    <div class="wp-es">${entry ? entry.es : "— toca escuchar —"}</div>
    ${note ? `<div class="wp-note">${note}</div>` : ""}
    <div>
      <button class="wp-speak" data-say="${clean}">🔊 ESCUCHAR</button>
      ${entry ? `<button class="wp-save" data-save="${clean}" data-es="${entry.es}">+ guardar</button>` : ""}
    </div>`;
  positionPop(rect);
  wordPop.hidden = false;
  if(!S.wordsTapped.includes(clean)){
    S.wordsTapped.push(clean); save(); addXP(1);
  } else {
    speak(clean);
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
  if(sv){ toast(`«${sv.dataset.save}» guardada en tu vocabulario`, "good"); wordPop.hidden = true; return; }
  if(e.target===wordPop) wordPop.hidden = true;
});
document.addEventListener("click", e=>{
  if(!wordPop.hidden && !wordPop.contains(e.target) && !e.target.closest(".rword")){
    wordPop.hidden = true;
  }
});
window.addEventListener("scroll", ()=>{ wordPop.hidden = true; }, {passive:true});

/* ---------- HOME ---------- */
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
  const pronAvg = S.pronScores.length
    ? Math.round(S.pronScores.slice(-12).reduce((a,b)=>a+b.score,0)/Math.min(S.pronScores.length,12)) : null;
  grid.innerHTML = `
    <button class="taller t-teal" data-view="reading">
      <span class="taller-num">TALLER Nº 1</span>
      <div class="taller-ico">¶</div>
      <div class="taller-name">Lectura viva</div>
      <p class="taller-desc">Cinco relatos por niveles. Toca cualquier palabra y aparece su traducción con nota fonética. Lee con la voz guía tipo karaoke y gana XP con el quiz.</p>
      <div class="taller-stat">${S.readingsDone.length}/5 relatos completados</div>
    </button>
    <button class="taller t-terra" data-view="pronunciation">
      <span class="taller-num">TALLER Nº 2</span>
      <div class="taller-ico">✧</div>
      <div class="taller-name">Laboratorio de voz</div>
      <p class="taller-desc">El micrófono te escucha y califica tu pronunciación. Pares mínimos diseñados para hispanohablantes: ship/sheep, think/sink, very/berry…</p>
      <div class="taller-stat">${pronAvg!==null ? "precisión reciente: "+pronAvg+"%" : "aún sin intentos"}</div>
    </button>
    <button class="taller t-gold" data-view="phrases">
      <span class="taller-num">TALLER Nº 3</span>
      <div class="taller-ico">❝</div>
      <div class="taller-name">Frases que se quedan</div>
      <p class="taller-desc">36 frases reales en 6 mazos, con repetición espaciada: cada frase regresa justo antes de que la olvides. Escúchala, dila, apruébala.</p>
      <div class="taller-stat">${due > 0 ? due+" frases esperan repaso" : "todo repasado por hoy"}</div>
    </button>`;
}

/* ---------- RESET ---------- */
document.getElementById("resetBtn").addEventListener("click", ()=>{
  if(confirm("¿Seguro? Se borrarán tu XP, racha y todo tu progreso.")){
    localStorage.removeItem(SAVE_KEY);
    S = structuredClone(DEFAULT_STATE);
    save(); refreshTopStats(); renderHome();
    toast("Progreso reiniciado. Página en blanco.", "bad");
  }
});

/* ---------- ARRANQUE ---------- */
function boot(){
  checkStreak();
  renderHome();
  navigate("home");
}
if(document.readyState==="loading") document.addEventListener("DOMContentLoaded", boot);
else boot();
