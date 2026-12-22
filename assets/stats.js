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
      </div>

      <div class="st-sec backup-sec">
        <h3 class="st-h">Respaldo de progreso</h3>
        <p class="bk-desc">Exporta todo tu progreso a un archivo — XP, racha, frases y su historial SRS, vocabulario, biblioteca de libros y ajustes de voz — para conservarlo o llevártelo a otro navegador o computadora.</p>
        <div class="bk-btns">
          <button class="btn btn-teal" id="bkExport">⇩ exportar respaldo</button>
          <button class="btn btn-primary" id="bkImportBtn">⇧ importar respaldo</button>
          <input type="file" id="bkImport" hidden accept=".json,application/json">
        </div>
        <div class="bk-note" id="bkNote"></div>
      </div>`;
    wireBackup();
  }

  /* ---------- EXPORTAR / IMPORTAR ---------- */
  function exportAll(){
    const data = {
      app: "fluentdesk",
      v: 1,
      exportedAt: new Date().toISOString(),
      state: S,
      books: Reading.loadBooks(),
      voice: VOICE_SETTINGS
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], {type: "application/json"});
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "fluentdesk-respaldo-"+todayKey()+".json";
    a.click();
    setTimeout(()=>URL.revokeObjectURL(a.href), 4000);
    toast("Respaldo descargado — guárdalo bien", "good");
  }

  function importAll(file){
    const reader = new FileReader();
    reader.onerror = ()=>toast("No pude leer el archivo", "bad");
    reader.onload = ()=>{
      let data;
      try{ data = JSON.parse(reader.result); }
      catch(e){ toast("Archivo inválido: no es JSON", "bad"); return; }
      if(!data || data.app!=="fluentdesk" || !data.state){
        toast("Este archivo no es un respaldo de FluentDesk", "bad"); return;
      }
      if(!confirm("Esto reemplazará tu progreso actual (XP, racha, frases, biblioteca y voz). ¿Continuar?")) return;
      S = Object.assign(structuredClone(DEFAULT_STATE), data.state);
      save();
      Reading.saveBooks(data.books || []);
      if(data.voice){
        Object.assign(VOICE_SETTINGS, data.voice);
        localStorage.setItem(VOICE_KEY, JSON.stringify(VOICE_SETTINGS));
      }
      pickVoice();
      refreshTopStats();
      renderHome();
      render();
      toast("Progreso restaurado ✓ — bienvenido de vuelta", "good");
    };
    reader.readAsText(file);
  }

  function wireBackup(){
    const exp = document.getElementById("bkExport");
    const btn = document.getElementById("bkImportBtn");
    const inp = document.getElementById("bkImport");
    if(!exp) return;
    exp.onclick = exportAll;
    btn.onclick = ()=>inp.click();
    inp.onchange = ()=>{
      if(inp.files && inp.files[0]) importAll(inp.files[0]);
      inp.value = "";
    };
  }

  return {render};
})();
