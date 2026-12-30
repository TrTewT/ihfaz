// Calculs éphémères sur un flux complet déjà autorisé. Aucun état global,
// aucune persistance, aucun accès réseau et aucun mélange des deux canaux.
import {
  el,
  add,
  box,
  txt,
  table,
  label,
  button,
  input,
  select,
  codeNames,
  display,
  fmt,
} from './commun.js';
import { actions } from './exploration.js';

const units = {
  1: 'Millisecondes',
  1000: 'Secondes',
  60000: 'Minutes',
  3600000: 'Heures',
  86400000: 'Jours',
};
const labels = {
  ...codeNames,
  build: 'Numéro de version',
  version: 'Version publique',
  persona: 'Type de profil',
  name: 'Action',
  kind: 'Type de panne',
  code: 'Code de panne',
  participant: 'Code du profil',
  session: 'Séance',
  visit: 'Visite',
  duration_ms: 'Durée en ms',
  lag_ms: 'Délai de réception en ms',
  count: 'Quantité',
  value: 'Valeur associée',
  at_ms: 'Heure du téléphone',
  received_ms: 'Heure de réception',
  event_ms: 'Heure retenue',
  schema: 'Format',
  id: 'Identifiant de ligne',
  seq: 'Position dans le flux',
  source_seq: 'Position initiale',
  year: 'Année UTC',
  month: 'Mois UTC',
  day: 'Jour UTC',
  hour: 'Heure du jour UTC',
  delay: 'Délai depuis le repère en ms',
  surah: 'Sourate',
  ayah: 'Numéro du verset',
  word: 'Rang du mot',
  position: 'Position exacte',
  reference: 'Mot attendu',
};
const failure = {
  database: 'Base de données',
  network: 'Réseau',
  microphone: 'Micro',
  font: 'Police',
  native_crash: 'Arrêt sur appareil',
  exception: 'Incident',
  fatal: 'Erreur fatale',
};
const fmtN = new Intl.NumberFormat('fr-CA', { maximumFractionDigits: 5 });
const dim = (k) => labels[k] ?? k.replace(/^extra\./, '');
function get(r, k, lag) {
  if (k === 'delay') return lag;
  if (k.startsWith('extra.'))
    return Object.hasOwn(r.extra ?? {}, k.slice(6)) ? r.extra[k.slice(6)] : null;
  const end = { year: 4, month: 7, day: 10, hour: 13 }[k];
  if (end && Number.isFinite(r.event_ms)) {
    const s = new Date(r.event_ms).toISOString();
    return k === 'hour' ? s.slice(11, 13) + ' h' : s.slice(0, end);
  }
  return r[k] ?? null;
}
function render(k, v) {
  if (v == null) return 'Non renseigné';
  if (k === 'name') return actions[v] ?? String(v);
  if (k === 'kind') return failure[v] ?? String(v);
  if (['at_ms', 'event_ms', 'received_ms'].includes(k))
    return new Date(v).toISOString().replace('T', ' ').replace('Z', ' UTC');
  if (typeof v === 'number') return String(v).replace('.', ',');
  if (typeof v === 'boolean') return v ? 'Oui' : 'Non';
  return String(display(k, v));
}
const operations = {
  rows: 'Nombre de lignes',
  distinct: 'Valeurs distinctes',
  avg: 'Moyenne',
  sum: 'Somme',
  median: 'Médiane',
  quantile: 'Centile au choix',
  min: 'Minimum',
  max: 'Maximum',
};
function finish(g, op, p) {
  if (op === 'rows') return g.size;
  if (op === 'distinct') return g.unique.size;
  if (!g.n) return null;
  if (op === 'min') return g.min;
  if (op === 'max') return g.max;
  if (op === 'avg') return g.total / g.n;
  if (op === 'sum') return g.total;
  const list = g.list.sort((a, b) => a - b);
  const at = ((op === 'median' ? 50 : p) / 100) * (list.length - 1);
  return list[Math.floor(at)] + (list[Math.ceil(at)] - list[Math.floor(at)]) * (at % 1);
}
const byTime = (a, b) =>
  a.event_ms - b.event_ms ||
  String(a.seq).length - String(b.seq).length ||
  (String(a.seq) < String(b.seq) ? -1 : String(a.seq) > String(b.seq) ? 1 : 0);

