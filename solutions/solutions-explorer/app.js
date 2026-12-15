/* Solutions Explorer mockup router + views. Vanilla JS, no deps. */
const $ = (s, el=document) => el.querySelector(s);
const $$ = (s, el=document) => [...el.querySelectorAll(s)];
const M = window.MOCK;
const state = {
  spec: { category: "all", stage: "all", scope: "all", q: "", profile: "All" },
  opp: { account: "all" },
  sig: { ds: "px_991" },
  cat: { id: "ct_501", check: "noimg" },
  tool: { client: "all", robyn: "Balanced", whBreak: "client", tq: "", plan: [], tgtAcct: "111003", dup: null, gwPixel: null, batchNew: 0, creatorTab: "discover", contentFilter: "all", ctry: "all", bucket: "all", cplat: "all", cq: "", permGate: 0, boostSel: "Summer glow routine", paused: [], resMode: "Reach", resBudget: "18000", resCap: "2 / 7 days", resConfirm: null, lookNew: 0 },
  apply: { selKey: "sig_9f2a41", applied: [], confirmKey: null },
  measure: { rec: "CREATIVE_FATIGUE", ctrl: "Current ads", treat: "Current ads + refresh", splitA: 50, splitB: 50, approved: false, shell: null, launched: false, obj: "CONVERSIONS", ds: "px_991", start: "2026-09-18", end: "2026-10-02" },
  fatigueResolved: [], aiAd: "1203099888777666", aiUndo: [], audFlow: null, audSeq: 0
};

function toast(msg){
  const t = $("#toast"); t.textContent = msg; t.classList.add("show");
  clearTimeout(t._h); t._h = setTimeout(()=>t.classList.remove("show"), 3200);
}
function acctName(id){ const a = M.accounts.find(a=>a.id===id); return a ? a.name : id; }
function acct(id){ return M.accounts.find(a=>a.id===id); }
function pillFor(cat){
  const map = {"Audience":"blue","Creative":"purple","Signals":"green","Campaign Optimisation":"rose","Catalog":"yellow","Partnership Ads":"teal","Messaging":"gray"};
  return `<span class="pill ${map[cat]||"gray"}">${cat}</span>`;
}
function stageLabel(s){ return s==="mid_flight_recommendation"?"Live campaign":s==="pre_flight_recommendation"?"Draft campaign":"Before launch"; }
function stagePill(s){ const cls = s.startsWith("mid")?"green":s.startsWith("pre_flight")?"yellow":"gray"; return `<span class="pill ${cls}">${stageLabel(s)}</span>`; }
function apiTag(t){ return `<span class="api-tag">${t}</span>`; }
function emptyBox(title, sub){ return `<div class="card empty"><b>${title}</b>${sub||""}</div>`; }
function fmtInt(n){ return Number(n).toLocaleString("en-US"); }
function scopeName(s){ return s==="owned"?"Owned by us":"Shared by client"; }
function grpClass(g){ return "grp-"+String(g).toLowerCase().replace(/[^a-z]+/g,"-"); }
const TYPE_NAMES = {"ADVANTAGE_PLUS_AUDIENCE":"Advantage+ audience","ADVANTAGE_PLUS_CATALOG_IDS":"Advantage+ catalogue ads","APLUSC_STANDARD_ENHANCEMENTS_BUNDLE":"Advantage+ creative enhancements","APLUSC_ADD_OVERLAYS":"Creative overlays","APLUSC_TEXT_IMPROVEMENTS":"Text improvements","APLUSC_VISUAL_TOUCHUPS":"Visual touch-ups","AUTOFLOW_OPT_IN":"Advantage+ autoflow","AUTOMATIC_PLACEMENTS":"Automatic placements","BACKGROUND_GENERATION":"AI backgrounds","BUDGET_LIMITED":"Raise limited budgets","CONVERSION_LEADS_OPTIMIZATION":"Lead optimisation","CREATIVE_FATIGUE":"Creative fatigue","CREATIVE_LIMITED":"More creative variety","LANDING_PAGE_VIEW_OPTIMIZATION_GOAL":"Landing-page goal","MUSIC":"Add music","MULTI_TEXT":"More text options","PERFORMANT_CREATIVE_REELS_OPT_IN":"Top creatives to Reels","PRODUCT_SET_BOOSTING":"Product set boosting","SCALE_GOOD_CAMPAIGN":"Scale the winners","SHOPS_ADS_SAOFF":"Shops ads","UNCROP_IMAGE":"Expand images","VALUE_OPTIMIZATION_GOAL":"Value optimisation","CTX_CREATION_PACKAGE":"WhatsApp starter pack","CAPI_CRM_SETUP":"Connect lead tracking","CAPI_CRM_GUIDANCE_V2":"Connect lead tracking","CAPI_PERFORMANCE_MATCH_KEY_V2":"Better event matching","SIGNALS_GROWTH_CAPI_V2":"Better tracking setup","OFFSITE_CONVERSION":"Conversion goal","PIXEL_UPSELL":"Connect website tracking","PIXEL_OPTIMIZATION_HIE":"High-intent events","FRAGMENTATION_V3":"Consolidate ad sets","GEN_AI_MVP":"AI creative variations","PARTNERSHIP_ADS":"Partnership ads","UNIFIED_INBOX":"Reply to messages","WA_MESSAGING_PARTNERS":"WhatsApp partners","MESSAGING_EVENTS":"Messaging setup","MESSAGING_PARTNERS":"Messenger partners"};
function humanType(t){ return TYPE_NAMES[t] || t.toLowerCase().split("_").map(w=>w.charAt(0).toUpperCase()+w.slice(1)).join(" "); }
function selKey(r){ return r.sig || ("type:"+r.type+"|"+r.accountId); }
function selRec(){ return M.recommendations.find(r=>selKey(r)===state.apply.selKey && inAcct(r)) || [...M.recommendations].filter(inAcct).sort((a,b)=>b.lift-a.lift)[0] || M.recommendations[0]; }
function inAcct(r){ return state.opp.account==="all" || r.accountId===state.opp.account; }
function accountPicker(){
  return `<div class="card small" style="margin-bottom:12px;display:flex;gap:10px;align-items:center;flex-wrap:wrap"><label for="oppAccount"><b>Client:</b></label>
    <select class="fin" id="oppAccount" style="max-width:260px"><option value="all">All 6 clients</option>${M.accounts.map(a=>`<option value="${a.id}" ${state.opp.account===a.id?"selected":""}>${a.name}</option>`).join("")}</select>
    <span class="tiny muted">Filter every layer to one client.</span></div>`;
}
const PROFILES = {"All":null,"Creative-led":["CREATIVE_FATIGUE","PERFORMANT_CREATIVE_REELS_OPT_IN","MUSIC","CREATIVE_LIMITED","MULTI_TEXT","BACKGROUND_GENERATION","UNCROP_IMAGE","AUTOMATIC_PLACEMENTS"],"Signals-led":["SIGNALS_GROWTH_CAPI_V2","CAPI_CRM_GUIDANCE_V2","PIXEL_UPSELL","PIXEL_OPTIMIZATION_HIE","CAPI_CRM_SETUP"],"Performance":["SCALE_GOOD_CAMPAIGN","VALUE_OPTIMIZATION_GOAL","BUDGET_LIMITED","FRAGMENTATION_V3","ADVANTAGE_PLUS_AUDIENCE"]};
function feedFiltered(){
  const s = state.spec;
  return M.recommendations.filter(r => inAcct(r) &&
    (s.category==="all"||r.category===s.category) && (s.stage==="all"||r.stage===s.stage) &&
    (s.scope==="all"||r.scope===s.scope) &&
    (!PROFILES[s.profile]||PROFILES[s.profile].includes(r.type)) &&
    (!s.q||(r.type+r.body+acctName(r.accountId)).toLowerCase().includes(s.q.toLowerCase()))
  ).sort((a,b)=>b.lift-a.lift);
}
/* The shared base: identical in all four layers. Each layer adds one panel above it. */
function baseSection(mode, skipTable, cardFn){
  const card = cardFn || recCard;
  const feed = mode==="filtered" ? feedFiltered() : [...M.recommendations].filter(inAcct).sort((a,b)=>b.lift-a.lift);
  const grouped = mode==="filtered"
    ? M.categories.map(cat=>({cat, recs: feed.filter(r=>r.category===cat)})).filter(g=>g.recs.length)
    : [{cat: null, recs: feed}];
  const tablePart = skipTable?"":`<div class="card" style="margin-bottom:14px"><h3>Client scores</h3>
    <table><caption class="tiny muted" style="text-align:left;padding-bottom:8px">Scores and open opportunities${mode==="filtered"?" matching the current filters":""}.</caption><tr><th scope="col">Client</th><th scope="col">Score</th><th scope="col">Industry</th><th scope="col">Spend · 30 days</th><th scope="col">Open</th><th></th></tr>
    ${M.accounts.map(a=>{const n=feed.filter(r=>r.accountId===a.id).length;
      return `<tr><td><b>${a.name}</b><br><span class="tiny muted">${scopeName(a.scope)}</span></td><td style="min-width:130px">${scoreCell(a.score)}</td>
      <td class="small">${a.vertical}</td><td><b>$${fmtInt(a.spend30d)}</b></td><td><span class="pill blue">${n} open</span></td>
      <td><button class="btn btn-ghost btn-sm" data-goto-apply="${a.id}">Review →</button></td></tr>`;}).join("")}</table></div>`;
  return `${accountPicker()}
  ${tablePart}
  <div class="section-title"><h2>All open opportunities</h2><span class="pill gray">Biggest expected gain first</span></div>
  ${feed.length?grouped.map(g=>`${g.cat?`<div class="section-title"><h3 style="font-size:15px">${g.cat}</h3><span class="tiny muted">${g.recs.length}</span></div>`:""}<div class="grid2" style="margin-bottom:6px">${g.recs.map(card).join("")}</div>`).join(""):`<div class="card">${mode==="filtered"?"Nothing matches — try widening the filters.":"No open opportunities right now."}</div>`}`;
}

/* ---------- Sidebar ---------- */
let oppOpen = false; // collapsed by default; user toggles it open
function sidebar(active){
  const isOpp = ["observe","specialise","apply","measure"].some(k=>active.includes(k));
  const oppDrop = oppOpen;
  const groups = ["Foundational","Performance","Signals","Leads","Catalogue","Creators","Creative","Measurement","Miscellaneous"];
  const byGrp = {}; M.catalogue.forEach(s=>{(byGrp[s.grp]=byGrp[s.grp]||[]).push(s);});
  const layerDots = {"observe":"var(--light-blue)","specialise":"var(--purple)","apply":"var(--rose)","measure":"var(--green)"};
  const layerMeta = [["observe","1 · Observe","see every opportunity"],["specialise","2 · Specialise","focus on what matters"],["apply","3 · Apply","apply in one click"],["measure","4 · Measure","prove it worked"]];
  let nav = `
    <div class="brand"><div class="brand-mark" aria-hidden="true"></div>
      <div><div class="brand-name">Solutions Explorer</div><div class="brand-sub">Catalogue of API Solutions</div></div></div>
    <div class="nav-sec">Solutions</div>
    <button class="nav-item ${active==="#/catalogue"?"active":""}" data-r="#/catalogue"><span class="lead"><span class="dot" style="background:var(--meta-blue)"></span></span>All solutions<span class="count">19</span></button>`;
  groups.forEach(g=>{
    nav += `<div class="nav-sec ${grpClass(g)}">${g}</div>`;
    (byGrp[g]||[]).forEach(s=>{
      if(s.name==="Opportunity Score Dashboard"){
        nav += `<button class="nav-item toggle ${isOpp?"active":""}" data-opp-toggle aria-expanded="${oppDrop}" aria-controls="opp-sub"><span class="lead chev" aria-hidden="true">${oppDrop?"▾":"▸"}</span><span>Opportunity Score Dashboard</span></button>`;
        nav += `<div class="nav-sub" id="opp-sub"${oppDrop?"":" hidden"}>` + layerMeta.map(([k,lbl,sub])=>`
          <button class="nav-item ${active.includes(k)?"active":""}" data-r="#/opportunity/${k}"><span class="lead"><span class="dot" style="background:${layerDots[k]}"></span></span><span>${lbl}<br><span class="tiny muted">${sub}</span></span></button>`).join("") + `</div>`;
      } else if(s.status==="live"){
        nav += `<button class="nav-item ${active===s.link?"active":""}" data-r="${s.link}"><span class="lead"></span>${s.name}</button>`;
      } else {
        nav += `<button class="nav-item" data-r="#/catalogue"><span class="lead"><span class="dot" style="background:var(--g200)"></span></span><span style="font-weight:500">${s.name}</span></button>`;
      }
    });
  });
  nav += `<div style="padding:12px"><div class="card small muted">Nothing here touches live campaigns.</div></div>`;
  $("#sidebar").innerHTML = nav;
  $$("#sidebar .nav-item").forEach(b=>b.onclick=()=>location.hash=b.dataset.r);
  const oppT = $("[data-opp-toggle]");
  if(oppT){
    const sub = $("#opp-sub");
    const chevron = $(".chev",oppT);
    oppT.onclick = ()=>{
      oppOpen = !oppOpen;
      oppT.setAttribute("aria-expanded",String(oppOpen));
      sub.hidden = !oppOpen;
      chevron.textContent = oppOpen?"▾":"▸";
    };
  }
}

/* ---------- Shared bits ---------- */
function hero(title, sub){
  return `<div class="hero${sub?"":" slim"}"><h1>${title}</h1>${sub?`<p>${sub}</p>`:""}</div>`;
}
function fmtDate(iso){ const MTH=["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"]; const m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(iso||""); return m?`${+m[3]} ${MTH[+m[2]-1]}`:(iso||""); }
function oppTabs(active){
  const layers = [["observe","Observe"],["specialise","Specialise"],["apply","Apply"],["measure","Measure"]];
  return `<div class="tabs">${layers.map(([k,l],i)=>`<button class="tab ${active===k?"active":""}" data-r="#/opportunity/${k}"><span class="n">${i+1}</span>${l}</button>`).join("")}</div>`;
}
function bindTabs(){ $$("[data-r]").forEach(b=>{ if(!b.onclick) b.onclick=()=>location.hash=b.dataset.r; }); }
function scoreCell(s){
  const color = s>=75?"var(--green)":s>=60?"var(--meta-blue)":s>=50?"#B7791F":"var(--rose)";
  return `<b style="color:${color}">${s}</b> <div class="score-bar" aria-hidden="true"><div class="score-fill" style="width:${s}%"></div></div>`;
}
function chartSVG(points){
  const w=560,h=140,pad=14;
  const max=100,min=30;
  const X=i=>pad+i*(w-2*pad)/(points.length-1);
  const Y=v=>h-pad-(v-min)/(max-min)*(h-2*pad);
  const d=points.map((p,i)=>`${i?"L":"M"}${X(i).toFixed(1)},${Y(p.score).toFixed(1)}`).join(" ");
  const area=`${d} L${X(points.length-1).toFixed(1)},${h-pad} L${X(0).toFixed(1)},${h-pad} Z`;
  const last=points.length-1;
  return `<svg viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" role="img" aria-label="Score trend over time"><title>Score trend</title>
    <defs><linearGradient id="gfill" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#0080FB"/><stop offset=".5" stop-color="#9081FF"/><stop offset="1" stop-color="#FF5280"/></linearGradient>
      <linearGradient id="garea" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#0080FB" stop-opacity=".22"/><stop offset="1" stop-color="#0080FB" stop-opacity="0"/></linearGradient></defs>
    ${[40,60,80].map(v=>`<line x1="${pad}" x2="${w-pad}" y1="${Y(v)}" y2="${Y(v)}" stroke="#E8EDF2" stroke-dasharray="3 5" stroke-width="1"/><text x="${w-pad-20}" y="${Y(v)-4}" font-size="9" fill="#8594A2">${v}</text>`).join("")}
    <path d="${area}" fill="url(#garea)" stroke="none"/>
    <path d="${d}" fill="none" stroke="url(#gfill)" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
    ${points.map((p,i)=>i===last
      ?`<circle cx="${X(i)}" cy="${Y(p.score)}" r="7" fill="#FF5280" opacity=".22"/><circle cx="${X(i)}" cy="${Y(p.score)}" r="4.5" fill="#FF5280" stroke="#fff" stroke-width="2"><title>${p.date}: ${p.score}</title></circle>`
      :`<circle cx="${X(i)}" cy="${Y(p.score)}" r="3" fill="#fff" stroke="#9081FF" stroke-width="2"><title>${p.date}: ${p.score}</title></circle>`).join("")}
  </svg>`;
}

/* ================= VIEWS ================= */

function solCard(s){
  const live = s.status==="live";
  return `<div class="card sol-card"><span class="tiny ${grpClass(s.grp)}" style="text-transform:uppercase;letter-spacing:.5px;font-weight:700">${s.grp}</span>
    <h3>${s.name}</h3><p class="small muted" style="margin:0">${s.desc}</p>
    <div class="foot">${live?"":'<span class="pill gray">○ COMING SOON</span>'}
    <button class="btn ${live?"btn-primary":"btn-ghost"} btn-sm" data-r="${s.link}">${live?"Open":"Preview"}</button></div></div>`;
}
function vCatalogue(){
  const groups = [...new Set(M.catalogue.map(s=>s.grp))];
  return `${hero("Solutions catalogue","")}
  ${groups.map(g=>`<div class="section-title"><h2 class="${grpClass(g)}">${g}</h2><span class="tiny muted">${M.catalogue.filter(s=>s.grp===g).length} solutions</span></div>
    <div class="catalog-grid">${M.catalogue.filter(s=>s.grp===g).map(solCard).join("")}</div>`).join("")}`;
}

