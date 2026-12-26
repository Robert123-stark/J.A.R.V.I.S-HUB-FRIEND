/* J.A.R.V.I.S. Command Hub v0.1.77 BETA — Data & Version Module */

window.JCH_APP_VERSION = "v0.1.77 BETA";

window.JCH_STORAGE_KEY_COLLABS = "jch_ff_collabs_v55";

window.JCH_STORAGE_KEY_OWNED = "jch_collab_owned_v28";
// Module: jch-wendys-holiday-box-v44c
(function () {
  "use strict";
  const WENDYS_HOLIDAY_BOX_DATA = [
    {
      cat: "Merch — Retro Knit Beanies",
      thumbs: ["assets/images/collabs/collab-01.jpg", "assets/images/collabs/collab-02.jpg", "assets/images/collabs/collab-03.jpg", "assets/images/collabs/collab-04.jpg"],
      items: [
        "Classic Wendy's Beanie — cream with red Wendy's script & red/yellow stripes",
        "Where's the Beef? Beanie — red with yellow 1984 ad-campaign slogan",
        "Biggie Beanie — yellow with red BIGGIE text",
        "Frosty Beanie — blue with white Frosty text & red/white pom-pom"
      ]
    },
    {
      cat: "Boxes",
      items: [
        "Retro Solarium Dining Room Holiday Box (snowy roof, wreaths & curved sunroom art)"
      ]
    },
    {
      cat: "Menu Items",
      items: [
        "Holiday Box Meal (Dave's Double or 10-pc Crispy/Spicy Nuggets + small fries + small drink, ~$11.99)",
        "Peppermint Frosty Swirl (vanilla or chocolate Frosty swirled with peppermint sauce)",
        "Peppermint Brownie Frosty Fusion (vanilla or chocolate Frosty with peppermint sauce & brownie pieces)"
      ]
    }
  ];

  function _ensureWendysHolidayTile() {
    const titleEl = document.getElementById("detailTitle");
    if (!titleEl || titleEl.textContent.toLowerCase().indexOf("wendy") === -1) return;
    const db = document.getElementById("detailBody");
    if (!db) return;
    const topList = db.querySelector(":scope > .ff-subtile-list");
    if (!topList || topList.querySelector('[data-collab-key="wendys-holiday-box"]')) return;

    const prevTile = Array.prototype.slice.call(topList.children).find(function (el) {
      const t = (el.textContent || "").toLowerCase();
      return el.classList && el.classList.contains("ff-subtile") && t.indexOf("previous") !== -1;
    });

    const ownedKey = window.JCH_STORAGE_KEY_OWNED || "jch_collab_owned_v28";
    const ownedMap = (typeof loadJSON === "function")
      ? (loadJSON(ownedKey, {}) || {})
      : (function () { try { return JSON.parse(localStorage.getItem(ownedKey) || "{}") || {}; } catch (_) { return {}; } })();
    const totalCount = WENDYS_HOLIDAY_BOX_DATA.reduce(function (s, g) { return s + g.items.length; }, 0);

    let catsHtml = "";
    WENDYS_HOLIDAY_BOX_DATA.forEach(function (group) {
      if (!group.items.length) return; // auto-omit empty categories
      let cOwned = 0, cSkip = 0;
      const rows = group.items.map(function (it, idx) {
        const key = "wendys-holiday-box::" + group.cat + "::" + idx;
        const rawSt = ownedMap[key];
        const st = rawSt === true || rawSt === "owned" ? "owned" : (rawSt === "skip" ? "skip" : "need");
        if (st === "owned") cOwned++;
        else if (st === "skip") cSkip++;
        const badge = st === "owned" ? "&#10003; OWNED" : (st === "skip" ? "SKIP" : "NEED");
        const cls = st === "owned" ? " is-owned" : (st === "skip" ? " is-skip" : "");
        const _tSrc = (group.thumbs && group.thumbs[idx]) ? group.thumbs[idx] : '';
        const _tHtml = _tSrc
          ? '<img class="ff-item-thumb ff-zoomable is-white-studio" style="background:#ffffff;" src="' + _tSrc + '" alt="' + it + '" data-lb-title="' + it + '" data-lb-badge="' + group.cat + '" data-lb-sub="Wendy\'s · ' + badge.replace('&#10003; ', '') + '" data-lb-desc="' + it + ' — Wendy\'s Holiday Box Meal (Nov 16, 2026). Tap outside or × to close." title="Tap to expand photo">'
          : '';
        return '<div class="ff-owned-item' + cls + '" data-owned-key="' + key + '" data-owned-chain="wendys-holiday-box">' +
          _tHtml +
          '<span class="ff-item-text">' + it + '</span>' +
          '<button type="button" class="ff-owned-badge" aria-label="Toggle item status">' + badge + '</button>' +
        '</div>';
      }).join("");
      const cTot = group.items.length;
      const cMiss = Math.max(0, cTot - cOwned - cSkip);
      const cPct = cTot ? Math.round((cOwned / cTot) * 100) : 0;
      const cDone = (cMiss === 0 && cOwned > 0);
      catsHtml += '<div class="ff-cat-card ff-subtile is-collapsed">' +
        '<button type="button" class="ff-cat-head-btn" data-toggle-cat="1">' +
          '<div class="ff-subtile-left"><div class="ff-subtile-meta">' +
            '<span class="ff-subtile-title" style="font-size:0.86rem;">' + group.cat + ' (' + cTot + ')' +
              (cDone ? '<span class="ff-subtile-complete">COLLECTION COMPLETE</span>' : '') +
            '</span>' +
            '<span class="ff-subtile-counts">Owned: ' + cOwned + '/' + cTot + ' &middot; Missing: ' + cMiss + ' &middot; Skipped: ' + cSkip + ' (' + cPct + '%)</span>' +
            '<div class="ff-subtile-bar"><div class="ff-subtile-fill" style="width:' + cPct + '%;"></div></div>' +
          '</div></div>' +
          '<span class="ff-subtile-chev">&#8250;</span>' +
        '</button>' +
        '<div class="ff-subtile-body"><div class="ff-owned-list">' + rows + '</div></div>' +
      '</div>';
    });

    const wTile = document.createElement("div");
    wTile.className = "ff-subtile is-collapsed";
    wTile.setAttribute("data-collab-key", "wendys-holiday-box");
    wTile.innerHTML =
      '<button type="button" class="ff-subtile-head">' +
        '<div style="display:flex;flex-direction:column;gap:3px;min-width:0;flex:1;">' +
          '<span class="ff-subtile-title">Holiday Box Meal (4 Retro Knit Beanies)</span>' +
          '<span class="ff-subtile-meta">Launched Nov 16, 2026 &bull; ' + totalCount + ' items (Beanies, Box &amp; Frostys)</span>' +
        '</div>' +
        '<span class="ff-subtile-chev">&#8250;</span>' +
      '</button>' +
      '<div class="ff-subtile-body"><div class="ff-subtile-list">' + catsHtml + '</div></div>';

    topList.insertBefore(wTile, prevTile || null);
  }

  const db = document.getElementById("detailBody");
  if (db) {
    /* v0.1.77: MutationObserver removed — invoked deterministically inside openDetail("collab-chain", "wendys") */
  }
  window._ensureWendysHolidayTile = _ensureWendysHolidayTile;
  window._WENDYS_HOLIDAY_BOX_DATA_V44C = WENDYS_HOLIDAY_BOX_DATA;
})();




/* === v0.1.77 BETA: Extracted Static Data Constants (moved from app.js) === */

window.SCHEDULES = [
    {
      id: "sched-briefing",
      title: "Deliver daily morning briefing",
      tag: "Daily",
      icon: "clock",
      short: "Morning window (Tucson time) • Calendar, unread Gmail, Tasks, and weather digest.",
      cadence: "Daily",
      window: "Morning window • Tucson time (MST)",
      status: "Active",
      scope: "Google Calendar, unread Gmail highlights, Google Tasks, and local Tucson weather.",
      details: [
        "Runs automatically each morning in Tucson time without needing a prompt.",
        "Summarizes scheduled Calendar events, priority unread Gmail messages, and active Tasks.",
        "Pairs your agenda with the day's Tucson weather snapshot so mornings start clear."
      ]
    },
    {
      id: "sched-notebook",
      title: "Send daily notebook check-in",
      tag: "Daily",
      icon: "book",
      short: "Morning window (Tucson time) • 30-minute Daily Notebook planning nudge.",
      cadence: "Daily",
      window: "Morning window • Tucson time (MST)",
      status: "Active",
      scope: "Gentle morning reminder to fill out the 30-minute Daily Notebook time blocks.",
      details: [
        "Prompts you each morning to map out the 35 ruled lines (6:00 AM–11:00 PM).",
        "Pairs directly with the Daily Notebook — 30-Minute Time Manager card in this thread.",
        "Designed to keep daily time-blocking lightweight and repeatable."
      ]
    },
    {
      id: "sched-unsub",
      title: "Generate weekly unsubscribe report",
      tag: "Weekly • Thu",
      icon: "mail",
      short: "Thursdays, daytime (Tucson time) • Surfaces noisy senders for quick inbox cleanup.",
      cadence: "Weekly on Thursdays",
      window: "Daytime • Tucson time (MST)",
      status: "Active",
      scope: "Reviews recurring bulk mail and promotional senders to keep your inbox lean.",
      details: [
        "Runs every Thursday during daytime hours in Tucson time.",
        "Flags repeat newsletters, social alerts, and promo lists that sneak back in after the Dec 17–18 sweep.",
        "Helps maintain zero clutter across social, news, and insurance quote ads."
      ]
    }
  ];

