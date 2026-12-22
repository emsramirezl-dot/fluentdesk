/* ============================================================
   FluentDesk — PROGRESO
   FD-01 (escape), FD-02 (respaldo validado), FD-05 (métricas),
   FD-09 (favoritos reales)
   ============================================================ */
const Stats = (()=>{
  const root = document.getElementById("statsRoot");

  /* ---------- SANITIZACIÓN DE RESPALDO (FD-02) ---------- */
  function sanitizeState(raw){
    if(!raw || typeof raw!=="object" || Array.isArray(raw)) return null;
    const out = structuredClone(DEFAULT_STATE);
    const num = v => (typeof v==="number" && isFinite(v) && v>=0) ? v : 0;
    const int = (v,max) => Math.min(max, Math.round(num(v)));
    const strArr = (v,max=5000) => Array.isArray(v) ? v.filter(x=>typeof x==="string" && x.length<300).slice(0,max) : [];
    out.xp = int(raw.xp, 1e7);
    out.streak = int(raw.streak, 3650);
    out.daysActive = int(raw.daysActive, 36500);
    out.lastDay = (typeof raw.lastDay==="string" && /^\d{4}-\d{2}-\d{2}$/.test(raw.lastDay)) ? raw.lastDay : null;
    out.wordsTapped = strArr(raw.wordsTapped);
    out.readingsDone = strArr(raw.readingsDone);
    out.favorites = Array.isArray(raw.favorites)
      ? raw.favorites.filter(f=>f && typeof f==="object" && typeof f.w==="string" && f.w.length<100)
          .slice(0,2000).map(f=>({w:f.w.slice(0,60), es:typeof f.es==="string"?f.es.slice(0,160):""}))
      : [];
    if(raw.bookPos && typeof raw.bookPos==="object"){
      for(const k of Object.keys(raw.bookPos).slice(0,500)){
        if(typeof raw.bookPos[k]==="number") out.bookPos[k.slice(0,80)] = Math.max(0, Math.round(raw.bookPos[k]));
      }
    }
    if(raw.quizScores && typeof raw.quizScores==="object"){
      for(const k of Object.keys(raw.quizScores).slice(0,200)){
        const q = raw.quizScores[k];
        if(q && typeof q==="object" && typeof q.correct==="number" && typeof q.total==="number" && q.total>0 && q.total<=50){
          out.quizScores[k.slice(0,80)] = {correct: Math.min(q.correct,q.total), total:q.total};
        }
      }
    }
    const sanitizePron = (arr, keep) => {
      if(!Array.isArray(arr)) return [];
      return arr.filter(r=>r && typeof r==="object" && typeof r.word==="string" && r.word.length<100)
        .slice(0,5000).map(r=>({word:String(r.word).slice(0,60), ok:!!r.ok, self:keep, score:typeof r.score==="number"?r.score:0, ts:typeof r.ts==="number"?r.ts:0}));
    };
    out.pronScores = sanitizePron(raw.pronScores, false).map(r=>({...r, self:false}));
    out.pronSelf = sanitizePron(raw.pronSelf, true).map(r=>({...r, self:true}));
    out.pronDrillsDone = strArr(raw.pronDrillsDone, 100);
    if(raw.phraseState && typeof raw.phraseState==="object"){
      for(const k of Object.keys(raw.phraseState).slice(0,2000)){
        const st = raw.phraseState[k];
        if(st && typeof st==="object"){
          out.phraseState[k.slice(0,40)] = {
            box: int(st.box, 6),
            due: (typeof st.due==="number" && isFinite(st.due)) ? st.due : Date.now(),
            seen: int(st.seen, 9999),
            streak: int(st.streak, 9999)
          };
        }
      }
    }
    return out;
  }
  function sanitizeBooks(raw){
    if(!Array.isArray(raw)) return [];
    return raw
      .filter(b=>b && typeof b==="object" && Array.isArray(b.paragraphs))
      .slice(0,50)
      .map(b=>({
        id: typeof b.id==="string" ? b.id.slice(0,80) : "b"+Date.now()+Math.random(),
        title: typeof b.title==="string" ? b.title.slice(0,120) : "sin título",
        ext: typeof b.ext==="string" ? b.ext.slice(0,8) : "txt",
        paragraphs: b.paragraphs.filter(p=>typeof p==="string" && p.length>1).slice(0,800).map(p=>p.slice(0,20000)),
        truncated: !!b.truncated,
        added: typeof b.added==="number" ? b.added : Date.now()
      }))
      .filter(b=>b.paragraphs.length>0);
  }
  function sanitizeVoice(raw){
    const v = {name:null, rate:1, pitch:1};
    if(!raw || typeof raw!=="object") return v;
    if(typeof raw.name==="string" && raw.name.length<120) v.name = raw.name;
    if(typeof raw.rate==="number" && raw.rate>=0.5 && raw.rate<=1.6) v.rate = raw.rate;
    if(typeof raw.pitch==="number" && raw.pitch>=0.6 && raw.pitch<=1.4) v.pitch = raw.pitch;
    return v;
  }

  /* ---------- EXPORTAR ---------- */
  function exportBackup(){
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
    a.download = "fluentdesk-respaldo-"+dayKey()+".json";
    a.click();
    setTimeout(()=>URL.revokeObjectURL(a.href), 4000);
    toast("Respaldo descargado — guárdalo bien", "good");
  }

  /* ---------- IMPORTAR (validación previa, aplicación transaccional) ---------- */
  function importBackup(file){
    const reader = new FileReader();
    reader.onerror = ()=>toast("No pude leer el archivo", "bad");
    reader.onload = ()=>{
      let data;
      try{ data = JSON.parse(reader.result); }
      catch(e){ toast("Archivo inválido: no es JSON", "bad"); return; }
      if(!data || data.app!=="fluentdesk" || !data.state){
        toast("Este archivo no es un respaldo de FluentDesk", "bad"); return;
      }
      // validar y sanitizar TODO antes de tocar nada
      const newState = sanitizeState(data.state);
      const newBooks = sanitizeBooks(data.books);
      const newVoice = sanitizeVoice(data.voice);
      if(!newState){ toast("El respaldo trae datos corruptos: no se importó nada", "bad"); return; }
      if(!confirm(`Respaldo del ${String(data.exportedAt||"?").slice(0,10)}:\n`+
        `· XP ${newState.xp} · racha ${newState.streak} días\n`+
        `· ${Object.keys(newState.phraseState).length} frases con historial · ${newBooks.length} libros\n\n`+
        `Esto REEMPLAZA tu progreso actual. ¿Continuar?`)) return;

      const prevS = localStorage.getItem(SAVE_KEY);
      const prevBooks = localStorage.getItem("fd_books_v1");
      try{
        localStorage.setItem(SAVE_KEY, JSON.stringify(newState));
        try{
          localStorage.setItem("fd_books_v1", JSON.stringify(newBooks));
        }catch(e){
          localStorage.setItem("fd_books_v1", prevBooks || "[]");
          toast("Estado restaurado, pero los libros no cupieron en el almacenamiento (se conservan los anteriores)", "bad");
        }
        S = newState;
        Object.assign(VOICE_SETTINGS, newVoice);
        localStorage.setItem(VOICE_KEY, JSON.stringify(VOICE_SETTINGS));
        pickVoice();
        refreshTopStats();
        renderHome();
        render();
        toast("Progreso restaurado ✓ — bienvenido de vuelta", "good");
      }catch(e){
        // revertir: no perder lo anterior (FD-02)
        if(prevS!==null) localStorage.setItem(SAVE_KEY, prevS);
        toast("No pude escribir el estado (almacenamiento lleno o bloqueado). No se cambió nada.", "bad");
      }
    };
    reader.readAsText(file);
  }

  /* ---------- RENDER ---------- */
  function render(){
    const lvl = levelOf(S.xp);
    const curFloor = xpForLevel(lvl), next = xpForLevel(lvl+1);
    const pct = Math.round((S.xp-curFloor)/(next-curFloor)*100);
    const decks = [...new Set(PHRASES.map(p=>p.deck))];
    const auto = S.pronScores.filter(r=>!r.self);
    const recent = auto.slice(-14);
    const recRate = auto.length ? Math.round(auto.filter(r=>r.ok).length/auto.length*100) : null;
    const relatos = READINGS.filter(r=>S.readingsDone.includes(r.id)).length;
    const libros = S.readingsDone.filter(id=>String(id).startsWith("b")).length;
    const bookCount = Reading.loadBooks().length;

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
        <div class="st-card"><b>${relatos}/${READINGS.length}</b><span>relatos completados</span></div>
        <div class="st-card"><b>${libros}/${bookCount||0}</b><span>libros propios leídos</span></div>
        <div class="st-card"><b>${recRate!==null?recRate+"%":"—"}</b><span>reconocimiento de voz</span></div>
        <div class="st-card"><b>${S.favorites.length}</b><span>palabras favoritas</span></div>
      </div>

      <div class="st-sec">
        <h3 class="st-h">Favoritos ★</h3>
        ${S.favorites.length ? `
          <input type="text" id="favSearch" class="fav-search" placeholder="buscar en favoritos…" aria-label="Buscar en favoritos">
          <div class="sv-words" id="favList"></div>` : `<p class="sv-empty">Toca una palabra en la Lectura y pulsa «★ guardar»: aparecerá aquí, con traducción y audio para repasar.</p>`}
      </div>

      <div class="st-sec">
        <h3 class="st-h">Dominio de frases por mazo</h3>
        ${decks.map(d=>{
          const cards = PHRASES.filter(p=>p.deck===d);
          const m = cards.filter(p=>isMasteredOf(p)).length;
          const seen = cards.filter(p=>S.phraseState[p.id]).length;
          return `
          <div class="st-deck-row">
            <span class="sd-name">${esc(d)}</span>
            <div class="sd-track"><i style="width:${Math.round(m/cards.length*100)}%"></i></div>
            <span class="sd-vals">${m}/${cards.length} dominadas · ${seen} vistas</span>
          </div>`;
        }).join("")}
      </div>

      ${recent.length ? `
      <div class="st-sec">
        <h3 class="st-h">Últimos intentos con micrófono (✓ reconocido / ✗ no)</h3>
        <div class="st-bars">
          ${recent.map(r=>`
          <div class="sb-item" title="${esc(r.word)}: ${r.ok?"reconocido":"no reconocido"}">
            <i class="sb-bar ${r.ok?"b-great":"b-low"}" style="height:${r.ok?100:34}%"></i>
            <span class="sb-word">${esc(r.word)}</span>
          </div>`).join("")}
        </div>
      </div>` : ""}

      <div class="st-vocab">
        <h3 class="st-h">Palabras exploradas en lectura</h3>
        ${S.wordsTapped.length ? `<div class="sv-words">${S.wordsTapped.slice(-200).map(w=>`<span class="sv-chip">${esc(w)}</span>`).join("")}</div>` : `<p class="sv-empty">Aún no has tocado palabras en los relatos.</p>`}
      </div>

      <div class="st-sec backup-sec">
        <h3 class="st-h">Respaldo de progreso</h3>
        <p class="bk-desc">Exporta todo (XP, racha, frases e historial SRS, vocabulario, favoritos, biblioteca y voz) a un archivo JSON. La importación valida el contenido antes de aplicar nada: un archivo corrupto o ajeno se rechaza sin tocar tus datos.</p>
        <div class="bk-btns">
          <button class="btn btn-teal" id="bkExport">⇩ exportar respaldo</button>
          <button class="btn btn-primary" id="bkImportBtn">⇧ importar respaldo</button>
          <input type="file" id="bkImport" hidden accept=".json,application/json">
        </div>
      </div>`;

    wireFavorites();
    wireBackup();
  }

  function isMasteredOf(p){
    const st = S.phraseState[p.id];
    return st ? st.box>=4 && st.streak>=3 : false;
  }

  /* ---------- FAVORITOS (FD-09) ---------- */
  function wireFavorites(){
    const search = document.getElementById("favSearch");
    const list = document.getElementById("favList");
    if(!list) return;
    const draw = (q="")=>{
      const items = S.favorites.filter(f=>!q || f.w.includes(q.toLowerCase()) || f.es.toLowerCase().includes(q.toLowerCase()));
      list.innerHTML = items.length ? items.map(f=>`
        <span class="sv-chip fav-chip" data-w="${esc(f.w)}" role="button" tabindex="0" title="${esc(f.es)}">
          <b lang="en">${esc(f.w)}</b> <i>${esc(f.es)}</i>
          <button class="fav-del" data-del="${esc(f.w)}" aria-label="Quitar ${esc(f.w)} de favoritos">✕</button>
        </span>`).join("") : `<span class="sv-empty">sin coincidencias</span>`;
      list.querySelectorAll(".fav-chip").forEach(c=>c.onclick = e=>{
        if(e.target.closest(".fav-del")) return;
        speak(c.dataset.w);
      });
      list.querySelectorAll("[data-del]").forEach(b=>b.onclick = e=>{
        e.stopPropagation();
        S.favorites = S.favorites.filter(f=>f.w!==b.dataset.del);
        save(); draw(search?search.value:"");
        toast("Quitada de favoritos", "bad");
      });
    };
    draw();
    if(search) search.oninput = ()=>draw(search.value.trim().toLowerCase());
  }

  function wireBackup(){
    const exp = document.getElementById("bkExport");
    const btn = document.getElementById("bkImportBtn");
    const inp = document.getElementById("bkImport");
    if(!exp) return;
    exp.onclick = exportBackup;
    btn.onclick = ()=>inp.click();
    inp.onchange = ()=>{
      if(inp.files && inp.files[0]) importBackup(inp.files[0]);
      inp.value = "";
    };
  }

  return {render, exportBackup};
})();
