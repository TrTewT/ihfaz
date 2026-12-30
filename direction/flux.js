// Private event reader. A user's explicit request is the sole trigger for
// a lookup or export. Filters, cursors and responses live only in this view.
import {
  el,
  add,
  box,
  txt,
  button,
  label,
  input,
  select,
  table,
  detail,
  note,
  fmt,
  choices,
} from './commun.js';
import {
  actions,
  amount,
  clock,
  stamp,
  readStamp,
  exact,
  identity,
  codeOK,
  meaning,
} from './exploration.js';

import { croiser } from './croiser.js';

const DAY = 86400000;
const sourceNames = { usage: 'Utilisation de l’app', diagnostic: 'Diagnostics' };
const ordered = { desc: 'Plus récent en premier', asc: 'Plus ancien en premier' };
const dates = {
  event_ms: 'Heure retenue',
  at_ms: 'Heure du téléphone',
  received_ms: 'Heure de réception',
};
const units = {
  1: 'Millisecondes',
  1000: 'Secondes',
  60000: 'Minutes',
  3600000: 'Heures',
  86400000: 'Jours',
  604800000: 'Semaines',
};
const incidents = {
  fatal: 'Erreur bloquante',
  exception: 'Erreur imprévue',
  native_crash: 'Plantage signalé par iOS',
  font: 'Police du livre',
  database: 'Livre indisponible',
  network: 'Réseau',
  microphone: 'Microphone',
  auth: 'Connexion',
  backup: 'Sauvegarde',
  restore: 'Restauration',
};
const common = {
  participant: 'Code de suivi',
  version: 'Version',
  build: 'Numéro de version',
  device: 'Appareil',
  platform: 'Système',
  lag_ms: 'Délai de réception',
  ...dates,
  id: 'Code de la ligne',
  schema: 'Format de la ligne',
};
const usage = {
  name: 'Action',
  area: 'Écran',
  mode: 'Mode',
  portion: 'Type de passage',
  persona: 'Type de profil',
  lang: 'Langue',
  network: 'Connexion',
  result: 'Résultat',
  duration_ms: 'Durée',
  count: 'Quantité',
  value: 'Valeur',
  visit: 'Code de visite',
  session: 'Code de séance',
};
const diagnostic = { kind: 'Type de diagnostic', code: 'Repère technique' };
const baseFields = (channel) => ({ ...(channel === 'usage' ? usage : diagnostic), ...common });
const rowOrder = (channel) => [
  'schema',
  'id',
  'participant',
  ...(channel === 'usage' ? ['visit', 'session'] : []),
  'at_ms',
  'event_ms',
  'received_ms',
  'lag_ms',
  'seq',
  'source_seq',
  ...(channel === 'usage'
    ? [
        'name',
        'area',
        'persona',
        'lang',
        'network',
        'mode',
        'portion',
        'result',
        'count',
        'value',
        'duration_ms',
      ]
    : ['kind', 'code']),
  'platform',
  'device',
  'version',
  'build',
];
const categories = { ...choices, name: actions, kind: incidents };
const ids = ['participant', 'visit', 'session', 'id'];
const numbers = [
  'schema',
  'build',
  'duration_ms',
  'value',
  'count',
  'lag_ms',
  'code',
  ...Object.keys(dates),
];
const optional = [
  'session',
  'mode',
  'portion',
  'result',
  'count',
  'value',
  'duration_ms',
  'lag_ms',
  'source_seq',
];
const volume = {
  events: 'Nombre de lignes',
  participants: 'Codes de suivi distincts',
  visits: 'Visites distinctes',
  sessions: 'Séances distinctes',
};
const computation = {
  avg: 'Moyenne',
  median: 'Médiane',
  min: 'Minimum',
  max: 'Maximum',
  sum: 'Total',
  p95: 'Seuil de 95 %',
  count: 'Nombre de valeurs renseignées',
};
const own = (o, k) => Object.hasOwn(o, k);
const record = (o) => o !== null && typeof o === 'object' && !Array.isArray(o);
const natural = (n) => Number.isSafeInteger(n) && n >= 0;
const sequence = (s) => typeof s === 'string' && /^\d{1,20}$/.test(s);
const fieldsOf = (o, list) =>
  record(o) && Object.keys(o).length === list.length && list.every((k) => own(o, k));