window.APPS = [
    {
      id: "app-focus",
      title: "Focus Cockpit",
      tag: "Chat App Card",
      icon: "focus",
      short: "One-Task Spotlight, circular timer (15m/25m/45m/5m Break/custom), muteable chime, queue & streak.",
      threadNote: "This interactive app lives as a card inside this chat thread — scroll up to launch it directly whenever you want to run a focus sprint.",
      specs: [
        { k: "Timer Presets", v: "15m, 25m, 45m, 5m Break, Custom" },
        { k: "Audio", v: "Muteable completion chime" },
        { k: "Core Panels", v: "One-Task Spotlight, Daily Queue, Distraction Parking Lot" },
        { k: "Tracking", v: "Live streak counter" }
      ],
      features: [
        "Locks attention on a single active task inside the One-Task Spotlight.",
        "Circular countdown ring with quick-switch presets or custom durations.",
        "Distraction Parking Lot captures off-topic thoughts without derailing the timer.",
        "Built-in streak counter rewards completed sessions."
      ],
      checklist: [
        "Load your single top task into the Spotlight",
        "Pick a 15m, 25m, or 45m block (or custom minutes)",
        "Jot stray thoughts into the Distraction Parking Lot",
        "Toggle chime mute as needed and finish with a 5m break"
      ]
    },
    {
      id: "app-camry-diag",
      title: "2002 Toyota Camry — Roadside Diagnostic Checklist",
      tag: "Chat App Card",
      icon: "car",
      short: "XV30 2.4L 2AZ-FE & 3.0L 1MZ-FE fuses, relays, intake boot & MAF checks, plus Copy Summary for Mechanic.",
      threadNote: "This diagnostic checklist lives as an interactive card inside this chat thread — open it there for step-by-step checks on the road.",
      specs: [
        { k: "Platform / Engines", v: "XV30 • 2.4L 2AZ-FE & 3.0L 1MZ-FE" },
        { k: "Inertia Switch", v: "No manual inertia switch on XV30" },
        { k: "Under-Hood Fuses", v: "EFI 20A, IGN 15A, IG2 10A, ETCS 10A, A/F 25A" },
        { k: "Relays & Cabin Fuses", v: "EFI / C/OPN relays; ECU-B 10A, ECU-IG 10A, OBD 7.5A" }
      ],
      features: [
        "Explicitly flags that the 2002 Camry has no manual fuel inertia shutoff switch.",
        "Covers engine-bay fuses (EFI 20A, IGN 15A, IG2 10A, ETCS 10A, A/F 25A) and EFI / C/OPN relays.",
        "Includes under-dash fuses: ECU-B 10A, ECU-IG 10A, and OBD 7.5A.",
        "Guides visual checks for cracks in the accordion intake boot and MAF sensor issues.",
        "One-tap Copy Summary for Mechanic formats your findings to hand straight to a shop."
      ],
      checklist: [
        "Confirm no manual inertia switch applies (XV30 platform)",
        "Inspect EFI 20A, IGN 15A, IG2 10A, ETCS 10A, and A/F 25A fuses",
        "Check EFI and C/OPN relays under the hood",
        "Check under-dash ECU-B 10A, ECU-IG 10A, and OBD 7.5A fuses",
        "Inspect accordion intake boot and MAF sensor, then copy summary"
      ]
    },
    {
      id: "app-camry-maint",
      title: "2002 Toyota Camry — Maintenance Comparison Brief",
      tag: "Chat App Card",
      icon: "wrench",
      short: "5 low-cost Tucson shops, post-highway fluid priorities, iridium plugs/filters, and dome console pricing.",
      threadNote: "This comparison brief lives as a card inside this chat thread — open it there to compare quotes and parts side by side.",
      specs: [
        { k: "Top Tucson Shops", v: "5 shops led by Automotive Excellence & Automotive Masters Mobile" },
        { k: "Driving Context", v: "Fluids after 5 mo of 80–100 mph driving" },
        { k: "Ignition & Filters", v: "OEM / Denso / NGK iridium plugs & WIX / OEM filters" },
        { k: "Dome Console Parts", v: "Gray new $45.66 vs Tan used ~$37.95–$40.49" }
      ],
      features: [
        "Compares 5 budget-friendly Tucson shops led by Automotive Excellence and Automotive Masters Mobile.",
        "Prioritizes fluid inspection/service after 5 months of 80–100 mph driving.",
        "Recommends OEM / Denso / NGK iridium spark plugs and WIX or OEM filters.",
        "Includes front dome console notes: Gray new $45.66 vs Tan used ~$37.95–$40.49.",
        "Notes rear switch cleaning tip and checking the loose aftermarket Bluetooth mic."
      ],
      checklist: [
        "Compare quotes from Automotive Excellence & Automotive Masters Mobile",
        "Review fluid services following 5 months of 80–100 mph highway driving",
        "Specify OEM/Denso/NGK iridium plugs & WIX/OEM filters",
        "Decide on Gray new ($45.66) vs Tan used (~$37.95–$40.49) dome console",
        "Clean rear switch contacts & secure loose aftermarket BT mic"
      ]
    },
    {
      id: "app-notebook",
      title: "Daily Notebook — 30-Minute Time Manager",
      tag: "Chat App Card",
      icon: "book",
      short: "35 ruled lines from 6:00 AM to 11:00 PM with a classic red margin line, ready to print.",
      threadNote: "This printable planner lives as a card inside this chat thread — open it there whenever you want to fill or print a fresh sheet.",
      specs: [
        { k: "Time Span", v: "6:00 AM – 11:00 PM" },
        { k: "Line Count", v: "35 ruled 30-minute lines" },
        { k: "Style", v: "Ruled sheet with red margin line" },
        { k: "Output", v: "Print-ready layout" }
      ],
      features: [
        "Covers a full 17-hour day in clean 30-minute intervals.",
        "Includes 35 ruled writing lines anchored by a vertical red margin line.",
        "Optimized for clean printing or quick digital reference."
      ],
      checklist: [
        "Open the Daily Notebook card in this chat thread",
        "Block fixed appointments first (6:00 AM–11:00 PM)",
        "Assign top 3 focus blocks inside open 30-minute slots",
        "Print sheet if you prefer pen-and-paper tracking"
      ]
    },
    {
      id: "app-tasks",
      title: "Daily Task Manager (App)",
      tag: "Chat App Card",
      icon: "list",
      short: "7 grouped categories, 15 items, zero row numbers, and a built-in dark/light theme toggle.",
      threadNote: "This task app lives as a card inside this chat thread. For spreadsheet editing, use the linked Google Sheet in Direct External Links.",
      specs: [
        { k: "Structure", v: "7 grouped categories" },
        { k: "Items Loaded", v: "15 items" },
        { k: "Layout", v: "Zero row numbers (clean view)" },
        { k: "Theme", v: "Dark / light toggle" }
      ],
      features: [
        "Groups 15 tasks across 7 clear categories without distracting row numbers.",
        "Includes an instant dark/light toggle for day or night readability.",
        "Pairs cleanly with the cloud Daily Task Manager Google Sheet."
      ],
      checklist: [
        "Open the Daily Task Manager card in this chat thread",
        "Switch dark/light theme for your environment",
        "Review all 7 grouped categories (15 items)",
        "Sync big updates with the linked Google Sheet"
      ],
      links: [
        { label: "Open Google Sheet", url: "https://docs.google.com/spreadsheets/d/1O1VnvSUxXtvOOD6ND8ZmcSGjB7G3k9WFyF7O5v6v3H8/edit", primary: true }
      ]
    },
    {
      id: "app-game",
      title: "Game Checkpoint — Game Completion Tracker",
      tag: "Chat App Card",
      icon: "game",
      short: "God of War 2018 preloaded with an interactive progress slider and Mark Completed action.",
      threadNote: "This game tracker lives as a card inside this chat thread — open it there to update completion percentages and check off titles.",
      specs: [
        { k: "Preloaded Title", v: "God of War (2018)" },
        { k: "Controls", v: "Progress slider & Mark Completed" },
        { k: "Purpose", v: "Track backlog completion milestones" },
        { k: "Storage", v: "Inside chat thread card" }
      ],
      features: [
        "Starts preloaded with God of War 2018 ready to track.",
        "Interactive progress slider adjusts completion percentage cleanly.",
        "One-click Mark Completed button logs finished games."
      ],
      checklist: [
        "Open Game Checkpoint in this chat thread",
        "Drag the progress slider after each God of War 2018 session",
        "Click Mark Completed when credits roll"
      ]
    },
    {
      id: "app-vault",
      title: "The Watch Vault",
      tag: "Chat App Card",
      icon: "film",
      short: "25 chronological Star Wars entries plus organized Scary Movies and Cartoon Shows folders.",
      threadNote: "The Watch Vault lives as an interactive card inside this chat thread — scroll up to browse folders and chronological entries.",
      specs: [
        { k: "Star Wars Queue", v: "25 chronological entries" },
        { k: "Extra Folders", v: "Scary Movies & Cartoon Shows" },
        { k: "Ordering", v: "Chronological timeline" },
        { k: "Location", v: "Interactive card in chat thread" }
      ],
      features: [
        "Organizes 25 Star Wars entries in strict chronological viewing order.",
        "Includes dedicated Scary Movies and Cartoon Shows folders.",
        "Built for quick browsing without losing your place in long franchises."
      ],
      checklist: [
        "Open The Watch Vault card in this chat thread",
        "Check your next chronological Star Wars entry (1–25)",
        "Switch between Scary Movies and Cartoon Shows folders"
      ]
    },
    {
      id: "app-movie",
      title: "Movie Night",
      tag: "Chat App Card",
      icon: "film",
      short: "Unwatched queue with genre filter tabs and a built-in Pick a Movie randomizer.",
      threadNote: "Movie Night lives as an interactive card inside this chat thread — open it there when you want to filter by genre or spin a pick.",
      specs: [
        { k: "Queue", v: "Unwatched watchlist" },
        { k: "Filtering", v: "Genre tabs" },
        { k: "Decision Tool", v: "Pick a Movie randomizer" },
        { k: "Location", v: "Interactive card in chat thread" }
      ],
      features: [
        "Keeps unwatched films grouped cleanly under genre tabs.",
        "Eliminates decision fatigue with the Pick a Movie randomizer.",
        "Complements The Watch Vault for spontaneous movie nights."
      ],
      checklist: [
        "Open Movie Night in this chat thread",
        "Select a genre tab to narrow options",
        "Hit Pick a Movie to lock in tonight's watch"
      ]
    }
  ];