/* ----- OBSERVE ----- */
function vObserve(){
  const accts = state.opp.account==="all" ? M.accounts : M.accounts.filter(a=>a.id===state.opp.account);
  const avg = Math.round(accts.reduce((x,a)=>x+a.score,0)/accts.length);
  const under = accts.filter(a=>a.score<60).length;
  const all = [...M.recommendations].filter(inAcct);
  const unreal = all.reduce((x,r)=>x+r.lift,0).toFixed(1);
  return `${hero("Opportunity Score Dashboard","1 · Observe — see every opportunity. Read-only: nothing here changes campaigns.")}
  ${oppTabs("observe")}
  <p class="view-sub">Business portfolio · ${M.business.name} · recommendations across owned + client accounts. ${apiTag("GET BUSINESS_ID/recommendations")}</p>
  <div class="kpis">
    <div class="kpi"><div class="lbl">Clients reporting</div><div class="val">${accts.length}/${M.accounts.length}</div><div class="delta up">▲ all reporting</div></div>
    <div class="kpi"><div class="lbl">Average score</div><div class="val">${avg}</div><div class="delta warn">▼ ${under} client${under===1?"":"s"} under 60</div></div>
    <div class="kpi"><div class="lbl">Open opportunities</div><div class="val">${all.length}</div><div class="delta muted">+${unreal} pts unrealised · 7 categories</div></div>
    <div class="kpi"><div class="lbl">Refresh rhythm</div><div class="val">Weekly</div><div class="delta muted">every Monday</div></div>
  </div>
  <p class="tiny muted" style="margin:-8px 0 14px">A high or rising score shows opportunity, not guaranteed results.</p>
  ${baseSection("all")}`;
}function recCard(r){
  const picked = selKey(r)===state.apply.selKey;
  return `<div class="card rec-card cat-${r.category.split(" ")[0]}"${picked?` style="border:2px solid var(--meta-blue)"`:""}">
    <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">${pillFor(r.category)}
      ${stagePill(r.stage)}
      <span class="tiny muted">${acctName(r.accountId)}</span>
      <span style="margin-left:auto;font-weight:800;color:var(--meta-blue)">+${r.lift} pts</span></div>
    <h3 style="margin:8px 0 2px">${humanType(r.type)}</h3>
    <p class="small" style="margin:0 0 6px">${r.body}</p>
    <p class="tiny muted" style="margin:0 0 8px">Applies to: ${r.target} · ${(r.hasSig&&r.stage==="mid_flight_recommendation")?`<b style="color:var(--green)">one-click apply available</b>`:`<b>apply in Ads Manager</b>`}</p>
    <div style="display:flex;gap:8px"><button class="btn ${(r.hasSig&&r.stage==="mid_flight_recommendation")?"btn-primary":"btn-ghost"} btn-sm" data-sel="${selKey(r)}">${(r.hasSig&&r.stage==="mid_flight_recommendation")?"Review & apply →":"Review →"}</button>
    <a class="btn btn-ghost btn-sm" href="${r.url}" target="_blank" rel="noopener noreferrer" title="Open Ads Manager in a new tab">Ads Manager ↗</a></div></div>`;
}
function applyCard(r){
  const key = selKey(r);
  const apiOK = r.hasSig && r.stage==="mid_flight_recommendation";
  const done = state.apply.applied.includes(key);
  const arming = state.apply.confirmKey===key;
  const picked = key===state.apply.selKey;
  const route = apiOK ? ["green","One-click apply"] : r.stage==="pre_create_guidance" ? ["gray","Creation flow"] : ["yellow","Ads Manager"];
  return `<div class="card rec-card cat-${r.category.split(" ")[0]}"${picked?` style="border:2px solid var(--meta-blue)"`:""}">
    <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">${pillFor(r.category)}
      ${stagePill(r.stage)}
      <span class="pill ${route[0]}">${route[1]}</span>
      <span class="tiny muted">${acctName(r.accountId)}</span>
      <span style="margin-left:auto;font-weight:800;color:var(--meta-blue)">+${r.lift} pts</span></div>
    <h3 style="margin:8px 0 2px">${humanType(r.type)}</h3>
    <p class="small" style="margin:0 0 6px">${r.body}</p>
    <p class="tiny muted" style="margin:0 0 8px">Applies to: ${r.target}${apiOK?` · ${apiTag("POST apply")}`:""}</p>
    <div style="display:flex;gap:8px;flex-wrap:wrap">${done
      ?`<span class="pill green">Applied ✓</span>`
      :apiOK?`<button class="btn ${arming?"btn-gradient":"btn-primary"} btn-sm" data-applyapi="${key}">${arming?"Click again to confirm":"⚡ Apply via API"}</button>`:""}<a class="btn ${(!apiOK&&!done)?"btn-primary":"btn-ghost"} btn-sm" href="${r.url}" target="_blank" rel="noopener noreferrer" title="Open Ads Manager in a new tab">Ads Manager ↗</a></div></div>`;
}

/* ----- SPECIALISE ----- */
function vSpecialise(){
  const s = state.spec;
  const feed = feedFiltered();
  const liftOf = id => feed.filter(r=>r.accountId===id).reduce((x,r)=>x+r.lift,0);
  const ranked = [...M.accounts].sort((a,b)=>(liftOf(b.id)-liftOf(a.id)) || (a.score-b.score));
  return `${hero("Opportunity Score Dashboard","2 · Specialise — focus on what matters. Profiles below are fixed presets in this demo.")}
  ${oppTabs("specialise")}
  <div class="card" style="margin-bottom:12px"><h3>Team specialism profiles</h3>
    <div style="display:flex;gap:8px;flex-wrap:wrap">${Object.keys(PROFILES).map(p=>`<button class="btn ${s.profile===p?"btn-primary":"btn-ghost"} btn-sm" data-profile="${p}">${p}</button>`).join("")}</div></div>
  <div class="filterbar">
    <div><label class="flabel" for="fCat">Category</label><select class="fin" id="fCat">${[["all","All"],...M.categories.map(c=>[c,c])].map(([v,l])=>`<option value="${v}" ${s.category===v?"selected":""}>${l}</option>`).join("")}</select></div>
    <div><label class="flabel" for="fStage">Recommendation stage</label><select class="fin" id="fStage">${[["all","All"],["mid_flight_recommendation","Live campaigns"],["pre_flight_recommendation","Draft campaigns"],["pre_create_guidance","Before launch"]].map(([v,l])=>`<option value="${v}" ${s.stage===v?"selected":""}>${l}</option>`).join("")}</select></div>
    <div><label class="flabel" for="fScope">Account access</label><select class="fin" id="fScope">${[["all","All"],["owned","Owned by us"],["shared","Shared by client"]].map(([v,l])=>`<option value="${v}" ${s.scope===v?"selected":""}>${l}</option>`).join("")}</select></div>
    <div style="flex:2"><label class="flabel" for="fQ">Search</label><input class="fin" id="fQ" placeholder="e.g. creative, tracking, reels…" value="${s.q}"></div>
  </div>
  <div class="card" style="margin-bottom:14px"><div class="copy-row"><h3>Where to act first</h3><span class="pill blue">${feed.length} shown</span></div>
    <table><caption class="tiny muted" style="text-align:left;padding-bottom:8px">Ranked by expected gain within the current filters.</caption><tr><th scope="col">#</th><th scope="col">Client</th><th scope="col">Score</th><th scope="col">Open</th><th scope="col">Expected gain</th></tr>
    ${ranked.map((a,i)=>{const l=liftOf(a.id); const n=feed.filter(r=>r.accountId===a.id).length;
      return `<tr><td><b>${i+1}</b></td><td><b>${a.name}</b><br><span class="tiny muted">${a.vertical} · ${scopeName(a.scope)}</span></td><td>${scoreCell(a.score)}</td><td><span class="pill blue">${n} open</span></td><td style="font-weight:800;color:var(--meta-blue)">+${l.toFixed(1)}</td></tr>`;}).join("")}</table></div>
  ${baseSection("filtered", true)}`;
}
/* ----- APPLY ----- */
function vApply(){
  const n = state.apply.applied.length;
  return `${hero("Opportunity Score Dashboard","3 · Apply — apply in one click via API, or finish in Ads Manager.")}
  ${oppTabs("apply")}
  <p class="view-sub">Needs ads_management and Full Control on the account. API applies ask you to confirm first.${n?` ${n} applied this session (demo — live campaigns untouched).`:""}</p>
  ${baseSection("all", false, applyCard)}`;
}
/* ----- MEASURE ----- */
function vMeasure(){
  const m = state.measure;
  const recs = [...new Set(M.recommendations.filter(r=>r.hasSig).map(r=>r.type))];
  const testObjs = M.recommendations.filter(r=>r.type===m.rec && r.hasSig).flatMap(r=>(r.object_ids||[]).map((id,i)=>({id, name:(r.objectNames||[])[i]||id, acct:acctName(r.accountId)})));
  const splitOK = m.splitA>=10 && m.splitB>=10 && (m.splitA+m.splitB)<=100;
  const datesOK = m.end > m.start;
  return `${hero("Opportunity Score Dashboard","4 · Measure — prove it worked. Tests spend real budget.")}
  ${oppTabs("measure")}
<div class="gate red"><b>⛔ Tests spend real budget — review before launching.</b></div>
  <div class="card small" style="margin-bottom:12px;margin-top:12px;display:flex;gap:8px;align-items:center;flex-wrap:wrap">Testing <b>${humanType(selRec().type)}</b> for <b>${acctName(selRec().accountId)}</b> <button class="btn btn-ghost btn-sm" id="mUseSel">Test this one</button></div>
  <div class="grid2" style="margin-top:12px">
    <div class="card"><h3>Test planner</h3>
      <label class="flabel" for="mRec">What to test</label>
      <select class="fin" id="mRec">${recs.map(t=>`<option value="${t}" ${m.rec===t?"selected":""}>${humanType(t)}</option>`).join("")}</select>
      <div class="grid2" style="margin-top:8px">
        <div><label class="flabel" for="mCtrl">Group A — keep as-is</label><input class="fin" id="mCtrl" value="${m.ctrl}"></div>
        <div><label class="flabel" for="mTreat">Group B — with improvement</label><input class="fin" id="mTreat" value="${m.treat}"></div></div>
      <div class="grid2" style="margin-top:8px">
        <div><label class="flabel" for="mSplitA">Group A share % (min 10)</label><input class="fin" id="mSplitA" type="number" value="${m.splitA}" min="10" max="90"></div>
        <div><label class="flabel" for="mSplitB">Group B share % (min 10)</label><input class="fin" id="mSplitB" type="number" value="${m.splitB}" min="10" max="90"></div></div>
      <p class="tiny" id="splitMsg" style="margin:6px 0 0;font-weight:700;color:${splitOK?"var(--green)":"var(--rose)"}">${splitOK?`Cells total ${m.splitA+m.splitB}% — within the 100% limit.`:`Cells total ${m.splitA+m.splitB}% — each cell needs ≥10% and the total ≤100%.`}</p>
      <div class="grid2" style="margin-top:8px">
        <div><label class="flabel" for="mObj">Objective ${apiTag("POST ad_studies + objectives")}</label><select class="fin" id="mObj">${["CONVERSIONS","OFFSITE_CONVERSIONS"].map(o=>`<option ${m.obj===o?"selected":""}>${o}</option>`).join("")}</select></div>
        <div><label class="flabel" for="mDs">Dataset</label><select class="fin" id="mDs">${M.signals.datasets.map(d=>`<option value="${d.id}" ${d.id===m.ds?"selected":""}>${d.client} · ${d.domain}</option>`).join("")}</select></div></div>
      <div class="grid2" style="margin-top:8px">
        <div><label class="flabel" for="mStart">Start (allow time for review)</label><input class="fin" id="mStart" type="date" value="${m.start}"></div>
        <div><label class="flabel" for="mEnd">End</label><input class="fin" id="mEnd" type="date" value="${m.end}"></div></div>
      ${!datesOK?`<p class="tiny" style="font-weight:700;color:var(--rose)">The end date must be after the start date.</p>`:""}
      <div style="margin-top:10px"><b>Group B membership</b>
        <p class="tiny muted" style="margin:2px 0 6px">Each cell needs at least one object — picked from the recommendation. ${apiTag("GET recommendations?fields=object_ids")}</p>
        <div id="cellObjs">${testObjs.map(o=>`<label class="obj-pick"><input type="checkbox" checked value="${o.id}"> <span>${o.name} <code>${o.id}</code> · ${o.acct}</span></label>`).join("")||'<p class="small muted">No objects on this recommendation type.</p>'}</div></div>
      <div class="card" style="margin-top:10px;background:#fff"><b>Test plan</b><p class="small" style="margin:6px 0"><span id="mSumCtrl">${m.ctrl}</span> (${m.splitA}%) vs <span id="mSumTreat">${m.treat}</span> (${m.splitB}%) — <b>${humanType(m.rec)}</b>, ${fmtDate(m.start)} – ${fmtDate(m.end)}, judged on ${m.obj.toLowerCase().replace(/_/g," ")}, ${M.signals.datasets.find(d=>d.id===m.ds).domain}.</p></div>
      <div class="approval-box"><input type="checkbox" id="mApprove" ${m.approved?"checked":""}> <label for="mApprove" class="small"><b>I've reviewed the plan and approve it.</b> Nothing launches — and Group B doesn't change — until this is ticked.</label></div>
      <div style="display:flex;gap:8px;margin-top:10px"><button class="btn btn-gradient" id="mBuild" ${splitOK&&datesOK?"":"disabled"}>Prepare test plan</button>
      <button class="btn btn-primary" id="mLaunch" ${m.approved&&m.shell&&!m.launched?"":"disabled"}>🚀 Launch test</button></div>
      <div id="shellOut" style="margin-top:10px">${m.shell?shellCard():""}</div></div>
    <div>
      ${m.launched?`
      <div class="card"><h3>Results — Group A vs Group B</h3>
        <table><tr><th scope="col">Group</th><th scope="col">Spend</th><th scope="col">Results</th><th scope="col">Cost per result</th><th scope="col">Click rate</th></tr>
        <tr><td><b>Group A</b><br><span class="tiny muted">${m.ctrl}</span></td><td>$4,820</td><td>301</td><td><b>$16.01</b></td><td>1.12%</td></tr>
        <tr style="background:#F4FBF4"><td><b>Group B</b><br><span class="tiny muted">${m.treat}</span></td><td>$4,905</td><td>362</td><td><b style="color:var(--green)">$13.55 (−15.4%)</b></td><td>1.41%</td></tr></table>
        <p class="small"><b>Group B cut cost per result by 15.4%</b> with 20% more conversions on similar spend (+1.8%).</p>
        <div class="spectrum-bar"></div>
        <h3>What moved the score</h3>
        <ul class="changelog"><li><span class="when">Sep 10</span><span>+1.0 — the fresh creative is confirmed as the cause in the score history.</span></li></ul>
        <p class="tiny muted">Scores signal opportunity — tests prove value.</p></div>`
      :`<div class="card empty"><b>No results yet</b>Prepare a test plan, approve it, and launch — results land here once the study reads back.</div>`}
    </div>
  </div>
  <details class="collapse"><summary>All opportunities</summary>${baseSection("all")}</details>`;
}
function shellCard(){
  const m = state.measure;
  const cells = (m.shell&&m.shell.cells)||[];
  return `<div class="card" style="border:2px solid var(--meta-blue)"><b>📋 Test plan — draft, not live</b><br>
    <span class="small">${humanType(m.rec)} · ${apiTag("POST BUSINESS_ID/ad_studies (SPLIT_TEST)")}</span><br>
    <span class="tiny muted">Cell CELL-A: ${m.ctrl} (${m.splitA}%) · Cell CELL-B: ${m.treat} (${m.splitB}%) — ${cells.length} object${cells.length===1?"":"s"}</span><br><span class="tiny muted">${fmtDate(m.start)} – ${fmtDate(m.end)} · judged on ${m.obj.toLowerCase().replace(/_/g," ")}</span><br>
    <span class="tiny muted">Anything new starts paused — you release it when ready. After launch, start time, splits and membership lock; only the end date can extend.</span><br>
    <span class="pill ${m.approved?"green":"yellow"}" style="margin-top:6px;display:inline-block">${m.approved?"✔ Approved — ready to launch":"◷ Awaiting review"}</span>
    ${m.launched?`<div style="margin-top:8px"><button class="btn btn-primary btn-sm" id="mTreatApply">Apply the improvement to the Group B cell</button></div>`:""}</div>`;
}