// When grouping user events, a repeated anchor resets the gap in that visit
// only. A row is counted at most once even if several windows overlap.
export function calculate(
  rows,
  { dims = [], op = 'rows', column, percentile = 95, anchor = '', width = 0 } = {},
) {
  if (
    !Object.hasOwn(operations, op) ||
    !Number.isFinite(percentile) ||
    percentile < 0 ||
    percentile > 100 ||
    (anchor && (!Number.isSafeInteger(width) || width < 1))
  )
    throw Error('Paramètres invalides');
  const cells = new Map(),
    last = new Map();
  let used = 0;
  for (const row of anchor ? [...rows].sort(byTime) : rows) {
    let lag = null;
    if (anchor) {
      if (
        !row.visit ||
        !row.participant ||
        !Number.isSafeInteger(row.at_ms) ||
        row.at_ms !== row.event_ms
      )
        continue;
      const key = row.participant + '/' + row.visit;
      const prior = last.get(key);
      if (row.name === anchor) last.set(key, row.event_ms);
      if (prior == null) continue;
      lag = row.event_ms - prior;
      if (lag < 0 || lag >= width) continue;
    }
    const group = dims.map((k) => get(row, k, lag)),
      key = JSON.stringify(group);
    if (!cells.has(key))
      cells.set(key, {
        group,
        size: 0,
        n: 0,
        total: 0,
        min: Infinity,
        max: -Infinity,
        unique: op === 'distinct' ? new Set() : null,
        list: op === 'median' || op === 'quantile' ? [] : null,
      });
    const cell = cells.get(key);
    cell.size++;
    used++;
    if (op === 'rows') {
      cell.n++;
      continue;
    }
    const x = get(row, column, lag);
    if (x == null) continue;
    if (op === 'distinct') {
      cell.unique.add(x);
      cell.n++;
      continue;
    }
    if (!Number.isFinite(x)) continue;
    cell.n++;
    cell.total += x;
    cell.min = Math.min(cell.min, x);
    cell.max = Math.max(cell.max, x);
    if (cell.list) cell.list.push(x);
  }
  return {
    used,
    items: Array.from(cells.values(), (g) => ({
      keys: g.group,
      rows: g.size,
      valid: g.n,
      value: finish(g, op, percentile),
    })),
  };
}