window.LINKS = [
    {
      id: "lnk-sheet",
      title: "Daily Task Manager",
      tag: "Google Sheet",
      icon: "list",
      short: "Live spreadsheet version of your task manager in Google Drive.",
      url: "https://docs.google.com/spreadsheets/d/1O1VnvSUxXtvOOD6ND8ZmcSGjB7G3k9WFyF7O5v6v3H8/edit",
      buttonText: "Open Sheet",
      details: [
        "Direct link to your live Google Sheets task tracker.",
        "Opens in a new browser tab so this command hub stays open."
      ]
    },
    {
      id: "lnk-keep",
      title: "Scooter Errand Run",
      tag: "Google Keep",
      icon: "doc",
      short: "Saved Google Keep note for your scooter errand checklist.",
      url: "https://keep.google.com/?note=16n-ymWnAdXcNAP7-M3J3sTcp48naT25BULsV8BK19HYetASj8c10LeWgSnwyjOs",
      buttonText: "Open Note",
      details: [
        "Direct link to the Scooter Errand Run note in Google Keep.",
        "Handy for quick mobile check-offs while out on errands."
      ]
    },
    {
      id: "lnk-cal-dec26",
      title: "Calendar Event — Dec 26",
      tag: "Calendar",
      icon: "cal",
      short: "Direct link to your scheduled Google Calendar event on December 26.",
      url: "https://calendar.google.com/calendar/event?eid=c2RqcnQ4YmpmaTAyZWkxcnZxYTJldTQ3djAgcm9iZXJ0bWVuZDN6QG0",
      buttonText: "Open Dec 26",
      details: [
        "Opens the December 26 Google Calendar event in a new tab.",
        "Review time, details, or update reminders directly in Calendar."
      ]
    },
    {
      id: "lnk-cal-jan16",
      title: "Calendar Event — Jan 16",
      tag: "Calendar",
      icon: "cal",
      short: "Direct link to your scheduled Google Calendar event on January 16.",
      url: "https://calendar.google.com/calendar/event?eid=bTI2ZzVyMTgydms0OThwOG1uamtpcDJmMjAgcm9iZXJ0bWVuZDN6QG0",
      buttonText: "Open Jan 16",
      details: [
        "Opens the January 16 Google Calendar event in a new tab.",
        "Keep ahead of the upcoming mid-January commitment."
      ]
    },
    {
      id: "lnk-task-read",
      title: "Reading Reminder",
      tag: "Google Tasks",
      icon: "book",
      short: "Direct task link for your saved Reading Reminder.",
      url: "https://tasks.google.com/task/09yimlxXF782jzvk?sa=DLSA_GEMINI&authuser=guest%40example.com",
      buttonText: "Open Task",
      details: [
        "Opens your Reading Reminder directly in Google Tasks.",
        "Mark it complete in Tasks once done."
      ]
    },
    {
      id: "lnk-task-sammi",
      title: "Wake up Sammi",
      tag: "Google Tasks",
      icon: "clock",
      short: "Direct task link for your Wake up Sammi reminder.",
      url: "https://tasks.google.com/task/lm1cnhX_JrCyGFlf?sa=DLSA_GEMINI&authuser=guest%40example.com",
      buttonText: "Open Task",
      details: [
        "Opens the Wake up Sammi reminder directly in Google Tasks.",
        "Quick tap access from phone or desktop."
      ]
    }
  ];

window.MEDIA_AND_GUIDES = [
    {
      id: "guide-name-change",
      title: "Adult Name Change in Pima County Superior Court",
      tag: "Guide",
      icon: "doc",
      short: "Saved guide tile summarizing the Pima County Superior Court adult name change process.",
      threadNote: "This guide is part of your conversation reference set in this chat thread.",
      specs: [
        { k: "Jurisdiction", v: "Pima County Superior Court (Arizona)" },
        { k: "Topic", v: "Adult Name Change Process" },
        { k: "Type", v: "Reference Guide" },
        { k: "Location", v: "Chat thread reference" }
      ],
      details: [
        "Covers the procedural steps for filing an adult name change with Pima County Superior Court.",
        "Use this tile as a quick placeholder to jump back to the full instructions inside your thread.",
        "Always confirm current clerk filing fees, packet forms, and hearing dates directly with the court."
      ]
    }
  ];

window.GMAIL_SWEEP = {
    id: "gmail-sweep",
    title: "Gmail Deep Clean Sweep",
    tag: "7,529+ Cleared",
    totalCleared: "7,529+",
    unsubscribes: 31,
    dec17: 3823,
    dec18: 3706,
    dec18Batches: [
      { label: "Dec 18 • Batch 1", count: 1039 },
      { label: "Dec 18 • Batch 2", count: 680 },
      { label: "Dec 18 • Batch 3", count: 657 },
      { label: "Dec 18 • Batch 4", count: 578 },
      { label: "Dec 18 • Batch 5", count: 553 },
      { label: "Dec 18 • Batch 6", count: 199 }
    ],
    zeroed: ["Social notifications", "Apple News", "Google News", "Insurance quote ads"],
    safeguarded: [
      "Personal & direct emails",
      "Financial & banking alerts",
      "Bills & payment receipts",
      "Tax notices & forms",
      "Orders & shipping updates",
      "Security & 2FA codes",
      "Government & court mail",
      "Vehicle & auto notices",
      "Work & career correspondence"
    ]
  };