/* ----- SIGNALS HEALTH ----- */
function sigStatus(v){ return v>=8?["green","On track"]:v>=6?["yellow","Room to improve"]:["rose","Needs attention"]; }
function vSignalsHealth(){
  const ds = M.signals.datasets.find(d=>d.id===state.sig.ds) || M.signals.datasets[0];
  const [cls, lbl] = sigStatus(ds.emq);
  const fixes = ds.events.filter(e=>e.issue);
  const pts = ds.trend.map((v,i)=>({date:"W"+(i+1), score:Math.round(v*10)}));
  return `${hero("Signals Health Dashboard","Match quality, coverage and fixes — from dataset_quality + /stats.")}
  <div class="card small" style="margin-bottom:12px;display:flex;gap:10px;align-items:center;flex-wrap:wrap"><b>Pixel / dataset:</b>
    <select class="fin" id="sigDs" style="max-width:280px" aria-label="Pixel or dataset">${M.signals.datasets.map(d=>`<option value="${d.id}" ${d.id===ds.id?"selected":""}>${d.client} · ${d.domain}</option>`).join("")}</select>
    <span class="pill ${cls}">${lbl}</span><span class="tiny muted">updated ${ds.updated} ${apiTag("GET dataset_quality?dataset_id=…")}</span></div>
  <div class="kpis">
    <div class="kpi"><div class="lbl">Match quality (EMQ)</div><div class="val">${ds.emq}<span class="muted" style="font-size:15px">/10</span></div><div class="score-bar" aria-hidden="true"><div class="score-fill" style="width:${ds.emq*10}%"></div></div></div>
    <div class="kpi"><div class="lbl">Event coverage</div><div class="val">${ds.coverage}%</div><div class="delta ${ds.coverage>=M.signals.goal?"up":"warn"}">${ds.coverage>=M.signals.goal?"▲ goal met":"▼ goal "+M.signals.goal+"%"}</div></div>
    <div class="kpi"><div class="lbl">Sent from server</div><div class="val">${ds.serverShare}%</div><div class="delta muted">rest from website ${apiTag("GET PIXEL_ID/stats?aggregation=event_source")}</div></div>
    <div class="kpi"><div class="lbl">Potential upside</div><div class="val">+${ds.acr}%</div><div class="delta up">▲ if fully on CAPI</div></div>
  </div>
  <div class="grid2">
    <div class="card"><h3>Match quality — 10 weeks</h3><div class="chart">${chartSVG(pts)}</div>
      <p class="tiny muted">EMQ polls in real time; weekly stats extracts build the history (7-day retention). ${apiTag("GET PIXEL_ID/stats")}</p></div>
    <div class="card"><h3>Needs attention (${fixes.length})</h3>
      ${fixes.length?fixes.map(f=>`<div style="padding:8px 0;border-top:1px dashed var(--g150)"><b>${f.issue}</b> <span class="pill yellow">${f.name}</span><br><span class="small">${f.fix}</span><br><span class="tiny muted">${f.affected} affected</span> <button class="btn btn-primary btn-sm" data-fix="${f.name}">Fix →</button></div>`).join(""):`<p class="small muted">Nothing needs fixing on this source.</p>`}</div>
  </div>
  <div class="section-title"><h2>Events</h2><span class="tiny muted">${ds.events.length} tracked</span></div>
  <div class="card"><table><tr><th scope="col">Event</th><th scope="col">Volume</th><th scope="col">Match quality</th><th scope="col">Coverage</th><th scope="col">Freshness</th><th scope="col">Status</th><th></th></tr>
    ${ds.events.map(e=>{const [cc,ll]=sigStatus(e.emq);
      return `<tr><td><b>${e.name}</b><br><span class="tiny muted">Match keys: ${e.keys.map(k=>k[0]+" "+k[1]+"%").join(" · ")}</span></td>
      <td class="small">${e.vol||"—"}</td>
      <td><b>${e.emq}/10</b></td><td><b>${e.coverage}%</b><br><span class="tiny ${e.coverage>=M.signals.goal?"up":"warn"}">${e.coverage>=M.signals.goal?"goal met":"goal "+M.signals.goal+"%"}</span></td>
      <td><span class="pill ${e.fresh==="Real-time"?"green":"yellow"}">${e.fresh}</span></td>
      <td><span class="pill ${cc}">${e.issue?"Fix available":ll}</span></td>
      <td>${e.issue?`<button class="btn btn-primary btn-sm" data-fix="${e.name}">Fix →</button>`:""}</td></tr>`;}).join("")}</table>
    <p class="tiny muted" style="margin:10px 0 0">Pixel settings: automatic matching on ${ds.autoMatch||"—"} · checks ${ds.checks||"—"} ${apiTag("GET PIXEL_ID?fields=automatic_matching_fields,checks")}</p></div>
  ${ds.offline?`<div class="card" style="margin-top:12px"><div class="copy-row"><h3>In-store + website</h3><span class="pill ${ds.offline.composite>=8.5?"green":"yellow"}">${ds.offline.composite>=8.5?"Ready for omnichannel ads":"Combined "+ds.offline.composite+"/10"}</span></div>
    <p class="small muted">Combined score <b>${ds.offline.composite}/10</b> — matching ${ds.offline.match}, frequency ${ds.offline.freq}, freshness ${ds.offline.fresh}; email coverage ${ds.offline.email}%, phone ${ds.offline.phone}%.</p>
    <p class="small"><b>Recommendation:</b> ${ds.offline.rec}</p></div>`
  :`<div class="card empty" style="margin-top:12px"><b>In-store / offline not connected</b>Offline data returns nothing for this dataset — connect offline CAPI to unlock omnichannel (gate: 8.5). ${apiTag("GET dataset_quality?fields=offline")}</div>`}
  <div class="card small muted" style="margin-top:12px">Rule thresholds (EMQ buckets, the 75% coverage goal, freshness checks) are fixed in this demo — the build makes them configurable with scheduled evaluation and alerts.</div>`;
}
/* ----- CATALOGUE HEALTH ----- */
function vCatalogueHealth(){
  const ct = M.cathealth.catalogs.find(c=>c.id===state.cat.id) || M.cathealth.catalogs[0];
  const must = ct.diagnostics.filter(d=>d.sev==="Must fix");
  const opps = ct.diagnostics.filter(d=>d.sev!=="Must fix");
  const trend = Array.from({length:28},(_,i)=>({date:"D"+(i+1), score:Math.max(40,Math.min(99,Math.round(ct.match + Math.sin(i/3+ct.seed)*3 + i*ct.slope)))}));
  const delta = trend[27].score - trend[0].score;
  const diagCard = (d,btn)=>`<div class="card sol-card"><div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">${d.type&&d.type!=="—"?apiTag("diagnostics: "+d.type):""}<span class="pill ${d.sev==="Must fix"?"rose":"yellow"}">${d.sev}</span></div>
    <h3>${d.title}</h3><p class="small muted" style="margin:0">${d.fix}</p><div class="foot"><span class="pill gray">${d.affected}</span><button class="btn ${btn} btn-sm" data-fix="${d.title}">Fix →</button></div></div>`;
  return `${hero("Catalogue Health Dashboard","Match rate, diagnostics and product checks — across catalogues.")}
  <div class="card small" style="margin-bottom:12px;display:flex;gap:10px;align-items:center;flex-wrap:wrap"><b>Catalogue:</b>
    <select class="fin" id="catPick" style="max-width:280px" aria-label="Catalogue">${M.cathealth.catalogs.map(c=>`<option value="${c.id}" ${c.id===ct.id?"selected":""}>${c.client} · ${c.name}</option>`).join("")}</select>
    <span class="pill gray">${scopeName(ct.scope)}</span>
    <span class="pill ${must.length?"rose":"green"}">${must.length?must.length+" must fix":"Healthy"}</span></div>
  <div class="kpis">
    <div class="kpi"><div class="lbl">Products tracked</div><div class="val">${fmtInt(ct.items)}</div><div class="delta muted">${ct.name}</div></div>
    <div class="kpi"><div class="lbl">Content-ID match</div><div class="val">${ct.match}%</div><div class="delta ${delta>=0?"up":"down"}">${delta>=0?"▲":"▼"} ${Math.abs(delta)} pts in 28 days</div></div>
    <div class="kpi"><div class="lbl">Must fix</div><div class="val">${must.length}</div><div class="delta ${must.length?"down":"up"}">${must.length?"needs attention":"all clear"}</div></div>
    <div class="kpi"><div class="lbl">Last update</div><div class="val" style="font-size:22px">${ct.lastUpdate}</div><div class="delta muted">${ct.schedule}</div></div>
  </div>
  <div class="grid2">
    <div class="card"><h3>Matched content IDs — 28 days</h3><div class="chart">${chartSVG(trend)}</div>
      <p class="tiny muted">Matched vs unmatched-unique content IDs per day. ${apiTag("GET CATALOG_ID/event_stats")}</p></div>
    <div class="card"><h3>Match by event type</h3>
      <table>${ct.events.map(([ev,pct])=>`<tr><td>${ev}</td><td style="min-width:120px"><div class="meter" aria-hidden="true"><div style="width:${pct}%"></div></div></td><td style="text-align:right"><b>${pct}%</b></td></tr>`).join("")}</table>
      <p class="tiny muted" style="margin:8px 0 0">${fmtInt(ct.unmatched)} unmatched of ${fmtInt(ct.eventIds)} event content IDs — a different measure from item-level matching below.</p></div>
  </div>
  <div class="section-title"><h2>Must fix (${must.length})</h2><span class="tiny muted">grouped by type + severity ${apiTag("GET CATALOG_ID/diagnostics")}</span></div>
  <div class="catalog-grid">${must.map(d=>diagCard(d,"btn-primary")).join("") || `<div class="card">Nothing must be fixed on this list.</div>`}</div>
  <div class="section-title"><h2>Opportunities (${opps.length})</h2><span class="tiny muted">nice to have</span></div>
  <div class="catalog-grid">${opps.map(d=>diagCard(d,"btn-ghost")).join("") || `<div class="card">No open opportunities.</div>`}</div>
  <div class="grid2" style="margin-top:12px">
    <div class="card"><h3>Product details</h3>
      <table>${ct.fields.map(([f,p])=>`<tr><td>${f}</td><td style="min-width:110px"><div class="meter" aria-hidden="true"><div style="width:${p}%"></div></div></td><td style="text-align:right"><b>${p}%</b></td></tr>`).join("")}</table>
      <table style="margin-top:8px">
      <tr class="clickable" data-check="noimg" tabindex="0" role="link" aria-label="View products missing images"><td>Missing images</td><td style="text-align:right"><b>${ct.missingImages}</b></td><td>→</td></tr>
      <tr class="clickable" data-check="nodesc" tabindex="0" role="link" aria-label="View products missing descriptions"><td>Missing descriptions</td><td style="text-align:right"><b>${ct.missingDesc}</b></td><td>→</td></tr>
      <tr class="clickable" data-check="unmatched" tabindex="0" role="link" aria-label="View products failing event matching"><td>Failing event matching</td><td style="text-align:right"><b>${fmtInt(ct.unmatched)}</b></td><td>→</td></tr>
      <tr><td>With video</td><td style="text-align:right"><b>${ct.video}%</b></td><td><button class="btn btn-ghost btn-sm" data-r="#/catalogue/optimiser">Verify →</button></td></tr>
      <tr><td>Out of stock</td><td style="text-align:right"><b>${fmtInt(ct.outOfStock)}</b></td><td></td></tr></table></div>
    <div>
    <div class="card"><h3>Latest update</h3>
      <table><tr><td>Added</td><td style="text-align:right"><b>${ct.added}</b></td></tr>
      <tr><td>Updated</td><td style="text-align:right"><b>${ct.updated}</b></td></tr>
      <tr><td>Failed</td><td style="text-align:right"><b style="color:${ct.failed?"var(--rose)":"var(--green)"}">${ct.failed}</b></td></tr></table>
      <p class="tiny muted">${ct.schedule}. Uploads are asynchronous — poll, don't assume. ${ct.failed?`See the sampled error report in <button class="btn btn-ghost btn-sm" data-r="#/catalogue/optimiser">Feed uploads</button>`:""}</p></div>
    <div class="card" style="margin-top:12px"><div class="copy-row"><h3>Alert rules</h3><span class="tiny muted">scheduled evaluation</span></div>
      ${M.cathealth.rules.map((r,i)=>`<div style="display:flex;gap:8px;align-items:center;padding:8px 0;border-top:1px dashed var(--g150)"><span class="small" style="flex:1">${r.t}<br><span class="tiny muted">${r.sched}</span></span><button class="btn ${r.on?"btn-primary":"btn-ghost"} btn-sm" data-catrule="${i}" aria-pressed="${r.on?"true":"false"}">${r.on?"On":"Off"}</button></div>`).join("")}</div>
    </div>
  </div>`;
}
function vCatalogueItems(){
  const ct = M.cathealth.catalogs.find(c=>c.id===state.cat.id) || M.cathealth.catalogs[0];
  const items = M.catitems[ct.id] || [];
  const conf = {
    noimg: { title: "Missing images", total: ct.missingImages, match: i=>!i.img, detail: ()=>"No image" },
    nodesc: { title: "Missing descriptions", total: ct.missingDesc, match: i=>!i.desc, detail: ()=>"No description" },
    unmatched: { title: "Failing event matching", total: ct.unmatched, match: i=>!i.m, detail: i=>"Not matched on "+(i.ev||"website sales") }
  }[state.cat.check] || { title: "Missing images", total: ct.missingImages, match: i=>!i.img, detail: ()=>"No image" };
  const list = items.filter(conf.match);
  const avail = a=>a==="In stock"?'<span class="pill green">In stock</span>':a==="Out of stock"?'<span class="pill rose">Out of stock</span>':a==="Discontinued"?'<span class="pill gray">Discontinued</span>':'<span class="pill yellow">Available for order</span>';
  return `${hero("Catalogue Health Dashboard","Item-level detail — prices in USD.")}
  <div class="card small" style="margin-bottom:12px;display:flex;gap:8px;align-items:center;flex-wrap:wrap">
    <button class="btn btn-ghost btn-sm" data-r="#/catalogue/health">← ${ct.client} · ${ct.name}</button>
    <b>${conf.title}</b><span class="pill blue">${list.length} shown of ${fmtInt(conf.total)}</span></div>
  <div class="card"><table><tr><th scope="col">Product</th><th scope="col">Price (USD)</th><th scope="col">Availability</th><th scope="col">Issue</th><th scope="col">API error</th><th></th></tr>
    ${list.map(i=>`<tr><td><b>${i.n}</b></td><td>$${i.p}</td><td>${avail(i.a)}</td><td>${conf.detail(i)}</td>
    <td>${i.err?apiTag("products: "+i.err):'<span class="tiny muted">—</span>'}</td>
    <td><button class="btn btn-primary btn-sm" data-fix="${i.n}">Fix →</button></td></tr>`).join("") || `<tr><td colspan="6" class="muted">Nothing here.</td></tr>`}</table></div>`;
}
/* ----- SHARED TOOL PICKER ----- */
function toolClientPicker(){
  return `<div class="card small" style="margin-bottom:12px;display:flex;gap:10px;align-items:center;flex-wrap:wrap"><label for="toolClient"><b>Client:</b></label>
    <select class="fin" id="toolClient" style="max-width:260px"><option value="all">All clients</option>${M.accounts.map(a=>`<option value="${a.name}" ${state.tool.client===a.name?"selected":""}>${a.name}</option>`).join("")}</select></div>`;
}
function inToolClient(name){ return state.tool.client==="all" || name===state.tool.client; }
/* ----- BATCH A ----- */
function vQA(){
  const rows = M.tools.qa.filter(q=>inToolClient(q.client));
  const objs = rows.flatMap(q=>(q.rows||[]).map(r=>({...r, client:q.client})));
  return `${hero("Quality Assurance","Naming, budgets, delivery and policy — checked before anything launches.")}
  ${toolClientPicker()}
  ${rows.length?`
  <div class="card" style="margin-bottom:14px"><h3>Campaign checks</h3>
    <table><tr><th scope="col">Client</th><th scope="col">Check</th><th scope="col">Status</th></tr>
    ${rows.map(q=>q.checks.map(c=>`<tr><td><b>${q.client}</b></td><td>${c.t}</td><td><span class="pill ${c.s==="pass"?"green":"yellow"}">${c.s==="pass"?"Pass":"Review"}</span></td></tr>`).join("")).join("")}</table></div>
  <div class="card" style="margin-bottom:14px"><div class="copy-row"><h3>Objects under review</h3><span class="tiny muted">spend from Insights vs budget ${apiTag("GET CAMPAIGN_ID?fields=effective_status,objective")}</span></div>
    <table><tr><th scope="col">Object</th><th scope="col">Objective</th><th scope="col">Delivery status</th><th scope="col">Budget</th><th scope="col">Spend</th><th scope="col">Pace</th></tr>
    ${objs.map(o=>{const over=parseInt(o.pace)||0;
      return `<tr><td><b>${o.obj}</b><br><span class="tiny muted">${o.kind} · ${o.id} · ${o.client}</span></td><td class="small">${o.objective}</td>
      <td><span class="pill ${o.status==="ACTIVE"?"green":o.status==="DISAPPROVED"?"rose":"yellow"}">${o.status}</span></td>
      <td class="small">${o.budget}</td><td class="small">${o.spend}</td>
      <td style="font-weight:800;color:${over>100?"var(--rose)":"var(--g1000)"}">${o.pace}</td></tr>`;}).join("")}</table></div>`
  :emptyBox("No QA rows for this client","Checks appear once the account is linked.")}
  <div class="card"><div class="copy-row"><h3>Automatic rules</h3><span class="tiny muted">schedule vs event-driven ${apiTag("GET adrules_library")}</span></div>
    ${M.tools.qaRules.map((r,i)=>`<div style="display:flex;gap:8px;align-items:center;padding:8px 0;border-top:1px dashed var(--g150)"><span class="small" style="flex:1">${r.t}<br><span class="tiny muted">${r.sched} ${apiTag("evaluation_type: "+(r.kind.startsWith("TRIGGER")?"TRIGGER":"SCHEDULE"))} ·${r.kind.startsWith("TRIGGER")?" — API-only, invisible in Ads Manager":""}</span></span><button class="btn ${r.on?"btn-primary":"btn-ghost"} btn-sm" data-rule="${i}" aria-pressed="${r.on?"true":"false"}">${r.on?"On":"Off"}</button></div>`).join("")}</div>`;
}
function vValueRules(){
  const sets = M.tools.valueSets.filter(s=>inToolClient(s.client));
  return `${hero("Value Rules Engine","Bid adjustments that steer spend toward valuable customers — deployed per ad account.")}
  ${toolClientPicker()}
  ${sets.length?sets.map(s=>{const elig = ["LOWEST_COST_WITHOUT_CAP","COST_CAP"].includes(s.strategy);
    return `<div class="card" style="margin-bottom:12px"><div class="copy-row"><h3>${s.name} — ${s.client}</h3><span class="tiny muted">act_${s.accountId} · ${scopeName(s.scope)} ${apiTag("GET AD_ACCOUNT/value_rule_set")}</span></div>
    <p class="tiny muted" style="margin:2px 0 8px">Sets on this account: <b>${s.setsUsed}/${s.setsLimit}</b> · Rules: <b>${s.rules.length}/10</b> · Attached ad sets: <b>${s.attached}</b> · Bid strategy ${s.strategy} ${apiTag("eligible: LOWEST_COST_WITHOUT_CAP / COST_CAP")} ${elig?'<span class="pill green">eligible</span>':'<span class="pill rose">not eligible</span>'}</p>
    <table><tr><th scope="col">#</th><th scope="col">Rule (criteria)</th><th scope="col">Criteria</th><th scope="col">Adjustment</th><th scope="col"></th></tr>
    ${s.rules.map((r,ri)=>{const okRange = r.sign==="INCREASE" ? (r.value>=1&&r.value<=1000) : (r.value>=1&&r.value<=90);
      return `<tr><td><b>${ri+1}</b></td>
      <td>${r.criteria.map(k=>`${k.t} ${k.op} ${k.v}`).join(" · ")}</td>
      <td><b>${r.criteria.length}/4</b></td>
      <td style="font-weight:800;color:${r.sign==="INCREASE"?"var(--green)":"var(--rose)"}">${r.sign==="INCREASE"?"▲ INCREASE":"▼ DECREASE"} ${r.value}%${okRange?"":' <span class="pill rose">out of range</span>'}</td>
      <td style="white-space:nowrap"><button class="btn btn-ghost btn-sm" data-vrm="${s.setId}:${ri}:-1" ${ri===0?"disabled":""} aria-label="Move rule up">↑</button> <button class="btn btn-ghost btn-sm" data-vrm="${s.setId}:${ri}:1" ${ri===s.rules.length-1?"disabled":""} aria-label="Move rule down">↓</button></td></tr>`;}).join("")}</table>
    <div style="display:flex;gap:8px;margin-top:10px;align-items:center;flex-wrap:wrap">
    ${s.readonly?`<span class="pill yellow">API-only — ${s.readonlyWhy}</span>`:""}
    <button class="btn btn-ghost btn-sm" data-dup="${s.setId}">Duplicate →</button>
    <button class="btn btn-ghost btn-sm" disabled title="Edit rules in place (demo — not wired)">Edit</button>
    <button class="btn btn-ghost btn-sm" disabled title="Attach to an ad set — requires LOWEST_COST_WITHOUT_CAP or COST_CAP (demo — not wired)">Attach to ad set</button></div>
    ${state.tool.dup===s.setId?`<div class="card" style="background:var(--g025);margin-top:10px"><b>Duplicate this set</b>
      <p class="tiny muted" style="margin:4px 0 8px">Reads the set, then creates it on the destination — there is no dedicated duplicate endpoint. ${apiTag("GET value_rule_set → POST AD_ACCOUNT/value_rule_set")}</p>
      <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:end">
      <div><label class="flabel" for="dupAcct">Destination account</label><select class="fin" id="dupAcct" style="min-width:240px">${M.accounts.map(a=>`<option value="${a.id}">act_${a.id} · ${a.name} (${a.scope})</option>`).join("")}</select></div>
      <div><label class="flabel" for="dupName">New set name</label><input class="fin" id="dupName" value="${s.name} (copy)" style="min-width:200px"></div>
      <button class="btn btn-primary btn-sm" data-dupgo="${s.setId}">Create copy</button>
      <button class="btn btn-ghost btn-sm" data-dupcancel>Cancel</button></div></div>`:""}
    </div>`;}).join(""):emptyBox("No rule sets for this client","Deploy one per ad account — up to 6 sets each.")}
  <div class="card small muted">First matching rule wins — order matters (use ↑ ↓). Everyone outside the rules gets the standard bid. Value rules can lift CPMs while growing business value.</div>`;
}
function vSignalsOpp(){
  return `${hero("Signals Opportunity Dashboard","Where connecting to the Conversions API (CAPI) would pay off.")}
  <div class="card"><h3>Pixels worth connecting to CAPI</h3>
    <p class="tiny muted" style="margin:2px 0 10px">Spend attributed per ad set from Insights. Sorted by untracked spend. ${apiTag("GET insights?level=adset → promoted_object.pixel_id")}</p>
    <table><tr><th scope="col">Pixel</th><th scope="col">Spend without server events</th><th scope="col">Web-only volume</th><th scope="col">Server coverage</th><th scope="col">CAPI signals</th><th scope="col">Est. upside</th><th></th></tr>
    ${M.tools.sigOpp.map(r=>`<tr><td><b>${r.source}</b></td><td><b>$${fmtInt(r.spend)}</b></td>
    <td class="small">${r.webOnly}<br><span class="tiny muted">${apiTag("GET PIXEL_ID/stats?event_source=WEB_ONLY")}</span></td>
    <td><b>${r.coverage}%</b><br><span class="tiny ${r.coverage>=75?"up":"warn"}">${r.coverage>=75?"goal met":"goal 75%"}</span></td>
    <td class="small">Server fired: <b>${r.serverFired}</b><br><span class="tiny muted">1P event: ${r.has1p?"yes":"no"}${r.unavailable?" · unavailable":""}</span></td>
    <td style="font-weight:800;color:var(--green)">▲ +${r.upside}%</td>
    <td><button class="btn btn-primary btn-sm" data-r="#/signals/gateway">Connect →</button></td></tr>`).join("")}</table></div>
  <div class="card small muted" style="margin-top:12px">Ranked by untracked spend. Coverage is the 7-day share of website events also sent from the server, refreshed weekly. Upside is the same figure shown in Signals Health. ${apiTag("GET PIXEL_ID/stats")} ${apiTag("dataset_quality: event_potential_aly_acr_increase")}</div>`;
}
function vGateway(){
  const g = M.tools.gateway;
  return `${hero("Conversions API Gateway","Scaled control over the Gateway instance — tenants, users and pixels.")}
  <p class="view-sub">Control Plane API (GraphQL, not REST) · ${g.path} integration ${apiTag("POST hub/graphql + capig/graphql")}</p>
  <div class="grid2">
    <div class="card"><div class="copy-row"><h3>Instance</h3><span class="pill green">● ${g.status}</span></div>
      <table><tr><td>Token expires in</td><td style="text-align:right"><b>${g.tokenExp}</b> <button class="btn btn-ghost btn-sm" id="gwRefresh">Refresh</button></td></tr>
      <tr><td>Tenants</td><td style="text-align:right"><b>${g.tenants.length}</b></td></tr>
      <tr><td>Active pixels</td><td style="text-align:right"><b>${g.tenants.reduce((x,t)=>x+t.pixels,0)}</b></td></tr></table>
      <p class="tiny muted">Tokens expire every 10 hours — refresh before batch operations. ${apiTag("POST GATEWAY/clients/token")}</p></div>
    <div class="card"><div class="copy-row"><h3>Users</h3><span class="tiny muted">${apiTag("userMutations.addUserWithRole")}</span></div>
      <table><tr><th scope="col">Email</th><th scope="col">Role</th><th scope="col">Status</th></tr>
      ${g.users.map(u=>`<tr><td class="small">${u.email}</td><td class="small">${u.role}</td><td><span class="pill ${u.status==="Active"?"green":"yellow"}">${u.status}</span></td></tr>`).join("")}</table>
      <div style="display:flex;gap:8px;margin-top:10px;flex-wrap:wrap"><input class="fin" id="gwEmail" placeholder="teammate@example.com" aria-label="Invite email" style="flex:2;min-width:180px">
      <select class="fin" id="gwRole" style="flex:1;min-width:120px" aria-label="Invite role"><option>Viewer</option><option>Editor</option><option>Admin</option></select>
      <button class="btn btn-gradient btn-sm" id="gwInvite">Invite</button></div></div>
  </div>
  <div class="card" style="margin-top:12px"><h3>Tenants</h3>
    <table><tr><th scope="col">Tenant</th><th scope="col">Pixels</th><th scope="col">Events received</th><th scope="col">Last received</th><th scope="col">Last published</th><th scope="col">API error</th><th scope="col">Receiving</th><th scope="col">Publishing</th><th></th></tr>
    ${g.tenants.map((t,i)=>`<tr><td><b>${t.name}</b></td><td><b>${t.pixels}</b></td><td>${fmtInt(t.events)}</td><td class="small">${t.lastRecv}</td><td class="small">${t.lastPub}</td>
    <td>${t.err==="—"?'<span class="tiny muted">—</span>':`<span class="pill rose">${t.err}</span>`}</td>
    <td><button class="btn ${t.recv?"btn-primary":"btn-ghost"} btn-sm" data-recv="${i}" aria-pressed="${t.recv?"true":"false"}">${t.recv?"On":"Off"}</button></td>
    <td><button class="btn ${t.pub?"btn-primary":"btn-ghost"} btn-sm" data-pub="${i}" aria-pressed="${t.pub?"true":"false"}">${t.pub?"On":"Off"}</button></td>
    <td><button class="btn btn-ghost btn-sm" data-gwpixel="${t.tenantId}">Connect pixel</button></td></tr>`).join("")}</table>
    <p class="tiny muted" style="margin:10px 0 0">Receiving and publishing toggle independently. ${apiTag("signalMutations.updateSignalConfigEventsStatus")} ${apiTag("signalMutations.updateSignalConfigCapiPublish")}</p></div>
  ${state.tool.gwPixel?`<div class="card" style="margin-top:12px"><b>Connect a pixel</b>
    <p class="tiny muted" style="margin:4px 0 8px">Needs the business ID, pixel ID, access token and external ID. ${apiTag("signalMutations.setupPixelSignalConfig")}</p>
    <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:end">
    <div><label class="flabel" for="gwBiz">Business ID</label><input class="fin" id="gwBiz" value="1234567890" style="min-width:150px"></div>
    <div><label class="flabel" for="gwPix">Pixel ID</label><input class="fin" id="gwPix" placeholder="17841…" style="min-width:150px"></div>
    <div><label class="flabel" for="gwExt">External ID</label><input class="fin" id="gwExt" placeholder="client-ref" style="min-width:150px"></div>
    <button class="btn btn-primary btn-sm" data-gwpixelgo="${state.tool.gwPixel}">Queue setup</button>
    <button class="btn btn-ghost btn-sm" data-gwpixelcancel>Cancel</button></div></div>`:""}`;
}
function vLeads(){
  const rows = M.tools.leads.filter(l=>inToolClient(l.client));
  const tick = (v,lbl)=>v?`<span class="pill green" aria-label="${lbl}: pass">✓ Pass</span>`:`<span class="pill rose" aria-label="${lbl}: fail">✗ Fail</span>`;
  const wh = w=>w==="healthy"?'<span class="pill green">Healthy</span>':w==="failing"?'<span class="pill rose">Failing</span>':'<span class="pill gray">Missing</span>';
  return `${hero("Leads Set-up & Checker","End-to-end scorecard — permissions, webhooks, test leads and retrieval.")}
  ${toolClientPicker()}
  ${rows.length?`<div class="card"><h3>Lead flow checks</h3>
    <table><tr><th scope="col">Client</th><th scope="col">Permission</th><th scope="col">Webhook subscription</th><th scope="col">Page installed</th><th scope="col">Webhook health</th><th scope="col">Test lead</th><th scope="col">Leads · 7 days</th><th scope="col">Last lead</th><th></th></tr>
    ${rows.map(l=>`<tr><td><b>${l.client}</b></td>
    <td>${tick(l.perm,"leads_retrieval permission")}<br><span class="tiny muted">${apiTag("GET APP_ID/permissions")}</span></td>
    <td>${tick(l.subApp,"app subscription")}<br><span class="tiny muted">${apiTag("GET APP_ID/subscriptions (page.leadgen)")}</span></td>
    <td>${tick(l.subPage,"page install")}<br><span class="tiny muted">${apiTag("GET PAGE_ID/subscribed_apps")}</span></td>
    <td>${wh(l.wh)}${l.werr!=="—"?`<br><span class="tiny muted">${apiTag("webhook error_code: "+l.werr)}</span>`:""}</td>
    <td>${tick(l.test,"test lead")}</td>
    <td><b>${l.n7d}</b><br><span class="tiny muted">${apiTag("GET FORM_ID/leads")}</span></td><td class="small">${l.last}<br><span class="tiny muted">${l.quota}</span></td>
    <td><button class="btn btn-ghost btn-sm" data-testlead="${l.client}">Send test lead</button></td></tr>`).join("")}</table>
    <p class="tiny muted" style="margin:10px 0 0">Read leads at ad or form level (form-level returns more) — never the ad set. Bulk reads are quota-limited per Page per day, so scoring is paced. Log failures with codes + trace IDs. ${apiTag("GET AD_ID/leads")} ${apiTag("GET FORM_ID/leads")} ${apiTag("error: code + fbtrace_id")}</p></div>`
  :emptyBox("No lead forms for this client","Nothing under leadgen_forms on the client's Pages.")}
  <div class="card small muted" style="margin-top:12px">A test lead travels form → webhook → your system. One live test lead per form — delete it before re-sending. ${apiTag("POST FORM_ID/test_leads")} ${apiTag("webhook: leadgen")} ${apiTag("GET LEAD_ID")}</div>`;
}
/* ----- BATCH B ----- */
function vCatOpt(){
  const catName = id=>{const x=M.cathealth.catalogs.find(c=>c.id===id);return x?`${x.client} · ${x.name}`:id;};
  return `${hero("Catalogue Batch & Feed Optimiser","Large item uploads via the batch API, feed monitoring, and video attach.")}
  <div class="card"><div class="copy-row"><h3>Batch jobs ${apiTag("POST CATALOG_ID/items_batch")}</h3><button class="btn btn-gradient btn-sm" data-batchnew>+ New batch job</button></div>
    <p class="tiny muted" style="margin:2px 0 10px">≤5,000 records and ≤28 MB per request — bigger jobs split into chunks. Jobs are asynchronous — poll for completion, don't assume. ${apiTag("GET check_batch_request_status")}</p>
    ${state.tool.batchNew?`<div class="card" style="background:var(--g025);margin-bottom:10px"><b>Queue a batch job</b>
      <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:end;margin-top:8px">
      <div><label class="flabel" for="bjCat">Catalogue</label><select class="fin" id="bjCat" style="min-width:220px">${M.cathealth.catalogs.map(x=>`<option value="${x.id}">${x.client} · ${x.name}</option>`).join("")}</select></div>
      <div><label class="flabel" for="bjMethod">Method</label><select class="fin" id="bjMethod"><option>UPDATE</option><option>CREATE</option><option>DELETE</option></select></div>
      <div><label class="flabel" for="bjName">Job name</label><input class="fin" id="bjName" value="Price refresh" style="min-width:160px"></div>
      <div><label class="flabel" for="bjN">Records</label><input class="fin" id="bjN" type="number" value="2400" min="1" style="max-width:120px"></div>
      <button class="btn btn-primary btn-sm" data-batchgo>Queue job</button>
      <button class="btn btn-ghost btn-sm" data-batchcancel>Cancel</button></div>
      <p class="tiny muted" id="bjChunks" style="margin:8px 0 0"></p></div>`:""}
    <table><tr><th scope="col">Job</th><th scope="col">Catalogue</th><th scope="col">Method</th><th scope="col">Records</th><th scope="col">Updated</th><th scope="col">Failed</th><th scope="col">Status</th><th scope="col">Handle</th></tr>
    ${M.tools.batchJobs.map(j=>`<tr><td><b>${j.name}</b></td><td class="small">${catName(j.catalog)}</td><td><span class="pill ${j.method==="DELETE"?"rose":j.method==="CREATE"?"blue":"gray"}">${j.method}</span></td>
    <td>${fmtInt(j.items)}<br><span class="tiny muted">${j.chunks}</span></td>
    <td>${j.ok?fmtInt(j.ok):j.status==="Polling"?`<div class="meter" style="min-width:90px"><div style="width:${j.progress||10}%"></div></div><span class="tiny muted">polling…</span>`:"—"}</td>
    <td><b style="color:${j.fail?"var(--rose)":"var(--green)"}">${j.fail||(j.status==="Polling"?"…":"—")}</b>${j.fail?`<br><span class="tiny muted">${apiTag("validation_status.errors[]")}</span>`:""}</td>
    <td><span class="pill ${j.status==="Done"?"green":"blue"}">${j.status}</span></td>
    <td class="small">${apiTag("handle")}</td></tr>`).join("")}</table>
    <p class="tiny muted" style="margin:10px 0 0">Too many uploads at once and jobs queue + back off automatically. ${apiTag("error 80014: back off")}</p></div>
  <div class="section-title"><h2>Feed uploads</h2><span class="tiny muted">Replace deletes missing items; Update never does — best for price + availability ${apiTag("GET CATALOG_ID/product_feeds")}</span></div>
  <div class="grid2">${M.tools.feeds.map(f=>`<div class="card sol-card"><span class="tiny muted" style="text-transform:uppercase;letter-spacing:.5px;font-weight:700">${catName(f.catalog)}</span>
    <h3>${f.name}</h3><p class="small muted" style="margin:0">Replace: <b>${f.replace}</b> · Update: <b>${f.update}</b></p>
    <p class="small" style="margin:0">Last upload ${f.at}: +${f.added} added, ${f.updated} updated, <b style="color:${f.failed?"var(--rose)":"var(--green)"}">${f.failed} failed</b>.</p>
    ${f.errors.length?`<table style="margin-top:6px"><tr><th scope="col">Sample</th><th scope="col">Error</th></tr>${f.errors.map(e=>`<tr><td class="small">${e[0]}</td><td class="small">${e[1]}</td></tr>`).join("")}</table>`:""}
    <div class="foot"><span class="tiny muted">${apiTag("GET FEED_ID/uploads + error_report")}</span></div></div>`).join("")}</div>
  <div class="card" style="margin-top:12px"><h3>Attach video to products</h3>
    <p class="small muted">Clips must be attached per SKU as direct-download URLs (multi-video supported), then verified — they are not picked up automatically. ${apiTag("POST items_batch (video[]) → video_fetch_status")}</p>
    <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:end;margin-top:8px">
    <div><label class="flabel" for="cpvSku">SKU</label><input class="fin" id="cpvSku" value="GLOW-SERUM-30" style="min-width:160px"></div>
    <div style="flex:2;min-width:220px"><label class="flabel" for="cpvUrl">Direct video URL</label><input class="fin" id="cpvUrl" placeholder="https://cdn.example.com/clip.mp4"></div>
    <div><label class="flabel" for="cpvTag">Tag</label><select class="fin" id="cpvTag"><option>demo</option><option>unboxing</option><option>howto</option></select></div>
    <button class="btn btn-primary btn-sm" data-cpvgo>Attach + verify</button></div>
    <div id="cpvOut" style="margin-top:8px"></div></div>`;
}
function vCreators(){
  const T = M.tools, st = state.tool;
  const brandOf = {"@glow-by-mara":"Petalwick Beauty","@trail-with-tom":"Northwind Outdoors","@city-eats-june":"Harbor & Finch Hotels","@fit-with-ana":"Ember Athletics","@harbor-stays":"Harbor & Finch Hotels","@saas-talks":"Cobalt Works"};
  const inBrand = n => st.client==="all" || brandOf[n]===st.client;
  const creators = T.creators.filter(x=>inBrand(x.name));
  const posts = T.posts.filter(p=>inBrand(p.creator));
  const ready = posts.filter(p=>p.ready&&!p.live), blocked = posts.filter(p=>!p.ready), live = posts.filter(p=>p.live);
  const tabs = [["discover",`Discover · ${creators.length}`],["create",`Create · ${T.pipeline.length} queued`],["permission",`Permission · ${posts.filter(p=>p.perm!=="granted").length} open`],["content",`Content · ${ready.length} ready / ${blocked.length} blocked`],["ads",`Ads · ${live.length} live${st.paused.length?` · ${st.paused.length} paused`:""}`]];
  const eligPill = e=>e==="AD_READY"?'<span class="pill green">AD_READY</span>':`<span class="pill yellow">${e}</span>`;
  const permPill = p=>p==="granted"?'<span class="pill green">permission granted</span>':p==="pending"?'<span class="pill yellow">permission pending</span>':'<span class="pill gray">no permission</span>';
  let body = "";
  if(st.creatorTab==="discover"){
    const q = (st.cq||"").toLowerCase();
    const list = creators.filter(x=>(st.ctry==="all"||x.country===st.ctry)&&(st.bucket==="all"||x.bucket===st.bucket)&&(st.cplat==="all"||x.platform===(st.cplat==="IG"?"Instagram":"Facebook"))&&(!q||x.name.toLowerCase().includes(q)||x.interests.join(" ").toLowerCase().includes(q)));
    body = `<div class="filterbar">
      <div><label class="flabel" for="cCtry">Country</label><select class="fin" id="cCtry">${["all","United Kingdom"].map(v=>`<option value="${v}" ${st.ctry===v?"selected":""}>${v==="all"?"All":v}</option>`).join("")}</select></div>
      <div><label class="flabel" for="cBucket">Followers</label><select class="fin" id="cBucket">${["all","50K–100K","100K–500K"].map(v=>`<option value="${v}" ${st.bucket===v?"selected":""}>${v==="all"?"All":v}</option>`).join("")}</select></div>
      <div><label class="flabel" for="cPlat">Surface</label><select class="fin" id="cPlat">${[["all","IG + FB"],["IG","Instagram"],["FB","Facebook"]].map(([v,l])=>`<option value="${v}" ${st.cplat===v?"selected":""}>${l}</option>`).join("")}</select></div>
      <div style="flex:2"><label class="flabel" for="cQ">Search creators / interests</label><input class="fin" id="cQ" placeholder="e.g. beauty, trail…" value="${st.cq}"></div></div>
    ${list.length?`<div class="catalog-grid">${list.map(x=>`<div class="card sol-card"><span class="tiny muted" style="text-transform:uppercase;letter-spacing:.5px;font-weight:700">${x.platform} · ${x.followers} followers</span>
      <h3>${x.name}</h3><p class="small muted" style="margin:0">Engagement ${x.eng} · reach ${x.reach}</p>
      <p class="small" style="margin:0">${x.audience} · ${x.interests.join(" · ")}</p>
      <div class="foot"><span class="pill ${x.onboarded.startsWith("Advanced")?"green":"yellow"}">${x.onboarded}</span><span class="tiny muted">${x.deals}</span>
      <button class="btn ${x.shortlisted?"btn-ghost":"btn-primary"} btn-sm" data-short="${x.name}">${x.shortlisted?"Shortlisted ✓":"Shortlist"}</button></div></div>`).join("")}</div>`
    :emptyBox("No creators match","Widen the filters — Instagram is recommendation-led, Facebook is filter-led.")}`;
  } else if(st.creatorTab==="create"){
    body = `<div class="grid2"><div class="card"><h3>Composer</h3>
      <label class="flabel" for="ocMedia">Media URL</label><input class="fin" id="ocMedia" placeholder="https://cdn.example.com/cut.mp4">
      <label class="flabel" for="ocCap">Caption</label><input class="fin" id="ocCap" placeholder="Suite tour cutdown">
      <div class="grid2" style="margin-top:8px"><div><label class="flabel" for="ocType">Media type</label><select class="fin" id="ocType"><option>Reel</option><option>Post</option><option>Story</option></select></div>
      <div><label class="flabel" for="ocSponsor">Sponsor (max 2)</label><select class="fin" id="ocSponsor">${M.accounts.map(a=>`<option>${a.name}</option>`).join("")}</select></div></div>
      <p class="tiny muted" style="margin:8px 0">Paid-partnership label: <b>pending</b> until publish — then the sponsor tag resolves.</p>
      <button class="btn btn-gradient btn-sm" data-ocpub>Publish via pipeline</button></div>
    <div><div class="card"><div class="copy-row"><h3>Pipeline queue</h3><span class="tiny muted">${st.client==="all"?"all brands":st.client}</span></div>
      ${T.pipeline.map(p=>`<div class="obj-pick"><span style="flex:1"><b>${p.cap}</b><br><span class="tiny muted">${p.status}</span></span></div>`).join("")}
      <p class="tiny muted" style="margin:10px 0 4px">Rate limit: ${T.rateLimit.used}/${T.rateLimit.cap} posts in 24h.</p>
      <div class="meter" aria-hidden="true"><div style="width:${T.rateLimit.used/T.rateLimit.cap*100}%"></div></div></div>
    <div class="card small muted" style="margin-top:12px">This tab is optional — creators posting natively land straight in Content with the pipeline tag unset.</div></div></div>`;
  } else if(st.creatorTab==="permission"){
    body = `<div class="card" style="margin-bottom:12px"><div class="copy-row"><h3>Permission roster</h3><span class="tiny muted">the gate — nothing boosts without this</span></div>
      <div class="approval-box" style="margin:0 0 10px"><input type="checkbox" id="permGate" ${st.permGate?"checked":""}> <label for="permGate" class="small"><b>I approve outbound permission requests.</b> Request buttons stay disabled until this is ticked.</label></div>
      <table><tr><th scope="col">Creator</th><th scope="col">Route</th><th scope="col">Status</th><th scope="col"></th></tr>
      ${creators.map(x=>{const route = x.stage==="Permission granted"||x.stage==="Live as ad"?"Account-level":x.stage==="Permission requested"?"Post-level":"—";
        return `<tr><td><b>${x.name}</b><br><span class="tiny muted">${x.platform}</span></td>
        <td>${route==="—"?'<span class="tiny muted">—</span>':`<span class="pill blue">${route}</span>`}</td>
        <td><span class="pill ${x.stage==="Permission granted"||x.stage==="Live as ad"?"green":x.stage==="Permission requested"?"yellow":"gray"}">${x.stage}</span></td>
        <td style="white-space:nowrap">${x.stage==="Shortlisted"?`<button class="btn btn-primary btn-sm" data-perm="${x.name}" ${st.permGate?"":"disabled"}>Request permission</button>`:x.stage==="Permission requested"?'<span class="tiny muted">awaiting creator (creator login)</span>':`<button class="btn btn-ghost btn-sm" data-revoke="${x.name}">Revoke</button>`}</td></tr>`;}).join("")}</table>
      <p class="tiny muted" style="margin:10px 0 0">Account-level is standing (brand-initiated); post-level is per-post (creator-initiated or creator token). Post grants and ad-code mints need a creator login.</p></div>
    <div class="grid2"><div class="card"><h3>Ad-code inbox</h3>
      ${T.adCodes.map(a=>`<div class="obj-pick"><span style="flex:1">${a.creator}<br><span class="tiny muted">${a.status}</span></span><button class="btn btn-ghost btn-sm" data-codecopy="${a.code}">Copy</button></div>`).join("")}
      <p class="tiny muted">Creator-minted codes reach archived posts and hidden-collab reach.</p></div>
    <div class="card"><h3>Approved creators (${T.approvedCreators.length})</h3>
      ${T.approvedCreators.map(a=>`<div class="obj-pick"><span style="flex:1"><b>${a}</b></span><button class="btn btn-ghost btn-sm" data-unapprove="${a}">Remove</button></div>`).join("")}
      <p class="tiny muted">Verify ≤100 per request; adds are all-or-nothing. The label resolves at publish time against this list.</p></div></div>`;
  } else if(st.creatorTab==="content"){
    const f = st.contentFilter;
    const list = posts.filter(p=>f==="all"||(f==="rec"&&p.rec)||(f==="ready"&&p.ready&&!p.live)||(f==="blocked"&&!p.ready));
    const pill = (v,l)=>`<button class="btn ${f===v?"btn-primary":"btn-ghost"} btn-sm" data-cfilter="${v}">${l}</button>`;
    body = `<div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px">${pill("all","All")}${pill("rec","Recommended")}${pill("ready","AD_READY")}${pill("blocked","Needs attention")}</div>
    <p class="tiny muted" style="margin:-4px 0 10px">Recommended picks rank first; each card shows eligibility and permission state. Pipeline = agency-published with the label; native = creator-posted. ${apiTag("GET advertisable_content?sort_by=RECOMMENDED")} ${apiTag("fields: is_recommended, ad_eligibility, permission_status")}</p>
    ${list.length?`<div class="catalog-grid">${list.map(p=>`<div class="card sol-card"><span class="tiny muted" style="text-transform:uppercase;letter-spacing:.5px;font-weight:700">${p.creator} · ${p.plat} ${p.type} · ${p.media}</span>
      <h3>${p.cap}</h3><p class="small muted" style="margin:0">${[p.views!=="—"&&p.views?p.views+" views":null,p.likes?p.likes+" likes":null,p.reach!=="—"&&p.reach?p.reach+" reach":null].filter(Boolean).join(" · ")||"no organic metrics yet"}</p>
      <div style="display:flex;gap:6px;flex-wrap:wrap">${eligPill(p.elig)}${permPill(p.perm)}${p.rec?'<span class="pill purple">Recommended</span>':""}<span class="tiny muted">${apiTag("ad_usage: "+p.usage)}</span></div>
      ${!p.ready&&p.blocker?`<p class="small" style="margin:0"><b>Blocker:</b> ${p.blocker}</p>`:""}
      <div class="foot">${p.live?'<span class="pill green">Live</span>':p.ready?`<button class="btn btn-primary btn-sm" data-reviewboost="${p.cap}">Review & boost →</button>`:`<button class="btn btn-ghost btn-sm" data-ctab="permission">Chase in Permission →</button><button class="btn btn-ghost btn-sm" data-pgrant="${p.cap}">Mark granted</button>`}<span class="tiny muted">${p.via==="pipeline"?"Posted via pipeline":"Posted natively"}</span></div></div>`).join("")}</div>`
    :emptyBox("Nothing under this filter","Try All — or chase blockers in Permission.")}`;
  } else {
    const sel = posts.find(p=>p.cap===st.boostSel&&p.ready&&!p.live) || ready[0];
    const checks = sel?[[`Eligibility ${sel.elig}`,sel.elig==="AD_READY"],[`Permission ${sel.perm}`,sel.perm==="granted"],[`Ad usage ${sel.usage}`,sel.usage!=="ACTIVE"]]:[];
    const checksOK = sel && checks.every(c=>c[1]);
    body = `<div class="wizard">
      <div class="wizard-step"><div class="step-h"><span class="step-n">1</span><b>Content</b></div>
        ${ready.length?`<select class="fin" id="boostPick" style="max-width:320px">${ready.map(p=>`<option ${sel&&p.cap===sel.cap?"selected":""}>${p.cap}</option>`).join("")}</select>`:`<p class="small muted">No boostable content — clear blockers in Content first.</p>`}</div>
      <div class="wizard-step"><div class="step-h"><span class="step-n">2</span><b>Identity</b></div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:end"><div><label class="flabel" for="adFormat">Ad format ${apiTag("POST ads + ad_format")}</label><select class="fin" id="adFormat"><option value="1">1 — brand primary</option><option value="2">2 — creator primary</option><option value="3">3 — both</option></select></div>
        <div><label class="flabel" for="boostAdset">Ad set</label><select class="fin" id="boostAdset"><option>Summer Glow — Prospecting (act_111003)</option><option>Fall Trail Launch — Broad (act_111001)</option><option>Gym Drop (act_111005)</option></select></div></div>
        <p class="tiny muted" style="margin:8px 0 0">Unlinked brand/creator accounts limit delivery — link them before launch.</p></div>
      <div class="wizard-step"><div class="step-h"><span class="step-n">3</span><b>Pre-creation re-check</b></div>
        ${sel?checks.map(([t,ok])=>`<span class="check-chip ${ok?"ok":"bad"}">${ok?"✓":"✗"} ${t}</span> `).join(""):'<p class="small muted">Pick content to re-check.</p>'}</div>
      <div class="wizard-step"><div class="step-h"><span class="step-n">4</span><b>Review + create paused</b></div>
        <div class="approval-box" style="margin-top:0"><input type="checkbox" id="boostAck"> <label for="boostAck" class="small">I confirm this ad for <b>${sel?sel.creator:"—"}</b>. It is created paused — launch is a separate, explicit step. ${apiTag("POST ads (status=PAUSED)")}</label></div>
        <div style="display:flex;gap:8px;margin-top:10px"><button class="btn btn-gradient btn-sm" id="boostCreate" ${checksOK?"":"disabled"}>Create paused</button></div>
        <div id="boostOut" style="margin-top:8px"></div></div>
    </div>
    ${st.paused.length?`<div class="card" style="margin-top:12px"><h3>Paused queue (${st.paused.length})</h3>${st.paused.map(c=>`<div class="obj-pick"><span style="flex:1"><b>${c}</b> ${apiTag("status=PAUSED")}</span><button class="btn btn-primary btn-sm" data-boostlaunch="${c}">Launch</button></div>`).join("")}</div>`:""}
    ${live.length?`<div class="card" style="margin-top:12px"><h3>Live partnership ads (${live.length})</h3>${live.map(p=>`<div class="obj-pick"><span style="flex:1"><b>${p.cap}</b> · ${p.creator}<br><span class="tiny muted">Measure against BAU before scaling.</span></span><span class="pill green">Live</span></div>`).join("")}</div>`:""}`;
  }
  return `${hero("Creator Discovery & Partnership Ads","Five modules — discover, publish, permission, content, ads.")}
  <div class="card small" style="margin-bottom:12px;display:flex;gap:10px;align-items:center;flex-wrap:wrap"><b>Brand:</b>
    <select class="fin" id="toolClient" style="max-width:260px" aria-label="Brand"><option value="all">All brands</option>${M.accounts.map(a=>`<option value="${a.name}" ${st.client===a.name?"selected":""}>${a.name}</option>`).join("")}</select>
    <span class="pill green">Advanced Access ✓</span><span class="pill green">Login for Business + ToS ✓</span><span class="tiny muted">Discovery and post-level permissioning need both — plan App Review first.</span></div>
  <div class="tabs">${tabs.map(([k,l])=>`<button class="tab ${st.creatorTab===k?"active":""}" data-ctab="${k}">${l}</button>`).join("")}</div>
  ${body}`;
}
function vReels(){
  const chip = (ok,t)=>`<span class="check-chip ${ok?"ok":"bad"}">${ok?"✓":"✗"} ${t}</span>`;
  return `${hero("Reels Performant Creative Dashboard","Scorecard + opt-in for Reels placements.")}
  <div class="card"><h3>Performant checks</h3>
    <p class="tiny muted" style="margin:2px 0 10px">Performant = 9:16, bottom 35% kept clear, sound on, video enabled. Scored from ad-level Insights by placement. ${apiTag("GET insights?level=ad&breakdowns=platform_position")}</p>
    <table><tr><th scope="col">Creative</th><th scope="col">Scorecard</th><th scope="col">Impressions</th><th scope="col">Status</th><th></th></tr>
    ${M.tools.reels.map((r,i)=>{const ratioOK=r.ratio==="9:16";
      return `<tr><td><b>${r.name}</b><br><span class="tiny muted">${r.plat==="IG"?"Instagram":"Facebook"} Reels</span></td>
      <td><div style="display:flex;gap:6px;flex-wrap:wrap">${chip(ratioOK,r.ratio)}${chip(r.audio,"Sound on")}${chip(r.safe,"Safe zone 35%")}${chip(r.video,"Video")}</div></td>
      <td class="small">${r.impr}</td>
      <td><span class="pill ${r.ready?"green":"yellow"}">${r.ready?"Ready":"Needs work"}</span></td>
      <td style="white-space:nowrap">${r.ready?`<button class="btn btn-ghost btn-sm" data-reelslaunch="${i}">Launch</button>`:`<button class="btn btn-primary btn-sm" data-reels="${i}">Opt in to Reels features</button>`}</td></tr>`;}).join("")}</table>
    <p class="tiny muted" style="margin:10px 0 0">Opt-in enrolls auto-crop, adapt-to-placement and music for these ads. ${apiTag("POST asset_feed_spec (enroll_status=OPT_IN)")}</p></div>`;
}
function vAIEnhancer(){
  const ad = M.tools.aiAds.find(a=>a.id===state.aiAd) || M.tools.aiAds[0];
  return `${hero("AI Creative Enhancer","Advantage+ Creative features per ad — preview, then launch.")}
  <div class="card small" style="margin-bottom:12px;display:flex;gap:10px;align-items:center;flex-wrap:wrap"><b>Ad:</b>
    <select class="fin" id="aiAdSel" style="max-width:320px" aria-label="Ad">${M.tools.aiAds.map(a=>`<option value="${a.id}" ${a.id===ad.id?"selected":""}>${a.name}</option>`).join("")}</select>
    <span class="tiny muted">flagged by creative checks ${apiTag("GET recommendations (CREATIVE_FATIGUE / CREATIVE_LIMITED)")}</span>
    <span class="pill ${ad.status==="ACTIVE"?"green":"blue"}">${ad.status}</span></div>
  <div class="catalog-grid">${M.tools.aiFeat.map((f,i)=>`<div class="card sol-card"><div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap">${f.ai?'<span class="pill purple">AI</span>':""}${apiTag("creative_feature: "+f.enum)}<span class="pill ${f.elig==="eligible"?"green":"yellow"}">${f.elig}</span></div>
    <h3>${f.t}</h3><p class="small muted" style="margin:0">${f.d}</p>
    <div class="foot"><button class="btn ${f.on?"btn-primary":"btn-ghost"} btn-sm" data-ai="${i}" aria-pressed="${f.on?"true":"false"}">${f.on?"On":"Off"}</button>
    <span class="tiny muted">${f.elig==="eligible"?"previews ready":"preview unavailable"} ${apiTag("GET AD_ID/previews + transformation_spec")}</span></div></div>`).join("")}</div>
  <div class="card" style="margin-top:12px"><div class="copy-row"><h3>Review + launch</h3><span class="tiny muted">new versions start paused ${apiTag("POST adcreatives (status=PAUSED)")}</span></div>
    <p class="small muted">Previews render per feature — unacceptable ones are recreated without the offending feature. Toggling an AI feature always creates a paused version for review.</p>
    <div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn btn-ghost btn-sm" data-aiundo ${state.aiUndo.length?"":"disabled"}>↩ Undo (${state.aiUndo.length})</button>
    <button class="btn btn-primary btn-sm" data-ailaunch ${ad.status==="ACTIVE"?"disabled":""}>Launch ${apiTag("POST AD_ID (status=ACTIVE)")}</button></div></div>`;
}
function vFatigue(){
  const rows = M.tools.fatigue;
  const done = state.fatigueResolved;
  return `${hero("Creative Fatigue Notifier","Real-time webhook alerts + a daily recommendations sweep.")}
  <div class="card small" style="margin-bottom:12px;display:flex;gap:10px;align-items:center;flex-wrap:wrap"><b>Subscription:</b>
    <span class="pill green">creative_fatigue on ad_account</span><span class="tiny muted">HTTPS endpoint verified · subscribed on 4/6 accounts · daily ${apiTag("CREATIVE_FATIGUE")} sweep at 06:00</span></div>
  ${rows.length?`<div class="card"><div class="copy-row"><h3>Live alerts (${rows.length})</h3><span class="tiny muted">proactive + reactive</span></div>
    <table><tr><th scope="col">Ad</th><th scope="col">Frequency</th><th scope="col">Performance delta</th><th scope="col">Wasted</th><th scope="col">Source</th><th></th></tr>
    ${rows.map((f,i)=>`<tr><td><b>${f.ad}</b><br><span class="tiny muted">${f.client} · ${f.when}</span></td><td>${f.freq}×</td><td>${f.drop}</td><td><b style="color:var(--rose)">${f.wasted}</b></td>
    <td><span class="pill ${f.src==="webhook"?"blue":"gray"}">${f.src}</span></td>
    <td style="white-space:nowrap"><button class="btn btn-primary btn-sm" data-refresh="${i}">Duplicate + refresh →</button> <button class="btn btn-ghost btn-sm" data-r="#/creative/ai-enhancer">AI Enhancer</button></td></tr>`).join("")}</table>
    <p class="tiny muted" style="margin:10px 0 0">Refresh duplicates the ad and swaps the creative — the tired original is untouched. ${apiTag("POST AD_ID/copies (deep_copy)")}</p></div>`
  :`<div class="card empty"><b>All clear 🎉</b>No fatigued ads right now — the webhook and the daily sweep are both quiet.</div>`}
  ${done.length?`<div class="card" style="margin-top:12px"><h3>Resolved (${done.length})</h3>${done.map((d,i)=>`<div class="obj-pick"><span style="flex:1"><b>${d.ad}</b> · duplicated + refreshed</span><button class="btn btn-ghost btn-sm" data-unresolve="${i}">Reopen</button></div>`).join("")}</div>`:""}`;
}
/* ----- BATCH C ----- */
function vExperiments(){
  const rows = M.tools.experiments;
  const wins = rows.filter(e=>e.win===1).length, watching = rows.filter(e=>e.win===null).length;
  const kindName = k=>k==="SPLIT_TEST"?"Split test":k==="LIFT"?"Conversion lift":"Creative test (V2)";
  return `${hero("Experiment Analysis","Standardised read + write experiments — studies, objectives, cells.")}
  <div class="kpis" style="grid-template-columns:repeat(2,1fr)">
    <div class="kpi"><div class="lbl">Tests with a winner</div><div class="val">${wins} / ${rows.length-watching}</div><div class="delta up">▲ decided tests</div></div>
    <div class="kpi"><div class="lbl">Split tests watching</div><div class="val">${watching}</div><div class="delta muted">demographics only</div></div>
  </div>
  <div class="card"><h3>All tests</h3>
    <table><tr><th scope="col">Test</th><th scope="col">Type</th><th scope="col">Result / signal</th><th scope="col">Status</th></tr>
    ${rows.map(e=>`<tr><td><b>${e.name}</b><br><span class="tiny muted">${apiTag("GET BUSINESS_ID/ad_studies → objectives → results")}</span></td><td>${apiTag("type: "+e.kind)}<br><span class="tiny muted">${kindName(e.kind)}</span></td>
    <td class="small">${e.detail}</td>
    <td>${e.win===1?'<span class="pill green">Winner</span>':e.win===0?'<span class="pill gray">No winner</span>':'<span class="pill blue">Watching</span>'}</td></tr>`).join("")}</table>
    <p class="tiny muted" style="margin:10px 0 0">Results are not available for split tests — demographics are. Brand lift is not accessible via API.</p></div>`;
}
function vRobyn(){
  const sc = state.tool.robyn||"Balanced";
  const rec = M.tools.robyn.rec[sc];
  const R = M.tools.robyn;
  return `${hero("Marketing Mix Modelling","Budget scenarios from Robyn — modelled, validated, forecasted.")}
  <div class="card" style="margin-bottom:12px"><div class="copy-row"><h3>Data pipeline</h3><span class="pill green">${R.pipeline.status}</span></div>
    <p class="small muted">Last pull <b>${R.pipeline.lastPull}</b> · ${R.pipeline.window} · async CSV · ${R.pipeline.validation}. Modelled on $421K/mo tracked spend.</p>
    <div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn btn-ghost btn-sm" data-csvup>Upload custom CSV</button>
    <span class="tiny muted">Channel groupings follow Meta campaign objectives; variables refined before model selection.</span></div></div>
  <div class="card" style="margin-bottom:12px;display:flex;gap:10px;align-items:center;flex-wrap:wrap"><label for="robynScen"><b>Plan for:</b></label>
    <select class="fin" id="robynScen" style="max-width:220px">${Object.keys(R.rec).map(k=>`<option ${k===sc?"selected":""}>${k}</option>`).join("")}</select>
    <span class="tiny muted">${R.scenarios[sc]} · forecast <b>${R.forecast[sc]}</b>.</span></div>
  <div class="card"><h3>Where the budget works hardest</h3>
    <table><tr><th scope="col">Channel</th><th scope="col">Objective</th><th scope="col">Spend share</th><th scope="col">Results share</th><th scope="col">Recommended · ${sc}</th></tr>
    ${R.channels.map((ch,i)=>{const objName={OUTCOME_SALES:"Sales",OUTCOME_LEADS:"Leads",OUTCOME_AWARENESS:"Awareness",OUTCOME_TRAFFIC:"Traffic"}[ch.obj]||ch.obj;return `<tr><td><b>${ch.c}</b></td><td>${objName}</td><td>${ch.spend}%</td><td>${ch.contrib}%</td>
    <td style="font-weight:800;color:var(--meta-blue)">${rec[i]}%</td></tr>`;}).join("")}</table></div>`;
}
function vReservations(){
  const st = state.tool;
  return `${hero("Reservation Planner","Prediction curves at scale — then reserve and assign.")}
  <div class="card" style="margin-bottom:12px"><div class="copy-row"><h3>Prediction engine</h3><span class="pill green">Capability ✓</span> ${apiTag("GET capability: CAN_USE_REACH_AND_FREQUENCY")}</div>
    <p class="tiny muted" style="margin:2px 0 8px">Limits: audience ≥300K · reach ≥200K · ad set 1–90 days, enforced before polling. ${apiTag("GET rf_spec (limits)")}</p>
    <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:end">
    <div><label class="flabel" for="resMode">Prediction mode</label><select class="fin" id="resMode"><option ${st.resMode==="Reach"?"selected":""}>Reach</option><option ${st.resMode==="Frequency"?"selected":""}>Frequency</option></select></div>
    <div><label class="flabel" for="resBudget">Budget ($)</label><input class="fin" id="resBudget" type="number" value="${st.resBudget}" style="max-width:140px"></div>
    <div><label class="flabel" for="resCap">Frequency cap</label><input class="fin" id="resCap" value="${st.resCap}" style="max-width:140px"></div>
    <button class="btn btn-gradient btn-sm" data-resgen>Generate prediction</button></div></div>
  <div class="card"><h3>Predictions</h3>
    <table><tr><th scope="col">Audience</th><th scope="col">Reach</th><th scope="col">Frequency</th><th scope="col">Impressions</th><th scope="col">Budget</th><th scope="col">CPM</th><th scope="col">Status</th><th></th></tr>
    ${M.tools.reservations.map((r,i)=>`<tr><td><b>${r.a}</b><br><span class="tiny muted">${r.dates} ${apiTag("POST reachfrequencypredictions → poll status")}</span></td><td>${r.reach}</td><td>${r.freq}</td><td>${r.impr}</td><td><b>${r.budget}</b></td><td>${r.cpm}</td>
    <td>${r.assigned?'<span class="pill green">Assigned</span>':r.reserved?'<span class="pill green">Reserved</span>':`<span class="pill ${r.status==="SUCCESS"?"blue":"yellow"}">${r.status}</span>`}</td>
    <td style="white-space:nowrap">${r.assigned?"":r.reserved?`<button class="btn btn-primary btn-sm" data-resassign="${i}">Assign to ad set</button>`:r.status==="SUCCESS"?`<button class="btn btn-primary btn-sm" data-res="${i}">Reserve →</button>`:`<button class="btn btn-ghost btn-sm" data-respoll="${i}">Poll status</button>`}</td></tr>`).join("")}</table></div>
  ${st.resConfirm!==null&&M.tools.reservations[st.resConfirm]?`<div class="gate red"><b>⛔ Lock this price?</b> ${(()=>{const r=M.tools.reservations[st.resConfirm];return `${r.a} — ${r.reach} reach, ${r.impr} impressions, ${r.budget} (${r.cpm} CPM), ${r.dates}. Reserved inventory must be assigned to an ad set within ~1 hour.`;})()}
    <div style="display:flex;gap:8px;margin-top:10px"><button class="btn btn-primary btn-sm" data-reslock="${st.resConfirm}">Lock price</button><button class="btn btn-ghost btn-sm" data-rescancel>Cancel</button></div></div>`
  :`<div class="card small muted" style="margin-top:12px">Reserving locks the price — assign it to a reserved ad set (dates/targeting/budget left unset) within the hour; detach anytime. ${apiTag("POST AD_SET (buying_type=RESERVED, rf_prediction_id)")} ${apiTag("detach: rf_prediction_id=0")}</div>`}`;
}
function vWarehouse(){
  const w = M.tools.warehouse;
  const brk = state.tool.whBreak;
  const rows = brk==="client" ? w.report.map(r=>({d:r.client, spend:r.spend, results:r.results})) : (brk==="device"?w.byDevice:w.byPlatform);
  const tmin = Math.min(...w.trend), tmax = Math.max(...w.trend);
  const pts = w.trend.map((v,i)=>({date:"D"+(i+1), score:Math.round(35+(v-tmin)/(tmax-tmin)*60)}));
  return `${hero("Insights Warehouse","Nightly sync into the warehouse — then reports and scorecards.")}
  <div class="card" style="margin-bottom:12px"><div class="copy-row"><h3>Sync jobs</h3><button class="btn btn-ghost btn-sm" id="whRefresh">Refresh now (6 clients)</button></div>
    <p class="small muted">Last synced <b>${w.synced}</b> · ${w.rows} rows · secure and separated per client. ${apiTag("POST insights?level="+w.level+" (async)")}</p>
    ${w.jobs.map(j=>`<div class="obj-pick"><span style="flex:1"><b>${j.name}</b> · ${j.at}</span><span class="pill ${j.status==="Job Completed"?"green":"blue"}">${j.status}</span></div>`).join("")}
    <p class="tiny muted">Sync-first, async fallback: only fetch once the job completes at 100%. Handles expire after ~30 days — results are stored, IDs are not. ${apiTag("GET REPORT_RUN_ID (async_status=Job Completed) → /insights")}</p></div>
  <div class="grid2"><div class="card"><div class="copy-row"><h3>Scorecard</h3>
    <select class="fin" id="whBreak" style="max-width:200px" aria-label="Breakdown"><option value="client" ${brk==="client"?"selected":""}>By client</option><option value="device" ${brk==="device"?"selected":""}>By device</option><option value="platform" ${brk==="platform"?"selected":""}>By platform</option></select></div>
    <table><tr><th scope="col">${brk==="client"?"Client":brk==="device"?"Device":"Platform"}</th><th scope="col">Spend</th><th scope="col">Results</th><th scope="col">Cost per result</th></tr>
    ${rows.map(r=>`<tr><td><b>${r.d}</b></td><td>$${fmtInt(r.spend)}</td><td>${fmtInt(r.results)}</td><td><b>$${(r.spend/r.results).toFixed(2)}</b></td></tr>`).join("")}</table></div>
  <div class="card"><h3>Tracked spend — 14 days</h3><div class="chart">${chartSVG(pts)}</div>
    <p class="tiny muted">Daily tracked spend, $K, scaled to fit (peak $${tmax.toFixed(1)}K).</p></div></div>`;
}
function vTargeting(){
  const q = (state.tool.tq||"").toLowerCase();
  const sugg = M.tools.targeting.filter(t=>!q||t.t.toLowerCase().includes(q)||t.type.toLowerCase().includes(q));
  const plan = state.tool.plan||[];
  const sum = plan.reduce((s,t)=>s+t.n,0);
  const mx = plan.length?Math.max(...plan.map(t=>t.n)):0;
  const est = plan.length?(mx + 0.45*(sum-mx)):0;
  const acct = M.accounts.find(a=>a.id===state.tool.tgtAcct) || M.accounts[0];
  return `${hero("Targeting & Reach","Search audiences, then estimate reach — overlaps removed.")}
  <div class="card small" style="margin-bottom:12px;display:flex;gap:10px;align-items:center;flex-wrap:wrap"><b>Estimate for:</b>
    <select class="fin" id="tgtAcct" style="max-width:280px" aria-label="Account for estimate">${M.accounts.map(a=>`<option value="${a.id}" ${a.id===state.tool.tgtAcct?"selected":""}>act_${a.id} · ${a.name}</option>`).join("")}</select>
    <span class="tiny muted">Account-scoped suggestions + estimates. ${apiTag("GET AD_ACCOUNT/targetingsuggestions")}</span></div>
  <div class="grid2">
    <div class="card"><h3>Find audiences</h3>
      <input class="fin" id="tgtQ" placeholder="Try ‘yoga’, ‘travel’…" aria-label="Search audiences" value="${state.tool.tq||""}">
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px">${sugg.map(t=>`<button class="btn btn-ghost btn-sm" data-add="${t.t}" title="${t.path} · key ${t.key}">+ ${t.t} · ${t.size}</button>`).join("")||`<span class="tiny muted">No matches.</span>`}</div>
      <p class="tiny muted" style="margin:10px 0 0">Search across Meta's directory + this account's suggestions — cached by stable keys, never by name. ${apiTag("GET /search?type=…")} ${apiTag("cache: key, not name")}</p></div>
    <div class="card"><div class="copy-row"><h3>Your plan</h3><span class="pill blue">~${est.toFixed(1)}M est. reach</span></div>
      ${plan.length?plan.map(t=>`<div style="display:flex;gap:8px;align-items:center;padding:6px 0;border-top:1px dashed var(--g150)"><span class="small" style="flex:1"><b>${t.t}</b> · ${t.size} · ${t.type}</span><button class="btn btn-ghost btn-sm" data-unadd="${t.t}" aria-label="Remove ${t.t}">✕</button></div>`).join(""):`<p class="small muted">Tap an audience to add it.</p>`}
      ${plan.length?`<p class="tiny muted">Sizes sum to ${sum.toFixed(1)}M — but shared people would be double-counted. The estimate above removes overlap (modelled).</p>`:""}</div>
  </div>
  ${plan.length?`<div class="grid2" style="margin-top:12px">
    <div class="card"><h3>Reach estimate ${apiTag("GET AD_ACCOUNT/reachestimate")}</h3>
      <p class="small"><b>~${(est*1000000).toLocaleString("en-US")} users</b> · ready ✓ · targeting valid ${apiTag("fields: estimate_ready, targeting_status")}</p>
      <p class="tiny muted">${acct.name} targeting spec · ${plan.length} node${plan.length===1?"":"s"}. Lookalikes read −1 until populated.</p></div>
    <div class="card"><h3>Delivery estimate ${apiTag("GET AD_ACCOUNT/delivery_estimate")}</h3>
      <p class="small"><b>~${(est*0.32).toFixed(1)}M</b> daily active · <b>~${(est*0.71).toFixed(1)}M</b> monthly active (modelled).</p>
      <p class="tiny muted">Prefer this for DAU/MAU + daily spend curves when planning budgets.</p></div>
  </div>`:""}`;
}
function vAudiences(){
  const a = M.tools.audiences;
  const flow = state.audFlow;
  const schemaKeys = ["EMAIL","PHONE","GEN","DOBY","LN","FN"];
  return `${hero("Audience Uploader","Customer-file audiences at scale — hashed, batched, refreshable.")}
  <div class="card" style="margin-bottom:12px"><div class="copy-row"><h3>Customer lists</h3><span style="display:flex;gap:8px;align-items:center"><span class="pill ${a.tos?"green":"yellow"}">${a.tos?"Terms accepted":"Terms needed"}</span><button class="btn btn-ghost btn-sm" data-tosflip>Demo: flip ToS</button></span></div>
    ${!a.tos?`<div class="gate"><b>Custom Audience Terms not accepted.</b> <span class="small">A real (non-system) user must accept first — otherwise uploads fail. ${apiTag("error 1870090: ToS not accepted")}</span></div>`
    :flow?`<div class="wizard" style="margin-top:10px">
      ${flow.step===1?`<div class="wizard-step"><div class="step-h"><span class="step-n">1</span><b>Create the audience</b></div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:end"><div><label class="flabel" for="audName">Name</label><input class="fin" id="audName" value="${flow.name}" style="min-width:200px"></div>
        <div><label class="flabel" for="audSrc">File source</label><select class="fin" id="audSrc"><option ${flow.source==="USER_PROVIDED_ONLY"?"selected":""}>USER_PROVIDED_ONLY</option><option ${flow.source==="PARTNER_PROVIDED_ONLY"?"selected":""}>PARTNER_PROVIDED_ONLY</option></select></div>
        <button class="btn btn-primary btn-sm" data-audcreate>Create ${apiTag("POST customaudiences (subtype=CUSTOM)")}</button><button class="btn btn-ghost btn-sm" data-audcancel>Cancel</button></div></div>`:""}
      ${flow.step===2?`<div class="wizard-step"><div class="step-h"><span class="step-n">2</span><b>Schema + batches</b></div>
        <p class="tiny muted" style="margin:0 0 6px">One consistent schema per session · SHA-256 lowercase-hex · ≤10,000 rows per batch · sessions auto-terminate after 90 min.</p>
        <div style="display:flex;gap:10px;flex-wrap:wrap">${schemaKeys.map(k=>`<label class="small"><input type="checkbox" data-audkey value="${k}" ${flow.schema.includes(k)?"checked":""}> ${k}</label>`).join("")}</div>
        <div style="display:flex;gap:8px;margin-top:10px"><button class="btn btn-primary btn-sm" data-audbatch>Upload 2 batches ${apiTag("POST AUDIENCE_ID/users (schema + session)")}</button><button class="btn btn-ghost btn-sm" data-audcancel>Cancel</button></div></div>`:""}
      ${flow.step===3?`<div class="wizard-step"><div class="step-h"><span class="step-n">3</span><b>Results</b></div>
        <p class="small"><b>12,180 received</b> · <b style="color:var(--rose)">220 invalid</b> — row 882: phone invalid; row 9011: email invalid. Fix and retry the failures only.</p>
        <div style="display:flex;gap:8px"><button class="btn btn-gradient btn-sm" data-audfinish>Finish + add list</button><button class="btn btn-ghost btn-sm" data-audcancel>Cancel</button></div></div>`:""}
      </div>`
    :`<p class="small muted">Lists are hashed before upload — details never sit on this machine. Up to 10,000 rows at a time.</p>
    <div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn btn-gradient btn-sm" id="audUp">Upload a list →</button>
    <button class="btn btn-ghost btn-sm" data-r="#/misc/targeting">Size it in Targeting →</button></div>`}</div>
  <div class="card"><table><tr><th scope="col">List</th><th scope="col">People</th><th scope="col">Matched</th><th scope="col">Schema</th><th scope="col">Refreshed</th></tr>
    ${a.lists.map(l=>`<tr><td><b>${l.name}</b></td><td>${l.size}</td><td><b>${l.match}</b> (${l.matched})</td><td class="small">${(l.schema||[]).join(" · ")}</td><td>${l.fresh}</td></tr>`).join("")}</table></div>
  <div class="card" style="margin-top:12px"><div class="copy-row"><h3>Lookalikes</h3>${state.tool.lookNew?"":'<button class="btn btn-ghost btn-sm" data-looknew>+ New lookalike</button>'}</div>
    ${state.tool.lookNew?`<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:end;margin-top:8px">
      <div><label class="flabel" for="lookSeed">Seed (≥100 people)</label><select class="fin" id="lookSeed" style="min-width:220px">${a.lists.filter(l=>(l.sizeN||0)>=100).map(l=>`<option value="${l.id}">${l.name} (${l.size})</option>`).join("")}</select></div>
      <div><label class="flabel" for="lookPct">Size</label><select class="fin" id="lookPct"><option>1%</option><option>2%</option><option>5%</option></select></div>
      <button class="btn btn-primary btn-sm" data-lookgo>Create ${apiTag("POST customaudiences (subtype=LOOKALIKE)")}</button><button class="btn btn-ghost btn-sm" data-lookcancel>Cancel</button></div>`
    :a.lookalikes.map(l=>`<div class="obj-pick"><span style="flex:1"><b>${l.name}</b> · ${l.size}<br><span class="tiny muted">${apiTag("origin_audience_id: seed list")}</span></span></div>`).join("")}</div>`;
}
/* ----- HOW IT WORKS ----- */
/* ----- DEVELOPERS (technical appendix — hidden from client UI) ----- */

