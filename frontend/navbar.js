/* =====================================================================
   navbar.js — navbar condivisa da tutte le pagine di FastFood_INNA
   Cosa fa (una sola volta, in un solo file, uguale per ogni pagina):
     1. mostra le 4 voci Profilo · Ristorante · Ordini · Consegne
        (per il ristoratore "Ristorante" porta alla SUA vetrina: ristorante.html?me=1)
     2. mostra "Accedi / Registrati" se NON sei loggato, "Esci" se lo sei
        (la sessione è il token JWT salvato al login in localStorage "ff_token")
     3. gestisce menu a tendina (hamburger) per il mobile
   Come si usa: la pagina ha <header class="navbar" id="navbar"> con almeno il logo
   e, in fondo al body, <script src="navbar.js"></script>.
   NB: questo script NON cancella mai il token: lo toglie solo il pulsante "Esci".
   ===================================================================== */
(function () {
  'use strict';

  const VOCI = [
    ['profilo.html',    'Profilo'],
    ['ristorante.html', 'Ristorante'],
    ['ordini.html',     'Ordini'],
    ['consegne.html',   'Consegne']
  ];

  // Voci in più che vede solo il ristoratore (elenco clienti e statistiche del suo ristorante)
  const VOCI_RISTORATORE = [
    ['clienti.html',     'Clienti'],
    ['statistiche.html', 'Statistiche']
  ];

  /**
   * Legge la sessione dal token JWT (localStorage "ff_token").
   * Il token si decodifica solo per sapere username e ruolo: la firma la verifica il server.
   * @returns {{username:string, ruolo:string}|null} null se non loggato o token scaduto/rovinato
   */
  function leggiSessione() {
    try {
      const token = localStorage.getItem('ff_token');
      if (!token) return null;
      const p = JSON.parse(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')));
      if (p.exp && p.exp * 1000 < Date.now()) return null;   // scaduto: lo togliamo solo quando fai Esci/Login
      return { username: p.username, ruolo: p.ruolo };
    } catch (e) {
      return null;
    }
  }

  /** Crea un elemento DOM (testi sempre come testo, mai come HTML). */
  function el(tag, attrs, testo) {
    const n = document.createElement(tag);
    Object.keys(attrs || {}).forEach((k) => n.setAttribute(k, attrs[k]));
    if (testo != null) n.textContent = testo;
    return n;
  }

  /** Esci: toglie il token e porta al login. */
  function esci() {
    localStorage.removeItem('ff_token');
    window.location.href = 'login.html';
  }

  /** Nome del file della pagina aperta (es. "ordini.html"), per evidenziare la voce attiva. */
  function paginaCorrente() {
    return (window.location.pathname.split('/').pop() || 'index.html').toLowerCase();
  }

  function init() {
    const navbar = document.getElementById('navbar');
    if (!navbar) return;
    const sessione = leggiSessione();
    const hrefRistorante = sessione && sessione.ruolo === 'ristoratore' ? 'ristorante.html?me=1' : 'ristorante.html';

    /* stile minimo, così lo script funziona anche in pagine che non hanno queste classi */
    const stile = el('style', {}, [
      '.btn--keep{display:inline-flex !important;}',
      '.ff-chip{font-family:var(--font-mono,monospace);font-size:.7rem;letter-spacing:.06em;color:var(--clr-muted,#6b7a99);margin-right:.25rem;}',
      '.navbar__links a[aria-current="page"]{color:var(--clr-accent,#2E7CF6);}',
      '@media (max-width:900px){.ff-chip{display:none;}}',
      '@media (max-width:480px){.ff-act{display:none !important;}}'
    ].join(''));
    document.head.appendChild(stile);

    /* ── 1. Le 4 voci principali ─────────────────── */
    let ul = navbar.querySelector('.navbar__links');
    if (!ul) {                                         // pagina senza voci: le creo dopo il logo
      ul = el('ul', { class: 'navbar__links' });
      VOCI.forEach(([href, testo]) => ul.appendChild(el('li', {}, null)).appendChild(el('a', { href }, testo)));
      const nav = el('nav', { 'aria-label': 'Navigazione principale' });
      nav.appendChild(ul);
      const logo = navbar.querySelector('.navbar__logo');
      if (logo) logo.after(nav); else navbar.prepend(nav);
    }
    // Solo il ristoratore ha anche la voce "Clienti" (elenco dei clienti registrati)
    if (sessione && sessione.ruolo === 'ristoratore') {
      VOCI_RISTORATORE.forEach(([href, testo]) => {
        if (ul.querySelector('a[href="' + href + '"]')) return;
        const li = el('li');
        li.appendChild(el('a', { href }, testo));
        ul.appendChild(li);
      });
    }
    ul.querySelectorAll('a').forEach((a) => {
      if (/^ristorante\.html/.test(a.getAttribute('href'))) a.setAttribute('href', hrefRistorante);
      if (a.getAttribute('href').split('?')[0].toLowerCase() === paginaCorrente()) a.setAttribute('aria-current', 'page');
    });

    /* ── 2. Pulsanti: Accedi/Registrati oppure Esci ─ */
    let azioni = navbar.querySelector('.navbar__actions');
    if (!azioni) { azioni = el('div', { class: 'navbar__actions' }); navbar.appendChild(azioni); }
    // tolgo i vecchi pulsanti di accesso (ma non l'hamburger)
    azioni.querySelectorAll('a, button:not(.navbar__hamburger)').forEach((n) => n.remove());

    let hamburger = azioni.querySelector('.navbar__hamburger');
    const haHamburgerProprio = !!hamburger;            // se c'è già, la pagina gestisce da sola l'apertura
    if (!hamburger) {
      hamburger = el('button', { class: 'navbar__hamburger', id: 'hamburger', type: 'button',
        'aria-label': 'Apri menu', 'aria-expanded': 'false', 'aria-controls': 'mobile-drawer' });
      hamburger.append(el('span'), el('span'), el('span'));
      azioni.appendChild(hamburger);
    }

    const nuovi = [];
    if (sessione) {
      nuovi.push(el('span', { class: 'ff-chip ff-act' }, '👤 ' + sessione.username));
      const b = el('button', { class: 'btn btn--accent ff-act', type: 'button' }, 'Esci');
      b.addEventListener('click', esci);
      nuovi.push(b);
    } else {
      nuovi.push(el('a', { class: 'btn btn--ghost btn--keep ff-act', href: 'login.html' }, 'Accedi'));
      nuovi.push(el('a', { class: 'btn btn--accent ff-act', href: 'login.html?mode=register' }, 'Registrati'));
    }
    nuovi.forEach((n) => azioni.insertBefore(n, hamburger));

    /* ── 3. Menu mobile (drawer) ─────────────────── */
    let drawer = document.getElementById('mobile-drawer');
    if (!drawer) {
      drawer = el('nav', { class: 'mobile-drawer', id: 'mobile-drawer', 'aria-label': 'Menu mobile', 'aria-hidden': 'true' });
      VOCI.forEach(([href, testo]) => drawer.appendChild(el('a', { href }, testo)));
      navbar.after(drawer);
    }
    drawer.querySelectorAll('a').forEach((a) => {
      const h = a.getAttribute('href') || '';
      if (/^ristorante\.html/.test(h)) a.setAttribute('href', hrefRistorante);
      if (/^login\.html/.test(h)) a.remove();          // rifaccio io le voci di accesso
    });
    if (sessione && sessione.ruolo === 'ristoratore') {
      let dopo = drawer.querySelector('a[href^="consegne"]');
      VOCI_RISTORATORE.forEach(([href, testo]) => {
        if (drawer.querySelector('a[href="' + href + '"]')) return;
        const a = el('a', { href }, testo);
        dopo.after(a); dopo = a;
      });
    }
    drawer.querySelectorAll('[data-ff]').forEach((n) => n.remove());
    if (sessione) {
      const a = el('a', { href: '#', 'data-ff': '1' }, 'Esci (' + sessione.username + ')');
      a.addEventListener('click', (e) => { e.preventDefault(); esci(); });
      drawer.appendChild(a);
    } else {
      drawer.appendChild(el('a', { href: 'login.html', 'data-ff': '1' }, 'Accedi'));
      const r = el('a', { href: 'login.html?mode=register', 'data-ff': '1' }, 'Registrati →');
      r.style.color = 'var(--clr-accent)';
      drawer.appendChild(r);
    }

    if (!haHamburgerProprio) {                         // apertura/chiusura del menu mobile
      const chiudi = () => {
        drawer.classList.remove('open'); navbar.classList.remove('open');
        hamburger.setAttribute('aria-expanded', 'false'); drawer.setAttribute('aria-hidden', 'true');
        document.body.style.overflow = '';
      };
      hamburger.addEventListener('click', () => {
        const aperto = drawer.classList.toggle('open');
        navbar.classList.toggle('open', aperto);
        hamburger.setAttribute('aria-expanded', String(aperto));
        drawer.setAttribute('aria-hidden', String(!aperto));
        document.body.style.overflow = aperto ? 'hidden' : '';
      });
      drawer.addEventListener('click', (e) => { if (e.target.closest('a')) chiudi(); });
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