window.SAFEGUARDED_CATEGORIES = [
    {
      id: "sg-personal",
      title: "Personal & Direct Emails",
      variant: "",
      sub: "Direct conversations kept intact",
      items: [
        { title: "Jose Martinez — Thread", detail: "Direct personal conversation", url: "https://mail.google.com/mail/?authuser=guest@example.com#all/thread-f:1884963191775074829" },
        { title: "Inbox (All Primary)", detail: "201+ Gmail API snapshot / capped estimate", url: "https://mail.google.com/mail/?authuser=guest@example.com#inbox" }
      ]
    },
    {
      id: "sg-finance",
      title: "Financial & Banking Alerts",
      variant: "amber",
      sub: "Chase, Cash App, PS Plus, Hulu",
      items: [
        { title: "Cash App Borrow Notice", detail: "Active balance reminder thread", url: "https://mail.google.com/mail/?authuser=guest@example.com#all/thread-f:1884931434721157637" },
        { title: "PlayStation Plus Payment Notice", detail: "PS Plus Essential payment update", url: "https://mail.google.com/mail/?authuser=guest@example.com#all/thread-f:1884978597753469000" },
        { title: "Hulu Subscription Billing", detail: "Account billing notice", url: "https://mail.google.com/mail/?authuser=guest@example.com#all/thread-f:1884852348083239041" },
        { title: "Chase Alerts", detail: "Search Chase banking mail", url: "https://mail.google.com/mail/?authuser=guest@example.com#search/Chase" }
      ]
    },
    {
      id: "sg-security",
      title: "Security & Account Codes",
      variant: "",
      sub: "Vercel, GitHub sudo, Howmet, Amazon Jobs",
      items: [
        { title: "Howmet / Employment Notice", detail: "Open thread in Gmail", url: "https://mail.google.com/mail/?authuser=guest@example.com#all/thread-f:1884927070301402569" },
        { title: "Vercel Sign-In & Deployments", detail: "Search Vercel verification mail", url: "https://mail.google.com/mail/?authuser=guest@example.com#search/Vercel" },
        { title: "GitHub Sudo & Security Codes", detail: "Search GitHub security mail", url: "https://mail.google.com/mail/?authuser=guest@example.com#search/GitHub" },
        { title: "Amazon Jobs", detail: "Search Amazon Jobs emails", url: "https://mail.google.com/mail/?authuser=guest@example.com#search/Amazon+Jobs" }
      ]
    },
    {
      id: "sg-orders",
      title: "Purchases & Orders",
      variant: "",
      sub: "Amazon shipped Dec 18, PS receipts",
      items: [
        { title: "Amazon Order Shipped (Dec 18)", detail: "Open shipping confirmation thread", url: "https://mail.google.com/mail/?authuser=guest@example.com#all/thread-f:1884924767853797248" },
        { title: "PlayStation Receipts", detail: "Search PlayStation receipts", url: "https://mail.google.com/mail/?authuser=guest@example.com#search/PlayStation+receipt" }
      ]
    },
    {
      id: "sg-tax",
      title: "Important Notices & Tax",
      variant: "amber",
      sub: "Kalshi tax-form due Dec 27, 2026",
      items: [
        { title: "Kalshi Tax-Form Notice", detail: "Search Kalshi tax email in Gmail", url: "https://mail.google.com/mail/?authuser=guest@example.com#search/Kalshi" }
      ]
    },
    {
      id: "sg-social",
      title: "Social",
      variant: "green",
      sub: "Clean sweep intact",
      items: [
        { title: "View Social Folder in Gmail", detail: "Verify zero social clutter remains", url: "https://mail.google.com/mail/?authuser=guest@example.com#category/social" }
      ]
    }
  ];

window.INCUBATOR_ITEMS = [
    { id: "app-focus", title: "Focus Cockpit", stage: "STAGING", detail: "Deep-work timer, session tracker & distraction blocker." },
    { id: "app-notebook", title: "Daily Notebook — 30-Minute Time Manager", stage: "STAGING", detail: "Structured 30-minute daily time-block planner." },
    { id: "app-tasks", title: "Daily Task Manager (App)", stage: "STAGING", detail: "Standalone mobile-first daily task workflow." },
    { id: "app-game", title: "Game Checkpoint — Game Completion Tracker", stage: "STAGING", detail: "Backlog, progress & completion tracker." },
    { id: "app-vault", title: "The Watch Vault", stage: "STAGING", detail: "Curated movies, shows & watchlist vault." },
    { id: "app-movie", title: "Movie Night", stage: "STAGING", detail: "Shared movie picker & rating log." }
  ];

window.REAL_LIFE_DEADLINES = [
    { title: "Kalshi tax-form notice", due: "Dec 27, 2026", note: "Confirm required tax-form details before deadline." },
    { title: "PlayStation Plus Essential payment update", due: "Action Needed", note: "Update payment method to avoid service interruption." },
    { title: "Cash App Borrow balance", due: "Active Balance", note: "Check repayment schedule in Gmail thread (no account #s stored)." },
    { title: "Gmail Trash manual empty", due: "Cleanup Step", note: "Open Gmail → Trash → Empty Trash now to finalize 7,529+ sweep." },
    { title: "GitHub / Vercel personal hub link check", due: "Deploy Check", note: "Verify private repo deployment and audio loop load cleanly." }
  ];

window.GAME_DEADLINES = [
    { title: "Fortnite Crew Loyalty Resubscribe Window", display: "Dec 31, 2026 (11:59 PM ET)", targetIso: "2026-12-31T23:59:00-05:00" },
    { title: "Overwatch Winter Wanderland / Happy Holidays / 6v6 Comp", display: "January 4, 2027", targetIso: "2027-01-04T23:59:00-05:00" },
    { title: "Overwatch Holiday Vault Sale", display: "January 11, 2027", targetIso: "2027-01-11T23:59:00-05:00" },
    { title: "Overwatch Season 6 Team Drives", display: "January 14–17, 2027", targetIso: "2027-01-14T12:00:00-05:00" },
    { title: "Overwatch Season 6: Chasing Shadows (Expected End)", display: "February 9, 2027 (est., unannounced)", targetIso: "2027-02-09T14:00:00-05:00" },
    { title: "Fortnite Infinite Season 1 Ends", display: "March 3, 2027 (ET; exact hour TBA)", targetIso: "2027-03-03T02:00:00-05:00" }
  ];

window.DEFAULT_CONTACTS = [
    { id: "ct-demo-1", group: "Family", name: "Agent One", email: "", phone: "", badge: "GREEN HUD · DEMO BADGE", style: "green", icon: "butcher", badgeImg: "assets/badge_butcher.jpg", ringColor: "#22c55e", soundKey: "butcher" },
    { id: "ct-demo-2", group: "Family", name: "Agent Two", email: "", phone: "", badge: "RED HUD · DEMO BADGE", style: "red", icon: "dukenukem", badgeImg: "assets/badge_dukenukem.jpg", ringColor: "#ef4444", soundKey: "dukenukem" },
    { id: "ct-demo-3", group: "Friends", name: "Guest Alpha", email: "", phone: "", badge: "PURPLE HUD · DEMO BADGE", style: "purple", icon: "kuromi", ringColor: "#a855f7", soundKey: "kuromi" },
    { id: "ct-demo-4", group: "Friends", name: "Guest Beta", email: "", phone: "", badge: "BLUE HUD · DEMO BADGE", style: "blue", icon: "leon", badgeImg: "assets/badge_leon.jpg", ringColor: "#38bdf8", soundKey: "leon" }
  ];

window.DEFAULT_OPEN_ITEMS = [
    {
      id: "oi-empty-trash",
      title: "Empty Gmail Trash",
      note: "Open Gmail → Trash → Empty Trash now to finalize the 7,529+ thread sweep.",
      priority: "high",
      done: false,
      url: "https://mail.google.com/",
      urlLabel: "Open Gmail"
    },
    {
      id: "oi-cashapp",
      title: "Cash App Borrow repayments ($40.19 starting interest Dec 18)",
      note: "Review repayment schedule and starting interest date in the linked Gmail thread.",
      priority: "high",
      done: false,
      url: "https://mail.google.com/mail/?authuser=guest@example.com#all/thread-f:1884837967683972934",
      urlLabel: "Open Email Thread"
    },
    {
      id: "oi-kalshi",
      title: "Kalshi tax-form notice (due Dec 27, 2026)",
      note: "Check and confirm tax-form details before the Dec 27, 2026 deadline.",
      priority: "high",
      done: false,
      url: "",
      urlLabel: ""
    },
    {
      id: "oi-amazon",
      title: "Amazon order #111-6105868-7413042 payment hold ($87.35)",
      note: "Verify payment method and clear hold so order #111-6105868-7413042 processes.",
      priority: "high",
      done: false,
      url: "https://mail.google.com/mail/?authuser=guest@example.com#all/thread-f:1884853508562962785",
      urlLabel: "Open Email Thread"
    },
    {
      id: "oi-resume",
      title: "Resume draft",
      note: "Send target role, work history, skills, and education to generate the draft.",
      priority: "normal",
      done: false,
      url: "",
      urlLabel: ""
    },
    {
      id: "oi-note10",
      title: "Aura Blue Note10+ decision",
      note: "Compare eBay used $155.39 vs. Cellification new $234.90 vs. ElectronicsForce new $241.12.",
      priority: "normal",
      done: false,
      url: "",
      urlLabel: ""
    },
    {
      id: "oi-manual-unsub",
      title: "Manual unsubscribes (Dutch Bros Coffee & Quora Digest)",
      note: "Finish unsubscribing directly from Dutch Bros Coffee and Quora Digest emails.",
      priority: "low",
      done: false,
      url: "https://mail.google.com/",
      urlLabel: "Open Gmail"
    }
  ];