function ensure(ok) {
  if (!ok) throw Error('invalid');
}
const reserved = new Set([
  'at',
  'actor',
  'user_id',
  'profile',
  'email',
  'secret',
  'content',
  'text',
  'transcript',
  'recording',
  'audio',
  'url',
  'word',
  'ayah',
  'verse',
  'surah',
  'ip',
  'location',
  ...Object.keys(usage),
  ...Object.keys(diagnostic),
  ...Object.keys(common),
  ...Object.keys(volume),
  'time',
  'extra',
  'seq',
  'source_seq',
  'constructor',
  'prototype',
  '__proto__',
]);
function validFields(fields) {
  ensure(Array.isArray(fields));
  const used = new Set();
  for (const f of fields) {
    const details = f?.type === 'text' ? ['choices'] : f?.type === 'number' ? ['upper_bound'] : [];
    ensure(
      fieldsOf(f, ['key', 'type', 'nullable', ...details]) &&
        typeof f.key === 'string' &&
        /^[a-z][a-z0-9_]{0,62}$/.test(f.key) &&
        !used.has(f.key) &&
        !reserved.has(f.key) &&
        typeof f.nullable === 'boolean' &&
        ['text', 'number', 'boolean'].includes(f.type),
    );
    if (f.type === 'number') ensure(natural(f.upper_bound) && f.upper_bound <= 2147483647);
    if (f.type === 'text')
      ensure(
        Array.isArray(f.choices) &&
          f.choices.length > 0 &&
          f.choices.length <= 64 &&
          f.choices.every((v) => typeof v === 'string' && /^[a-z][a-z0-9_]{0,31}$/.test(v)),
      );
    used.add(f.key);
  }
}
function validExtra(spec, v) {
  return v === null
    ? spec.nullable
    : spec.type === 'number'
      ? natural(v) && v <= spec.upper_bound
      : spec.type === 'boolean'
        ? typeof v === 'boolean'
        : spec.choices.includes(v);
}
function validValue(k, v, fields) {
  const extra = fields.find((f) => f.key === k);
  if (extra) return validExtra(extra, v);
  if (v === null) return optional.includes(k);
  if (ids.includes(k)) return codeOK(v);
  if (['seq', 'source_seq'].includes(k)) return sequence(v);
  if (k === 'time' || own(dates, k)) return natural(v) && v <= 8640000000000000;
  if (k === 'schema') return natural(v) && v > 0 && v <= 2147483647;
  if (['duration_ms', 'build', 'code'].includes(k)) return natural(v) && v <= 2147483647;
  if (['count', 'value'].includes(k)) return natural(v) && v <= 1000000;
  if (numbers.includes(k)) return natural(v);
  if (k === 'version') return typeof v === 'string' && /^\d{1,5}\.\d{1,5}\.\d{1,5}$/.test(v);
  return own(categories, k) && typeof v === 'string' && own(categories[k], v);
}
function checkAmounts(row) {
  ensure(
    natural(row.n) &&
      natural(row.measured) &&
      row.measured <= row.n &&
      (row.value === null || Number.isFinite(row.value)),
  );
}
// Reject unknown top-level data on unit rows: the export must not accidentally
// contain a service response, a secret or an undeclared future field.
export function validateStream(r, q, analysis = false) {
  ensure(
    record(r) &&
      r.schema === 1 &&
      r.channel === q.channel &&
      r.order === q.order &&
      r.clock === q.clock &&
      typeof r.enabled === 'boolean' &&
      natural(r.asof_ms) &&
      r.from_ms === q.from_ms &&
      r.to_ms === q.to_ms &&
      natural(r.through_ms) &&
      r.through_ms === Math.min(q.to_ms, r.asof_ms + 1) &&
      r.through_ms > r.from_ms &&
      (r.oldest_ms === null || natural(r.oldest_ms)) &&
      (r.retention_days === null || (natural(r.retention_days) && r.retention_days > 0)) &&
      Array.isArray(r.items) &&
      r.items.length <= q.limit &&
      (r.next === null || record(r.next)),
  );
  validFields(r.fields);
  if (!r.enabled) {
    ensure(r.total === null && r.items.length === 0 && r.next === null);
    return r;
  }
  ensure(natural(r.total) && r.total >= r.items.length && (r.next === null || r.items.length > 0));
  if (analysis) {
    ensure(
      r.metric === q.metric &&
        r.aggregate === q.aggregate &&
        Array.isArray(r.dimensions) &&
        r.dimensions.length === q.dimensions.length &&
        r.dimensions.every((k, i) => k === q.dimensions[i]) &&
        record(r.summary),
    );
    checkAmounts(r.summary);
    for (const row of r.items) {
      ensure(
        fieldsOf(row, ['keys', 'n', 'measured', 'value']) &&
          Array.isArray(row.keys) &&
          row.keys.length === q.dimensions.length,
      );
      checkAmounts(row);
      row.keys.forEach((value, i) =>
        ensure(value === null || validValue(q.dimensions[i], value, r.fields)),
      );
    }
  } else {
    const keys = rowOrder(q.channel);
    let prev;
    for (const row of r.items) {
      ensure(fieldsOf(row, [...keys, 'extra']) && record(row.extra));
      for (const k of keys) ensure(validValue(k, row[k], r.fields));
      for (const k of Object.keys(row.extra)) {
        const spec = r.fields.find((f) => f.key === k);
        ensure(spec && validExtra(spec, row.extra[k]));
      }
      ensure(
        row.event_ms === Math.min(row.at_ms, row.received_ms) &&
          row.received_ms <= r.asof_ms &&
          row.lag_ms === (row.at_ms > row.received_ms ? null : row.received_ms - row.at_ms),
      );
      for (const [k, v] of Object.entries(q.filters ?? {}))
        ensure((row[k] ?? row.extra[k] ?? null) === v);
      for (const [k, range] of Object.entries(q.ranges ?? {})) {
        const v = row[k] ?? row.extra[k];
        ensure(Number.isFinite(v) && v >= (range.min ?? 0) && v < (range.max ?? Infinity));
      }
      const ms = row[q.clock];
      ensure(ms >= q.from_ms && ms < r.through_ms);
      const sign = q.order === 'asc' ? 1 : -1;
      if (prev)
        ensure(
          sign * (ms - prev[q.clock]) > 0 ||
            (ms === prev[q.clock] &&
              (sign === 1
                ? BigInt(row.seq) > BigInt(prev.seq)
                : BigInt(row.seq) < BigInt(prev.seq))),
        );
      prev = row;
    }
  }
  return r;
}
const namesFor = (channel, fields) => ({
  ...baseFields(channel),
  ...Object.fromEntries(fields.map((f) => [f.key, f.key.replaceAll('_', ' ')])),
});
const isTime = (k) => k === 'time' || own(dates, k);
const bound = (k) => k === 'lag_ms' || k === 'duration_ms';
function shown(k, n, utc) {
  if (n === null) return 'Non renseigné';
  if (ids.includes(k)) return identity(n);
  if (isTime(k)) return exact(n, utc);
  if (bound(k)) return amount(n);
  if (typeof n === 'boolean') return n ? 'Oui' : 'Non';
  if (typeof n === 'number') return fmt(n, 6);
  return categories[k]?.[n] ?? String(n);
}
const dateInput = (name, required = true) =>
  input(name, 'datetime-local', '', { step: '0.001', required });
