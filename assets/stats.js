/* ============================================================
   FluentDesk — PROGRESO
   ============================================================ */
const Stats = (()=>{
  const root = document.getElementById("statsRoot");

  function render(){
    const lvl = levelOf(S.xp);
    const curFloor = xpForLevel(lvl), next = xpForLevel(lvl+1);
    const pct = Math.round((S.xp-curFloor)/(next-curFloor)*100);
    const decks = [...new Set(PHRASES.map(p=>p.deck))];
    const recent = S.pronScores.slice(-14);
    const pronAvg = recent.length ? Math.round(recent.reduce((a,b)=>a+b.score,0)/recent.length) : null;

    root.innerHTML = `
      <div class="st-hero">
        <div class="st-lvl">
          <div class="st-lvl-num">${lvl}</div>
          <div class="st-lvl-lbl">nivel de estudio</div>
        </div>
        <div class="st-xpbar">
          <div class="st-xp-top"><b>${S.xp} XP</b><span>faltan ${Math.max(0,next-S.xp)} para el nivel ${lvl+1}</span></div>
          <div class="st-xp-track"><i style="width:${pct}%"></i></div>
        </div>
      </div>

      <div class="st-grid">
        <div class="st-card"><b>${S.streak}</b><span>racha actual (días)</span></div>
        <div class="st-card"><b>${S.daysActive}</b><span>días de estudio total</span></div>
        <div class="st-card"><b>${S.wordsTapped.length}</b><span>palabras exploradas</span></div>
        <div class="st-card"><b>${S.readingsDone.length}/${READINGS.length}</b><span>relatos completados</span></div>
        <div class="st-card"><b>${S.pronDrillsDone.length}/${PRON_DRILLS.length}</b><span>drills de voz</span></div>
        <div class="st-card"><b>${pronAvg!==null?pronAvg+"%":"—"}</b><span>precisión de voz</span></div>
      </div>

      <div class="st-sec">
        <h3 class="st-h">Dominio de frases por mazo</h3>
        ${decks.map(d=>{
          const cards = PHRASES.filter(p=>p.deck===d);
          const m = cards.filter(p=>(S.phraseState[p.id]||{box:0}).box>=4).length;
          const seen = cards.filter(p=>S.phraseState[p.id]).length;
          return `
          <div class="st-deck-row">
            <span class="sd-name">${d}</span>
            <div class="sd-track"><i style="width:${Math.round(m/cards.length*100)}%"></i></div>
            <span class="sd-vals">${m}/${cards.length} dominadas · ${seen} vistas</span>
          </div>`;
        }).join("")}
      </div>

      ${recent.length ? `
      <div class="st-sec">
        <h3 class="st-h">Últimos intentos de pronunciación</h3>
        <div class="st-bars">
          ${recent.map(r=>`
          <div class="sb-item" title="${r.word}: ${r.score}%">
            <i class="sb-bar ${r.score>=85?"b-great":r.score>=65?"b-good":r.score>=40?"b-mid":"b-low"}" style="height:${Math.max(8,r.score)}%"></i>
            <span class="sb-word">${r.word}</span>
          </div>`).join("")}
        </div>
      </div>` : ""}

      <div class="st-vocab">
        <h3 class="st-h">Tu vocabulario recogido en lectura</h3>
        ${S.wordsTapped.length ? `<div class="sv-words">${S.wordsTapped.map(w=>`<span class="sv-chip">${w}</span>`).join("")}</div>` : `<p class="sv-empty">Aún no has tocado palabras en los relatos. Toca una palabra en la Lectura y aparecerá aquí.</p>`}
      </div>`;
  }

  return {render};
})();