window.COMMAND_STATS = {
    dailyLabel: "Today (Fri, Dec 18, 2026)",
    weeklyLabel: "This Week (Dec 17–18, 2026)",
    daily: [
      { label: "Gmail threads cleared", value: "3,706", note: "Across Dec 18 cleanup batches" },
      { label: "Sweeps completed", value: "36+", note: "Across 6 runs" },
      { label: "Deliverables built / updated", value: "2", note: "Camry Maintenance Brief, Jarvis Command Hub" },
      { label: "Reminders set", value: "1", note: "5:00 AM wake-up task" }
    ],
    weekly: [
      { label: "Gmail threads cleared", value: "7,529+", note: "3,823+ Dec 17 + 3,706 Dec 18" },
      { label: "Mailing lists unsubscribed", value: "31", note: "High-volume promotional senders removed" },
      { label: "Apps & trackers built", value: "7", note: "Focus Cockpit, Camry Diagnostic Checklist, Daily Notebook, Daily Task Manager, Game Checkpoint, Watch Vault, Movie Night — plus Command Hub!" },
      { label: "Active automated schedules", value: "3", note: "Daily briefing, notebook check-in, weekly Thursday report" },
      { label: "Guides, sheets & Keep lists", value: "3", note: "Pima Name Change Guide, Daily Task Manager Sheet, Scooter Errand Run" },
      
      { label: "Calendar events & reminders", value: "4", note: "2 Calendar events, 2 Task reminders" }
    ]
  };

window.DEFAULT_COLLABS = [
    {
      id: "ff-mcd-uno-anime", chain: "McDonald's", tag: "Anime",
      title: "UNO x Anime Happy Meal (6 Mini Decks)",
      dates: "Started Dec 15, 2026 · Est. end ~Jan 19, 2027 (next drop TBD)",
      details: "Blind-bag UNO mini decks featuring Naruto, Boruto, My Hero Academia & SPY x FAMILY (incl. Flip! & All Wild! art)."
    },
    {
      id: "ff-mcd-home-alone", chain: "McDonald's", tag: "Holiday",
      title: "Home Alone Adult Meal (Collectible Socks)",
      dates: "Started Dec 1, 2026 · Est. end ~Dec 31, 2026",
      details: "Adult themed meal box with 1 of 4 collectible Home Alone holiday sock pairs."
    },
    {
      id: "ff-bk-peanuts", chain: "Burger King", tag: "Holiday",
      title: "Peanuts / Snoopy Holiday Meal & King Jr.",
      dates: "Started Dec 1, 2026 · Est. end ~Jan 4, 2027",
      details: "Peanuts Pack with 2 knit Snoopy beanies + King Jr. Meal with 8 Snoopy/Peanuts holiday toys & themed box."
    },
    {
      id: "ff-wendys-boo", chain: "Wendy's", tag: "Holiday",
      title: "Boo! Books Coupon Redemption / Next Drop",
      dates: "Coupons expire Dec 31, 2026 · Next toy drop Est. Jan 2027",
      details: "Frosty Frights 2026 wrapped Nov 1, 2026; Boo! Books remain redeemable through Dec 31, 2026."
    },
    {
      id: "ff-jitb-doomsday", chain: "Jack in the Box", tag: "Movies",
      title: "Marvel Studios' Avengers: Doomsday Dipping Box",
      dates: "Started Nov 5, 2026 · Theater tie-in Dec 18, 2026 (Est. end ~Jan 5, 2027)",
      details: "Custom Doomsday Dipping Box w/ 3 themed sauces (Assemble, Mutant Marinara, Fantastic Ranch) + collectible magnets."
    }
  ];




/* === v0.1.77 BETA: Extracted Heavy Data & Base64 Image Payloads (from app.js) === */

