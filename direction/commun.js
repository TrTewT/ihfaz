// Fonctions de présentation. Toutes les données reçues restent du texte.
export const $ = (id) => document.getElementById(id);
export function el(tag, text, cls) {
  const e = document.createElement(tag);
  if (text !== null && text !== undefined) e.textContent = String(text);
  if (cls) e.className = cls;
  return e;
}
export function add(e, ...children) {
  for (const item of children.flat(Infinity))
    if (item !== false && item != null)
      e.append(item instanceof Node ? item : document.createTextNode(String(item)));
  return e;
}
export const box = (cls, ...children) => add(el('div', null, cls), ...children);
export const txt = (t, cls) => el('p', t, cls);
export const label = (t, control) => add(el('label'), el('span', t), control);
export function button(text, fn, cls = '') {
  const b = el('button', text, cls);
  b.type = 'button';
  b.addEventListener('click', fn);
  return b;
}
export function input(name, type, value, limits = {}) {
  const x = el('input');
  x.name = name;
  x.type = type;
  x.value = value ?? '';
  Object.assign(x, limits);
  return x;
}
export function select(name, options, value) {
  const x = el('select');
  x.name = name;
  for (const [k, t] of Object.entries(options)) x.add(new Option(t, k));
  x.value = String(value ?? '');
  return x;
}
export const block = (name, ...body) => add(el('article', null, 'panel'), el('h2', name), ...body);
export const detail = (name, ...body) =>
  add(el('details'), el('summary', name), ...body.map((b) => (typeof b === 'string' ? txt(b) : b)));
export const note = (heading, copy, action, kind = '') =>
  box('notice ' + kind, box('', el('strong', heading), txt(copy)), action);
export const svg = (tag, attrs) => {
  const e = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [key, value] of Object.entries(attrs)) e.setAttribute(key, String(value));
  return e;
};
const glyphs = [
  'M3 4h7v7H3z M14 4h7v4h-7z M3 15h7v5H3z M14 12h7v8h-7z',
  'M4 15l5-5 4 4 8-9 M15 5h6v6 M3 3v18h18',
  'M13 2L4 14h7l-1 8 10-13h-7z',
  'M4 20v-2a5 5 0 0 1 5-5h2a5 5 0 0 1 5 5v2 M14 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0 M17 4a3 3 0 0 1 0 6 M18 14q3 1 3 6',
  'M4 19V12 M9 19V5 M14 19V9 M19 19V3',
  'M4 5v6h6 M4.5 10a8 8 0 1 1 2 8 M12 8v5l3 2',
  'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14',
  'M2 10v4 M6 6v12 M10 2v20 M14 7v10 M18 5v14 M22 10v4',
  'M3 6a3 3 0 1 1 6 0 3 3 0 1 1-6 0 M9 6h8a3.5 3.5 0 0 1 0 7H7a3 3 0 0 0 0 6h7 M18 16l3 3-3 3 M21 19h-6',
  'M2 12h5l3-8 4 16 3-8h5',
  'M4 4h16v13H9l-5 4z M8 8h8 M8 12h5',
  'M20 7H5a2 2 0 0 1 0-4h12v4 M3 5v13q0 2 2 2h15V7 M21 11h-5a2 2 0 1 0 0 4h5z',
  'M9 3h6 M10 3v6l-6 10a1 1 0 0 0 1 2h14a1 1 0 0 0 1-2L14 9V3 M8 14h8',
  'M2 11a8 8 0 1 0 16 0a8 8 0 1 0-16 0 M16 17l5 5 M10 6v5l3 2',
  'M5 4h14a2 2 0 0 1 2 2v13a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2 M7 2v4 M17 2v4 M3 9h18 M8 17v-2 M12 17v-5 M16 17v-3',
  'M3 19v-1a6 6 0 0 1 9-5 M12 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0 M20 15a4 4 0 1 1-8 0 4 4 0 0 1 8 0 M19 18l3 3',
];
export const icon = (i) =>
  add(
    svg('svg', {
      'aria-hidden': true,
      viewBox: '0 0 24 24',
      width: 19,
      height: 19,
      fill: 'none',
      stroke: 'currentColor',
      'stroke-width': 1.65,
      'stroke-linejoin': 'round',
      'stroke-linecap': 'round',
    }),
    svg('path', { d: glyphs[i] }),
  );