export function croiser(host, rows, { positions = false } = {}) {
  host.replaceChildren();
  if (!rows.length) {
    host.append(txt('Aucune ligne dans cette sélection.'));
    return;
  }
  const cols = new Set(),
    numbers = new Set(),
    events = new Set();
  for (const row of rows) {
    for (const k of Object.keys(row)) {
      if (k === 'extra') continue;
      cols.add(k);
      if (['duration_ms', 'lag_ms', 'count', 'value'].includes(k) && Number.isFinite(row[k]))
        numbers.add(k);
    }
    for (const [k, v] of Object.entries(row.extra ?? {})) {
      if (!['string', 'number', 'boolean'].includes(typeof v)) continue;
      cols.add('extra.' + k);
      if (Number.isFinite(v)) numbers.add('extra.' + k);
    }
    if (row.name) events.add(row.name);
  }
  const axes = Array.from(
    new Set([
      'name',
      'kind',
      'area',
      'lang',
      'mode',
      'version',
      'build',
      'device',
      'result',
      'persona',
      ...cols,
    ]),
  ).filter((k) => cols.has(k));
  axes.push('year', 'month', 'day', 'hour');
  const choices = Object.fromEntries([...events].map((k) => [k, actions[k] ?? k]));
  const fields = el('fieldset', null, 'cross-axes');
  fields.append(el('legend', 'Séparer les résultats par'));
  const basics = new Set([
    'name',
    'kind',
    'area',
    'lang',
    'mode',
    'version',
    'build',
    'device',
    'result',
    'persona',
    'platform',
    'network',
    'portion',
    'surah',
    'ayah',
    'word',
    'position',
    'reference',
  ]);
  const extra = el('details', null, 'cross-extra'),
    caption = el('summary'),
    more = box('cross-axes');
  add(extra, caption, more);
  const toggles = axes.map((k) => {
    const ctrl = input('group-' + k, 'checkbox', k);
    ctrl.checked = k === (events.size ? 'name' : 'kind') || (positions && k === 'position');
    (basics.has(k) ? fields : more).append(label(dim(k), ctrl));
    return ctrl;
  });
  const operation = select(
      'cross-op',
      positions ? { rows: 'Nombre d’observations', distinct: 'Valeurs distinctes' } : operations,
      'rows',
    ),
    value = select('cross-value', {}, ''),
    percent = input('cross-p', 'number', 95, { min: 0, max: 100, step: 'any' });
  const start = select('cross-start', { '': 'Aucun repère', ...choices }, ''),
    duration = input('cross-time', 'number', 10, { min: 0, step: 'any' }),
    unit = select('cross-unit', units, 60000);
  const title = el('h3', positions ? 'Comparer les mots' : 'Croiser les colonnes');
  title.tabIndex = -1;
  const page = box('cross-output'),
    hint = txt(''),
    pending = el('span');
  pending.setAttribute('role', 'status');
  const close = button('Fermer le calcul', () => host.replaceChildren(), 'quiet');
  const opts = box(
    'cross-fields',
    label('Calcul', operation),
    label('Colonne mesurée', value),
    label('Centile, de 0 à 100', percent),
  );
  const quick = box(
    'cross-fields',
    label('Après une action', start),
    label('Pendant', duration),
    label('Unité', unit),
  );
  const note = txt(
    'Seules les lignes de ta sélection sont disponibles. Un filtre qui exclut le repère masque aussi les séquences recherchées.',
  );
  const calculateButton = button('Calculer', compute, 'primary');
  const shortcuts = box('cross-examples');
  const controls = box(
    'cross-controls',
    shortcuts,
    fields,
    extra,
    opts,
    quick,
    note,
    box('line', calculateButton, pending),
  );
  function sync() {
    const n = more.querySelectorAll('input:checked').length;
    caption.textContent =
      (positions ? 'Dates et heures' : 'Autres colonnes · horaires, identifiants et mesures') +
      (n ? ' (' + n + ' en cours)' : '');
    quick.hidden = note.hidden = positions || !events.size;
    note.hidden = !start.value;
    duration.closest('label').hidden = unit.closest('label').hidden = !start.value;
    percent.closest('label').hidden = operation.value !== 'quantile';
    value.closest('label').hidden = operation.value === 'rows';
    const prior = value.value;
    value.replaceChildren();
    const options = operation.value === 'distinct' ? axes : [...numbers];
    for (const k of [...options, ...(start.value ? ['delay'] : [])])
      value.add(new Option(dim(k), k));
    if ([...value.options].some((t) => t.value === prior)) value.value = prior;
    else if (operation.value === 'distinct' && cols.has('participant')) value.value = 'participant';
    calculateButton.disabled = !value.options.length && operation.value !== 'rows';
    pending.textContent = calculateButton.disabled
      ? 'Aucune valeur numérique pour cette sélection.'
      : 'Sélection modifiée. Relance le calcul.';
    page.replaceChildren();
    hint.textContent = '';
  }
  function use(group, anchor = '') {
    for (const box of toggles) box.checked = group.includes(box.value);
    operation.value = 'rows';
    start.value = anchor;
    duration.value = 10;
    unit.value = '60000';
    sync();
    compute();
  }
  const initial = events.size ? ['name'] : ['kind'];
  if (positions) {
    shortcuts.append(
      button('Par position', () => use(['name', 'position'])),
      button('Par mot et par mode', () => use(['name', 'reference', 'mode'])),
      button('Par sourate et verset', () => use(['name', 'surah', 'ayah'])),
    );
  } else
    shortcuts.append(button('Par version et appareil', () => use([...initial, 'build', 'device'])));
  if (!positions && events.has('hesitation'))
    shortcuts.append(
      button('Après un blocage', () => use(['area', 'name', 'build'], 'hesitation')),
    );
  shortcuts.append(button('Réinitialiser', () => use(initial), 'quiet'));
  function compute() {
    if (calculateButton.disabled) return;
    const dims = toggles.filter((x) => x.checked).map((x) => x.value);
    const op = operation.value,
      col = value.value;
    const after = start.value,
      width = duration.valueAsNumber * Number(unit.value);
    const p = op === 'quantile' ? percent.valueAsNumber : 95;
    if (
      after &&
      (!Number.isFinite(width) ||
        Math.abs(width - Math.round(width)) > 1e-5 ||
        width < 1 ||
        !Number.isSafeInteger(Math.round(width)))
    ) {
      pending.textContent = 'Choisis une durée positive exprimable en millisecondes entières.';
      return;
    }
    if (!Number.isFinite(p) || p < 0 || p > 100) {
      pending.textContent = 'Choisis un centile entre 0 et 100.';
      return;
    }
    const { used, items } = calculate(rows, {
      dims,
      op,
      column: col,
      percentile: p,
      anchor: after,
      width: Math.round(width),
    });
    const desc =
      op === 'rows'
        ? 'Lignes'
        : (op === 'quantile' ? 'Centile ' + fmt(p, 4) : operations[op]) + ' · ' + dim(col);
    pending.textContent =
      fmt(used, 0) +
      ' lignes retenues sur ' +
      fmt(rows.length, 0) +
      ' · ' +
      fmt(items.length, 0) +
      ' groupes';
    const intro = after
      ? 'Dans chaque visite, les actions qui suivent le dernier repère sont comptées une fois, avant la fin du délai. Les horloges corrigées sont exclues. '
      : '';
    hint.textContent =
      intro +
      (op === 'rows'
        ? positions
          ? 'Chaque ligne correspond à un blocage, une reprise, un indice ou un passage dont la position est connue.'
          : 'Une ligne représente une action ou un diagnostic. Un même profil peut en produire plusieurs.'
        : op === 'distinct'
          ? 'Les valeurs manquantes sont exclues. Une même valeur peut apparaître dans plusieurs groupes.'
          : 'Les valeurs absentes sont exclues. Compare des actions de même nature. Additionner la durée des écrans et celle des visites compterait deux fois le même temps.');
    items.sort((a, b) =>
      a.value == null ? (b.value == null ? 0 : 1) : b.value == null ? -1 : b.value - a.value,
    );
    let first = 0;
    function paint() {
      const step = 40;
      const data = items
        .slice(first, first + step)
        .map((it) => [
          it.keys.map((v, i) => dim(dims[i]) + ' · ' + render(dims[i], v)).join('  /  ') ||
            'Toute la sélection',
          it.value == null ? 'Non mesurable' : fmtN.format(it.value),
          fmt(it.valid, 0) + ' sur ' + fmt(it.rows, 0),
        ]);
      page.replaceChildren(
        table(
          ['Groupe', desc, 'Lignes utilisables'],
          data,
          'Aucun groupe ne remplit ces conditions.',
        ),
      );
      if (items.length > step) {
        const move = (step) => {
          first += step;
          paint();
          page.focus({ preventScroll: true });
          page.scrollIntoView({ block: 'nearest' });
        };
        const prev = button('Précédents', () => move(-step)),
          next = button('Suivants', () => move(step));
        prev.disabled = first === 0;
        next.disabled = first + step >= items.length;
        page.append(
          box(
            'line',
            prev,
            el(
              'small',
              first + 1 + ' à ' + Math.min(first + step, items.length) + ' sur ' + items.length,
            ),
            next,
          ),
        );
      }
    }
    paint();
  }
  controls.addEventListener('input', sync);
  controls.addEventListener('change', sync);
  page.tabIndex = -1;
  host.append(
    box(
      'panel cross',
      box('line', title, close),
      txt(
        positions
          ? 'Choisis les critères à combiner. Le même mot peut figurer à plusieurs endroits. « Position exacte » garde chaque emplacement à part.'
          : 'Choisis les colonnes à combiner dans cette sélection. Le calcul reste dans cet onglet, sans téléchargement.',
      ),
      controls,
      hint,
      page,
    ),
  );
  sync();
  compute();
  title.focus({ preventScroll: true });
  title.scrollIntoView({ block: 'nearest' });
}