window.FF_CHAIN_PROFILES = [
    {
      id: "mcdonalds",
      itemThumbs: {"toys": [], "cards": ["assets/images/collabs/collab-05.jpg", "assets/images/collabs/collab-06.jpg", "assets/images/collabs/collab-07.jpg", "assets/images/collabs/collab-08.jpg", "assets/images/collabs/collab-09.jpg", "assets/images/collabs/collab-10.jpg"], "boxes": ["assets/images/collabs/collab-11.jpg"], "cups": [], "merch": [], "menu": []},
      chain: "McDonald's",
      badge: "ACTIVE",
      currentTitle: "UNO x Anime Happy Meal + Home Alone Adult Meal",
      deadline: "UNO x Anime: Est. end ~Jan 19, 2027 · Home Alone: Est. end ~Dec 31, 2026",
      imageUrl: "assets/images/collabs/collab-12.jpg",
      crops: ["assets/images/collabs/collab-13.jpg", "assets/images/collabs/collab-14.jpg"],
      imageAlt: "McDonald's UNO x Anime Happy Meal 2026 sealed decks",
      collections: {
        toys: [],
        cards: [
          "UNO x Anime #1 \u2014 Naruto (Standard deck + holo franchise rule card)",
          "UNO x Anime #2 \u2014 My Hero Academia / Deku (Standard deck + holo card)",
          "UNO x Anime #3 \u2014 Boruto (Standard deck + holo card)",
          "UNO x Anime #4 \u2014 SPY x FAMILY / Anya (UNO Flip! double-sided deck + holo card)",
          "UNO x Anime #5 \u2014 Sarada (UNO Flip! double-sided deck + holo card)",
          "UNO x Anime #6 \u2014 Naruto / Sakura (UNO Flip! double-sided deck + holo card)"
        ],
        boxes: [
          "UNO x Anime Happy Meal red branded box + UNO-branded Apple Slices sleeve"
        ],
        cups: [],
        merch: [],
        menu: []
      },
      previous: [
        { name: "Pokémon 30th Anniversary (15 mini box keychains + 15 TCG promo cards, 7 holo, 3 themed boxes: Pikachu/Umbreon/Torchic)", dates: "Nov 10 – Dec 14, 2026" },
        { name: "Disney Villains Boo Buckets (5 Halloween pails)", dates: "Oct 20 – Nov 9, 2026" },
        { name: "SpongeBob x One Piece (15 figures)", dates: "Sep 15 – Oct 19, 2026" },
        { name: "BT21 Collectibles (10 labeled boxes)", dates: "Jul 14 – Sep 14, 2026" },
        { name: "FIFA World Cup 26 Squishmallows (23 plushies)", dates: "Jun 9 – Jul 13, 2026" },
        { name: "The Super Mario Galaxy Movie (12 figures)", dates: "Mar 26 – Jun 8, 2026" },
        { name: "McDonald's Changeables (16 retro toys)", dates: "Jan 27 – Mar 9, 2026" }
      ]
    },
    {
      id: "burger-king",
      itemThumbs: {"toys": ["assets/images/collabs/collab-15.jpg", "assets/images/collabs/collab-16.jpg", "assets/images/collabs/collab-17.jpg", "assets/images/collabs/collab-18.jpg", "assets/images/collabs/collab-19.jpg", "assets/images/collabs/collab-20.jpg", "assets/images/collabs/collab-21.jpg", "assets/images/collabs/collab-22.jpg"], "cards": ["assets/images/collabs/collab-23.jpg"], "boxes": ["assets/images/collabs/collab-24.jpg"], "cups": [], "merch": ["assets/images/collabs/collab-25.jpg"], "menu": ["assets/images/collabs/collab-26.jpg", "assets/images/collabs/collab-27.jpg", "assets/images/collabs/collab-28.jpg", "assets/images/collabs/collab-29.jpg"]},
      chain: "Burger King",
      badge: "ACTIVE",
      currentTitle: "Peanuts / Snoopy Holiday Meal & King Jr. Meal",
      deadline: "Est. end ~Jan 4, 2027 (next collab TBD)",
      imageUrl: "assets/images/collabs/collab-30.jpg",
      crops: ["assets/images/collabs/collab-31.jpg", "assets/images/collabs/collab-32.jpg"],
      imageAlt: "Burger King Snoopy Peanuts Holiday Meal 2026 box, beanies, and toys",
      collections: {
        toys: [
          "Snoopy as Christmas Tree with Woodstock (King Jr. Meal #1)",
          "Lucy on Ice Skates (King Jr. Meal #2)",
          "Charlie Brown in Puffer Coat (King Jr. Meal #3)",
          "Sally Brown (King Jr. Meal #4)",
          "Snoopy Doghouse with Stickers (King Jr. Meal #5)",
          "Snoopy as Reindeer with Woodstock in Sleigh (King Jr. Meal #6)",
          "Linus — blue winter coat, yellow knit hat & light blue blanket (King Jr. Meal #7)",
          "New Year's Snoopy and Woodstock (King Jr. Meal #8)"
        ],
        cards: [
          "Customizable Snoopy Doghouse sticker sheet (included with Doghouse King Jr. toy)"
        ],
        boxes: [
          "Collectible Snoopy Red Doghouse box (Peanuts Pack & King Jr. Meal)"
        ],
        cups: [],
        merch: [
          "2 limited-edition Snoopy knit holiday beanies (Peanuts Pack only): Brown (Snoopy on doghouse w/ lights) & Red (Snoopy in Santa hat)"
        ],
        menu: [
          "Whopper with Cheese or 10-pc Chicken Nuggets (Peanuts Pack)",
          "Charlie Brown Loaded Potato Tots (cheese, bacon, sour cream & chives)",
          "Woodstock Golden Ranch dipping sauce",
          "Snoopy Cookies & Creme Pie (chocolate cookie crust, vanilla creme, crumbles & holiday sprinkles)"
        ]
      },
      previous: [
        { name: "Hello Kitty & Friends by Sanrio (6 toys + golden variant + crown)", dates: "Oct 19 – Nov 30, 2026" }
      ]
    },
    {
      id: "wendys",
      itemThumbs: {"toys": ["assets/images/collabs/collab-33.jpg", "assets/images/collabs/collab-34.jpg", "assets/images/collabs/collab-35.jpg", "assets/images/collabs/collab-36.jpg", "assets/images/collabs/collab-37.jpg", "assets/images/collabs/collab-38.jpg", "assets/images/collabs/collab-39.jpg", "assets/images/collabs/collab-40.jpg", "assets/images/collabs/collab-41.jpg", "assets/images/collabs/collab-42.jpg", "assets/images/collabs/collab-43.jpg", "assets/images/collabs/collab-44.jpg"], "cards": ["assets/images/collabs/collab-45.jpg"], "boxes": ["assets/images/collabs/collab-46.jpg"], "cups": [], "merch": ["assets/images/collabs/collab-47.jpg"], "menu": ["assets/images/collabs/collab-48.jpg"]},
      chain: "Wendy's",
      badge: "UPCOMING",
      currentTitle: "Boo! Books Redemption & Next 2027 Drop",
      deadline: "Boo! Books expire Dec 31, 2026 · Next toy drop Est. Jan 2027",
      imageUrl: "assets/images/collabs/collab-49.jpg",
      crops: ["assets/images/collabs/collab-50.jpg", "assets/images/collabs/collab-51.jpg"],
      imageAlt: "Wendy's Frosty Frights 2026 collectible toys preview",
      collections: {
        toys: [
          "Cold Foot the Yeti — Core Figure (Frosty Frights #1)",
          "Cold Foot the Yeti — Orange/Black Variant (Frosty Frights #2)",
          "E.A.T. the Alien — Core Figure (Frosty Frights #3)",
          "E.A.T. the Alien — Pink/Purple Variant (Frosty Frights #4)",
          "Shiver Wing the Bat — Core Figure (Frosty Frights #5)",
          "Shiver Wing the Bat — Lavender/Purple Variant (Frosty Frights #6)",
          "Sir Choc-O-Lot the Knight — Core Figure (Frosty Frights #7)",
          "Sir Choc-O-Lot the Knight — Teal Variant (Frosty Frights #8)",
          "Taranchilla the Spider — Core Figure (Frosty Frights #9)",
          "Taranchilla the Spider — Yellow/Black Variant (Frosty Frights #10)",
          "Numb Chuck the Ninja — Core Figure (Frosty Frights #11)",
          "Numb Chuck the Ninja — Orange Variant (Frosty Frights #12)"
        ],
        cards: [
          "Frosty Frights mini trading card + sticker sheet (1 per Kids' Meal; 12 character designs + book)"
        ],
        boxes: [
          "Frosty Frights full-color themed Kids' Meal bag"
        ],
        cups: [],
        merch: [
          "Secret 13th figure: Brain Freeze (Wendy's Rewards exclusive drop, Oct 30, 2026 — 2,000 units)",
          "2026 Boo! Books coupon booklet (redeemable in-restaurant through Dec 31, 2026)"
        ],
        menu: [
          "Kids' Meal options: 4-pc nuggets, hamburger, or cheeseburger + Jr. Fries / Apple Bites + kids' drink"
        ]
      },
      previous: [
        { name: "Frosty Frights Halloween Toys (12 figures + Brain Freeze Rewards drop)", dates: "Sep 14 – Nov 1, 2026" }
      ]
    },
    {
      id: "jack-in-the-box",
      itemThumbs: {"toys": ["assets/images/collabs/collab-52.jpg", "assets/images/collabs/collab-53.jpg", "assets/images/collabs/collab-54.jpg", "assets/images/collabs/collab-55.jpg", "assets/images/collabs/collab-56.jpg", "assets/images/collabs/collab-57.jpg", "assets/images/collabs/collab-58.jpg", "assets/images/collabs/collab-59.jpg"], "cards": [], "boxes": ["assets/images/collabs/collab-60.jpg"], "cups": [], "merch": [], "menu": ["assets/images/collabs/collab-61.jpg", "assets/images/collabs/collab-62.jpg"]},
      chain: "Jack in the Box",
      badge: "ACTIVE",
      currentTitle: "Marvel Studios' Avengers: Doomsday Dipping Box",
      deadline: "Theater release Dec 18, 2026 · Est. end ~Jan 5, 2027",
      imageUrl: "assets/images/collabs/collab-63.jpg",
      crops: ["assets/images/collabs/collab-64.jpg", "assets/images/collabs/collab-65.jpg"],
      imageAlt: "Jack in the Box Avengers Doomsday Dipping Box 2026 with sauces and magnets",
      collections: {
        toys: [
          "Doctor Doom — Interlocking Magnet #1 (Avengers: Doomsday Dipping Box)",
          "Cyclops — Interlocking Magnet #2 (X-Men, Avengers: Doomsday Dipping Box)",
          "Invisible Woman — Interlocking Magnet #3 (Fantastic Four, Avengers: Doomsday Dipping Box)",
          "Thor — Interlocking Magnet #4 (Avengers: Doomsday Dipping Box)",
          "Jack Box — Interlocking Magnet #5 (Centerpiece, Avengers: Doomsday Dipping Box)",
          "Captain America (Sam Wilson) — Interlocking Magnet #6 (Avengers: Doomsday Dipping Box)",
          "The Thing — Interlocking Magnet #7 (Fantastic Four, Avengers: Doomsday Dipping Box)",
          "Gambit — Interlocking Magnet #8 (X-Men, Avengers: Doomsday Dipping Box)"
        ],
        cards: [],
        boxes: [
          "Custom Avengers: Doomsday Dipping Box themed packaging + Popcorn Chicken small/big boxes"
        ],
        cups: [],
        merch: [],
        menu: [
          "Popcorn Chicken (small box), 2 Mozzarella Sticks (also 4-pc/6-pc), 2 classic tacos & seasoned curly fries",
          "3 themed sauces: Assemble Sauce (new mystery sauce), Mutant Marinara & Fantastic Buttermilk Ranch"
        ]
      },
      previous: [
        { name: "Avengers: Doomsday Launch Announcement & Preview", dates: "Oct 27 – Nov 4, 2026" },
        { name: "The Simpsons Treehouse of Horror (6 glow-in-the-dark collectible cups + Munchie Meal)", dates: "Sep 10 – Sep 23, 2026" }
      ]
    }
  ];

window.M26_POKEMON_CARDS = [
    { num: 1, name: "Decidueye", holo: false, img: "assets/images/pokemon/card-01.jpg" },
    { num: 2, name: "Chandelure", holo: true, img: "assets/images/pokemon/card-02.jpg" },
    { num: 3, name: "Palafin", holo: true, img: "assets/images/pokemon/card-03.jpg" },
    { num: 4, name: "Pikachu", holo: true, img: "assets/images/pokemon/card-04.jpg" },
    { num: 5, name: "Mimikyu", holo: true, img: "assets/images/pokemon/card-05.jpg" },
    { num: 6, name: "Lucario", holo: true, img: "assets/images/pokemon/card-06.jpg" },
    { num: 7, name: "Hawlucha", holo: false, img: "assets/images/pokemon/card-07.jpg" },
    { num: 8, name: "Tyranitar", holo: true, img: "assets/images/pokemon/card-08.jpg" },
    { num: 9, name: "Absol", holo: false, img: "assets/images/pokemon/card-09.jpg" },
    { num: 10, name: "Zoroark", holo: false, img: "assets/images/pokemon/card-10.jpg" },
    { num: 11, name: "Metagross", holo: false, img: "assets/images/pokemon/card-11.jpg" },
    { num: 12, name: "Jirachi", holo: true, img: "assets/images/pokemon/card-12.jpg" },
    { num: 13, name: "Eevee", holo: false, img: "assets/images/pokemon/card-13.jpg" },
    { num: 14, name: "Snorlax", holo: false, img: "assets/images/pokemon/card-14.jpg" },
    { num: 15, name: "Wooloo", holo: false, img: "assets/images/pokemon/card-15.jpg" }
  ];

window.M26_POKEMON_BOXES = [{"id": "pikachu", "name": "Pikachu Box", "img": "assets/images/pokemon/box-01.jpg", "desc": "McDonald's Pok\u00e9mon 30th Anniversary (Nov 10 \u2013 Dec 14, 2026) shaped Pikachu Happy Meal collector box. Includes 1 toy + 2 M26 promo trading cards."}, {"id": "umbreon", "name": "Umbreon Box", "img": "assets/images/pokemon/box-02.jpg", "desc": "McDonald's Pok\u00e9mon 30th Anniversary (Nov 10 \u2013 Dec 14, 2026) shaped Umbreon Happy Meal collector box. Includes 1 toy + 2 M26 promo trading cards."}, {"id": "torchic", "name": "Torchic Box", "img": "assets/images/pokemon/box-03.jpg", "desc": "McDonald's Pok\u00e9mon 30th Anniversary (Nov 10 \u2013 Dec 14, 2026) shaped Torchic Happy Meal collector box. Includes 1 toy + 2 M26 promo trading cards."}];

