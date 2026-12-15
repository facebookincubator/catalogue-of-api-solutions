/* Demo content for the Solutions Explorer preview. All figures are fictional.
   Money in this demo is stored as display dollars (e.g. spend30d: 48200 = $48,200),
   NOT minor currency units — the API convention (cents) is applied at call time. */
window.MOCK = {
  business: { id: "1234567890", name: "Solutions Explorer: Demo Portfolio" },
  accounts: [
    { id: "111001", name: "Northwind Outdoors", vertical: "Retail", spend30d: 48200, score: 62, trend: +4, scope: "owned" },
    { id: "111002", name: "Cobalt Works", vertical: "B2B SaaS", spend30d: 91500, score: 74, trend: +2, scope: "owned" },
    { id: "111003", name: "Petalwick Beauty", vertical: "Beauty", spend30d: 127800, score: 48, trend: -3, scope: "shared" },
    { id: "111004", name: "Harbor & Finch Hotels", vertical: "Travel", spend30d: 63400, score: 81, trend: +6, scope: "owned" },
    { id: "111005", name: "Ember Athletics", vertical: "Apparel", spend30d: 58900, score: 55, trend: +1, scope: "shared" },
    { id: "111006", name: "Meadowbox Grocers", vertical: "Grocery", spend30d: 31200, score: 69, trend: +0, scope: "owned" }
  ],
  categories: ["Audience","Creative","Signals","Campaign Optimisation","Catalog","Partnership Ads","Messaging"],
  recommendations: [
    { sig: "sig_9f2a41", hasSig: true, accountId: "111003", type: "CREATIVE_FATIGUE", category: "Creative",
      stage: "mid_flight_recommendation", scope: "shared", lift: 6.2, objectKind: "ads",
      object_ids: ["1202084000000001","1202084000000002","1202084000000003"],
      objectNames: ["Summer Glow — Prospecting ad 1","Summer Glow — Prospecting ad 2","Summer Glow — Prospecting ad 3"],
      body: "3 ads in ‘Summer Glow Prospecting’ look tired (shown too often — clicks down 31% this week). Refresh the creative to get delivery back.",
      target: "2 ad sets · 6 ads", url: "https://adsmanager.facebook.com/adsmanager/manage/campaigns" },
    { sig: null, hasSig: false, accountId: "111003", type: "SIGNALS_GROWTH_CAPI_V2", category: "Signals",
      stage: "mid_flight_recommendation", scope: "shared", lift: 5.4, objectKind: "pixels",
      object_ids: ["17841400008460056"], objectNames: ["petalwick.example pixel"],
      body: "Website tracking is missing details, so ~18% of results go unattributed. Complete the setup to win that visibility back.",
      target: "Website tracking · petalwick.example", url: "https://adsmanager.facebook.com/adsmanager/manage/campaigns" },
    { sig: "sig_44d2e9", hasSig: true, accountId: "111001", type: "ADVANTAGE_PLUS_AUDIENCE", category: "Audience",
      stage: "mid_flight_recommendation", scope: "owned", lift: 4.1, objectKind: "ad sets",
      object_ids: ["23850010101","23850010102"], objectNames: ["Fall Trail Launch — Broad","Fall Trail Launch — Interests"],
      body: "Switch ‘Fall Trail Launch’ ad sets to Advantage+ audience — broad eligible audience is 2.4× current targeting.",
      target: "2 ad sets", url: "https://adsmanager.facebook.com/adsmanager/manage/campaigns" },
    { sig: "sig_02aa77", hasSig: true, accountId: "111005", type: "PERFORMANT_CREATIVE_REELS_OPT_IN", category: "Creative",
      stage: "mid_flight_recommendation", scope: "shared", lift: 3.8, objectKind: "ads",
      object_ids: ["1202084000000011","1202084000000012","1202084000000013","1202084000000014"],
      objectNames: ["Gym drop — feed cut 1","Gym drop — feed cut 2","Legging launch — feed cut","Duffel promo — feed cut"],
      body: "4 top-performing feed creatives are ready for Reels. Switch them on to unlock extra Reels reach.",
      target: "1 ad set · 4 ads", url: "https://adsmanager.facebook.com/adsmanager/manage/campaigns" },
    { sig: "sig_58c310", hasSig: true, accountId: "111002", type: "SCALE_GOOD_CAMPAIGN", category: "Campaign Optimisation",
      stage: "mid_flight_recommendation", scope: "owned", lift: 3.2, objectKind: "campaigns",
      object_ids: ["12030090001"], objectNames: ["Demo Requests Q3"],
      body: "‘Demo Requests Q3’ costs 22% less per result than target but keeps running out of budget. Add budget to scale the winners.",
      target: "1 campaign", url: "https://adsmanager.facebook.com/adsmanager/manage/campaigns" },
    { sig: null, hasSig: false, accountId: "111002", type: "VALUE_OPTIMIZATION_GOAL", category: "Campaign Optimisation",
      stage: "pre_flight_recommendation", scope: "owned", lift: 2.6, objectKind: "campaigns",
      object_ids: ["12030090009"], objectNames: ["Enterprise Nurture (draft)"],
      body: "‘Enterprise Nurture’ is still learning. Once it reaches 30 results, switch it to optimise for value — finished in Ads Manager.",
      target: "1 draft campaign", url: "https://adsmanager.facebook.com/adsmanager/manage/campaigns" },
    { sig: "sig_90e155", hasSig: true, accountId: "111001", type: "AUTOMATIC_PLACEMENTS", category: "Creative",
      stage: "mid_flight_recommendation", scope: "owned", lift: 2.4, objectKind: "ad sets",
      object_ids: ["23850010201"], objectNames: ["Fall Trail Launch — Manual"],
      body: "Manual placements skip Reels and more. Automatic placements would reach 9% more people at the same cost per result.",
      target: "1 ad set", url: "https://adsmanager.facebook.com/adsmanager/manage/campaigns" },
    { sig: null, hasSig: false, accountId: "111004", type: "CTX_CREATION_PACKAGE", category: "Messaging",
      stage: "pre_create_guidance", scope: "owned", lift: 1.8, objectKind: "campaigns",
      object_ids: [], objectNames: [],
      body: "Before the first campaign launches, set up a WhatsApp chat starter pack to capture customer messages.",
      target: "New campaigns", url: "https://adsmanager.facebook.com/adsmanager/manage/campaigns" },
    { sig: "sig_63f722", hasSig: true, accountId: "111005", type: "MUSIC", category: "Creative",
      stage: "mid_flight_recommendation", scope: "shared", lift: 1.6, objectKind: "ads",
      object_ids: ["1202084000000021","1202084000000022"], objectNames: ["Gym drop — Reels 1","Gym drop — Reels 2"],
      body: "Add trending audio to 2 Reels ads — music-backed Reels get 12% more full plays in apparel.",
      target: "2 ads", url: "https://adsmanager.facebook.com/adsmanager/manage/campaigns" },
    { sig: "sig_18ab90", hasSig: true, accountId: "111006", type: "PRODUCT_SET_BOOSTING", category: "Catalog",
      stage: "mid_flight_recommendation", scope: "owned", lift: 2.9, objectKind: "product sets",
      object_ids: ["77112001"], objectNames: ["Weekly Essentials — in stock"],
      body: "‘Weekly Essentials’ has 340 in-stock products with no promotion running. Switch on product boosting.",
      target: "1 product set · 340 products", url: "https://adsmanager.facebook.com/adsmanager/manage/campaigns" },
    { sig: null, hasSig: false, accountId: "111006", type: "PARTNERSHIP_ADS", category: "Partnership Ads",
      stage: "mid_flight_recommendation", scope: "owned", lift: 2.2, objectKind: "posts",
      object_ids: ["178900101","178900102","178900103"], objectNames: ["@shopper-mae — haul","@meadow-eats — unboxing","@fresh-finds — weekly shop"],
      body: "3 creators posted about Meadowbox on their own. Ask permission to run those posts as ads.",
      target: "3 creator posts", url: "https://adsmanager.facebook.com/adsmanager/manage/campaigns" },
    { sig: null, hasSig: false, accountId: "111004", type: "CAPI_CRM_SETUP", category: "Signals",
      stage: "mid_flight_recommendation", scope: "owned", lift: 3.5, objectKind: "pixels",
      object_ids: ["17841400008460060"], objectNames: ["harborfinch.example pixel"],
      body: "Website leads aren’t linked to your CRM yet. Connect them to find more high-quality leads.",
      target: "Lead tracking · CRM", url: "https://adsmanager.facebook.com/adsmanager/manage/campaigns" }
  ],
  scoreHistory: [ // Northwind Outdoors (act 111001) — terminal matches its score of 62
    { date: "Aug 05", score: 44 }, { date: "Aug 09", score: 45 }, { date: "Aug 13", score: 47 },
    { date: "Aug 17", score: 46 }, { date: "Aug 21", score: 49 }, { date: "Aug 25", score: 52 },
    { date: "Aug 29", score: 55 }, { date: "Sep 02", score: 58 }, { date: "Sep 06", score: 61 },
    { date: "Sep 10", score: 62 }
  ],
  changelog: [
    { date: "Sep 10", text: "+1.0 — refreshed 6 tired ads with new creative." },
    { date: "Sep 04", text: "+3.4 — switched on automatic placements." },
    { date: "Aug 27", text: "+2.8 — raised budget on the winning campaign (+$2,000/mo)." },
    { date: "Aug 18", text: "−1.2 — a draft campaign was paused; two recommendations expired and were re-checked." }
  ],
  signals: {
    goal: 75,
    datasets: [
      { id: "px_991", client: "Petalwick Beauty", domain: "petalwick.example", emq: 7.2, coverage: 34, freshness: "Hourly", serverShare: 41, acr: 32.9, autoMatch: "Email · Phone · IP", checks: "8/8 passing", updated: "12 min ago",
        trend: [5.4,5.6,5.9,5.8,6.0,6.1,6.2,6.0,6.2,6.2],
        events: [
          { name: "Purchase", vol: "31.8K", emq: 6.2, coverage: 34, fresh: "Hourly", keys: [["Email",100],["Phone",82],["IP address",99]], issue: "IP addresses don't match", affected: "19,567 of 31,830 events", fix: "Send the customer's real IP address from your server on every event." },
          { name: "AddToCart", vol: "12.4K", emq: 7.1, coverage: 52, fresh: "Real-time", keys: [["Email",96],["External ID",100]] },
          { name: "ViewContent", vol: "48.9K", emq: 8.4, coverage: 81, fresh: "Real-time", keys: [["Email",100]] }
        ] },
      { id: "px_992", client: "Harbor & Finch Hotels", domain: "harborfinch.example", emq: 8.1, coverage: 82, freshness: "Real-time", serverShare: 76, acr: 12.4, autoMatch: "Email · Phone", checks: "8/8 passing", updated: "6 min ago",
        trend: [7.4,7.6,7.5,7.8,7.9,8.0,8.0,8.1,8.1,8.1],
        events: [
          { name: "Purchase", vol: "22.1K", emq: 8.3, coverage: 84, fresh: "Real-time", keys: [["Email",100],["Phone",94]] },
          { name: "Lead", vol: "4.2K", emq: 7.9, coverage: 79, fresh: "Real-time", keys: [["Email",98],["Phone",88]] }
        ],
        offline: { composite: 8.8, match: 7.9, freq: 9.1, fresh: 8.2, email: 82, phone: 64, rec: "Email matching (82%) carries the score — capture phone at the till to lift matching past 8.5." } },
      { id: "px_993", client: "Northwind Outdoors", domain: "northwindoutdoors.example", emq: 5.1, coverage: 22, freshness: "Hourly", serverShare: 18, acr: 41.2, autoMatch: "Email only", checks: "5/8 passing", updated: "22 min ago",
        trend: [4.6,4.8,4.7,4.9,5.0,5.0,5.1,5.1,5.1,5.1],
        events: [
          { name: "Purchase", vol: "19.7K", emq: 4.9, coverage: 19, fresh: "Hourly", keys: [["Email",71],["IP address",64]], issue: "Server events arrive late", affected: "all server events", fix: "Switch the server connection to send events instantly." },
          { name: "AddToCart", vol: "8.3K", emq: 5.4, coverage: 26, fresh: "Hourly", keys: [["Email",78]] }
        ] },
      { id: "px_994", client: "Cobalt Works", domain: "cobaltworks.example", emq: 7.6, coverage: 68, freshness: "Real-time", serverShare: 63, acr: 18.7, autoMatch: "Email · Phone · IP", checks: "7/8 passing", updated: "9 min ago",
        trend: [6.9,7.0,7.2,7.3,7.4,7.5,7.6,7.6,7.6,7.6],
        events: [
          { name: "CompleteRegistration", vol: "6.1K", emq: 7.2, coverage: 64, fresh: "Real-time", keys: [["Email",100],["IP address",99]] },
          { name: "Lead", vol: "9.8K", emq: 8.0, coverage: 71, fresh: "Real-time", keys: [["Email",100]] }
        ] },
      { id: "px_995", client: "Ember Athletics", domain: "emberathletics.example", emq: 6.8, coverage: 57, freshness: "Real-time", serverShare: 55, acr: 24.3, autoMatch: "Email · IP", checks: "6/8 passing", updated: "15 min ago",
        trend: [6.1,6.3,6.4,6.5,6.6,6.7,6.8,6.8,6.8,6.8],
        events: [
          { name: "Purchase", vol: "21.1K", emq: 6.6, coverage: 55, fresh: "Real-time", keys: [["Email",97],["IP address",81]], issue: "IP addresses don't match", affected: "8,204 of 21,140 events", fix: "Send the customer's real IP address from your server on every event." },
          { name: "ViewContent", vol: "33.5K", emq: 7.0, coverage: 59, fresh: "Real-time", keys: [["Email",99]] }
        ] },
      { id: "px_996", client: "Meadowbox Grocers", domain: "meadowbox.example", emq: 8.9, coverage: 91, freshness: "Real-time", serverShare: 88, acr: 6.1, autoMatch: "Email · Phone", checks: "8/8 passing", updated: "4 min ago",
        trend: [8.5,8.6,8.7,8.7,8.8,8.8,8.9,8.9,8.9,8.9],
        events: [
          { name: "Purchase", vol: "27.9K", emq: 9.0, coverage: 92, fresh: "Real-time", keys: [["Email",100],["Phone",96]] },
          { name: "AddToCart", vol: "15.6K", emq: 8.8, coverage: 90, fresh: "Real-time", keys: [["Email",100]] }
        ] }
    ]
  },
  cathealth: {
    rules: [
      { t: "Alert on MUST_FIX diagnostics", sched: "Hourly", on: 1 },
      { t: "Alert when unmatched content-ID ratio tops 10%", sched: "Daily", on: 1 },
      { t: "Alert on CHECKOUT issues", sched: "Hourly", on: 0 }
    ],
    catalogs: [
      { id: "ct_501", client: "Petalwick Beauty", scope: "shared", name: "Summer 2026", items: 12480, match: 94, eventIds: 6330, unmatched: 380, events: [["Purchase",91],["AddToCart",95],["ViewContent",96]], lastUpdate: "2 hrs ago", schedule: "Replace: daily 02:00 · Update: hourly", added: 120, updated: 340, failed: 5, seed: 1, slope: 0.05, fields: [["Image",99],["Title",97],["Price",100],["Availability",100],["Brand",94],["Link",100],["Condition",99]],
        completeness: 96, missingImages: 41, missingDesc: 210, video: 63, outOfStock: 890,
        diagnostics: [
          { sev: "Must fix", type: "POLICY_VIOLATION", title: "Some products can't be advertised", affected: "14 items", fix: "Remove the flagged claims from those product descriptions, then re-check." },
          { sev: "Must fix", type: "CHECKOUT", title: "Checkout blocked on a few items", affected: "3 items", fix: "Fix the price and availability on the blocked items." },
          { sev: "Opportunity", type: "LOW_QUALITY_TITLE_AND_DESCRIPTION", title: "Weak titles and descriptions", affected: "312 items", fix: "Rewrite short titles with colour, size and material." },
          { sev: "Opportunity", type: "IMAGE_QUALITY", title: "Low-quality images", affected: "86 items", fix: "Replace images under 500px with sharper versions." }
        ] },
      { id: "ct_502", client: "Northwind Outdoors", scope: "owned", name: "Trail Gear", items: 8230, match: 71, eventIds: 8310, unmatched: 2410, events: [["Purchase",64],["AddToCart",72],["ViewContent",78]], lastUpdate: "6 hrs ago", schedule: "Replace: daily 02:00", added: 45, updated: 210, failed: 18, seed: 3, slope: 0.1, fields: [["Image",88],["Title",84],["Price",97],["Availability",96],["Brand",79],["Link",98],["Condition",92]],
        completeness: 81, missingImages: 620, missingDesc: 940, video: 12, outOfStock: 1204,
        diagnostics: [
          { sev: "Must fix", type: "EVENT_SOURCE_ISSUES", title: "Website sales aren't matching products", affected: "31% of sales", fix: "Add product IDs to the website purchase event." },
          { sev: "Must fix", type: "ATTRIBUTES_MISSING", title: "Missing product details", affected: "512 items", fix: "Fill in brand, colour and size on the flagged items." },
          { sev: "Must fix", type: "IMAGE_QUALITY", title: "Low-quality images", affected: "233 items", fix: "Replace images under 500px with sharper versions." },
          { sev: "Opportunity", type: "—", title: "Few products have video", affected: "88% without video", fix: "Add short clips to bestsellers first." }
        ] },
      { id: "ct_503", client: "Ember Athletics", scope: "shared", name: "SS26 Apparel", items: 5910, match: 88, eventIds: 5333, unmatched: 640, events: [["Purchase",85],["AddToCart",89],["ViewContent",91]], lastUpdate: "1 hr ago", schedule: "Replace: daily 02:00 · Update: hourly", added: 88, updated: 410, failed: 2, seed: 5, slope: -0.02, fields: [["Image",96],["Title",93],["Price",100],["Availability",99],["Brand",91],["Link",100],["Condition",97]],
        completeness: 93, missingImages: 96, missingDesc: 301, video: 71, outOfStock: 402,
        diagnostics: [
          { sev: "Must fix", type: "CHECKOUT", title: "Checkout blocked on a few items", affected: "7 items", fix: "Fix the price and availability on the blocked items." },
          { sev: "Opportunity", type: "LOW_QUALITY_TITLE_AND_DESCRIPTION", title: "Weak titles and descriptions", affected: "190 items", fix: "Rewrite short titles with colour, size and material." },
        ] },
      { id: "ct_504", client: "Meadowbox Grocers", scope: "owned", name: "Weekly Essentials", items: 3340, match: 97, eventIds: 3167, unmatched: 95, events: [["Purchase",96],["AddToCart",97],["ViewContent",98]], lastUpdate: "45 mins ago", schedule: "Replace: daily 02:00 · Update: hourly", added: 60, updated: 520, failed: 0, seed: 2, slope: 0.03, fields: [["Image",99],["Title",99],["Price",100],["Availability",100],["Brand",98],["Link",100],["Condition",100]],
        completeness: 99, missingImages: 8, missingDesc: 45, video: 40, outOfStock: 120,
        diagnostics: [
          { sev: "Opportunity", type: "ATTRIBUTES_MISSING", title: "Missing product details", affected: "45 items", fix: "Fill in brand and size on the flagged items." }
        ] }
    ]
  },
  tools: {
    qa: [
      { client: "Petalwick Beauty", checks: [
        { t: "Naming follows taxonomy", s: "pass" }, { t: "Budget caps set on all campaigns", s: "pass" },
        { t: "2 campaigns near daily budget limit", s: "review" }, { t: "1 ad disapproved", s: "review" } ],
        rows: [
          { obj: "Summer Glow Prospecting", id: "12030090101", kind: "Campaign", objective: "OUTCOME_SALES", status: "ACTIVE", budget: "$500/day", spend: "$486", pace: "97%" },
          { obj: "Summer Glow — Retargeting", id: "12030090102", kind: "Campaign", objective: "OUTCOME_SALES", status: "ACTIVE", budget: "$200/day", spend: "$188", pace: "94%" },
          { obj: "Disapproved ad — shade claim", id: "1202084000000099", kind: "Ad", objective: "—", status: "DISAPPROVED", budget: "—", spend: "—", pace: "—" } ] },
      { client: "Northwind Outdoors", checks: [
        { t: "Naming follows taxonomy", s: "pass" }, { t: "3 ad sets missing budget caps", s: "review" },
        { t: "Delivery status healthy", s: "pass" } ],
        rows: [
          { obj: "Fall Trail Launch", id: "12030090201", kind: "Campaign", objective: "OUTCOME_SALES", status: "ACTIVE", budget: "$350/day", spend: "$301", pace: "86%" },
          { obj: "Fall Trail — Broad (no cap)", id: "23850010101", kind: "Ad set", objective: "—", status: "ACTIVE", budget: "No cap", spend: "$142", pace: "—" } ] },
      { client: "Cobalt Works", checks: [
        { t: "Naming follows taxonomy", s: "pass" }, { t: "Budget caps set on all campaigns", s: "pass" },
        { t: "Delivery status healthy", s: "pass" } ],
        rows: [
          { obj: "Demo Requests Q3", id: "12030090001", kind: "Campaign", objective: "OUTCOME_LEADS", status: "ACTIVE", budget: "$400/day", spend: "$352", pace: "88%" } ] },
      { client: "Harbor & Finch Hotels", checks: [
        { t: "Naming follows taxonomy", s: "pass" }, { t: "Delivery status healthy", s: "pass" } ],
        rows: [
          { obj: "Winter Stays", id: "12030090401", kind: "Campaign", objective: "OUTCOME_SALES", status: "ACTIVE", budget: "$250/day", spend: "$201", pace: "80%" } ] },
      { client: "Ember Athletics", checks: [
        { t: "Naming follows taxonomy", s: "review" }, { t: "1 campaign over daily budget", s: "review" } ],
        rows: [
          { obj: "Gym Drop", id: "12030090501", kind: "Campaign", objective: "OUTCOME_SALES", status: "ACTIVE", budget: "$300/day", spend: "$318", pace: "106%" } ] },
      { client: "Meadowbox Grocers", checks: [
        { t: "Naming follows taxonomy", s: "pass" }, { t: "Delivery status healthy", s: "pass" } ],
        rows: [
          { obj: "Weekly Essentials", id: "12030090601", kind: "Campaign", objective: "OUTCOME_SALES", status: "ACTIVE", budget: "$150/day", spend: "$121", pace: "81%" } ] }
    ],
    qaRules: [
      { t: "Pause campaigns that overspend the daily budget", kind: "SCHEDULE", sched: "Daily 01:00", on: 1 },
      { t: "Alert on disapproved ads", kind: "SCHEDULE", sched: "Hourly", on: 1 },
      { t: "Alert on budget changes", kind: "TRIGGER (API-only)", sched: "Event-driven", on: 0 }
    ],
    valueSets: [
      { client: "Petalwick Beauty", setId: "vr_8801", accountId: "111003", scope: "shared", strategy: "LOWEST_COST_WITHOUT_CAP", setsUsed: 2, setsLimit: 6, name: "High-value customers", attached: 12, readonly: 0, readonlyWhy: "", rules: [
        { id: "r1", criteria: [{ t: "AGE", op: "CONTAINS", v: "25–44" }], sign: "INCREASE", value: 60 },
        { id: "r2", criteria: [{ t: "GENDER", op: "CONTAINS", v: "female" },{ t: "AGE", op: "CONTAINS", v: "25–44" }], sign: "DECREASE", value: 20 },
        { id: "r3", criteria: [{ t: "PLACEMENT", op: "CONTAINS", v: "instagram_reels" }], sign: "INCREASE", value: 15 } ] },
      { client: "Cobalt Works", setId: "vr_9142", accountId: "111002", scope: "owned", strategy: "COST_CAP", setsUsed: 1, setsLimit: 6, name: "Mobile audience value", attached: 4, readonly: 1, readonlyWhy: "Rule 2 has 3 criteria — sets with more than 2 criteria per rule are read-only in Ads Manager (API-edit only).", rules: [
        { id: "r1", criteria: [{ t: "DEVICE_PLATFORM", op: "CONTAINS", v: "mobile" }], sign: "INCREASE", value: 10 },
        { id: "r2", criteria: [{ t: "AGE", op: "CONTAINS", v: "25–44" },{ t: "DEVICE_PLATFORM", op: "CONTAINS", v: "mobile" },{ t: "LOCATION", op: "CONTAINS", v: "United Kingdom" }], sign: "INCREASE", value: 35 },
        { id: "r3", criteria: [{ t: "OMNI_CHANNEL", op: "CONTAINS", v: "online" }], sign: "INCREASE", value: 50 } ] }
    ],
    sigOpp: [
      { source: "petalwick.example", pixelId: "17841400008460056", spend: 84200, coverage: 34, upside: 32.9, webOnly: "18.2K events/wk", serverFired: "—", has1p: 1, unavailable: 0 },
      { source: "northwindoutdoors.example", pixelId: "17841400008460057", spend: 41200, coverage: 22, upside: 41.2, webOnly: "24.6K events/wk", serverFired: "—", has1p: 0, unavailable: 0 },
      { source: "emberathletics.example", pixelId: "17841400008460058", spend: 38900, coverage: 57, upside: 24.3, webOnly: "9.1K events/wk", serverFired: "Oct 6, 14:02", has1p: 1, unavailable: 0 },
      { source: "cobaltworks.example", pixelId: "17841400008460059", spend: 28700, coverage: 68, upside: 18.7, webOnly: "3.4K events/wk", serverFired: "Oct 7, 09:41", has1p: 1, unavailable: 0 }
    ],
    gateway: { domain: "capig.solutions-explorer.example.com", path: "Full", status: "Reachable", tokenExp: "7 hrs left of 10",
      users: [
        { email: "ops@solutions-explorer.example.com", role: "Admin", status: "Active" },
        { email: "ana@petalwick.example", role: "Viewer", status: "Invited" }
      ],
      tenants: [
        { name: "Petalwick Beauty", tenantId: "tn_01HA7K", pixels: 3, events: 1240318, lastRecv: "2 min ago", lastPub: "3 min ago", err: "—", recv: 1, pub: 1 },
        { name: "Harbor & Finch Hotels", tenantId: "tn_01HA7M", pixels: 2, events: 862440, lastRecv: "5 min ago", lastPub: "6 min ago", err: "—", recv: 1, pub: 1 },
        { name: "Northwind Outdoors", tenantId: "tn_01HA7Q", pixels: 2, events: 410205, lastRecv: "1 hr ago", lastPub: "1 hr ago", err: "—", recv: 1, pub: 1 },
        { name: "Ember Athletics", tenantId: "tn_01HA7T", pixels: 1, events: 388112, lastRecv: "3 hrs ago", lastPub: "—", err: "—", recv: 1, pub: 0 }
      ] },
    leads: [
      { client: "Harbor & Finch Hotels", appId: "4815162342", perm: 1, pageId: "104882019", formId: "7654321", subApp: 1, subPage: 1, wh: "healthy", werr: "—", test: 1, n7d: 312, last: "12 min ago", quota: "41K of 2.1M/day" },
      { client: "Cobalt Works", appId: "4815162342", perm: 1, pageId: "104883027", formId: "7654322", subApp: 1, subPage: 1, wh: "healthy", werr: "—", test: 0, n7d: 188, last: "1 hr ago", quota: "18K of 900K/day" },
      { client: "Ember Athletics", appId: "4815162342", perm: 1, pageId: "104884031", formId: "—", subApp: 1, subPage: 0, wh: "missing", werr: "—", test: 0, n7d: 0, last: "—", quota: "—" }
    ],
    batchJobs: [
      { name: "Price + stock sync", catalog: "ct_501", method: "UPDATE", items: 12480, chunks: "3 requests · ≤5,000 each", ok: 12412, fail: 68, status: "Done", handle: "h_88121" },
      { name: "Video attach pass", catalog: "ct_501", method: "UPDATE", items: 3210, chunks: "2 requests · ≤5,000 each", ok: 3198, fail: 12, status: "Done", handle: "h_88090" },
      { name: "New season upload", catalog: "ct_502", method: "CREATE", items: 842, chunks: "1 request", ok: 0, fail: 0, status: "Polling", handle: "h_88133", progress: 64 }
    ],
    feeds: [
      { catalog: "ct_501", name: "Primary feed", replace: "Daily 02:00", update: "Hourly", at: "1 hr ago", added: 120, updated: 340, failed: 5,
        errors: [["Line 8821", "gtin invalid — warning"], ["Line 9044", "image_url unreachable — fatal (×5)"]] },
      { catalog: "ct_502", name: "Primary feed", replace: "Daily 02:00", update: "—", at: "6 hrs ago", added: 45, updated: 210, failed: 18,
        errors: [["Line 1207", "price missing — fatal (×18)"]] }
    ],
    creators: [
      { name: "@glow-by-mara", platform: "Instagram", followers: "210K", followersN: 210400, eng: "4.2%", engN: 4.2, reach: "88K", audience: "UK 25–34 · 68% women", deals: "2 past deals", country: "United Kingdom", bucket: "100K–500K", interests: ["Beauty","Skincare"], onboarded: "Advanced ✓", stage: "Ready to boost", shortlisted: 1 },
      { name: "@trail-with-tom", platform: "Instagram", followers: "96K", followersN: 96400, eng: "5.8%", engN: 5.8, reach: "41K", audience: "UK 18–34 · 61% men", deals: "1 past deal", country: "United Kingdom", bucket: "50K–100K", interests: ["Outdoors","Fitness"], onboarded: "Advanced ✓", stage: "Permission granted", shortlisted: 1 },
      { name: "@city-eats-june", platform: "Facebook", followers: "340K", followersN: 340200, eng: "3.1%", engN: 3.1, reach: "120K", audience: "London · 55% women", deals: "New", country: "United Kingdom", bucket: "100K–500K", interests: ["Food","Travel"], onboarded: "Pending", stage: "Shortlisted", shortlisted: 1 },
      { name: "@fit-with-ana", platform: "Instagram", followers: "480K", followersN: 480100, eng: "2.7%", engN: 2.7, reach: "190K", audience: "UK 25–44 · 52% women", deals: "3 past deals", country: "United Kingdom", bucket: "100K–500K", interests: ["Fitness","Apparel"], onboarded: "Advanced ✓", stage: "Live as ad", shortlisted: 1 },
      { name: "@harbor-stays", platform: "Facebook", followers: "58K", followersN: 58300, eng: "6.4%", engN: 6.4, reach: "22K", audience: "UK 25–44 · 60% women", deals: "New", country: "United Kingdom", bucket: "50K–100K", interests: ["Travel","Hotels"], onboarded: "Pending", stage: "Permission requested", shortlisted: 1 },
      { name: "@saas-talks", platform: "Instagram", followers: "120K", followersN: 120800, eng: "3.9%", engN: 3.9, reach: "47K", audience: "UK 25–44 · 70% men", deals: "1 past deal", country: "United Kingdom", bucket: "100K–500K", interests: ["Business","SaaS"], onboarded: "Advanced ✓", stage: "Shortlisted", shortlisted: 1 }
    ],
    posts: [
      { creator: "@glow-by-mara", cap: "Summer glow routine", plat: "Instagram", type: "Reel", media: "BRANDED", views: "105K", likes: "15.2K", reach: "90K", comments: "1.1K", shares: "640", elig: "AD_READY", perm: "granted", usage: "NEVER_USED", ready: 1, rec: 1, via: "pipeline", live: 0, author: "Mara J.", created: "Sep 28" },
      { creator: "@glow-by-mara", cap: "New shade drop", plat: "Instagram", type: "Post", media: "BRANDED", views: "—", likes: "8.1K", reach: "—", comments: "420", shares: "96", elig: "NEEDS_ATTENTION", perm: "none", usage: "NEVER_USED", ready: 0, blocker: "Needs permission from creator", via: "native", live: 0, author: "Mara J.", created: "Oct 2" },
      { creator: "@trail-with-tom", cap: "Trail test", plat: "Instagram", type: "Reel", media: "PRODUCT", views: "62K", likes: "9.4K", reach: "51K", comments: "730", shares: "310", elig: "AD_READY", perm: "granted", usage: "NEVER_USED", ready: 1, rec: 0, via: "native", live: 0, author: "Tom R.", created: "Sep 30" },
      { creator: "@city-eats-june", cap: "Weekend menu", plat: "Facebook", type: "Post", media: "UGC", views: "—", likes: "3.2K", reach: "44K", comments: "190", shares: "88", elig: "NEEDS_ATTENTION", perm: "none", usage: "NEVER_USED", ready: 0, blocker: "Needs permission from creator", via: "native", live: 0, author: "June C.", created: "Oct 1" },
      { creator: "@fit-with-ana", cap: "Gym edit", plat: "Instagram", type: "Reel", media: "BRANDED", views: "210K", likes: "18K", reach: "175K", comments: "2.3K", shares: "1.1K", elig: "AD_READY", perm: "granted", usage: "ACTIVE", ready: 1, rec: 1, via: "pipeline", live: 1, author: "Ana F.", created: "Sep 25" },
      { creator: "@harbor-stays", cap: "Suite tour", plat: "Facebook", type: "Post", media: "COLLAB", views: "—", likes: "2.1K", reach: "30K", comments: "140", shares: "52", elig: "NEEDS_ATTENTION", perm: "pending", usage: "NEVER_USED", ready: 0, blocker: "Waiting on creator permission", via: "native", live: 0, author: "Harbor Stays", created: "Oct 3" },
      { creator: "@city-eats-june", cap: "Bakery morning", plat: "Instagram", type: "Reel", media: "COLLAB", views: "48K", likes: "6.3K", reach: "39K", comments: "510", shares: "204", elig: "NEEDS_ATTENTION", perm: "pending", usage: "NEVER_USED", ready: 0, blocker: "Tagged partner needs to approve", via: "pipeline", live: 0, author: "June C.", created: "Oct 4" },
      { creator: "@trail-with-tom", cap: "Gear list", plat: "Instagram", type: "Post", media: "UGC", views: "—", likes: "4.1K", reach: "—", comments: "260", shares: "71", elig: "AD_READY", perm: "granted", usage: "NEVER_USED", ready: 1, rec: 0, via: "native", live: 0, author: "Tom R.", created: "Oct 5" }
    ],
    adCodes: [
      { code: "AC-8821-X", creator: "@trail-with-tom", status: "Shared by creator" },
      { code: "AC-8830-M", creator: "@glow-by-mara", status: "Used in 1 ad" }
    ],
    approvedCreators: ["@glow-by-mara", "@trail-with-tom", "@fit-with-ana"],
    pipeline: [
      { cap: "Suite tour cutdown", status: "Label resolved · scheduled" },
      { cap: "Shade drop teaser", status: "Label pending" }
    ],
    rateLimit: { used: 12, cap: 100 },
    reels: [
      { name: "Summer Glow cutdown", ad: "1203045678901234", plat: "IG", ratio: "9:16", audio: 1, safe: 1, video: 1, impr: "412K", ready: 1 },
      { name: "Trail launch teaser", ad: "1203045678901235", plat: "IG", ratio: "9:16", audio: 0, safe: 1, video: 1, impr: "188K", ready: 0 },
      { name: "Hotel tour reel", ad: "1203045678901236", plat: "FB", ratio: "4:5", audio: 1, safe: 0, video: 1, impr: "230K", ready: 0 },
      { name: "Gym drop edit", ad: "1203045678901237", plat: "IG", ratio: "9:16", audio: 1, safe: 1, video: 1, impr: "640K", ready: 1 },
      { name: "Demo day recap", ad: "1203045678901238", plat: "FB", ratio: "1:1", audio: 0, safe: 0, video: 0, impr: "96K", ready: 0 }
    ],
    aiFeat: [
      { enum: "image_background_gen", t: "Backgrounds", d: "New backdrops for product shots", ai: 1, elig: "eligible", on: 1 },
      { enum: "text_optimizations", t: "Text improvements", d: "Stronger headlines from your copy", ai: 0, elig: "eligible", on: 1 },
      { enum: "creative_stickers", t: "Stickers", d: "Seasonal stickers on product shots", ai: 1, elig: "eligible", on: 0 },
      { enum: "add_text_overlay", t: "Overlays", d: "Price and offer stickers", ai: 0, elig: "eligible", on: 0 },
      { enum: "music", t: "Music", d: "Trending audio on Reels", ai: 0, elig: "eligible", on: 1 },
      { enum: "image_uncrop", t: "Expand image", d: "Fill every placement size", ai: 1, elig: "ineligible for 1 ad", on: 0 }
    ],
    aiAds: [
      { id: "1203099888777666", name: "Summer Glow Prospecting — ad 3", src: "CREATIVE_FATIGUE", status: "PAUSED" },
      { id: "1203099888777667", name: "Trail Launch — ad 1", src: "CREATIVE_LIMITED", status: "PAUSED" }
    ],
    fatigue: [
      { ad: "Summer Glow Prospecting", id: "1202084000000001", client: "Petalwick Beauty", freq: "4.8", drop: "clicks down 31%", wasted: "$1,240", src: "webhook", when: "12 min ago" },
      { ad: "Trail Launch Broad", id: "1202084000000002", client: "Northwind Outdoors", freq: "4.1", drop: "clicks down 22%", wasted: "$860", src: "daily check", when: "6 hrs ago" },
      { ad: "Demo Requests Q3", id: "1202084000000003", client: "Cobalt Works", freq: "3.9", drop: "clicks down 18%", wasted: "$540", src: "webhook", when: "1 hr ago" },
      { ad: "Hotel Winter Push", id: "1202084000000004", client: "Harbor & Finch Hotels", freq: "3.6", drop: "clicks down 12%", wasted: "$310", src: "daily check", when: "6 hrs ago" }
    ],
    experiments: [
      { name: "Creative refresh vs control", kind: "SPLIT_TEST", id: "ST-11881", detail: "Women 25–34 over-index +6% (demographics only — no results on split tests)", win: null },
      { name: "Reels vs feed placement", kind: "SPLIT_TEST", id: "ST-11877", detail: "18–24 reach skew +11% on the Reels cell", win: null },
      { name: "Broad vs interest targeting", kind: "SPLIT_TEST", id: "ST-11870", detail: "No demographic skew detected yet", win: null },
      { name: "New landing page", kind: "LIFT", id: "CL-4402", detail: "+11.8% conversions", win: 1 },
      { name: "Video vs static", kind: "SPLIT_TEST_V2", id: "CT-2201", detail: "3 cells · 1 ad each · cooldown observed", win: 1 }
    ],
    robyn: {
      pipeline: { lastPull: "Oct 6, 23:40", status: "Job Completed", window: "90 days · level=adset", validation: "MAPE 8.2% · selected model v14" },
      channels: [
        { c: "Social", obj: "OUTCOME_SALES", spend: 42, contrib: 48 },
        { c: "Search", obj: "OUTCOME_LEADS", spend: 31, contrib: 29 },
        { c: "Video", obj: "OUTCOME_AWARENESS", spend: 18, contrib: 16 },
        { c: "Display", obj: "OUTCOME_TRAFFIC", spend: 9, contrib: 7 }
      ],
      scenarios: { Cautious: "Shift ≤5 pts per channel", Balanced: "Follow modelled returns", Bold: "Concentrate on the top channel" },
      forecast: { Cautious: "+3.1% results", Balanced: "+5.4% results", Bold: "+7.9% results" },
      rec: {
        Cautious: [38, 33, 19, 10],
        Balanced: [44, 30, 17, 9],
        Bold: [50, 27, 15, 8]
      }
    },
    reservations: [
      { id: "RF-77120", a: "UK 25–44 · Beauty", dates: "Nov 3 – Nov 30", reach: "2.1M", freq: "6.2", impr: "13.0M", budget: "$18,000", cpm: "$8.57", mode: "Reach", cap: "2 / 7 days", status: "SUCCESS", reserved: 0 },
      { id: "RF-77121", a: "UK 18–34 · Apparel", dates: "Nov 3 – Dec 1", reach: "3.4M", freq: "4.8", impr: "16.3M", budget: "$22,000", cpm: "$6.47", mode: "Reach", cap: "2 / 7 days", status: "SUCCESS", reserved: 0 },
      { id: "RF-77119", a: "London · Travel", dates: "Oct 20 – Nov 16", reach: "980K", freq: "8.1", impr: "7.9M", budget: "$12,500", cpm: "$12.76", mode: "Reach", cap: "3 / 7 days", status: "SUCCESS", reserved: 1 }
    ],
    warehouse: { synced: "Today 06:00", rows: "4.2M", level: "adset",
      jobs: [
        { name: "Nightly adset pull", status: "Job Completed", at: "Today 06:00" },
        { name: "Breakdown backfill", status: "Job Completed", at: "Today 06:20" }
      ],
      trend: [12.1,13.4,12.8,14.2,15.1,13.9,12.4,13.1,14.8,15.6,14.4,13.7,15.2,14.9],
      byDevice: [
        { d: "Mobile", spend: 268400, results: 18940 },
        { d: "Desktop", spend: 131200, results: 9180 },
        { d: "Tablet", spend: 21400, results: 1510 }
      ],
      byPlatform: [
        { d: "Facebook", spend: 231500, results: 16310 },
        { d: "Instagram", spend: 169800, results: 12040 },
        { d: "Audience Network", spend: 19700, results: 1280 }
      ],
      report: [
        { client: "Petalwick Beauty", spend: 127800, results: 9214, cpa: "$13.87" },
        { client: "Cobalt Works", spend: 91500, results: 4102, cpa: "$22.31" },
        { client: "Harbor & Finch Hotels", spend: 63400, results: 5830, cpa: "$10.88" },
        { client: "Ember Athletics", spend: 58900, results: 4471, cpa: "$13.17" },
        { client: "Northwind Outdoors", spend: 48200, results: 3108, cpa: "$15.51" },
        { client: "Meadowbox Grocers", spend: 31200, results: 2905, cpa: "$10.74" }
      ] },
    targeting: [
      { t: "Trail running", type: "Interest", key: "6003139266467", path: "Interests > Fitness > Running", size: "8.4M", n: 8.4 },
      { t: "Skincare enthusiasts", type: "Interest", key: "6003020834693", path: "Interests > Beauty > Skincare", size: "12.1M", n: 12.1 },
      { t: "Boutique hotels", type: "Behavior", key: "6002714895372", path: "Behaviors > Travel > Frequent travellers", size: "3.2M", n: 3.2 },
      { t: "Marathon training", type: "Interest", key: "6003301124788", path: "Interests > Fitness > Running", size: "5.6M", n: 5.6 },
      { t: "Organic groceries", type: "Interest", key: "6002956710234", path: "Interests > Food > Organic", size: "6.9M", n: 6.9 },
      { t: "SaaS founders", type: "Behavior", key: "6004109822331", path: "Behaviors > Business > Small business", size: "1.1M", n: 1.1 },
      { t: "Yoga", type: "Interest", key: "6003011558902", path: "Interests > Fitness > Yoga", size: "15.3M", n: 15.3 },
      { t: "Luxury travel", type: "Behavior", key: "6002822445177", path: "Behaviors > Travel > Luxury", size: "4.7M", n: 4.7 }
    ],
    audiences: { tos: 1, lists: [
      { id: "CA-88101", name: "Spring buyers", size: "84,200", sizeN: 84200, matched: "65,676", match: "78%", fresh: "2 days ago", schema: ["EMAIL","PHONE"] },
      { id: "CA-88102", name: "High-value customers", size: "36,900", sizeN: 36900, matched: "30,996", match: "84%", fresh: "5 days ago", schema: ["EMAIL","PHONE","GEN"] },
      { id: "CA-88103", name: "Newsletter subs", size: "128,400", sizeN: 128400, matched: "88,596", match: "69%", fresh: "1 week ago", schema: ["EMAIL"] },
      { id: "CA-88104", name: "Past event buyers", size: "12,750", sizeN: 12750, matched: "10,328", match: "81%", fresh: "2 weeks ago", schema: ["EMAIL","PHONE","DOBY"] }
    ],
    lookalikes: [
      { id: "LA-9102", name: "Spring buyers 1%", seed: "CA-88101", size: "2.1M" }
    ] },
  },
  catitems: {
    ct_501: [
      { n: "Glow Serum 30ml", p: 48, a: "In stock", img: 1, desc: 1, m: 1 },
      { n: "Matte Lipstick Rouge", p: 24, a: "In stock", img: 0, desc: 1, m: 1, err: "ATTRIBUTES_MISSING: image_url" },
      { n: "Hydra Cream 50ml", p: 36, a: "Available for order", img: 1, desc: 0, m: 1, err: "ATTRIBUTES_MISSING: description" },
      { n: "Eye Palette Nude", p: 42, a: "In stock", img: 1, desc: 1, m: 0, ev: "Purchase", err: "EVENT_SOURCE_ISSUES: content_ids" },
      { n: "Micellar Water 200ml", p: 18, a: "Out of stock", img: 1, desc: 0, m: 1 },
      { n: "SPF 50 Fluid", p: 29, a: "In stock", img: 0, desc: 0, m: 0, ev: "Purchase", err: "ATTRIBUTES_MISSING: image_url, description" },
      { n: "Night Repair Oil", p: 55, a: "In stock", img: 1, desc: 1, m: 1 },
      { n: "Blush Duo Peony", p: 27, a: "In stock", img: 1, desc: 1, m: 1 },
      { n: "Setting Spray 100ml", p: 22, a: "Discontinued", img: 0, desc: 1, m: 0, ev: "AddToCart", err: "EVENT_SOURCE_ISSUES: content_ids" },
      { n: "Mascara Volume Noir", p: 26, a: "In stock", img: 1, desc: 0, m: 1, err: "LOW_QUALITY_TITLE_AND_DESCRIPTION" }
    ],
    ct_502: [
      { n: "Trail Backpack 40L", p: 120, a: "In stock", img: 1, desc: 1, m: 1 },
      { n: "Down Jacket Ember", p: 210, a: "In stock", img: 0, desc: 0, m: 0, ev: "Purchase", err: "ATTRIBUTES_MISSING: image_url, description" },
      { n: "Hiking Boots Ridge", p: 150, a: "In stock", img: 1, desc: 0, m: 1 },
      { n: "Tent 2P Summit", p: 260, a: "Out of stock", img: 1, desc: 1, m: 0, ev: "Purchase" },
      { n: "Insulated Bottle 1L", p: 32, a: "In stock", img: 0, desc: 1, m: 1 },
      { n: "Trekking Poles", p: 70, a: "Available for order", img: 1, desc: 0, m: 0, ev: "AddToCart", err: "ATTRIBUTES_MISSING: description" },
      { n: "Headlamp 400lm", p: 45, a: "In stock", img: 1, desc: 1, m: 1 },
      { n: "Camp Stove Mini", p: 90, a: "In stock", img: 0, desc: 0, m: 1 }
    ],
    ct_503: [
      { n: "Aero Tee", p: 45, a: "In stock", img: 1, desc: 1, m: 1 },
      { n: "Court Shorts", p: 55, a: "In stock", img: 0, desc: 1, m: 1 },
      { n: "Knit Runner", p: 130, a: "In stock", img: 1, desc: 0, m: 1 },
      { n: "Yoga Legging", p: 75, a: "In stock", img: 1, desc: 1, m: 0, ev: "Purchase" },
      { n: "Windbreaker", p: 110, a: "In stock", img: 0, desc: 0, m: 0, ev: "ViewContent" },
      { n: "Gym Duffel", p: 65, a: "In stock", img: 1, desc: 1, m: 1 },
      { n: "Crew Socks 3pk", p: 20, a: "In stock", img: 1, desc: 0, m: 1 },
      { n: "Cap with moisture-wicking fabric", p: 30, a: "In stock", img: 1, desc: 1, m: 1 }
    ],
    ct_504: [
      { n: "Oat Mylk 1L", p: 4, a: "In stock", img: 1, desc: 1, m: 1 },
      { n: "Sourdough 800g", p: 5, a: "In stock", img: 1, desc: 0, m: 1 },
      { n: "Avocado 4pk", p: 6, a: "In stock", img: 1, desc: 1, m: 1 },
      { n: "Greek Yogurt", p: 5, a: "In stock", img: 0, desc: 0, m: 0, ev: "Purchase" },
      { n: "Honey 340g", p: 8, a: "In stock", img: 1, desc: 1, m: 1 },
      { n: "Eggs 10pk", p: 4, a: "Out of stock", img: 1, desc: 1, m: 1 }
    ]
  },
  catalogue: [
    { grp: "Foundational", name: "Opportunity Score Dashboard", desc: "One tool in four layers — see, focus, apply, prove — across every client.", status: "live", link: "#/opportunity/observe" },
    { grp: "Foundational", name: "Quality Assurance", desc: "Naming, structure and policy checks before anything launches.", status: "live", link: "#/foundational/qa" },
    { grp: "Performance", name: "Value Rules Engine", desc: "Rules that steer spending toward your most valuable customers.", status: "live", link: "#/performance/value-rules" },
    { grp: "Signals", name: "Signals Opportunity Dashboard", desc: "Spot gaps in tracking and see what fixing them is worth.", status: "live", link: "#/signals/opportunity" },
    { grp: "Signals", name: "Signals Health Dashboard", desc: "Match quality, coverage and fixes for every tracking source.", status: "live", link: "#/signals/health" },
    { grp: "Signals", name: "CAPI Gateway Control Panel", desc: "Tenants, users and pixels on the Gateway (Control Plane API).", status: "live", link: "#/signals/gateway" },
    { grp: "Leads", name: "Leads Retrieval Set-up & Checker", desc: "Lead-form connections, plus checks that leads reach your CRM.", status: "live", link: "#/leads/checker" },
    { grp: "Catalogue", name: "Catalogue Health Dashboard", desc: "Match rate, diagnostics and product checks for every catalogue.", status: "live", link: "#/catalogue/health" },
    { grp: "Catalogue", name: "Catalogue Batch & Feed Optimiser", desc: "Batch item jobs, feed uploads and video attach.", status: "live", link: "#/catalogue/optimiser" },
    { grp: "Creators", name: "Creator Discovery & Partnership Ads", desc: "Find creators, agree usage, and turn posts into ads — step by step.", status: "live", link: "#/creators/discovery" },
    { grp: "Creative", name: "Reels Performant Creative Dashboard", desc: "Your best creatives, ready for Reels.", status: "live", link: "#/creative/reels" },
    { grp: "Creative", name: "AI Creative Enhancer", desc: "One-click backgrounds, better text and visual touch-ups.", status: "live", link: "#/creative/ai-enhancer" },
    { grp: "Creative", name: "Creative Fatigue Notifier", desc: "Alerts when ads wear out, with refresh tasks.", status: "live", link: "#/creative/fatigue" },
    { grp: "Measurement", name: "Experiment Analysis", desc: "Split-test, lift and creative-test results.", status: "live", link: "#/measurement/experiments" },
    { grp: "Measurement", name: "Marketing Mix Modelling (Robyn)", desc: "Budget scenarios powered by market modelling.", status: "live", link: "#/measurement/robyn" },
    { grp: "Miscellaneous", name: "Reservation Planner", desc: "Plan reserved-reach campaigns.", status: "live", link: "#/misc/reservations" },
    { grp: "Miscellaneous", name: "Insights Data Warehouse & Dashboard", desc: "Nightly performance sync into your warehouse and dashboards.", status: "live", link: "#/misc/warehouse" },
    { grp: "Miscellaneous", name: "Targeting & Reach Estimate", desc: "Audience sizing and expected reach.", status: "live", link: "#/misc/targeting" },
    { grp: "Miscellaneous", name: "Audience Uploader", desc: "Secure customer-list uploads and refreshes.", status: "live", link: "#/misc/audiences" }
  ]
};