export const fmt = (n, digits = 1) =>
  Number.isFinite(n)
    ? n.toLocaleString('fr-CA', { maximumFractionDigits: digits })
    : 'Indisponible';
export const pct = (n, d) =>
  d > 0 && Number.isFinite(n) ? fmt((100 * n) / d) + ' %' : 'Sans base de calcul';
export const percent = (n) => (Number.isFinite(n) ? fmt(n) + ' %' : 'Non mesurable');
export const time = (t) =>
  t && Number.isFinite(Date.parse(t))
    ? new Date(t).toLocaleString('fr-CA', {
        timeZone: 'America/Toronto',
        dateStyle: 'medium',
        timeStyle: 'short',
      })
    : 'Aucun relevé';
export function day(d, year = false) {
  return d && Number.isFinite(Date.parse(d))
    ? new Date(d + 'T12:00Z').toLocaleDateString('fr-CA', {
        timeZone: 'UTC',
        day: 'numeric',
        month: 'short',
        ...(year ? { year: 'numeric' } : {}),
      })
    : 'Date indisponible';
}
export const span = (ms) => {
  if (!Number.isFinite(ms)) return 'Non mesuré';
  if (ms < 1000) return fmt(ms) + ' ms';
  const n = Math.round(ms / 1000);
  return n >= 3600
    ? Math.floor(n / 3600) + ' h ' + Math.floor((n % 3600) / 60) + ' min'
    : n >= 60
      ? Math.floor(n / 60) + ' min ' + (n % 60) + ' s'
      : n + ' s';
};
export const date = (n) => new Date(n).toISOString().slice(0, 10);
export const shift = (d, n) => date(Date.parse(d) + n * 86400000);
export const days = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 86400000) + 1;
export const windowLabel = (q) =>
  q.from === q.to ? day(q.from, true) : day(q.from) + ' au ' + day(q.to, true);