window.M26_POKEMON_TOYS = [{"id": "pikachu", "name": "Pikachu", "img": "assets/images/pokemon/toy-01.jpg"}, {"id": "bulbasaur", "name": "Bulbasaur", "img": "assets/images/pokemon/toy-02.jpg"}, {"id": "charmander", "name": "Charmander", "img": "assets/images/pokemon/toy-03.jpg"}, {"id": "squirtle", "name": "Squirtle", "img": "assets/images/pokemon/toy-04.jpg"}, {"id": "eevee", "name": "Eevee", "img": "assets/images/pokemon/toy-05.jpg"}, {"id": "weedle", "name": "Weedle", "img": "assets/images/pokemon/toy-06.jpg"}, {"id": "torchic", "name": "Torchic", "img": "assets/images/pokemon/toy-07.jpg"}, {"id": "sobble", "name": "Sobble", "img": "assets/images/pokemon/toy-08.jpg"}, {"id": "umbreon", "name": "Umbreon", "img": "assets/images/pokemon/toy-09.jpg"}, {"id": "espurr", "name": "Espurr", "img": "assets/images/pokemon/toy-10.jpg"}, {"id": "minccino", "name": "Minccino", "img": "assets/images/pokemon/toy-11.jpg"}, {"id": "munchlax", "name": "Munchlax", "img": "assets/images/pokemon/toy-12.jpg"}, {"id": "piplup", "name": "Piplup", "img": "assets/images/pokemon/toy-13.jpg"}, {"id": "rowlet", "name": "Rowlet", "img": "assets/images/pokemon/toy-14.jpg"}, {"id": "sprigatito", "name": "Sprigatito", "img": "assets/images/pokemon/toy-15.jpg"}];