function setDate(field, ms, utc) {
  field.value = stamp(ms, utc);
  field.original = { ms, utc, label: field.value };
}
function timeChange(field, utc) {
  if (!field.value) return;
  const ms = readStamp(field, !utc);
  setDate(field, ms, utc);
}
function convertUnit(value, unit, min = 0) {
  const n = value.valueAsNumber * Number(unit.value);
  const integer = Math.round(n);
  if (!Number.isSafeInteger(integer) || integer < min || Math.abs(n - integer) > 0.000001)
    throw Error('interval');
  return integer;
}
function yearsAgo(now, years) {
  const d = new Date(now),
    m = d.getUTCMonth();
  d.setUTCFullYear(d.getUTCFullYear() - years);
  if (d.getUTCMonth() !== m) d.setUTCDate(0);
  return d.valueOf();
}
function dictionary(k, fields) {
  const custom = fields.find((f) => f.key === k);
  if (custom?.type === 'text')
    return Object.fromEntries(custom.choices.map((value) => [value, value.replaceAll('_', ' ')]));
  if (custom?.type === 'boolean') return { yes: 'Oui', no: 'Non' };
  return categories[k] ?? null;
}
function criterion(fields, getUtc, mark, remove, defaultKey, defaultValue) {
  const key = select('streamKey', fields.names, defaultKey);
  const container = box('stream-condition');
  const op = select('streamRule', {}, '');
  const values = box('stream-values');
  const unit = select('streamUnit', units, 1),
    unitLabel = label('Unité', unit);
  const del = button('Retirer', remove, 'quiet');
  container.append(label('Champ', key), label('Règle', op), values, unitLabel, del);
  let controls = [];
  function render(preset) {
    const k = key.value;
    const range = op.value === 'range';
    unitLabel.hidden = !bound(k) || op.value === 'empty';
    controls = [];
    values.replaceChildren();
    if (op.value === 'empty') {
      values.hidden = true;
      return;
    }
    values.hidden = false;
    const choices = dictionary(k, fields.extra);
    for (let i = 0; i < (range ? 2 : 1); i++) {
      const text = range ? (i ? 'Maximum exclu' : 'Minimum inclus') : 'Valeur';
      const name = i ? 'streamHigh' : 'streamLow';
      const ctrl = choices
        ? select(name, choices, preset ?? Object.keys(choices)[0])
        : isTime(k)
          ? dateInput(name, !range)
          : numbers.includes(k) || fields.extra.find((f) => f.key === k)?.type === 'number'
            ? input(name, 'number', preset ?? '', {
                required: !range,
                step: 'any',
                inputMode: 'decimal',
              })
            : input(name, 'text', preset ?? '', {
                required: true,
                autocomplete: 'off',
                maxLength: ids.includes(k) ? 32 : 120,
                spellcheck: false,
                placeholder: ids.includes(k) ? 'Code complet' : k === 'version' ? 'Ex. 1.0.0' : '',
              });
      if (isTime(k))
        ctrl.addEventListener('input', () => {
          ctrl.original = null;
        });
      controls.push(ctrl);
      values.append(label(text, ctrl));
    }
  }
  function update(preset) {
    const k = key.value,
      f = fields.extra.find((v) => v.key === k);
    const options = { equal: 'Égal à' };
    if (numbers.includes(k) || f?.type === 'number') options.range = 'Entre deux bornes';
    if (optional.includes(k) || f) options.empty = 'Non renseigné';
    op.replaceChildren(...Object.entries(options).map(([v, t]) => new Option(t, v)));
    unit.value = '1';
    render(preset);
  }
  key.onchange = () => {
    update();
    mark();
  };
  op.onchange = () => {
    render();
    mark();
  };
  update(defaultValue);
  return {
    key,
    container,
    updateFields(next, names) {
      fields.extra = next;
      setOptions(key, names, Object.keys(names)[0]);
    },
    dates: () => controls.filter((c) => c.type === 'datetime-local'),
    read() {
      const field = key.value;
      if (op.value === 'empty') return { field, value: null };
      const parse = (c) => {
        const extra = fields.extra.find((f) => f.key === field);
        if (isTime(field)) return readStamp(c, getUtc());
        if (bound(field)) return convertUnit(c, unit);
        if (extra?.type === 'boolean') return c.value === 'yes';
        if (c.type === 'number') return c.valueAsNumber;
        return ids.includes(field) ? c.value.trim().toLowerCase() : c.value.trim();
      };
      if (op.value === 'range') {
        const range = {};
        if (controls[0].value !== '') range.min = parse(controls[0]);
        if (controls[1].value !== '') range.max = parse(controls[1]);
        if (
          !Object.keys(range).length ||
          (range.min != null && range.max != null && range.max <= range.min)
        )
          throw Error('range');
        for (const v of Object.values(range)) if (!natural(v)) throw Error('range');
        return { field, range };
      }
      const value = parse(controls[0]);
      if (!validValue(field, value, fields.extra) || value === '')
        throw Error(ids.includes(field) ? 'identifier' : 'filter');
      return { field, value };
    },
  };
}

// Column order is independent of PostgreSQL's jsonb key order. JSONL retains
// the typed dictionary as an object; CSV gets one column per declared key.
const orderedRow = (keys, row) => Object.fromEntries([...keys, 'extra'].map((k) => [k, row[k]]));
function csv(value) {
  if (value == null) return '';
  if (typeof value !== 'string') return String(value);
  const guarded = /^[\s\uFEFF]*[=+@\-＝＋＠－]|^[\t\r\n]/u.test(value) ? "'" + value : value;
  return '"' + guarded.replaceAll('"', '""') + '"';
}
export function encodePart(format, channel, fields, rows, first) {
  const keys = rowOrder(channel);
  if (format === 'jsonl')
    return rows.map((row) => JSON.stringify(orderedRow(keys, row)) + '\n').join('');
  ensure(format === 'csv');
  const extra = fields.map((f) => f.key);
  const line = (row) => row.map(csv).join(',') + '\r\n';
  return (
    (first ? '\uFEFF' + line([...keys, ...extra]) : '') +
    rows
      .map((row) => line([...keys.map((k) => row[k]), ...extra.map((k) => row.extra[k])]))
      .join('')
  );
}
function download(format, parts, query) {
  const mime = format === 'csv' ? 'text/csv;charset=utf-8' : 'application/x-ndjson;charset=utf-8';
  const href = URL.createObjectURL(new Blob(parts, { type: mime }));
  const link = el('a');
  link.href = href;
  link.download =
    [
      'ihfaz',
      query.channel === 'usage' ? 'utilisation' : 'diagnostics',
      String(query.from_ms),
      String(query.to_ms),
    ].join('_') +
    '.' +
    format;
  document.body.append(link);
  try {
    link.click();
  } finally {
    link.remove();
    setTimeout(() => URL.revokeObjectURL(href), 0);
  }
}
const dashboardErrors = {
  interval: 'Choisis une durée qui correspond à un nombre entier de millisecondes.',
  range: 'Indique au moins une borne. Le maximum doit dépasser le minimum.',
  filter: 'Vérifie la valeur du filtre. Le numéro de version suit le modèle 1.0.0.',
  identifier: 'Recopie le code complet de 32 caractères, chiffres et lettres de a à f.',
  duplicate:
    'Utilise un seul filtre par champ. Choisis « Entre deux bornes » pour combiner un minimum et un maximum.',
  axes: 'Choisis chaque colonne une seule fois pour comparer les groupes.',
  overlap:
    'Cette heure locale existe deux fois au changement d’heure. Passe en UTC puis indique l’instant voulu.',
  date: 'La période doit commencer entre 1970 et maintenant. Choisis une fin après le début, au plus tard à minuit UTC ce soir.',
  snapshot:
    'Les données disponibles ont changé. Relance la recherche pour repartir des lignes encore autorisées.',
  invalid:
    'Le relevé est incomplet ou son format a changé. Actualise la page avant de recommencer.',
  local:
    'Ce calcul ne peut pas se terminer dans cet onglet. Réduis la période ou précise les critères.',
};
const count = (n, s, p = s + 's') => fmt(n, 0) + ' ' + (n === 1 ? s : p);
const emptyLine = (text) => txt(text, 'stream-hint');
const unitText = (k, v, utc) =>
  bound(k) && v != null ? shown(k, v, utc) + ' · ' + fmt(v, 4) + ' ms' : shown(k, v, utc);