/* ================= ROUTER ================= */
function render(){
  let h = location.hash;
  if(!h || h==="#/" || h==="#/overview"){ h = "#/opportunity/observe"; if(location.hash!==h){ location.hash=h; return; } }
  const active = h;
  sidebar(h);
  const app = $("#app");
  if(h.startsWith("#/foundational/qa")) app.innerHTML = vQA();
  else if(h.startsWith("#/performance/value-rules")) app.innerHTML = vValueRules();
  else if(h.startsWith("#/signals/opportunity")) app.innerHTML = vSignalsOpp();
  else if(h.startsWith("#/signals/gateway")) app.innerHTML = vGateway();
  else if(h.startsWith("#/leads/checker")) app.innerHTML = vLeads();
  else if(h.startsWith("#/catalogue/optimiser")) app.innerHTML = vCatOpt();
  else if(h.startsWith("#/catalogue/health/items")) app.innerHTML = vCatalogueItems();
  else if(h.startsWith("#/catalogue/health")) app.innerHTML = vCatalogueHealth();
  else if(h.startsWith("#/creators/discovery")) app.innerHTML = vCreators();
  else if(h.startsWith("#/creative/reels")) app.innerHTML = vReels();
  else if(h.startsWith("#/creative/ai-enhancer")) app.innerHTML = vAIEnhancer();
  else if(h.startsWith("#/creative/fatigue")) app.innerHTML = vFatigue();
  else if(h.startsWith("#/measurement/experiments")) app.innerHTML = vExperiments();
  else if(h.startsWith("#/measurement/robyn")) app.innerHTML = vRobyn();
  else if(h.startsWith("#/misc/reservations")) app.innerHTML = vReservations();
  else if(h.startsWith("#/misc/warehouse")) app.innerHTML = vWarehouse();
  else if(h.startsWith("#/misc/targeting")) app.innerHTML = vTargeting();
  else if(h.startsWith("#/misc/audiences")) app.innerHTML = vAudiences();
  else if(h.startsWith("#/catalogue")) app.innerHTML = vCatalogue();
  else if(h.startsWith("#/opportunity/observe")) app.innerHTML = vObserve();
  else if(h.startsWith("#/opportunity/specialise")) app.innerHTML = vSpecialise();
  else if(h.startsWith("#/opportunity/apply")) app.innerHTML = vApply();
  else if(h.startsWith("#/opportunity/measure")) app.innerHTML = vMeasure();
  else if(h.startsWith("#/signals/health")) app.innerHTML = vSignalsHealth();
  else app.innerHTML = vObserve();
  bindTabs(); bindView(h);
  app.classList.remove("view-in"); void app.offsetWidth; app.classList.add("view-in");
  const pf=$("#portfolioSel"); if(pf){ if(!pf.dataset.init){pf.dataset.init="1";pf.selectedIndex=0;}
    pf.onchange=()=>{ const v=pf.options[pf.selectedIndex].text;
      M.business.name=v.includes("EU")?"Solutions Explorer: EU Sub-portfolio":v.includes("Sandbox")?"Sandbox — Agency-owned test accounts":"Solutions Explorer: Demo Portfolio";
      toast(v.includes("Sandbox")?"Sandbox uses Standard Access sample data (demo).":"Portfolio switched (demo)."); render(); }; };
  const at=$("#apiToggle");
  if(at && !at.dataset.wired){ at.dataset.wired="1";
    const applyApi=on=>{ document.body.classList.toggle("api-on",on);
      at.textContent=on?"API view: On":"API view: Off";
      at.classList.toggle("on",on); at.setAttribute("aria-pressed",on?"true":"false");
      try{localStorage.setItem("solutions-explorer-api-view",on?"1":"0");}catch(_){} };
    at.onclick=()=>applyApi(!document.body.classList.contains("api-on"));
    let saved=false; try{saved=localStorage.getItem("solutions-explorer-api-view")==="1";}catch(_){}
    applyApi(saved); }
}
function bindView(h){
  $$("[data-goto-apply]").forEach(b=>b.onclick=()=>{ state.opp.account=b.dataset.gotoApply; const top=[...M.recommendations].filter(r=>r.accountId===b.dataset.gotoApply).sort((a,b)=>b.lift-a.lift)[0]; if(top) state.apply.selKey=selKey(top); location.hash="#/opportunity/apply"; });
  $$("[data-sel]").forEach(b=>b.onclick=()=>{ state.apply.selKey=b.dataset.sel; location.hash="#/opportunity/apply"; });
  const oa=$("#oppAccount"); if(oa) oa.onchange=e=>{ state.opp.account=e.target.value; render(); };
  const sd=$("#sigDs"); if(sd) sd.onchange=e=>{ state.sig.ds=e.target.value; render(); };
  const cp=$("#catPick"); if(cp) cp.onchange=e=>{ state.cat.id=e.target.value; render(); };
  $$("[data-fix]").forEach(b=>b.onclick=()=>toast("Fix queued for your developer (demo)."));
  $$("[data-check]").forEach(b=>{ const go=()=>{ state.cat.check=b.dataset.check; location.hash="#/catalogue/health/items"; };
    b.onclick=go; b.onkeydown=e=>{ if(e.key==="Enter"||e.key===" "){ e.preventDefault(); go(); } }; });
  $$("[data-catrule]").forEach(b=>b.onclick=()=>{ const r=M.cathealth.rules[+b.dataset.catrule]; r.on=r.on?0:1; render(); });
  $$("[data-batchnew]").forEach(b=>b.onclick=()=>{ state.tool.batchNew=1; render(); });
  $$("[data-batchcancel]").forEach(b=>b.onclick=()=>{ state.tool.batchNew=0; render(); });
  const bjN=$("#bjN"); if(bjN) bjN.oninput=()=>{ const n=Math.max(1,+bjN.value||1); const el=$("#bjChunks");
    if(el) el.textContent=`${fmtInt(n)} records → ${Math.ceil(n/5000)} request${Math.ceil(n/5000)===1?"":"s"} (≤5,000 each, ≤28 MB).`; };
  $$("[data-batchgo]").forEach(b=>b.onclick=()=>{ const n=Math.max(1,+($("#bjN")?$("#bjN").value:1)||1);
    M.tools.batchJobs.unshift({name:($("#bjName")?$("#bjName").value:"")||"Untitled job", catalog:$("#bjCat")?$("#bjCat").value:"ct_501",
      method:$("#bjMethod")?$("#bjMethod").value:"UPDATE", items:n, chunks:Math.ceil(n/5000)+" request"+(Math.ceil(n/5000)===1?"":"s")+" · ≤5,000 each",
      ok:0, fail:0, status:"Polling", handle:"h_"+(88134+M.tools.batchJobs.length), progress:4});
    state.tool.batchNew=0; toast("Batch queued — polling for handles (demo)."); render(); });
  $$("[data-cpvgo]").forEach(b=>b.onclick=()=>{ const url=(($("#cpvUrl")?$("#cpvUrl").value:"")||"").trim(); const out=$("#cpvOut");
    if(!/^https:\/\/.+\.(mp4|mov|webm)(\?.*)?$/.test(url)){ if(out)out.innerHTML=`<span class="pill rose">Rejected</span> <span class="small">Use a direct-download video link (mp4/mov/webm) — page URLs can't be fetched.</span>`; return; }
    if(out)out.innerHTML=`<span class="pill green">FETCHED</span> <span class="small">Attached to ${($("#cpvSku")?$("#cpvSku").value:"SKU")} and verified via ${"video_fetch_status"} (demo).</span>`; });
  const tc=$("#toolClient"); if(tc) tc.onchange=e=>{ state.tool.client=e.target.value; render(); };
  $$("[data-rule]").forEach(b=>b.onclick=()=>{ const r=M.tools.qaRules[+b.dataset.rule]; r.on=r.on?0:1; render(); });
  $$("[data-vrm]").forEach(b=>b.onclick=()=>{ const [sid,ri,dir]=b.dataset.vrm.split(":"); const s=M.tools.valueSets.find(x=>x.setId===sid);
    const i=+ri,j=i+ +dir; if(s&&s.rules[j]){ const t=s.rules[i];s.rules[i]=s.rules[j];s.rules[j]=t; render(); } });
  $$("[data-dup]").forEach(b=>b.onclick=()=>{ state.tool.dup=b.dataset.dup; render(); });
  $$("[data-dupcancel]").forEach(b=>b.onclick=()=>{ state.tool.dup=null; render(); });
  $$("[data-dupgo]").forEach(b=>b.onclick=()=>{ const s=M.tools.valueSets.find(x=>x.setId===b.dataset.dupgo);
    const acct=M.accounts.find(a=>a.id===($("#dupAcct")?$("#dupAcct").value:"")); const nm=($("#dupName")?$("#dupName").value:"")||((s?s.name:"Set")+" (copy)");
    if(s&&acct){ M.tools.valueSets.push({...s, setId:"vr_"+(10000+Math.floor(Math.random()*89999)), client:acct.name, accountId:acct.id, scope:acct.scope, name:nm}); }
    state.tool.dup=null; toast(s&&acct?`Duplicated to act_${acct.id} (demo).`:"Duplicate failed (demo)."); render(); });
  $$("[data-pub]").forEach(b=>b.onclick=()=>{ const t=M.tools.gateway.tenants[+b.dataset.pub]; t.pub=t.pub?0:1; toast(t.pub?"Publishing switched on (demo).":"Publishing paused (demo)."); render(); });
  $$("[data-recv]").forEach(b=>b.onclick=()=>{ const t=M.tools.gateway.tenants[+b.dataset.recv]; t.recv=t.recv?0:1; toast(t.recv?"Receiving switched on (demo).":"Receiving paused (demo)."); render(); });
  const gr=$("#gwRefresh"); if(gr) gr.onclick=()=>{ M.tools.gateway.tokenExp="10 hrs left of 10"; toast("Token refreshed via /clients/token (demo)."); render(); };
  const gi=$("#gwInvite"); if(gi) gi.onclick=()=>{ const em=($("#gwEmail")?$("#gwEmail").value:"").trim();
    if(!em||!em.includes("@")){toast("Enter an email to invite.");return;}
    M.tools.gateway.users.push({email:em, role:$("#gwRole")?$("#gwRole").value:"Viewer", status:"Invited"}); toast("Invitation queued (demo)."); render(); };
  $$("[data-gwpixel]").forEach(b=>b.onclick=()=>{ state.tool.gwPixel=b.dataset.gwpixel; render(); });
  $$("[data-gwpixelcancel]").forEach(b=>b.onclick=()=>{ state.tool.gwPixel=null; render(); });
  $$("[data-gwpixelgo]").forEach(b=>b.onclick=()=>{ const t=M.tools.gateway.tenants.find(x=>x.tenantId===b.dataset.gwpixelgo);
    const px=(($("#gwPix")?$("#gwPix").value:"")||"").trim();
    if(!px){toast("Enter a pixel ID first.");return;}
    if(t)t.pixels++; state.tool.gwPixel=null; toast("setupPixelSignalConfig queued (demo)."); render(); });
  $$("[data-testlead]").forEach(b=>b.onclick=()=>{ const l=M.tools.leads.find(x=>x.client===b.dataset.testlead);
    if(!l) return;
    if(!l.subPage){ toast("No webhook installed — install the app on the Page first (POST PAGE_ID/subscribed_apps)."); return; }
    if(l.test){ toast("A live test lead already exists — delete it before re-sending (demo)."); return; }
    l.test=1; toast("Test lead sent — path looks good (demo)."); render(); });
  $$("[data-reels]").forEach(b=>b.onclick=()=>{ M.tools.reels[+b.dataset.reels].ready=1; toast("Opted in to Reels features (demo)."); render(); });
  $$("[data-reelslaunch]").forEach(b=>b.onclick=()=>toast("Creative launched for advertising (demo)."));
  const aiS=$("#aiAdSel"); if(aiS) aiS.onchange=e=>{ state.aiAd=e.target.value; render(); };
  $$("[data-ai]").forEach(b=>b.onclick=()=>{ const f=M.tools.aiFeat[+b.dataset.ai];
    state.aiUndo.push(M.tools.aiFeat.map(x=>x.on)); if(state.aiUndo.length>20)state.aiUndo.shift();
    f.on=f.on?0:1; if(f.on&&f.ai)toast("AI feature on — new version starts paused (demo)."); render(); });
  $$("[data-aiundo]").forEach(b=>b.onclick=()=>{ const prev=state.aiUndo.pop();
    if(prev)prev.forEach((v,i)=>{M.tools.aiFeat[i].on=v;}); render(); });
  $$("[data-ailaunch]").forEach(b=>b.onclick=()=>{ const ad=M.tools.aiAds.find(a=>a.id===state.aiAd);
    if(ad)ad.status="ACTIVE"; toast("Launched — status ACTIVE (demo)."); render(); });
  $$("[data-refresh]").forEach(b=>b.onclick=()=>{ const f=M.tools.fatigue.splice(+b.dataset.refresh,1)[0];
    if(f)state.fatigueResolved.push(f); toast("Ad duplicated with fresh creative (demo)."); render(); });
  $$("[data-unresolve]").forEach(b=>b.onclick=()=>{ const f=state.fatigueResolved.splice(+b.dataset.unresolve,1)[0];
    if(f)M.tools.fatigue.push(f); render(); });
  $$("[data-ctab]").forEach(b=>b.onclick=()=>{ state.tool.creatorTab=b.dataset.ctab; render(); });
  const ccCtry=$("#cCtry"); if(ccCtry) ccCtry.onchange=e=>{ state.tool.ctry=e.target.value; render(); };
  const ccBkt=$("#cBucket"); if(ccBkt) ccBkt.onchange=e=>{ state.tool.bucket=e.target.value; render(); };
  const ccPlt=$("#cPlat"); if(ccPlt) ccPlt.onchange=e=>{ state.tool.cplat=e.target.value; render(); };
  const ccQ=$("#cQ"); if(ccQ) ccQ.oninput=e=>{ state.tool.cq=e.target.value; render(); const n=$("#cQ"); if(n&&n.focus){n.focus();try{n.setSelectionRange(n.value.length,n.value.length);}catch(_){}} };
  $$("[data-short]").forEach(b=>b.onclick=()=>{ const x=M.tools.creators.find(c=>c.name===b.dataset.short); if(x)x.shortlisted=x.shortlisted?0:1; render(); });
  $$("[data-ocpub]").forEach(b=>b.onclick=()=>{ const cap=(($("#ocCap")?$("#ocCap").value:"")||"").trim()||"Untitled cut";
    M.tools.pipeline.unshift({cap, status:"Label pending"}); M.tools.rateLimit.used++; toast("Published via pipeline (demo)."); render(); });
  const pg=$("#permGate"); if(pg) pg.onchange=e=>{ state.tool.permGate=e.target.checked?1:0; render(); };
  $$("[data-perm]").forEach(b=>b.onclick=()=>{ const x=M.tools.creators.find(c=>c.name===b.dataset.perm);
    if(x){x.stage="Permission requested";} toast("Permission requested (demo)."); render(); });
  $$("[data-revoke]").forEach(b=>b.onclick=()=>{ const x=M.tools.creators.find(c=>c.name===b.dataset.revoke);
    if(x){x.stage="Shortlisted";} toast("Permission revoked (demo)."); render(); });
  $$("[data-codecopy]").forEach(b=>b.onclick=()=>toast("Ad code copied (demo)."));
  $$("[data-unapprove]").forEach(b=>b.onclick=()=>{ M.tools.approvedCreators=M.tools.approvedCreators.filter(a=>a!==b.dataset.unapprove); render(); });
  $$("[data-cfilter]").forEach(b=>b.onclick=()=>{ state.tool.contentFilter=b.dataset.cfilter; render(); });
  $$("[data-pgrant]").forEach(b=>b.onclick=()=>{ const p=M.tools.posts.find(x=>x.cap===b.dataset.pgrant);
    if(p){p.perm="granted";p.elig="AD_READY";p.ready=1;p.blocker="";} toast("Permission recorded — content is AD_READY (demo)."); render(); });
  $$("[data-reviewboost]").forEach(b=>b.onclick=()=>{ state.tool.boostSel=b.dataset.reviewboost; state.tool.creatorTab="ads"; render(); });
  const bp=$("#boostPick"); if(bp) bp.onchange=e=>{ state.tool.boostSel=e.target.value; render(); };
  const bc=$("#boostCreate"); if(bc) bc.onclick=()=>{
    if(!$("#boostAck")||!$("#boostAck").checked){toast("Please tick the confirmation first.");return;}
    const p=M.tools.posts.find(x=>x.cap===state.tool.boostSel);
    if(p&&(p.elig!=="AD_READY"||p.perm!=="granted"||p.usage==="ACTIVE")){toast("Re-check failed — resolve the blockers first.");return;}
    if(p&&!state.tool.paused.includes(p.cap))state.tool.paused.push(p.cap);
    const out=$("#boostOut"); if(out)out.innerHTML=`<span class="pill blue">PAUSED</span> <span class="small">Ad created paused — launch it explicitly when ready (demo).</span>`; render(); };
  $$("[data-boostlaunch]").forEach(b=>b.onclick=()=>{ const p=M.tools.posts.find(x=>x.cap===b.dataset.boostlaunch);
    if(p){p.live=1;p.usage="ACTIVE";} state.tool.paused=state.tool.paused.filter(x=>x!==b.dataset.boostlaunch); toast("Partnership ad launched (demo)."); render(); });
  const rm=$("#resMode"); if(rm) rm.onchange=e=>{ state.tool.resMode=e.target.value; };
  const rbg=$("#resBudget"); if(rbg) rbg.oninput=e=>{ state.tool.resBudget=e.target.value; };
  const rcp=$("#resCap"); if(rcp) rcp.oninput=e=>{ state.tool.resCap=e.target.value; };
  $$("[data-resgen]").forEach(b=>b.onclick=()=>{ M.tools.reservations.unshift({id:"RF-"+(77122+M.tools.reservations.length),
    a:"Custom · "+state.tool.resMode+" · $"+fmtInt(+state.tool.resBudget||0), dates:"Dec 1 – Dec 28", reach:"—", freq:"—", impr:"—",
    budget:"$"+fmtInt(+state.tool.resBudget||0), cpm:"—", mode:state.tool.resMode, cap:state.tool.resCap, status:"PENDING", reserved:0});
    toast("Prediction queued — polling status (demo)."); render(); });
  $$("[data-respoll]").forEach(b=>b.onclick=()=>{ const r=M.tools.reservations[+b.dataset.respoll];
    if(r){r.status="SUCCESS";r.reach="1.8M";r.freq="5.4";r.impr="9.7M";r.cpm="$"+((+state.tool.resBudget||18000)/1800).toFixed(2);} toast("Prediction ready — status SUCCESS (demo)."); render(); });
  $$("[data-res]").forEach(b=>b.onclick=()=>{ state.tool.resConfirm=+b.dataset.res; render(); });
  $$("[data-rescancel]").forEach(b=>b.onclick=()=>{ state.tool.resConfirm=null; render(); });
  $$("[data-reslock]").forEach(b=>b.onclick=()=>{ const r=M.tools.reservations[+b.dataset.reslock];
    if(r)r.reserved=1; state.tool.resConfirm=null; toast("Price locked — assign within the hour (demo)."); render(); });
  $$("[data-resassign]").forEach(b=>b.onclick=()=>{ const r=M.tools.reservations[+b.dataset.resassign];
    if(r)r.assigned=1; toast("Assigned — buying_type=RESERVED (demo)."); render(); });
  const rb=$("#robynScen"); if(rb) rb.onchange=e=>{ state.tool.robyn=e.target.value; render(); };
  $$("[data-csvup]").forEach(b=>b.onclick=()=>toast("Custom CSV upload queued for validation (demo)."));
  const ta2=$("#tgtAcct"); if(ta2) ta2.onchange=e=>{ state.tool.tgtAcct=e.target.value; render(); };
  const tq=$("#tgtQ"); if(tq) tq.oninput=e=>{ state.tool.tq=e.target.value; render(); const n=$("#tgtQ"); if(n&&n.focus){n.focus(); try{n.setSelectionRange(n.value.length,n.value.length);}catch(_){}} };
  $$("[data-add]").forEach(b=>b.onclick=()=>{ const t=M.tools.targeting.find(x=>x.t===b.dataset.add); if(t&&!state.tool.plan.some(x=>x.t===t.t)) state.tool.plan.push(t); render(); });
  $$("[data-unadd]").forEach(b=>b.onclick=()=>{ state.tool.plan=state.tool.plan.filter(x=>x.t!==b.dataset.unadd); render(); });
  const wh=$("#whRefresh"); if(wh) wh.onclick=()=>{ M.tools.warehouse.synced="Just now"; toast("Refreshing 6 clients (demo)."); render(); };
  const wb=$("#whBreak"); if(wb) wb.onchange=e=>{ state.tool.whBreak=e.target.value; render(); };
  const au=$("#audUp"); if(au) au.onclick=()=>{ state.audFlow={step:1, name:"Autumn buyers", source:"USER_PROVIDED_ONLY", schema:["EMAIL","PHONE"]}; render(); };
  $$("[data-audcancel]").forEach(b=>b.onclick=()=>{ state.audFlow=null; state.tool.lookNew=0; render(); });
  $$("[data-audcreate]").forEach(b=>b.onclick=()=>{ if(state.audFlow){state.audFlow.name=(($("#audName")?$("#audName").value:"")||"Untitled").trim()||"Untitled";
    state.audFlow.source=$("#audSrc")?$("#audSrc").value:"USER_PROVIDED_ONLY"; state.audFlow.step=2;} render(); });
  $$("[data-audbatch]").forEach(b=>b.onclick=()=>{ if(state.audFlow){state.audFlow.schema=$$("[data-audkey]:checked").map(i=>i.value);
    if(!state.audFlow.schema.length){toast("Pick at least one schema key.");return;} state.audFlow.step=3;} render(); });
  $$("[data-audfinish]").forEach(b=>b.onclick=()=>{ state.audSeq++;
    if(state.audFlow)M.tools.audiences.lists.unshift({id:"CA-88"+(105+state.audSeq), name:state.audFlow.name, size:"12,400", sizeN:12400,
      matched:"8,712", match:"70%", fresh:"Just now", schema:state.audFlow.schema});
    state.audFlow=null; toast("List uploaded and matched (demo)."); render(); });
  $$("[data-tosflip]").forEach(b=>b.onclick=()=>{ M.tools.audiences.tos=M.tools.audiences.tos?0:1; state.audFlow=null; render(); });
  $$("[data-looknew]").forEach(b=>b.onclick=()=>{ state.tool.lookNew=1; render(); });
  $$("[data-lookcancel]").forEach(b=>b.onclick=()=>{ state.tool.lookNew=0; render(); });
  $$("[data-lookgo]").forEach(b=>b.onclick=()=>{ const seed=$("#lookSeed")?$("#lookSeed").value:""; const pct=$("#lookPct")?$("#lookPct").value:"1%";
    const s=M.tools.audiences.lists.find(l=>l.id===seed);
    if(s)M.tools.audiences.lookalikes.unshift({id:"LA-"+(9103+M.tools.audiences.lookalikes.length), name:s.name+" "+pct, seed, size:"2.1M"});
    state.tool.lookNew=0; toast("Lookalike queued (demo)."); render(); });
  if(h.includes("specialise")){
    $("#fCat").onchange=e=>{state.spec.category=e.target.value;render();};
    $("#fStage").onchange=e=>{state.spec.stage=e.target.value;render();};
    $("#fScope").onchange=e=>{state.spec.scope=e.target.value;render();};
    $("#fQ").oninput=e=>{state.spec.q=e.target.value;render();const n=$("#fQ");if(n&&n.focus){n.focus();try{n.setSelectionRange(n.value.length,n.value.length);}catch(_){}}};
    $("#fQ").onkeydown=e=>{if(e.key==="Enter")render();};
    $$("[data-profile]").forEach(b=>b.onclick=()=>{state.spec.profile=b.dataset.profile;render();});
  }
  if(h.includes("/apply")){
    $$("[data-applyapi]").forEach(b=>b.onclick=()=>{ const key=b.dataset.applyapi;
      const r=M.recommendations.find(x=>selKey(x)===key); if(!r) return;
      if(state.apply.confirmKey!==key){ state.apply.confirmKey=key; render(); return; }
      state.apply.confirmKey=null;
      if(!state.apply.applied.includes(key)) state.apply.applied.push(key);
      toast(`Applied ${humanType(r.type)} for ${acctName(r.accountId)} via API (demo).`); render(); });
  }
  if(h.includes("/measure")){
    $("#mRec").onchange=e=>{state.measure.rec=e.target.value;state.measure.launched=false;render();};
    $("#mCtrl").oninput=e=>{state.measure.ctrl=e.target.value;const s=$("#mSumCtrl");if(s)s.textContent=e.target.value;};
    $("#mTreat").oninput=e=>{state.measure.treat=e.target.value;const s=$("#mSumTreat");if(s)s.textContent=e.target.value;};
    const splitLive=()=>{const a=+($("#mSplitA")?$("#mSplitA").value:state.measure.splitA)||0,b=+($("#mSplitB")?$("#mSplitB").value:state.measure.splitB)||0;
      state.measure.splitA=a;state.measure.splitB=b;
      const ok=a>=10&&b>=10&&(a+b)<=100;const msg=$("#splitMsg");
      if(msg){msg.textContent=ok?`Cells total ${a+b}% — within the 100% limit.`:`Cells total ${a+b}% — each cell needs ≥10% and the total ≤100%.`;msg.style.color=ok?"var(--green)":"var(--rose)";}
      const pb=$("#mBuild");if(pb)pb.disabled=!ok||!(state.measure.end>state.measure.start);};
    $("#mSplitA").oninput=splitLive; $("#mSplitB").oninput=splitLive;
    $("#mObj").onchange=e=>{state.measure.obj=e.target.value;render();};
    $("#mDs").onchange=e=>{state.measure.ds=e.target.value;render();};
    $("#mStart").onchange=e=>{if(e.target.value)state.measure.start=e.target.value;render();};
    $("#mEnd").onchange=e=>{if(e.target.value)state.measure.end=e.target.value;render();};
    $("#mApprove").onchange=e=>{state.measure.approved=e.target.checked;render();};
    const mu=$("#mUseSel"); if(mu) mu.onclick=()=>{ const s=selRec();
      if(s.hasSig){state.measure.rec=s.type;state.measure.launched=false;render();}
      else toast("That recommendation has no API path, so it can't seed a test."); };
    $("#mBuild").onclick=()=>{ const cells=$$("#cellObjs input:checked").map(i=>i.value);
      if(!cells.length){toast("Pick at least one object for the Group B cell.");return;}
      state.measure.shell={at:new Date().toISOString(),cells};toast("Test plan ready — awaiting your review.");render();};
    const L=$("#mLaunch"); if(L) L.onclick=()=>{state.measure.launched=true;toast("Test launched (demo) — Group B now runs the improvement.");render();};
    const TA=$("#mTreatApply"); if(TA) TA.onclick=()=>toast("Improvement applied to the Group B cell (demo).");
  }
}
window.addEventListener("hashchange",render);
render();