window.HOME_ALONE_DATA = [
  {
    "cat": "Boxes",
    "items": [
      {
        "title": "Home Alone House Collector Box",
        "name": "Home Alone House Collector Box",
        "category": "Boxes",
        "sub": "Specialty Meal Packaging",
        "desc": "Home Alone Adult specialty meal packaging styled after the McCallister house + McShaker fries bag.",
        "img": "data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20120%20120%22%3E%3Crect%20width%3D%22120%22%20height%3D%22120%22%20rx%3D%2214%22%20fill%3D%22%23ffffff%22%2F%3E%3Cpolygon%20points%3D%2260%2C18%2018%2C52%20102%2C52%22%20fill%3D%22%23b91c1c%22%2F%3E%3Crect%20x%3D%2226%22%20y%3D%2252%22%20width%3D%2268%22%20height%3D%2250%22%20rx%3D%224%22%20fill%3D%22%23e5e7eb%22%20stroke%3D%22%239ca3af%22%20stroke-width%3D%222%22%2F%3E%3Crect%20x%3D%2250%22%20y%3D%2272%22%20width%3D%2220%22%20height%3D%2230%22%20rx%3D%222%22%20fill%3D%22%237f1d1d%22%2F%3E%3Crect%20x%3D%2234%22%20y%3D%2262%22%20width%3D%2212%22%20height%3D%2212%22%20rx%3D%221%22%20fill%3D%22%23fbbf24%22%20stroke%3D%22%23b45309%22%20stroke-width%3D%221%22%2F%3E%3Crect%20x%3D%2274%22%20y%3D%2262%22%20width%3D%2212%22%20height%3D%2212%22%20rx%3D%221%22%20fill%3D%22%23fbbf24%22%20stroke%3D%22%23b45309%22%20stroke-width%3D%221%22%2F%3E%3Ctext%20x%3D%2260%22%20y%3D%22114%22%20text-anchor%3D%22middle%22%20font-family%3D%22monospace%22%20font-weight%3D%22700%22%20font-size%3D%229%22%20fill%3D%22%23374151%22%3EHOUSE%20BOX%3C%2Ftext%3E%3C%2Fsvg%3E"
      }
    ]
  },
  {
    "cat": "Merch",
    "items": [
      {
        "title": "Kevin McCallister Holiday Crew Socks",
        "name": "Kevin McCallister Holiday Crew Socks",
        "category": "Merch",
        "sub": "1 of 4 Collectible Socks",
        "desc": "Red & green holiday crew socks inspired by Kevin McCallister from the McDonald's Home Alone Adult Meal.",
        "img": "data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20120%20120%22%3E%3Crect%20width%3D%22120%22%20height%3D%22120%22%20rx%3D%2214%22%20fill%3D%22%23ffffff%22%2F%3E%3Cpath%20d%3D%22M48%2020%20h28%20v46%20c0%2012%20-6%2022%20-18%2028%20l-18%208%20c-10%204%20-20%20-4%20-16%20-14%20c3%20-8%2010%20-12%2020%20-16%20l4%20-2%20z%22%20fill%3D%22%23dc2626%22%20stroke%3D%22%237f1d1d%22%20stroke-width%3D%222.5%22%2F%3E%3Crect%20x%3D%2246%22%20y%3D%2216%22%20width%3D%2232%22%20height%3D%2212%22%20rx%3D%224%22%20fill%3D%22%2316a34a%22%2F%3E%3Ccircle%20cx%3D%2262%22%20cy%3D%2244%22%20r%3D%225%22%20fill%3D%22%23fde047%22%2F%3E%3Ctext%20x%3D%2260%22%20y%3D%22114%22%20text-anchor%3D%22middle%22%20font-family%3D%22monospace%22%20font-weight%3D%22700%22%20font-size%3D%229%22%20fill%3D%22%231e3a5f%22%3EKEVIN%3C%2Ftext%3E%3C%2Fsvg%3E"
      },
      {
        "title": "Grimace Holiday Crew Socks",
        "name": "Grimace Holiday Crew Socks",
        "category": "Merch",
        "sub": "1 of 4 Collectible Socks",
        "desc": "Purple & gold Grimace holiday crew socks from the McDonald's Home Alone Adult Meal.",
        "img": "data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20120%20120%22%3E%3Crect%20width%3D%22120%22%20height%3D%22120%22%20rx%3D%2214%22%20fill%3D%22%23ffffff%22%2F%3E%3Cpath%20d%3D%22M48%2020%20h28%20v46%20c0%2012%20-6%2022%20-18%2028%20l-18%208%20c-10%204%20-20%20-4%20-16%20-14%20c3%20-8%2010%20-12%2020%20-16%20l4%20-2%20z%22%20fill%3D%22%237e22ce%22%20stroke%3D%22%234c1d95%22%20stroke-width%3D%222.5%22%2F%3E%3Crect%20x%3D%2246%22%20y%3D%2216%22%20width%3D%2232%22%20height%3D%2212%22%20rx%3D%224%22%20fill%3D%22%23facc15%22%2F%3E%3Ccircle%20cx%3D%2262%22%20cy%3D%2244%22%20r%3D%225%22%20fill%3D%22%23e9d5ff%22%2F%3E%3Ctext%20x%3D%2260%22%20y%3D%22114%22%20text-anchor%3D%22middle%22%20font-family%3D%22monospace%22%20font-weight%3D%22700%22%20font-size%3D%229%22%20fill%3D%22%234c1d95%22%3EGRIMACE%3C%2Ftext%3E%3C%2Fsvg%3E"
      },
      {
        "title": "Hamburglar Holiday Crew Socks",
        "name": "Hamburglar Holiday Crew Socks",
        "category": "Merch",
        "sub": "1 of 4 Collectible Socks",
        "desc": "Black & white striped Hamburglar holiday crew socks from the McDonald's Home Alone Adult Meal.",
        "img": "data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20120%20120%22%3E%3Crect%20width%3D%22120%22%20height%3D%22120%22%20rx%3D%2214%22%20fill%3D%22%23ffffff%22%2F%3E%3Cpath%20d%3D%22M48%2020%20h28%20v46%20c0%2012%20-6%2022%20-18%2028%20l-18%208%20c-10%204%20-20%20-4%20-16%20-14%20c3%20-8%2010%20-12%2020%20-16%20l4%20-2%20z%22%20fill%3D%22%23f3f4f6%22%20stroke%3D%22%23111827%22%20stroke-width%3D%222.5%22%2F%3E%3Crect%20x%3D%2246%22%20y%3D%2216%22%20width%3D%2232%22%20height%3D%2212%22%20rx%3D%224%22%20fill%3D%22%23111827%22%2F%3E%3Crect%20x%3D%2248%22%20y%3D%2234%22%20width%3D%2228%22%20height%3D%227%22%20fill%3D%22%23111827%22%2F%3E%3Crect%20x%3D%2248%22%20y%3D%2248%22%20width%3D%2228%22%20height%3D%227%22%20fill%3D%22%23111827%22%2F%3E%3Ctext%20x%3D%2260%22%20y%3D%22114%22%20text-anchor%3D%22middle%22%20font-family%3D%22monospace%22%20font-weight%3D%22700%22%20font-size%3D%229%22%20fill%3D%22%23111827%22%3EHAMBURGLAR%3C%2Ftext%3E%3C%2Fsvg%3E"
      },
      {
        "title": "Birdie Holiday Crew Socks",
        "name": "Birdie Holiday Crew Socks",
        "category": "Merch",
        "sub": "1 of 4 Collectible Socks",
        "desc": "Yellow & pink Birdie holiday crew socks from the McDonald's Home Alone Adult Meal.",
        "img": "data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20120%20120%22%3E%3Crect%20width%3D%22120%22%20height%3D%22120%22%20rx%3D%2214%22%20fill%3D%22%23ffffff%22%2F%3E%3Cpath%20d%3D%22M48%2020%20h28%20v46%20c0%2012%20-6%2022%20-18%2028%20l-18%208%20c-10%204%20-20%20-4%20-16%20-14%20c3%20-8%2010%20-12%2020%20-16%20l4%20-2%20z%22%20fill%3D%22%23facc15%22%20stroke%3D%22%23b45309%22%20stroke-width%3D%222.5%22%2F%3E%3Crect%20x%3D%2246%22%20y%3D%2216%22%20width%3D%2232%22%20height%3D%2212%22%20rx%3D%224%22%20fill%3D%22%23ec4899%22%2F%3E%3Ccircle%20cx%3D%2262%22%20cy%3D%2244%22%20r%3D%225%22%20fill%3D%22%23fef08a%22%2F%3E%3Ctext%20x%3D%2260%22%20y%3D%22114%22%20text-anchor%3D%22middle%22%20font-family%3D%22monospace%22%20font-weight%3D%22700%22%20font-size%3D%229%22%20fill%3D%22%239d174d%22%3EBIRDIE%3C%2Ftext%3E%3C%2Fsvg%3E"
      }
    ]
  },
  {
    "cat": "Menu Items",
    "items": [
      {
        "title": "Little Nero's Pizza McShaker Fries",
        "name": "Little Nero's Pizza McShaker Fries",
        "category": "Menu Items",
        "sub": "Limited Holiday Side",
        "desc": "Medium World Famous Fries served with Little Nero's tomato, garlic & herb cheese seasoning packet.",
        "img": "data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20120%20120%22%3E%3Crect%20width%3D%22120%22%20height%3D%22120%22%20rx%3D%2214%22%20fill%3D%22%23ffffff%22%2F%3E%3Crect%20x%3D%2234%22%20y%3D%2222%22%20width%3D%228%22%20height%3D%2244%22%20rx%3D%223%22%20fill%3D%22%23facc15%22%20stroke%3D%22%23ca8a04%22%20stroke-width%3D%221.5%22%2F%3E%3Crect%20x%3D%2246%22%20y%3D%2216%22%20width%3D%228%22%20height%3D%2250%22%20rx%3D%223%22%20fill%3D%22%23fbbf24%22%20stroke%3D%22%23ca8a04%22%20stroke-width%3D%221.5%22%2F%3E%3Crect%20x%3D%2258%22%20y%3D%2220%22%20width%3D%228%22%20height%3D%2246%22%20rx%3D%223%22%20fill%3D%22%23facc15%22%20stroke%3D%22%23ca8a04%22%20stroke-width%3D%221.5%22%2F%3E%3Crect%20x%3D%2270%22%20y%3D%2218%22%20width%3D%228%22%20height%3D%2248%22%20rx%3D%223%22%20fill%3D%22%23fbbf24%22%20stroke%3D%22%23ca8a04%22%20stroke-width%3D%221.5%22%2F%3E%3Cpath%20d%3D%22M26%2052%20h68%20l-10%2048%20h-48%20z%22%20fill%3D%22%23dc2626%22%20stroke%3D%22%23991b1b%22%20stroke-width%3D%222%22%2F%3E%3Ctext%20x%3D%2260%22%20y%3D%2282%22%20text-anchor%3D%22middle%22%20font-family%3D%22monospace%22%20font-weight%3D%22700%22%20font-size%3D%229%22%20fill%3D%22%23fde047%22%3EPIZZA%3C%2Ftext%3E%3Ctext%20x%3D%2260%22%20y%3D%22114%22%20text-anchor%3D%22middle%22%20font-family%3D%22monospace%22%20font-weight%3D%22700%22%20font-size%3D%228.5%22%20fill%3D%22%23374151%22%3EMCSHAKER%20FRIES%3C%2Ftext%3E%3C%2Fsvg%3E"
      },
      {
        "title": "Lovely Cheese Pizza Dipping Sauce",
        "name": "Lovely Cheese Pizza Dipping Sauce",
        "category": "Menu Items",
        "sub": "Limited Holiday Sauce",
        "desc": "Creamy tomato, aged Parmesan, herb & garlic dipping sauce inspired by Kevin's plain cheese pizza.",
        "img": "data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20120%20120%22%3E%3Crect%20width%3D%22120%22%20height%3D%22120%22%20rx%3D%2214%22%20fill%3D%22%23ffffff%22%2F%3E%3Crect%20x%3D%2226%22%20y%3D%2234%22%20width%3D%2268%22%20height%3D%2254%22%20rx%3D%2210%22%20fill%3D%22%23ea580c%22%20stroke%3D%22%239a3412%22%20stroke-width%3D%222.5%22%2F%3E%3Crect%20x%3D%2234%22%20y%3D%2242%22%20width%3D%2252%22%20height%3D%2238%22%20rx%3D%226%22%20fill%3D%22%23fff7ed%22%2F%3E%3Ctext%20x%3D%2260%22%20y%3D%2259%22%20text-anchor%3D%22middle%22%20font-family%3D%22monospace%22%20font-weight%3D%22700%22%20font-size%3D%229%22%20fill%3D%22%23b91c1c%22%3ECHEESE%3C%2Ftext%3E%3Ctext%20x%3D%2260%22%20y%3D%2272%22%20text-anchor%3D%22middle%22%20font-family%3D%22monospace%22%20font-weight%3D%22700%22%20font-size%3D%229%22%20fill%3D%22%23b91c1c%22%3EPIZZA%3C%2Ftext%3E%3Ctext%20x%3D%2260%22%20y%3D%22114%22%20text-anchor%3D%22middle%22%20font-family%3D%22monospace%22%20font-weight%3D%22700%22%20font-size%3D%228.5%22%20fill%3D%22%23374151%22%3EDIPPING%20SAUCE%3C%2Ftext%3E%3C%2Fsvg%3E"
      },
      {
        "title": "Everything Sundae McFlurry",
        "name": "Everything Sundae McFlurry",
        "category": "Menu Items",
        "sub": "A La Carte Dessert",
        "desc": "Vanilla soft serve blended with hot fudge, Oreo pieces & M&M's.",
        "img": "data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20120%20120%22%3E%3Crect%20width%3D%22120%22%20height%3D%22120%22%20rx%3D%2214%22%20fill%3D%22%23ffffff%22%2F%3E%3Cellipse%20cx%3D%2260%22%20cy%3D%2240%22%20rx%3D%2226%22%20ry%3D%2218%22%20fill%3D%22%23fef3c7%22%20stroke%3D%22%23d97706%22%20stroke-width%3D%222%22%2F%3E%3Ccircle%20cx%3D%2248%22%20cy%3D%2234%22%20r%3D%224%22%20fill%3D%22%231f2937%22%2F%3E%3Ccircle%20cx%3D%2270%22%20cy%3D%2238%22%20r%3D%224%22%20fill%3D%22%23dc2626%22%2F%3E%3Ccircle%20cx%3D%2260%22%20cy%3D%2228%22%20r%3D%224%22%20fill%3D%22%2316a34a%22%2F%3E%3Cpath%20d%3D%22M32%2044%20h56%20l-8%2054%20h-40%20z%22%20fill%3D%22%232563eb%22%20stroke%3D%22%231e40af%22%20stroke-width%3D%222%22%2F%3E%3Crect%20x%3D%2252%22%20y%3D%2212%22%20width%3D%226%22%20height%3D%2224%22%20rx%3D%222%22%20fill%3D%22%23e5e7eb%22%20transform%3D%22rotate(14%2055%2024)%22%2F%3E%3Ctext%20x%3D%2260%22%20y%3D%22114%22%20text-anchor%3D%22middle%22%20font-family%3D%22monospace%22%20font-weight%3D%22700%22%20font-size%3D%228.5%22%20fill%3D%22%23374151%22%3EMCFLURRY%3C%2Ftext%3E%3C%2Fsvg%3E"
      }
    ]
  }
];