function metricName(q, names) {
  return volume[q.metric] ?? computation[q.aggregate] + ' · ' + names[q.metric].toLowerCase();
}
function measure(q, n) {
  if (n === null) return 'Non mesurable';
  if (bound(q.metric) && q.aggregate !== 'count')
    return Number.isInteger(n) ? amount(n) : fmt(n, 6) + ' ms';
  return fmt(n, 6);
}
function lineTable(r, q, utc, names, onFilter) {
  const usage = q.channel === 'usage';
  const info = (row) => {
    const list = el('dl', null, 'stream-dictionary');
    function pair(title, value) {
      add(list, el('dt', title), add(el('dd'), value));
    }
    for (const k of rowOrder(q.channel)) {
      const v = row[k];
      const title =
        ['value', 'count'].includes(k) && v !== null
          ? meaning(row.name, k)
          : (names[k] ?? (k === 'seq' ? 'Ordre dans le flux' : 'Ordre d’origine'));
      pair(title, ids.includes(k) && v ? el('code', v) : unitText(k, v, utc));
    }
    for (const f of r.fields) pair(names[f.key], shown(f.key, row.extra[f.key] ?? null, utc));
    return list;
  };
  const head = [
    dates[q.clock],
    usage ? 'Action' : 'Diagnostic',
    usage ? 'Écran' : 'Appareil',
    usage ? 'Durée' : 'Repère',
    'Code de suivi',
    'Détail',
  ];
  const rows = r.items.map((row) => {
    const details = detail('Ouvrir');
    details.addEventListener('toggle', () => {
      if (details.open && details.childElementCount === 1) {
        details.append(info(row));
        if (usage)
          details.append(
            button('Isoler cette visite', () => onFilter('visit', row.visit), 'inline'),
          );
      }
    });
    const pick = button(
      identity(row.participant),
      () => onFilter('participant', row.participant),
      'inline stream-code',
    );
    pick.title = 'Isoler ce code de suivi';
    const event = el('strong', usage ? shown('name', row.name, utc) : shown('kind', row.kind, utc));
    const context = usage
      ? row.result && shown('result', row.result, utc)
      : 'Version ' + row.version;
    return [
      clock(row[q.clock], utc),
      box('stream-stack', event, context && el('small', context)),
      usage ? shown('area', row.area, utc) : shown('device', row.device, utc),
      usage
        ? row.duration_ms === null
          ? el('small', 'Sans durée')
          : amount(row.duration_ms)
        : fmt(row.code),
      pick,
      details,
    ];
  });
  return table(head, rows);
}
function groupedTable(r, q, utc, names) {
  const title = (k) => (k === 'time' ? 'Début de tranche' : names[k]);
  const multiple = q.dimensions.length > 2;
  const head = multiple ? ['Groupe'] : q.dimensions.map(title);
  const events = q.metric === 'events';
  head.push(metricName(q, names), events ? 'Part du total' : 'Lignes utilisées sur la sélection');
  const rows = r.items.map((it) => {
    const columns = it.keys.map((value, i) => {
      const k = q.dimensions[i];
      if (isTime(k) && value != null) return clock(value, utc);
      if (ids.includes(k) && value != null) return detail(identity(value), el('code', value));
      return shown(k, value, utc);
    });
    const group = multiple
      ? [
          box(
            'stream-group',
            columns.map((value, i) => box('', el('small', title(q.dimensions[i])), value)),
          ),
        ]
      : columns;
    let ratio;
    if (events) {
      const bar = el('progress');
      bar.max = r.summary.n;
      bar.value = it.n;
      bar.setAttribute('aria-label', 'Part du total');
      ratio = box('stream-ratio', bar, el('small', fmt((100 * it.n) / r.summary.n, 2) + ' %'));
    } else ratio = fmt(it.measured, 0) + ' sur ' + fmt(it.n, 0);
    return [...group, el('strong', measure(q, it.value), 'mint'), ratio];
  });
  return table(head, rows);
}
function sameSnapshot(head, r) {
  if (
    !r.enabled ||
    head.asof_ms !== r.asof_ms ||
    head.total !== r.total ||
    head.oldest_ms !== r.oldest_ms ||
    head.through_ms !== r.through_ms ||
    JSON.stringify(head.fields) !== JSON.stringify(r.fields)
  )
    throw Error('snapshot');
}
function follow(q, last, first) {
  if (!last || !first) return;
  const sign = q.order === 'asc' ? 1 : -1;
  ensure(
    sign * (first[q.clock] - last[q.clock]) > 0 ||
      (first[q.clock] === last[q.clock] &&
        (sign === 1 ? BigInt(first.seq) > BigInt(last.seq) : BigInt(first.seq) < BigInt(last.seq))),
  );
}
function optionsFor(channel, fields, names) {
  const metrics = { events: volume.events, participants: volume.participants };
  if (channel === 'usage')
    Object.assign(metrics, {
      visits: volume.visits,
      sessions: volume.sessions,
      duration_ms: usage.duration_ms,
      count: usage.count,
      value: usage.value,
    });
  else metrics.code = diagnostic.code;
  metrics.lag_ms = common.lag_ms;
  for (const f of fields) if (f.type === 'number') metrics[f.key] = names[f.key];
  return metrics;
}
function setOptions(target, map, fallback) {
  const was = target.value;
  target.replaceChildren(...Object.entries(map).map(([value, title]) => new Option(title, value)));
  target.value = own(map, was) ? was : fallback;
}
function queryRows(q) {
  const { metric, aggregate, bucket_ms, dimensions, cursor, ...rest } = q;
  return { ...rest, limit: 200 };
}
function contextHint(q, r, utc) {
  const names = namesFor(q.channel, r.fields);
  const filters = box('stream-filters');
  for (const [key, value] of Object.entries(q.filters ?? {})) {
    filters.append(el('span', names[key] + ' · ' + shown(key, value, utc), 'tag'));
  }
  for (const [key, range] of Object.entries(q.ranges ?? {})) {
    const terms = [];
    if (range.min != null) terms.push('≥ ' + shown(key, range.min, utc));
    if (range.max != null) terms.push('< ' + shown(key, range.max, utc));
    filters.append(el('span', names[key] + ' · ' + terms.join(' et '), 'tag'));
  }
  if (q.bucket_ms) filters.append(el('span', 'Tranches de ' + amount(q.bucket_ms), 'tag'));
  const p = box('stream-coverage');
  const description = exact(q.from_ms, utc) + ' au ' + exact(q.to_ms, utc) + ' exclu';
  if (filters.childElementCount) p.append(filters);
  p.append(
    emptyLine(
      (q.metric ? sourceNames[q.channel] + ' · ' : '') +
        dates[q.clock] +
        ' · Du ' +
        description +
        '.',
    ),
  );
  if (r.oldest_ms !== null && q.from_ms < r.oldest_ms) {
    const text =
      r.oldest_ms >= r.through_ms
        ? 'Toute la période précède la première date consultable.'
        : 'Une partie de la période précède la première date consultable.';
    p.append(
      txt(
        text + ' Les données antérieures au ' + exact(r.oldest_ms, utc) + ' sont indisponibles.',
        'warm',
      ),
    );
  }
  if (q.to_ms > r.through_ms)
    p.append(txt('La lecture s’arrête au ' + exact(r.through_ms, utc) + ' exclu.', 'warm'));
  p.append(
    detail(
      'Quelle période est couverte ?',
      (r.oldest_ms === null
        ? 'La première date consultable est inconnue.'
        : 'Première date consultable le ' + exact(r.oldest_ms, utc) + '.') +
        (r.retention_days === null
          ? ''
          : ' Conservation prévue de ' + count(r.retention_days, 'jour') + '.'),
      'Seules les lignes reçues et encore autorisées au ' +
        exact(r.asof_ms, utc) +
        ' sont présentes. L’absence de lignes ne prouve pas une absence d’utilisation.',
    ),
  );
  return p;
}

