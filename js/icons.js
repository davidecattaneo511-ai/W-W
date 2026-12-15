/* =========================================================
   icons.js — Icone vettoriali SVG in stile MinaLima / Wizarding World
   Nessuna emoji: solo ornamenti e simboli incisi
   ========================================================= */
(function () {
  'use strict';

  const svg = (paths, cls = 'ico', vb = '0 0 24 24') =>
    `<svg class="${cls}" viewBox="${vb}" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths}</svg>`;

  const ICONS = {
    wand: (cls) => svg(
      `<path d="M4 20L18.5 5.5"/><path d="M7.5 16.5l1.5 1.5"/><path d="M19 3v2M21 5h-2M15 3l.6 1.2L17 5l-1.4.6L15 7l-.6-1.4L13 5l1.4-.8z" fill="currentColor" stroke="none"/>`,
      cls
    ),
    crest: (cls) => svg(
      `<path d="M12 3l7 3v5c0 4.8-3 8.4-7 10-4-1.6-7-5.2-7-10V6l7-3z"/><path d="M12 7v10M8 10h8"/>`,
      cls
    ),
    sheet: (cls) => svg(
      `<path d="M7 3h10a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z"/><path d="M9 8h6M9 12h6M9 16h4"/><circle cx="15.5" cy="16.5" r="1.5" fill="currentColor" stroke="none"/>`,
      cls
    ),
    actions: (cls) => svg(
      `<path d="M4 20L15 9M20 20L9 9"/><path d="M16.5 4.5l3 3M7.5 4.5l-3 3"/><circle cx="12" cy="7" r="1.5"/>`,
      cls
    ),
    spells: (cls) => svg(
      `<path d="M12 4l1.6 4.4L18 10l-4.4 1.6L12 16l-1.6-4.4L6 10l4.4-1.6z"/><path d="M18.5 15.5l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8z" fill="currentColor" stroke="none"/>`,
      cls
    ),
    bag: (cls) => svg(
      `<path d="M5 9h14l1 11H4L5 9z"/><path d="M9 9V6a3 3 0 0 1 6 0v3"/><path d="M9 13h6M12 12v3"/>`,
      cls
    ),
    rules: (cls) => svg(
      `<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/><path d="M9 7h7M9 11h5"/>`,
      cls
    ),
    party: (cls) => svg(
      `<path d="M4 21h16M6 21V9l6-5 6 5v12"/><path d="M10 21v-5a2 2 0 0 1 4 0v5"/><path d="M12 4V2"/>`,
      cls
    ),
    combat: (cls) => svg(
      `<path d="M14.5 17.5L3 6V3h3l11.5 11.5"/><path d="M13 19l6-6M16 16l4 4M19 21l2-2"/><path d="M14.5 6.5L18 3h3v3l-3.5 3.5M5 14l4 4M7 17l-3 3"/>`,
      cls
    ),
    bestiary: (cls) => svg(
      `<path d="M12 3c-4 2-6 5.5-5 10l-3 3 3 1 2 4 3-2 3 2 2-4 3-1-3-3c1-4.5-1-8-5-10z"/><circle cx="10" cy="10" r="1" fill="currentColor" stroke="none"/><circle cx="14" cy="10" r="1" fill="currentColor" stroke="none"/>`,
      cls
    ),
    notes: (cls) => svg(
      `<path d="M20 4c-5 0-9.5 3.5-11 9l-3 7 7-3c5.5-1.5 9-6 9-11z"/><path d="M9 15l6-6"/>`,
      cls
    ),
    dice: (cls) => svg(
      `<polygon points="12 2 21 7 21 17 12 22 3 17 3 7"/><polyline points="12 2 12 12 21 7"/><polyline points="12 12 3 7"/><polyline points="12 12 12 22"/><polyline points="3 17 12 12 21 17"/>`,
      cls
    ),
    lock: (cls) => svg(
      `<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>`,
      cls
    ),
    users: (cls) => svg(
      `<circle cx="9" cy="8" r="3.5"/><path d="M3 19a6 6 0 0 1 12 0"/><circle cx="17" cy="9" r="2.5"/><path d="M16 19a5 5 0 0 1 5 0"/>`,
      cls
    ),
    settings: (cls) => svg(
      `<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M2 12h3M19 12h3M4.9 19.1L7 17M17 7l2.1-2.1"/>`,
      cls
    ),
    edit: (cls) => svg(
      `<path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/>`,
      cls
    ),
    close: (cls) => svg(
      `<path d="M18 6L6 18M6 6l12 12"/>`,
      cls
    ),
    star: (cls, filled = false) => svg(
      `<polygon points="12 2 14.9 8.6 22 9.3 16.6 14 18.2 21 12 17.3 5.8 21 7.4 14 2 9.3 9.1 8.6" ${filled ? 'fill="currentColor"' : ''}/>`,
      cls
    ),
    shield: (cls) => svg(
      `<path d="M12 3l7 3v5c0 4.8-3 8.4-7 10-4-1.6-7-5.2-7-10V6l7-3z"/>`,
      cls
    ),
    wallet: (cls) => svg(
      `<circle cx="10" cy="12" r="6"/><path d="M14 6.8a6 6 0 0 1 0 10.4"/><path d="M8.5 12h3M10 10.5v3"/>`,
      cls
    ),
    gm: (cls) => svg(
      `<path d="M12 3l3.5 8H20l-2 3 2 5H4l2-5-2-3h4.5z"/><path d="M4 19h16"/>`,
      cls
    ),
    portrait: (cls) => svg(
      `<circle cx="12" cy="9" r="4"/><path d="M5 20a7 7 0 0 1 14 0"/><path d="M12 2v1M12 21v1M3 12h1M20 12h1"/>`,
      cls
    ),
    camera: (cls) => svg(
      `<rect x="3" y="6" width="18" height="14" rx="2"/><circle cx="12" cy="13" r="3.5"/><path d="M8 6l1.5-2h5L16 6"/>`,
      cls
    ),
    // Ornamento angolare MinaLima per le cornici
    corner: () => `<svg class="ornament" viewBox="0 0 28 28" fill="none" stroke="currentColor" stroke-width="1.3" aria-hidden="true"><path d="M2 26V8a6 6 0 0 1 6-6h18"/><path d="M6 22V10a4 4 0 0 1 4-4h12"/><circle cx="6" cy="6" r="1.5" fill="currentColor"/></svg>`,
    // Stemmi araldici delle Casate
    houseCrest: (house, cls = 'crest-svg') => {
      const shields = {
        Gryffindor: `<path d="M12 2l8 3v6c0 5.4-3.4 9.5-8 11-4.6-1.5-8-5.6-8-11V5l8-3z" fill="#741b1b" stroke="#dfa434" stroke-width="1.4"/><path d="M9 15c0-3 1.5-5 3-6.5 1.5 1.5 3 3.5 3 6.5M10 10l2-2 2 2M8.5 17h7" stroke="#f2d680" stroke-width="1.3" fill="none"/>`,
        Slytherin: `<path d="M12 2l8 3v6c0 5.4-3.4 9.5-8 11-4.6-1.5-8-5.6-8-11V5l8-3z" fill="#194d32" stroke="#c5ccd3" stroke-width="1.4"/><path d="M14.5 7.5c-2.5 0-4 1.2-4 2.5s3 1.5 3 3-2.5 1.8-4 2.8c1.5 1.2 4.5 1 5.5-.5" stroke="#e2e8ed" stroke-width="1.4" fill="none"/>`,
        Ravenclaw: `<path d="M12 2l8 3v6c0 5.4-3.4 9.5-8 11-4.6-1.5-8-5.6-8-11V5l8-3z" fill="#1b3466" stroke="#c58845" stroke-width="1.4"/><path d="M7.5 11.5C9 9.5 10.5 9 12 10.5c1.5-1.5 3-1 4.5 1-1.5 1.5-3 2.5-4.5 5-1.5-2.5-3-3.5-4.5-5z" stroke="#e5b97d" stroke-width="1.3" fill="none"/>`,
        Hufflepuff: `<path d="M12 2l8 3v6c0 5.4-3.4 9.5-8 11-4.6-1.5-8-5.6-8-11V5l8-3z" fill="#c79b22" stroke="#24211c" stroke-width="1.4"/><path d="M8.5 12c0-2 1.5-3.5 3.5-3.5s3.5 1.5 3.5 3.5c0 2.5-1.5 4-3.5 4.5-2-.5-3.5-2-3.5-4.5zM10.5 11.5h.5M13 11.5h.5M12 13v2" stroke="#1e1a14" stroke-width="1.4" fill="none"/>`,
        'House-elf': `<path d="M12 2l8 3v6c0 5.4-3.4 9.5-8 11-4.6-1.5-8-5.6-8-11V5l8-3z" fill="#5c462c" stroke="#d4af53" stroke-width="1.4"/><path d="M8 10l-2-1.5L8.5 12M16 10l2-1.5L15.5 12M9 11.5a3 3 0 0 0 6 0 3 3 0 0 0-6 0zM12 15.5v2" stroke="#f2d680" stroke-width="1.2" fill="none"/>`,
      };
      const inner = shields[house] || `<path d="M12 2l8 3v6c0 5.4-3.4 9.5-8 11-4.6-1.5-8-5.6-8-11V5l8-3z" fill="#2b2142" stroke="#d4af53" stroke-width="1.4"/><circle cx="12" cy="11" r="3" stroke="#f2d680" stroke-width="1.3" fill="none"/>`;
      return `<svg class="${cls}" viewBox="0 0 24 24" aria-hidden="true">${inner}</svg>`;
    },
  };

  window.ICONS = ICONS;
})();