export function table(labels, rows, empty = 'Aucun relevé pour cette période.') {
  if (!rows?.length) return txt(empty, 'empty');
  const t = el('table'),
    head = el('thead'),
    body = el('tbody'),
    tr = el('tr');
  for (const col of labels) {
    const cell = el('th', col);
    cell.scope = 'col';
    tr.append(cell);
  }
  head.append(tr);
  for (const row of rows) {
    const r = el('tr');
    for (const [j, v] of row.entries()) {
      const value = add(el('td'), v);
      value.dataset.column = labels[j];
      r.append(value);
    }
    body.append(r);
  }
  t.append(head, body);
  const rail = box(labels.length > 2 ? 'rows adaptive' : 'rows', t);
  rail.tabIndex = 0;
  rail.setAttribute('role', 'region');
  rail.setAttribute('aria-label', labels.join(', '));
  return rail;
}
export function meter(label, value, total, display = fmt(value), fn = null) {
  const line = el('progress');
  line.max = Math.max(total, 1);
  line.value = value;
  line.setAttribute('aria-label', label);
  return box(
    'meter',
    box('line', fn ? button(label, fn, 'inline') : el('span', label), el('strong', display)),
    line,
  );
}
export const areaNames = {
  home: 'Accueil',
  test: 'Tester et bilan',
  learn: 'Apprendre',
  read: 'Lecture',
  search: 'Recherche',
  settings: 'Réglages',
  profile: 'Profil',
  progress: 'Progrès et historique',
  onboarding: 'Découverte',
  other: 'Autres écrans',
};
export const names = {
  install_seen: 'Installation observée',
  app_open: 'Ouverture',
  app_background: 'Passage en arrière plan',
  app_interrupted: 'Observation interrompue',
  screen_view: 'Écran ouvert',
  screen_time: 'Temps par écran',
  onboarding_start: 'Début de la découverte',
  onboarding_finish: 'Fin de la découverte',
  portion_select: 'Passage choisi',
  session_ready: 'Séance préparée',
  mic_request: 'Micro demandé',
  mic_ready: 'Micro prêt',
  mic_denied: 'Micro refusé',
  mic_error: 'Micro indisponible',
  first_word: 'Premier mot reconnu',
  hesitation: 'Blocage observé',
  recovered: 'Reprise reconnue',
  hint: 'Indice',
  skip: 'Passage volontaire',
  restart: 'Nouvel essai',
  passage_end: 'Fin de passage',
  repetition: 'Répétition',
  recall: 'Récitation de mémoire',
  audio_start: 'Écoute commencée',
  audio_error: 'Échec de lecture audio',
  session_finish: 'Séance terminée',
  session_leave: 'Départ en cours de séance',
  search: 'Recherche lancée',
  read: 'Lecture',
  compare: 'Versets similaires',
  bookmark: 'Signet',
  review: 'Révision',
  settings: 'Réglage',
  feedback: 'Contact',
  login_request: 'Demande de code',
  login_code: 'Validation du code',
  login_result: 'Résultat de connexion',
  guest_upgrade: 'Passage au mode connecté',
  backup: 'Sauvegarde',
  restore: 'Restauration',
  network: 'Changement de connexion',
  app_error: 'Erreur de l’app',
  startup: 'Démarrage',
  mic_pause: 'Micro en pause',
  mic_resume: 'Reprise du micro',
  guide: 'Guide',
  audio_end: 'Fin de lecture audio',
  mic_test: 'Essai du micro',
  tafsir: 'Explication',
  playback: 'Commande audio',
};
export const outcomes = {
  ok: 'Réussi',
  failed: 'Échec',
  denied: 'Refus',
  unavailable: 'Indisponible',
  timeout: 'Délai dépassé',
  offline: 'Hors connexion',
  interrupted: 'Interruption',
  started: 'Début',
  completed: 'Terminé',
  abandoned: 'Départ',
  early: 'Avant la fin',
  target: 'Objectif atteint',
  manual: 'Manuel',
  automatic: 'Automatique',
  found: 'Trouvé',
  empty: 'Aucun résultat',
  cancelled: 'Annulé',
  invalid: 'Invalide',
  expired: 'Expiré',
  rate: 'Trop de demandes',
  retry: 'Nouvel essai',
  success: 'Réussite observée',
  hint: 'Indice',
  skipped: 'Passé',
  review: 'À revoir',
  paused: 'En pause',
  resumed: 'Reprise',
  listening: 'Écoute',
  permission: 'Autorisation',
  network: 'Réseau',
  audio: 'Audio',
  busy: 'Occupé',
  unknown: 'Inconnu',
  taught: 'Étudié',
  test: 'Tester',
  learn: 'Apprendre',
  bug: 'Problème',
  idea: 'Suggestion',
  open: 'Ouvert',
  close: 'Fermé',
  sent: 'Envoyé',
  blocked: 'Après blocage',
  other: 'Autre',
};
export const codeNames = {
  persona: 'Profil',
  lang: 'Langue',
  device: 'Appareil',
  platform: 'Système',
  area: 'Rubrique',
  portion: 'Passage',
  mode: 'Mode',
  network: 'Connexion',
  event: 'Action',
  result: 'Résultat',
  version: 'Version',
  build: 'Numéro de la version installée',
  cohort_event: 'Action pendant la première semaine',
};
export const choices = {
  lang: { ar: 'Arabe', fr: 'Français', en: 'Anglais' },
  persona: { guest: 'Invité', account: 'Compte' },
  platform: { ios: 'iPhone', android: 'Android', web: 'Navigateur' },
  device: { phone: 'Téléphone', tablet: 'Tablette', computer: 'Ordinateur', unknown: 'Inconnu' },
  area: areaNames,
  mode: { ikhtibar: 'Tester', tahfeedh: 'Apprendre' },
  portion: { page: 'Page', hizb: 'Hizb', surah: 'Sourate', juz: 'Juzʾ', rub: 'Quart' },
  network: { online: 'En ligne', offline: 'Hors connexion', unknown: 'Inconnu' },
  event: names,
  result: outcomes,
  cohort_event: names,
};
export const display = (group, key) => choices[group]?.[key] ?? key;
export function tiles(...items) {
  return box('tiles', ...items);
}
export function tile(label, value, context, definition, decision, now, prev, compare, more) {
  const root = el('article', null, 'tile');
  const change =
    Number.isFinite(now) && Number.isFinite(prev)
      ? prev === 0
        ? now === 0
          ? 'Stable'
          : 'Base précédente nulle'
        : (now > prev ? '+' : '') + fmt(((now - prev) * 100) / prev) + ' %'
      : null;
  const heading = el('h3', label);
  root.append(heading, el('strong', value, value?.length > 13 ? 'smaller' : ''));
  root.append(el('small', context));
  if (change && compare) root.append(el('span', change + ' sur la comparaison', 'delta'));
  if (definition)
    root.append(
      detail(
        'Comprendre',
        definition,
        decision,
        compare && prev != null
          ? 'Comparaison du ' + windowLabel(compare) + ' avec les mêmes filtres.'
          : null,
        more,
      ),
    );
  return root;
}
// The same series is available as a keyboard navigable range and an exact table.
// A missing sample never becomes a zero or a line connecting two unavailable values.
let chartId = 0;
export function chart(
  title,
  rows,
  { field, label, format = fmt, compare = [], compareField = field, empty, explain, maximum },
) {
  const panel = block(title),
    valid = rows.map((v) => v[field]).filter(Number.isFinite);
  if (!valid.length) {
    panel.append(txt(empty ?? 'Pas encore de mesure disponible.', 'empty'));
    if (explain) panel.append(txt(explain));
    return panel;
  }
  const H = 205,
    W = 800,
    left = 8,
    right = 792,
    top = 18,
    bottom = 184;
  const x = (i) => (rows.length === 1 ? W / 2 : left + ((right - left) * i) / (rows.length - 1));
  const max =
    maximum ??
    Math.max(1, ...valid, ...compare.map((r) => r[compareField]).filter(Number.isFinite));
  const y = (v) => bottom - ((bottom - top) * v) / max;
  const pad = el('div', undefined, 'plot'),
    drawing = svg('svg', {
      viewBox: '0 0 ' + W + ' ' + H,
      preserveAspectRatio: 'none',
      'aria-hidden': 'true',
    });
  const gid = 'mint' + ++chartId;
  const grad = svg('linearGradient', { id: gid, x1: 0, x2: 0, y1: 0, y2: 1 });
  add(
    grad,
    svg('stop', { offset: '0%', 'stop-color': '#39d9ae', 'stop-opacity': 0.24 }),
    svg('stop', { offset: '100%', 'stop-color': '#39d9ae', 'stop-opacity': 0.015 }),
  );
  drawing.append(add(svg('defs', {}), grad));
  for (const n of [0, 0.25, 0.5, 0.75, 1])
    drawing.append(
      svg('path', {
        d: 'M' + left + ' ' + y(max * n) + 'H' + right,
        stroke: '#284046',
        'stroke-width': 1,
        'vector-effect': 'non-scaling-stroke',
      }),
    );
  function series(data, k, c, fill) {
    let segment = [];
    const draw = () => {
      if (!segment.length) return;
      const d = 'M' + segment.map((pt) => pt.join(' ')).join('L');
      if (fill && segment.length > 1)
        drawing.append(
          svg('path', {
            d:
              d + 'L' + segment.at(-1)[0] + ' ' + bottom + 'L' + segment[0][0] + ' ' + bottom + 'Z',
            fill: 'url(#' + gid + ')',
          }),
        );
      drawing.append(
        svg('path', {
          d,
          stroke: c,
          'stroke-width': 2.6,
          'stroke-linecap': 'round',
          'stroke-linejoin': 'round',
          fill: 'none',
          'vector-effect': 'non-scaling-stroke',
          ...(fill ? {} : { 'stroke-dasharray': '5 6' }),
        }),
      );
      if (segment.length === 1 || data.length < 18)
        for (const [cx, cy] of segment) drawing.append(svg('circle', { cx, cy, r: 3.7, fill: c }));
      segment = [];
    };
    data.forEach((r, i) => {
      if (!Number.isFinite(r[k])) draw();
      else segment.push([x(i), y(r[k])]);
    });
    draw();
  }
  const dual =
    compare.length === rows.length && compare.some((r) => Number.isFinite(r[compareField]));
  if (dual) series(compare, compareField, '#e3b76b', false);
  series(rows, field, '#4fe3bc', true);
  const line = svg('path', {
    stroke: '#93c7c1',
    'stroke-width': 1.2,
    'vector-effect': 'non-scaling-stroke',
  });
  const dot = svg('circle', {
    r: 6,
    fill: '#65ffd4',
    stroke: '#0c1c20',
    'stroke-width': 3,
    'vector-effect': 'non-scaling-stroke',
  });
  drawing.append(line, dot);
  pad.append(drawing);
  const cursor = input('date', 'range', 0, { min: '0', max: String(rows.length - 1), step: '1' });
  cursor.setAttribute('aria-label', title + ' par point');
  pad.append(cursor);
  const output = el('output', null, 'readout');
  const read = (i) => {
    const at = rows[i],
      value = at[field];
    const stamp = label(at, i);
    line.setAttribute('d', 'M' + x(i) + ' ' + top + 'V' + bottom);
    dot.setAttribute('cx', x(i));
    dot.setAttribute('cy', y(value ?? 0));
    dot.setAttribute('opacity', Number.isFinite(value) ? 1 : 0);
    const current = Number.isFinite(value) ? format(value) : 'Indisponible';
    const other =
      dual && Number.isFinite(compare[i][compareField])
        ? label(compare[i], i) + ' · ' + format(compare[i][compareField])
        : null;
    output.replaceChildren(el('span', stamp), el('strong', current));
    if (other) output.append(el('span', other, 'amber'));
    cursor.value = String(i);
    cursor.setAttribute('aria-valuetext', stamp + ' · ' + current + (other ? ' · ' + other : ''));
  };
  cursor.oninput = () => read(+cursor.value);
  pad.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'touch') return;
    const rect = pad.getBoundingClientRect();
    read(
      Math.max(
        0,
        Math.min(
          rows.length - 1,
          Math.round(((e.clientX - rect.left) / rect.width) * (rows.length - 1)),
        ),
      ),
    );
  });
  read(rows.findLastIndex((r) => Number.isFinite(r[field])));
  const marks = box(
    'labels',
    el('small', label(rows[0], 0)),
    el('small', 'Max. ' + format(max)),
    el('small', label(rows.at(-1), rows.length - 1)),
  );
  panel.append(output, pad, marks);
  if (explain) panel.append(txt(explain));
  panel.append(
    detail(
      'Voir les valeurs',
      table(
        dual ? ['Point', 'Valeur', 'Comparaison', 'Valeur'] : ['Point', 'Valeur'],
        rows.map((r, i) => [
          label(r, i),
          Number.isFinite(r[field]) ? format(r[field]) : 'Indisponible',
          ...(dual
            ? [
                label(compare[i], i),
                Number.isFinite(compare[i][compareField])
                  ? format(compare[i][compareField])
                  : 'Indisponible',
              ]
            : []),
        ]),
      ),
    ),
  );
  return panel;
}