// A controller is owned by the active screen. Each edit invalidates the
// previous result, including delayed pages and optional browser calculations.
export function eventHistory(root, ctx, current, updated) {
  let live = true,
    job = null,
    revision = 0,
    utc = false,
    analysis = false,
    extra = [],
    oldest = null;
  let presets = '30',
    criteria = [],
    snapshot = null,
    priorPages = [];
  const channel = select('streamSource', sourceNames, 'usage');
  const zone = select('streamZone', { local: 'Heure locale', utc: 'Heure UTC' }, 'local');
  const selectedClock = select('streamClock', dates, 'event_ms');
  const order = select('streamOrder', ordered, 'asc');
  const first = dateInput('streamFrom'),
    last = dateInput('streamTo');
  const form = el('form', null, 'panel stream-search');
  form.noValidate = true;
  form.autocomplete = 'off';
  const modeLines = button('Consulter les lignes', () => setMode(false));
  const modeGroup = button('Composer une analyse', () => setMode(true));
  const mode = box('stream-modes', modeLines, modeGroup);
  mode.setAttribute('role', 'group');
  mode.setAttribute('aria-label', 'Type de consultation');
  const quick = box('stream-quick');
  const constraint = box('stream-conditions');
  const clear = button(
    'Tout retirer',
    () => {
      clearFilters();
      edit();
    },
    'quiet',
  );
  const conditions = detail(
    'Ajouter des filtres',
    emptyLine('Chaque ligne doit remplir tous les critères choisis.'),
    constraint,
    box(
      'stream-quick',
      button('Ajouter un filtre', () => addCriterion()),
      clear,
    ),
  );
  const filterTitle = conditions.querySelector('summary');
  const metric = select('streamMetric', {}, '');
  const aggregate = select('streamAggregate', computation, 'avg');
  const axisA = select('streamFirst', {}, ''),
    axisB = select('streamSecond', {}, '');
  const extraAxes = box('stream-grid');
  const moreAxis = button('Ajouter une colonne', () => appendAxis());
  const axisControls = box('stream-add', extraAxes, moreAxis);
  const slot = input('streamBucket', 'number', '1', {
    step: 'any',
    inputMode: 'decimal',
    required: true,
    min: 0,
  });
  const span = select('streamBucketUnit', units, 3600000);
  const slice = box(
    'stream-grid stream-slice',
    label('Largeur d’une tranche', slot),
    label('Unité', span),
  );
  const explanation = emptyLine('');
  const calculation = box(
    'stream-analysis',
    box(
      'stream-grid',
      label('Mesure', metric),
      label('Calcul', aggregate),
      label('Regrouper par', axisA),
      label('Puis par', axisB),
    ),
    axisControls,
    slice,
    explanation,
    emptyLine(
      'Combine les colonnes selon ta question. Pour mesurer le délai après une action ou choisir un centile, lance le calcul puis ouvre « Croiser les colonnes ».',
    ),
  );
  const guidance = detail(
    'Comment lire les heures et les codes ?',
    'L’heure retenue est celle du téléphone, ramenée à l’heure de réception si son horloge était en avance. Le délai de réception peut inclure du temps sans connexion.',
    'Un code de suivi relie les lignes autorisées d’une même participation. Il peut changer. Une personne peut donc avoir plusieurs codes. Les diagnostics ont leurs propres codes.',
    'La rubrique « Visites et analyses » conserve son accès habituel aux visites récentes. Cette recherche séparée dépend des données autorisées pour l’historique. Elle ne recrée pas les périodes absentes.',
  );
  const runButton = el('button', 'Afficher les lignes', 'primary');
  runButton.type = 'submit';
  const result = box('stream-results'),
    hote = box('stream-local');
  const cancel = button(
    'Annuler',
    () => {
      clearResult();
      setStatus('Lecture annulée.', 'waiting');
    },
    'quiet',
  );
  const status = el('span', null, 'stream-status');
  status.setAttribute('role', 'status');
  const shortcuts = [
    ['30', '30 jours'],
    ['2', '2 ans'],
    ['5', '5 ans'],
    ['10', '10 ans'],
    ['all', 'Depuis le début'],
  ];
  const jump = new Map(
    shortcuts.map(([value, text]) => [
      value,
      button(text, () => {
        period(value);
        edit();
      }),
    ]),
  );
  quick.append(...jump.values());
  const periodBox = box(
    'stream-dates',
    label('Du · début inclus', first),
    label('Au · fin exclue', last),
  );
  form.append(
    box('line stream-intro', mode, label('Données à consulter', channel)),
    periodBox,
    quick,
    box(
      'stream-grid',
      label('Fuseau horaire', zone),
      label('Date à utiliser', selectedClock),
      label('Ordre', order),
    ),
    conditions,
    calculation,
    box('stream-launch', runButton, cancel, status),
    guidance,
  );
  root.replaceChildren(form, result, hote);
  function setStatus(text, state = 'waiting') {
    root.dataset.state = state;
    root.setAttribute('aria-busy', String(state === 'running'));
    status.textContent = text;
    cancel.hidden = state !== 'running';
    runButton.disabled = state === 'running';
  }
  function valid(ticket) {
    return live && current() && ticket === revision;
  }
  function stop() {
    revision++;
    job?.abort();
    job = null;
    hote.replaceChildren();
  }
  function clearResult() {
    stop();
    snapshot = null;
    priorPages = [];
    result.replaceChildren();
  }
  function edit() {
    clearResult();
    setStatus('Critères modifiés. Lance la recherche.');
  }
  function reportError(e) {
    clearResult();
    const pending = e.status === 409 || e.message === 'snapshot';
    const unavailable = e.status === 404;
    setStatus(
      unavailable
        ? 'Historique indisponible.'
        : pending
          ? 'Relevé à renouveler.'
          : 'Recherche interrompue.',
      'error',
    );
    const reason =
      e.status === 400
        ? 'Vérifie la période et les filtres choisis. Tu peux relancer une recherche avec moins de critères.'
        : pending
          ? dashboardErrors.snapshot
          : unavailable
            ? 'Ce serveur ne propose pas encore l’historique détaillé. Les visites récentes restent accessibles dans « Visites et analyses ».'
            : (dashboardErrors[e.message] ??
              'La lecture a échoué. Tu peux réessayer ou choisir une période plus courte.');
    result.append(
      note(
        unavailable
          ? 'Service indisponible'
          : pending
            ? 'Recherche à relancer'
            : 'Impossible de terminer',
        reason,
        unavailable ? button('Visites récentes', () => ctx.navigate(13)) : null,
        'warn',
      ),
    );
  }
  function choicesChanged() {
    const names = namesFor(channel.value, extra);
    setOptions(metric, optionsFor(channel.value, extra, names), 'events');
    const axes = { time: 'Tranches de temps', ...names };
    setOptions(axisA, { '': 'Toute la sélection', ...axes }, '');
    setOptions(axisB, { '': 'Aucune autre colonne', ...axes }, '');
    criteria.forEach((c) => c.updateFields(extra, names));
    for (const column of extraAxes.querySelectorAll('select')) setOptions(column, axes, 'time');
    syncCalculation();
  }
  function dimensions() {
    return [axisA, axisB, ...extraAxes.querySelectorAll('select')]
      .map((x) => x.value)
      .filter(Boolean);
  }
  function appendAxis() {
    const axes = { time: 'Tranches de temps', ...namesFor(channel.value, extra) };
    const available = Object.keys(axes).find((k) => !dimensions().includes(k));
    if (!available) return;
    const ctrl = select('streamAxis', axes, available);
    const remove = button(
      'Retirer',
      () => {
        row.remove();
        syncCalculation();
        edit();
      },
      'quiet',
    );
    const row = box('stream-axis', label('Puis par', ctrl), remove);
    extraAxes.append(row);
    syncCalculation();
    edit();
    ctrl.focus();
  }
  function syncCalculation() {
    const counting = own(volume, metric.value);
    aggregate.closest('label').hidden = counting;
    axisB.closest('label').hidden = !axisA.value;
    if (!axisA.value) axisB.value = '';
    if (!axisB.value) extraAxes.replaceChildren();
    axisControls.hidden = !axisB.value;
    const dims = dimensions();
    moreAxis.hidden = dims.length >= 1 + Object.keys(namesFor(channel.value, extra)).length;
    const hasTime = dims.includes('time');
    if (analysis && dims.length)
      setOptions(order, { asc: 'Ordre croissant', desc: 'Ordre décroissant' }, 'asc');
    else setOptions(order, ordered, 'asc');
    slice.hidden = !hasTime;
    const help = [];
    if (hasTime)
      help.push(
        'La première tranche commence à la date de début. Seules les tranches avec des lignes s’affichent.',
      );
    if (['duration_ms', 'count', 'value'].includes(metric.value)) {
      help.push(
        'Le sens des mesures varie selon l’action. Filtre par action pour comparer des valeurs de même nature.',
      );
    }
    if (counting && metric.value !== 'events')
      help.push(
        'Un code peut apparaître dans plusieurs groupes. Le total compte chaque code une seule fois.',
      );
    if (!counting) help.push('Les valeurs absentes sont exclues du calcul.');
    explanation.hidden = !help.length;
    explanation.textContent = help.join(' ');
  }
  function setMode(grouped) {
    if (analysis !== grouped) edit();
    analysis = grouped;
    modeGroup.setAttribute('aria-pressed', String(grouped));
    modeLines.setAttribute('aria-pressed', String(!grouped));
    calculation.hidden = !analysis;
    runButton.textContent = analysis ? 'Calculer' : 'Afficher les lignes';
    syncCalculation();
  }
  function syncPeriod() {
    for (const [n, ctrl] of jump) ctrl.setAttribute('aria-pressed', String(n === presets));
    jump.get('all').hidden = oldest === null;
  }
  function period(n) {
    presets = n;
    const now = Date.now();
    const start = n === 'all' ? oldest : n === '30' ? now - 30 * DAY : yearsAgo(now, +n);
    setDate(first, start, utc);
    setDate(last, now, utc);
    syncPeriod();
  }
  function updateFilters() {
    const n = criteria.length;
    filterTitle.textContent = n ? count(n, 'filtre') + ' · Modifier' : 'Ajouter des filtres';
    clear.hidden = !n;
  }
  function clearFilters() {
    criteria = [];
    constraint.replaceChildren();
    updateFilters();
  }
  function addCriterion(key, preset) {
    const names = namesFor(channel.value, extra);
    const defaults = Object.keys(names).filter((k) => !criteria.some((c) => c.key.value === k));
    if (!key && !defaults.length) {
      setStatus('Tous les champs sont déjà proposés.');
      return;
    }
    const fields = { names, extra };
    const ctrl = criterion(
      fields,
      () => utc,
      edit,
      () => {
        criteria = criteria.filter((c) => c !== ctrl);
        ctrl.container.remove();
        updateFilters();
        edit();
      },
      key ?? defaults[0],
      preset,
    );
    criteria.push(ctrl);
    constraint.append(ctrl.container);
    conditions.open = true;
    updateFilters();
    edit();
    if (!key) ctrl.key.focus();
  }
  function isolate(key, value) {
    criteria = criteria.filter((c) => {
      if (c.key.value !== key) return true;
      c.container.remove();
      return false;
    });
    addCriterion(key, value);
    void search();
  }
  function assemble() {
    const from_ms = readStamp(first, utc),
      to_ms = readStamp(last, utc);
    if (
      from_ms < 0 ||
      from_ms > Date.now() ||
      from_ms >= to_ms ||
      to_ms > (Math.floor(Date.now() / DAY) + 1) * DAY
    )
      throw Error('date');
    const q = {
      channel: channel.value,
      from_ms,
      to_ms,
      clock: selectedClock.value,
      order: order.value,
      limit: 50,
    };
    const filters = {},
      ranges = {};
    for (const c of criteria) {
      const { field, value, range } = c.read();
      if (own(filters, field) || own(ranges, field)) throw Error('duplicate');
      if (range) ranges[field] = range;
      else filters[field] = value;
    }
    if (Object.keys(filters).length) q.filters = filters;
    if (Object.keys(ranges).length) q.ranges = ranges;
    if (analysis) {
      q.metric = metric.value;
      q.aggregate = own(volume, q.metric) ? 'count' : aggregate.value;
      q.dimensions = dimensions();
      if (q.dimensions.length !== new Set(q.dimensions).size) throw Error('axes');
      if (q.dimensions.includes('time')) q.bucket_ms = convertUnit(slot, span, 1);
    }
    return q;
  }
  function describe(q, r, index) {
    if (!r.enabled) {
      oldest = null;
      syncPeriod();
      result.replaceChildren(
        note(
          'Historique non activé',
          'Aucune ligne n’est accessible pour cette source. Cela ne donne pas le nombre de personnes qui utilisent l’app.',
          button('Consulter les visites récentes', () => ctx.navigate(13)),
          'warn',
        ),
      );
      setStatus('Source fermée.', 'disabled');
      return;
    }
    oldest = r.oldest_ms;
    syncPeriod();
    if (JSON.stringify(extra) !== JSON.stringify(r.fields)) {
      extra = r.fields;
      choicesChanged();
    }
    const names = namesFor(q.channel, r.fields);
    const rows = analysis ? r.summary.n : r.total;
    const out = el('article', null, 'panel stream-output');
    const banner = box(
      'line',
      el('h2', analysis ? metricName(q, names) : sourceNames[q.channel]),
      (!analysis || q.metric !== 'events') &&
        el('span', count(rows, 'ligne') + ' ' + (rows === 1 ? 'retenue' : 'retenues'), 'tag'),
    );
    out.append(banner);
    if (analysis) {
      const stats = box(
        'stream-stats',
        box(
          '',
          el('small', 'Résultat sur toute la sélection'),
          el('strong', measure(q, r.summary.value)),
        ),
        q.metric !== 'events' &&
          box('', el('small', 'Lignes utilisées'), el('strong', fmt(r.summary.measured, 0))),
        !!q.dimensions.length && box('', el('small', 'Groupes'), el('strong', fmt(r.total, 0))),
      );
      out.append(stats);
    }
    out.append(contextHint(q, r, utc));
    if (!rows) {
      out.append(
        txt(
          'Aucune ligne disponible avec ces critères. Essaie une autre période ou retire un filtre.',
          'empty',
        ),
      );
      result.replaceChildren(out);
      setStatus('Aucune ligne disponible.', 'empty');
      return;
    }
    const cross = button('Croiser les colonnes', () => void complete(q, 'cross'));
    const file = button('Exporter en CSV', () => void complete(q, 'csv'));
    const json = button('Exporter en JSONL', () => void complete(q, 'jsonl'));
    const pos = el('span', null, 'stream-progress');
    pos.setAttribute('role', 'status');
    out.append(
      box('stream-quick stream-actions', cross, file, json, pos),
      detail(
        'Que contient l’export ?',
        'Toutes les lignes autorisées qui répondent aux critères, y compris les autres pages. Les dates sont en millisecondes depuis 1970 en UTC. Ouvre le CSV dans un tableur en important les colonnes de codes comme texte. Le JSONL conserve les types et les valeurs absentes.',
        'Une nouvelle lecture vérifie la sélection. Un fichier téléchargé reste sur ton appareil après la déconnexion. Conserve ce fichier privé.',
        '« Croiser les colonnes » garde les lignes en mémoire dans cet onglet. Pour les grands volumes, « Composer une analyse » renvoie directement les résultats.',
      ),
    );
    if (r.total > q.limit || priorPages.length) out.append(pager(q, r, index));
    if (!analysis || q.dimensions.length) {
      out.append(analysis ? groupedTable(r, q, utc, names) : lineTable(r, q, utc, names, isolate));
    } else
      out.append(
        emptyLine(
          'Le résultat porte sur toute la sélection. Choisis une colonne pour comparer les groupes.',
        ),
      );
    out.tabIndex = -1;
    result.replaceChildren(out);
    setStatus(
      analysis
        ? 'Analyse disponible.'
        : count(rows, 'ligne') + ' ' + (rows === 1 ? 'disponible.' : 'disponibles.'),
      'ready',
    );
  }
  function pager(q, r, index) {
    const move = async (direction) => {
      const next =
        direction > 0 ? { cursor: r.next, index: index + r.items.length } : priorPages.pop();
      if (direction > 0) priorPages.push({ cursor: q.cursor, index });
      const nextQuery = { ...q };
      if (next.cursor) nextQuery.cursor = next.cursor;
      else delete nextQuery.cursor;
      await search(nextQuery, next.index);
    };
    const prev = button('Précédents', () => void move(-1));
    const next = button('Suivants', () => void move(1));
    prev.disabled = priorPages.length === 0;
    next.disabled = !r.next;
    return box(
      'line stream-pager',
      prev,
      el(
        'small',
        fmt(index + 1, 0) + ' à ' + fmt(index + r.items.length, 0) + ' sur ' + fmt(r.total, 0),
      ),
      next,
    );
  }

  async function getPage(q, grouped, ticket) {
    if (!valid(ticket)) throw Error('detached');
    const raw = await ctx.call(grouped ? 'event_analysis' : 'event_stream', { p_query: q }, job);
    if (!valid(ticket)) throw Error('detached');
    return validateStream(raw, q, grouped);
  }
  async function search(page, index = 0) {
    if (!live || !current()) return;
    // The first page has no continuation token, so returning to it performs
    // a fresh authorised read rather than retaining previously shown rows.
    if (page?.cursor) {
      stop();
      result.replaceChildren();
    } else clearResult();
    const ticket = revision;
    job = new AbortController();
    try {
      const q = page || assemble();
      setStatus('Lecture en cours…', 'running');
      const r = await getPage(q, analysis, ticket);
      if (!valid(ticket)) return;
      if (snapshot) sameSnapshot(snapshot, r);
      if (r.enabled)
        ensure(
          index + r.items.length <= r.total && Boolean(r.next) === index + r.items.length < r.total,
        );
      snapshot = r;
      describe(q, r, index);
      updated();
      if (page) {
        const next = result.querySelector('.stream-output');
        next?.focus({ preventScroll: true });
        next?.scrollIntoView({ block: 'nearest' });
      }
    } catch (e) {
      if (valid(ticket)) reportError(e);
    } finally {
      if (valid(ticket)) job = null;
    }
  }
  async function complete(query, format) {
    if (!live || !current() || job) return;
    const progress = result.querySelector('.stream-progress');
    const controls = [...result.querySelectorAll('button:not([disabled])')];
    const stopTransfer = button(
      'Annuler',
      () => {
        stop();
        finish('Lecture annulée. Aucun fichier créé.');
      },
      'quiet',
    );
    function finish(message) {
      for (const c of controls) c.disabled = false;
      stopTransfer.remove();
      progress.textContent = message;
      setStatus(message, 'ready');
    }
    stop();
    const ticket = revision;
    job = new AbortController();
    for (const c of controls) c.disabled = true;
    progress.after(stopTransfer);
    progress.textContent = 'Lecture en cours…';
    setStatus('Lecture de la sélection complète…', 'running');
    const q = queryRows(query),
      data = [];
    let count = 0,
      page = null,
      lastRow = null,
      first = null;
    try {
      do {
        page = await getPage(q, false, ticket);
        if (!valid(ticket)) return;
        if (!page.enabled) throw Error('snapshot');
        if (!first) first = page;
        else sameSnapshot(first, page);
        if (
          !page.total ||
          page.total !== (analysis ? snapshot.summary.n : snapshot.total) ||
          JSON.stringify(snapshot.fields) !== JSON.stringify(page.fields)
        )
          throw Error('snapshot');
        follow(q, lastRow, page.items[0]);
        if (format === 'cross') data.push(...page.items);
        else
          data.push(
            new Blob([encodePart(format, q.channel, page.fields, page.items, count === 0)]),
          );
        lastRow = page.items.at(-1);
        count += page.items.length;
        ensure(count <= page.total && Boolean(page.next) === count < page.total);
        progress.textContent = fmt(count, 0) + ' sur ' + fmt(page.total, 0);
        if (page.next) q.cursor = page.next;
      } while (page.next);
      if (!valid(ticket)) return;
      ensure(count === page.total);
      if (format === 'cross') {
        try {
          croiser(hote, data);
        } catch {
          throw Error('local');
        }
        finish(
          fmt(count, 0) +
            ' ' +
            (count === 1 ? 'ligne chargée' : 'lignes chargées') +
            ' dans cet onglet.',
        );
      } else {
        try {
          download(format, data, q);
        } catch {
          throw Error('local');
        }
        finish(
          'Fichier ' +
            format.toUpperCase() +
            ' préparé · ' +
            fmt(count, 0) +
            ' ' +
            (count === 1 ? 'ligne' : 'lignes') +
            '.',
        );
      }
    } catch (e) {
      if (valid(ticket)) reportError(e);
    } finally {
      if (valid(ticket)) job = null;
    }
  }
  function switchZone() {
    if ((zone.value === 'utc') === utc) return;
    const target = !utc;
    const fields = [first, last, ...criteria.flatMap((c) => c.dates())];
    // Convert every date which denotes one exact instant. A repeated or
    // skipped wall hour must be re-entered, never interpreted silently.
    let ambiguous = false;
    for (const field of fields) {
      try {
        timeChange(field, target);
      } catch {
        field.value = '';
        field.original = null;
        ambiguous = true;
      }
    }
    utc = target;
    edit();
    if (ambiguous)
      setStatus('Indique à nouveau les heures manquantes dans ce fuseau.', 'attention');
  }
  function switchSource() {
    oldest = null;
    extra = [];
    clearFilters();
    conditions.open = false;
    metric.value = 'events';
    axisA.value = '';
    axisB.value = '';
    if (presets === 'all') period('30');
    choicesChanged();
    syncPeriod();
    edit();
  }
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    void search();
  });
  form.addEventListener('input', (e) => {
    if (e.target === zone || e.target === channel) return;
    if (e.target === first || e.target === last) {
      presets = null;
      e.target.original = null;
      syncPeriod();
    }
    edit();
  });
  form.addEventListener('change', (event) => {
    if (event.target === zone) switchZone();
    else if (event.target === channel) switchSource();
    else {
      if (event.target === first || event.target === last) {
        presets = null;
        event.target.original = null;
        syncPeriod();
      }
      syncCalculation();
      edit();
    }
  });
  period('30');
  choicesChanged();
  setMode(false);
  updateFilters();
  setStatus('Choisis la période puis lance la recherche.');
  return {
    refresh() {
      if (presets) period(presets);
      return search();
    },
    dispose() {
      live = false;
      clearResult();
      criteria = [];
      extra = [];
      root.replaceChildren();
    },
  };
}
