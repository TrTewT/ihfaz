// Private reads only. Filters, codes, and cursors live for the lifetime of
// the open view. No persistent client state or data in URLs.
import {
  add,
  el,
  box,
  txt,
  label,
  button,
  input,
  select,
  detail,
  block,
  table,
  display,
  codeNames,
  choices,
  names,
  fmt,
  pct,
} from './commun.js';

const dayMs = 86400000;
const units = { 1: 'Secondes', 60: 'Minutes', 3600: 'Heures', 86400: 'Jours', 604800: 'Semaines' };
const actions = {
  ...names,
  app_inactive: 'Pause du premier plan',
  app_resumed: 'Reprise du premier plan',
};
const series = {
  events: 'Actions',
  participants: 'Profils distincts',
  visits: 'Visites distinctes',
  sessions: 'Séances distinctes',
  active_ms: 'Temps actif par visite',
  elapsed_ms: 'Durée totale par visite',
  gap_ms: 'Temps avant la visite suivante',
  return: 'Taux de retour',
  duration_ms: 'Durée d’une action',
  count: 'Quantité associée à une action',
  value: 'Valeur associée à une action',
  lag_ms: 'Délai avant réception',
};
const aggregation = {
  avg: 'Moyenne',
  median: 'Médiane',
  p95: 'Seuil de 95 %',
  min: 'Minimum',
  max: 'Maximum',
  sum: 'Total',
  count: 'Nombre de mesures',
};
const groups = {
  none: 'Ensemble',
  time: 'Tranches de temps',
  participant: 'Code de suivi',
  ...Object.fromEntries(Object.entries(codeNames).filter(([k]) => k !== 'cohort_event')),
};
const counter = new Set(['events', 'participants', 'visits', 'sessions', 'return']);
const blanks = {
  background: 'Sortie observée',
  interrupted: 'Interruption',
  switch: 'Autre profil',
  incomplete: 'Visite incomplète',
};
const actionsOnly = ['duration_ms', 'count', 'value'];
const unknown = 'Non observé';
const counted = (n, singular, plural = singular + 's') =>
  fmt(n) + ' ' + (n === 1 ? singular : plural);
const eventName = (key) => actions[key] ?? 'Action inconnue';
const identity = (code) =>
  code ? code.slice(0, 4).toUpperCase() + '…' + code.slice(-4).toUpperCase() : 'Sans code';
const codeOK = (key) => typeof key === 'string' && /^[a-f0-9]{32}$/.test(key);
// Share the same UTC, local time and daylight saving handling in both private readers.
export { actions, amount, stamp, readStamp, exact, clock, identity, codeOK, meaning };
const note = (s) => txt(s, 'xp-help');
const focus = (e) => {
  e.tabIndex = -1;
  e.focus({ preventScroll: true });
  e.scrollIntoView({ block: 'nearest' });
};

function amount(ms) {
  if (!Number.isFinite(ms) || ms < 0) return unknown;
  if (ms < 1000) return fmt(ms, 2) + ' ms';
  const secs = Math.round(ms) / 1000;
  const parts = [
    Math.floor(secs / 86400),
    Math.floor(secs / 3600) % 24,
    Math.floor(secs / 60) % 60,
    secs % 60,
  ];
  return parts.flatMap((v, i) => (v ? [fmt(v, 3) + [' j', ' h', ' min', ' s'][i]] : [])).join(' ');
}
function stamp(ms, utc) {
  if (!Number.isFinite(ms)) return '';
  const d = new Date(ms);
  if (!utc) d.setUTCMinutes(d.getUTCMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 23);
}
function readStamp(field, utc) {
  if (field.original && field.original.label === field.value && field.original.utc === utc)
    return field.original.ms;
  const ms = Date.parse(field.value + (utc ? 'Z' : ''));
  if (!Number.isFinite(ms) || !stamp(ms, utc).startsWith(field.value)) throw Error('date');
  // When clocks turn back a local time can mean two different instants.
  // An unchanged field keeps its exact instant, new ambiguous input needs UTC.
  if (!utc) {
    const offset = new Date(ms).getTimezoneOffset();
    for (const near of [ms - dayMs, ms + dayMs]) {
      const other = ms + (new Date(near).getTimezoneOffset() - offset) * 60000;
      if (other !== ms && stamp(other, false) === stamp(ms, false)) throw Error('overlap');
    }
  }
  return ms;
}
function exact(ms, utc) {
  if (!Number.isFinite(ms)) return unknown;
  const d = new Date(ms);
  const date = d.toLocaleDateString('fr-CA', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    ...(utc ? { timeZone: 'UTC' } : {}),
  });
  const shift = utc ? 0 : -d.getTimezoneOffset();
  const zone =
    'UTC' +
    (shift
      ? (shift > 0 ? '+' : '−') +
        Math.floor(Math.abs(shift) / 60) +
        (shift % 60 ? ':' + String(Math.abs(shift) % 60).padStart(2, '0') : '')
      : '');
  return date + ' · ' + stamp(ms, utc).slice(11).replace('.', ',') + ' ' + zone;
}
function clock(ms, utc, otherwise = unknown) {
  if (!Number.isFinite(ms)) return el('span', otherwise, 'xp-missing');
  const d = stamp(ms, utc);
  const t = add(
    el('time'),
    el('span', d.slice(11).replace('.', ',')),
    el('small', d.slice(8, 10) + '/' + d.slice(5, 7) + '/' + d.slice(0, 4)),
  );
  t.dateTime = new Date(ms).toISOString();
  t.title = exact(ms, utc);
  return t;
}
function period(name, title, n, seconds) {
  const number = input(name, 'number', n, {
    min: 0,
    step: 'any',
    inputMode: 'decimal',
    required: true,
  });
  const unit = select(name + 'Unit', units, seconds);
  unit.setAttribute('aria-label', 'Unité pour ' + title.toLowerCase());
  const view = box('xp-period', label(title, number), unit);
  return {
    view,
    set(v, u) {
      number.value = String(v);
      unit.value = String(u);
    },
    read(min = 1) {
      const raw = number.valueAsNumber * Number(unit.value);
      const s = Math.round(raw);
      if (!Number.isFinite(raw) || Math.abs(raw - s) > 1e-8 || s < min || s > 90 * 86400)
        throw Error('interval');
      return s;
    },
  };
}
function scoping(q) {
  const filters = { ...q.filters };
  delete filters.cohort_event;
  const controls = {};
  const pieces = [];
  for (const key of [
    'persona',
    'area',
    'mode',
    'portion',
    'event',
    'result',
    'lang',
    'network',
    'platform',
    'device',
    'version',
    'build',
  ]) {
    const values = key === 'event' ? actions : choices[key];
    let ctrl;
    if (values) ctrl = select('xp-' + key, { '': 'Tout', ...values }, filters[key] ?? '');
    else
      ctrl = input('xp-' + key, 'text', filters[key] ?? '', {
        maxLength: key === 'version' ? 25 : 10,
        placeholder: key === 'version' ? 'Ex. 1.0.0' : 'Ex. 13',
        inputMode: key === 'version' ? 'text' : 'numeric',
        autocomplete: 'off',
      });
    controls[key] = ctrl;
    pieces.push(label(codeNames[key], ctrl));
  }
  const fields = box('xp-fields', pieces);
  const pane = detail('Affiner la sélection', fields);
  function summary() {
    const n = Object.values(controls).filter((c) => !c.disabled && c.value).length;
    pane.querySelector('summary').textContent = n
      ? 'Filtres actifs (' + n + ')'
      : 'Affiner la sélection';
  }
  pane.addEventListener('input', summary);
  function read() {
    const values = Object.fromEntries(
      Object.entries(controls).flatMap(([k, x]) =>
        x.disabled || !x.value.trim() ? [] : [[k, x.value.trim()]],
      ),
    );
    if (
      (values.build && (!/^\d{1,10}$/.test(values.build) || +values.build > 2147483647)) ||
      (values.version && !/^\d+(?:\.\d+){1,2}$/.test(values.version))
    )
      throw Error('version');
    return values;
  }
  function set(key, v) {
    controls[key].value = v;
    summary();
  }
  function clear() {
    Object.keys(controls).forEach((k) => set(k, ''));
  }
  summary();
  return { pane, controls, read, set, clear, summary };
}

function measureForm(scope, flag) {
  const metric = select('metric', series, 'active_ms'),
    aggregate = select('aggregate', aggregation, 'avg');
  const split = select('dimension', groups, 'time'),
    bucket = period('bucket', 'Tranche', 1, 86400);
  const start = select('start', actions, 'app_open'),
    target = select('return', actions, 'app_open');
  const anchor = select(
    'anchor',
    { end: 'Sortie observée', start: 'Première action choisie' },
    'end',
  );
  const revisit = select(
    'another',
    { yes: 'Visite différente', no: 'Même visite ou autre' },
    'yes',
  );
  const kind = select(
    'kind',
    {
      range: 'Pendant un intervalle',
      since: 'À partir de ce délai',
      exact: 'À la seconde choisie',
    },
    'range',
  );
  const delay = period('delay', 'Après', 1, 3600),
    width = period('width', 'Pendant', 30, 60);
  const aggregateLabel = label('Calcul', aggregate);
  const explain = note('');
  const ret = box(
    'xp-retention',
    box(
      'xp-fields',
      label('Repère', anchor),
      label('Action de départ', start),
      label('Action recherchée', target),
      label('Où la chercher', revisit),
    ),
    box('xp-fields', label('Quand la chercher', kind), delay.view, width.view),
    note(
      'Chaque code compte une fois. On part de la première action correspondante de la période. Les filtres portent sur ce départ. Les visites trop récentes et les heures incertaines restent à part.',
    ),
  );
  const form = box(
    'xp-builder',
    box(
      'xp-fields',
      label('Je veux mesurer', metric),
      aggregateLabel,
      label('Regrouper par', split),
      bucket.view,
    ),
    ret,
    explain,
  );
  let active = false;
  function visible(element, yes) {
    element.hidden = !yes;
    for (const x of element.querySelectorAll('input,select')) x.disabled = !yes;
  }
  function sync() {
    visible(form, active);
    const m = metric.value,
      returning = m === 'return',
      end = anchor.value === 'end';
    visible(aggregateLabel, active && !counter.has(m));
    visible(bucket.view, active && split.value === 'time');
    visible(ret, active && returning);
    visible(width.view, active && returning && kind.value === 'range');
    start.disabled = revisit.disabled = !active || !returning || end;
    if (end) {
      start.value = 'app_open';
      revisit.value = 'yes';
    }
    scope.controls.event.disabled = active && returning;
    scope.controls.event.closest('label').hidden = active && returning;
    scope.summary();
    explain.textContent =
      {
        active_ms: 'Le temps au premier plan exclut les interruptions observées.',
        elapsed_ms:
          'De l’ouverture à la sortie observée, pauses comprises. Les horloges incohérentes sont exclues.',
        gap_ms:
          'De la sortie à la toute prochaine ouverture du même code, même si elle est hors de la période. Une absence de retour ne vaut pas zéro.',
        visits:
          'Une visite est comptée dès qu’une action correspond à tes filtres. Un même profil peut avoir plusieurs visites.',
        sessions:
          'Une séance de récitation peut comprendre plusieurs actions. Seules les séances avec un identifiant sont comptées.',
        participants:
          'Un code correspond à une participation sur cet appareil. Il peut changer après un retrait ou une réinstallation.',
        events: 'Chaque action qui répond à tes filtres compte une fois.',
        duration_ms:
          'Choisis une action dans les filtres, par exemple Temps par écran. Seules les durées renseignées comptent.',
        lag_ms:
          'Délai entre l’heure de l’action et sa réception. Une utilisation hors connexion peut allonger ce délai.',
        count:
          'Choisis une seule action. La quantité peut compter par exemple les passages terminés.',
        value: 'Choisis une seule action. Cette valeur change de sens selon l’action choisie.',
      }[m] || '';
    explain.hidden = !explain.textContent;
  }
  function options() {
    const m = metric.value;
    const data = {
      metric: m,
      dimension: split.value,
      aggregate: counter.has(m) ? 'count' : aggregate.value,
    };
    if (split.value === 'time') data.bucket_s = bucket.read();
    if (m === 'return') {
      const wait = delay.read(0),
        span = kind.value === 'range' ? width.read() : 1;
      if (wait + span > 90 * 86400) throw Error('interval');
      data.retention = {
        start: start.value,
        return: target.value,
        anchor: anchor.value,
        kind: kind.value,
        delay_s: wait,
        width_s: span,
        different_visit: revisit.value === 'yes',
      };
    }
    if (actionsOnly.includes(m) && !scope.controls.event.value) {
      scope.pane.open = true;
      throw Error('event');
    }
    return data;
  }
  function template(m, by, event) {
    scope.clear();
    metric.value = m;
    split.value = by;
    aggregate.value = 'avg';
    bucket.set(1, 86400);
    if (event) scope.set('event', event);
    if (m === 'return') {
      anchor.value = 'end';
      target.value = 'app_open';
      kind.value = 'range';
      delay.set(1, 3600);
      width.set(30, 60);
    }
    sync();
    flag();
  }
  const examples = box(
    'xp-shortcuts',
    el('small', 'Exemples à adapter'),
    button('Retour après une heure', () => template('return', 'persona')),
    button('Temps par écran', () => template('duration_ms', 'area', 'screen_time')),
    button('Blocages par version', () => template('events', 'version', 'hesitation')),
  );
  form.prepend(examples);
  form.addEventListener('change', sync);
  return {
    form,
    options,
    set(on) {
      active = on;
      sync();
    },
  };
}
const numericMeaning = {
  app_background: ['Actions manquantes'],
  app_interrupted: ['Actions manquantes'],
  session_finish: ['Passages terminés', 'Réussites observées'],
  mic_ready: [null, 'Première écoute de la séance'],
  hesitation: ['Rang du blocage'],
  session_leave: ['Blocages avant le départ'],
  hint: ['Fragments après le blocage'],
  skip: ['Fragments après le blocage'],
  recovered: ['Fragments avant la reprise'],
  repetition: ['Répétitions validées à ce moment'],
  recall: ['Répétitions avant le rappel'],
};
function meaning(event, col) {
  return (
    numericMeaning[event]?.[col === 'value' ? 1 : 0] ?? (col === 'count' ? 'Quantité' : 'Valeur')
  );
}
function dimName(d, k) {
  if (k == null) return 'Non renseigné';
  if (d === 'event') return eventName(k);
  if (d === 'participant') return 'Profil ' + identity(k);
  return display(d, k);
}
function filterText(filters) {
  return Object.entries(filters)
    .map(([k, v]) => codeNames[k] + ' · ' + dimName(k, v))
    .join('   /   ');
}
function tiles(...entries) {
  return box(
    'xp-tiles',
    entries.map(([key, val, sub]) =>
      box('xp-tile', el('small', key), add(el('strong'), val), sub && note(sub)),
    ),
  );
}
function flags(v) {
  const items = [];
  if (v.clock) items.push('Horloge incohérente');
  if (v.dropped) items.push(counted(v.dropped, 'action manquante', 'actions manquantes'));
  if (v.partial && v.status === 'background') items.push('Données partielles');
  if (v.late) items.push('Réception différée');
  return items.map((t) => el('small', t, 'xp-warning'));
}
function episodeRows(rows, utc, open, person) {
  return table(
    ['Profil', 'Ouverture', 'Sortie', 'Temps actif', 'Retour après', 'Détail'],
    rows.map((v) => {
      const who = box(
        'xp-person',
        button(identity(v.participant), () => person(v.participant), 'inline'),
        el('small', display('persona', v.persona)),
        flags(v),
      );
      const go = button('Voir', () => open(v), 'xp-go');
      go.setAttribute(
        'aria-label',
        'Voir la visite du profil ' +
          identity(v.participant) +
          ' · ' +
          exact(v.opened_ms ?? v.first_ms, utc),
      );
      return [
        who,
        clock(v.opened_ms, utc, 'Début inconnu'),
        clock(
          v.ended_ms,
          utc,
          v.status === 'switch'
            ? 'Profil changé'
            : v.status === 'interrupted'
              ? 'Interrompue'
              : 'Sortie inconnue',
        ),
        amount(v.active_ms),
        v.gap_ms == null
          ? el(
              'span',
              v.status === 'background' && !v.clock && !v.next_open_ms
                ? 'Aucun retour observé'
                : unknown,
              'xp-missing',
            )
          : amount(v.gap_ms),
        go,
      ];
    }),
  );
}
function visitIntro(v, utc, person, back) {
  const header = box(
    'line',
    button('‹ Toutes les visites', back, 'inline'),
    button('Revoir ce profil', () => person(v.participant), 'quiet'),
  );
  const meta = [
    dimName('persona', v.persona),
    dimName('lang', v.lang),
    display('device', v.device),
    'Version ' + v.version + ' (' + v.build + ')',
  ].join(' · ');
  const status = blanks[v.status] ?? 'Information partielle';
  const noteText =
    v.status === 'interrupted'
      ? 'Le téléphone a signalé l’interruption au lancement suivant. L’heure de fin reste inconnue.'
      : v.status === 'switch'
        ? 'La mesure s’arrête au changement de profil. L’application peut encore être ouverte.'
        : v.status === 'incomplete'
          ? 'Il manque au moins une borne. La visite peut être en cours ou des actions arriver plus tard.'
          : 'La sortie correspond au passage en arrière plan. L’écran peut rester ouvert dans le sélecteur d’applications.';
  const times = tiles(
    ['Ouverture', clock(v.opened_ms, utc)],
    ['Sortie', clock(v.ended_ms, utc, 'Non observée')],
    [
      'Temps actif',
      amount(v.active_ms),
      v.elapsed_ms != null ? 'Sur ' + amount(v.elapsed_ms) + ' au total' : null,
    ],
    [
      'Retour après',
      amount(v.gap_ms),
      v.next_open_ms ? 'Ouverture suivante le ' + exact(v.next_open_ms, utc) : null,
    ],
  );
  const more = detail(
    'Vérifier les horaires',
    'Dernière action observée le ' + exact(v.last_ms, utc) + '.',
    'Dernière réception le ' + exact(v.received_ms, utc) + '.',
    ...(v.noticed_ms != null
      ? ['Changement ou interruption signalé le ' + exact(v.noticed_ms, utc) + '.']
      : []),
    ...(v.idle_ms != null ? ['Temps sans activité au premier plan · ' + amount(v.idle_ms)] : []),
    ...(v.clock
      ? [
          'Le temps actif vient du chronomètre. Les heures affichées ne permettent pas de déduire une durée fiable.',
        ]
      : []),
  );
  return box(
    'panel xp-visit',
    header,
    box(
      'line',
      el('h2', 'Profil ' + identity(v.participant)),
      el('small', status, 'tag'),
      flags(v),
    ),
    note(meta),
    times,
    note(noteText),
    more,
  );
}
function timeline(rows, utc) {
  const list = el('ol', null, 'xp-trace');
  for (const row of rows) {
    const bits = [
      display('area', row.area),
      row.mode && display('mode', row.mode),
      row.portion && display('portion', row.portion),
      row.result && display('result', row.result),
    ].filter(Boolean);
    const durationLabel = {
      app_inactive: 'Temps actif cumulé',
      app_resumed: 'Durée de la pause',
      app_background: 'Temps actif de la visite',
      mic_ready: 'Délai du micro',
      first_word: 'Délai de reconnaissance',
      recovered: 'Délai de reprise',
    }[row.name];
    if (Number.isFinite(row.duration_ms))
      bits.push((durationLabel ? durationLabel + ' · ' : '') + amount(row.duration_ms));
    for (const key of ['count', 'value'])
      if (Number.isFinite(row[key])) {
        const val =
          key === 'value' && row.name === 'mic_ready'
            ? row[key]
              ? 'Oui'
              : 'Non'
            : fmt(row[key], 3);
        bits.push(meaning(row.name, key) + ' · ' + val);
      }
    const fields = detail(
      'Réception et contexte',
      'Heure indiquée par le téléphone · ' + exact(row.at_ms, utc),
      'Heure retenue · ' + exact(row.event_ms, utc),
      'Reçue le ' + exact(row.received_ms, utc),
      [
        'Version ' + row.version + ' (' + row.build + ')',
        dimName('platform', row.platform),
        dimName('device', row.device),
        dimName('lang', row.lang),
        dimName('network', row.network),
        'Format ' + row.schema,
      ].join(' · '),
      ...(row.session ? ['Séance ' + identity(row.session)] : []),
    );
    list.append(
      add(
        el('li'),
        clock(row.at_ms, utc),
        box('xp-entry', el('strong', eventName(row.name)), txt(bits.join(' · ')), fields),
      ),
    );
  }
  return list;
}
function describe(s) {
  if (s.metric === 'return') {
    const r = s.retention;
    return (
      (r.anchor === 'end' ? 'Sortie de l’application' : eventName(r.start)) +
      ' puis ' +
      eventName(r.return).toLocaleLowerCase('fr') +
      (r.different_visit ? ' dans une autre visite' : '') +
      (r.kind === 'since'
        ? ' à partir de ' + amount(r.delay_s * 1000)
        : r.kind === 'exact'
          ? ' à ' + amount(r.delay_s * 1000) + ' pendant une seconde'
          : ' entre ' +
            amount(r.delay_s * 1000) +
            ' et ' +
            amount((r.delay_s + r.width_s) * 1000) +
            ' après le départ')
    );
  }
  const key = ['count', 'value'].includes(s.metric)
    ? meaning(s.filters.event, s.metric)
    : series[s.metric];
  return (
    key +
    (counter.has(s.metric) ? '' : ' · ' + aggregation[s.aggregate]) +
    (s.dimension === 'none' ? '' : ' · ' + groups[s.dimension]) +
    (s.dimension === 'time' ? ' de ' + amount(s.bucket_s * 1000) : '')
  );
}
function measureReport(r, q, utc, person) {
  const s = r.summary,
    ret = q.metric === 'return';
  if (!s || !Number.isSafeInteger(s.n)) throw Error('summary');
  const asText = (row) =>
    !Number.isFinite(row.value)
      ? ret && row.immature
        ? 'Trop récent'
        : 'Non mesurable'
      : ret
        ? pct(row.returned, row.eligible)
        : q.metric.endsWith('_ms') && q.aggregate !== 'count'
          ? amount(row.value)
          : fmt(row.value, 3);
  const summary = ret
    ? tiles(
        ['Taux de retour', asText(s)],
        [
          'Retours',
          fmt(s.returned),
          'Sur ' + counted(s.eligible, 'profil comparable', 'profils comparables'),
        ],
        ['Trop récents', fmt(s.immature)],
        ['Départ incertain', fmt(s.unknown)],
      )
    : tiles(
        [
          q.aggregate === 'count' && !counter.has(q.metric) ? 'Nombre de mesures' : 'Résultat',
          asText(s),
        ],
        ['Profils distincts', fmt(s.participants)],
        ['Visites', fmt(s.visits)],
        ['Observations utilisées', fmt(s.measured), 'Sur ' + counted(s.n, 'trouvée')],
      );
  const view = box('xp-series', el('h2', describe(q)), summary);
  if (!s.n)
    view.append(
      note(
        'Aucune observation dans cette sélection. Essaie une période plus longue ou retire un filtre.',
      ),
    );
  else if (ret && !s.eligible)
    view.append(
      note('Aucun profil comparable pour le moment. Les délais incomplets sont exclus du taux.'),
    );
  if (q.dimension !== 'none' && r.items.length) {
    const max = ret ? 1 : Math.max(...r.items.map((x) => x.value ?? 0), 1);
    const body = r.items.map((row) => {
      const name =
        q.dimension === 'time'
          ? clock(row.start_ms, utc)
          : q.dimension === 'participant' && codeOK(row.label)
            ? button(dimName(q.dimension, row.label), () => person(row.label), 'inline')
            : dimName(q.dimension, row.label);
      const bar = el('progress');
      bar.max = max;
      bar.value = Math.max(0, row.value ?? 0);
      bar.setAttribute('aria-hidden', 'true');
      const out = box('xp-meter', Number.isFinite(row.value) && bar, el('strong', asText(row)));
      return ret
        ? [
            name,
            out,
            fmt(row.returned) + ' / ' + fmt(row.eligible),
            fmt(row.immature),
            fmt(row.unknown),
          ]
        : [name, out, fmt(row.measured) + ' / ' + fmt(row.n), fmt(row.participants)];
    });
    view.append(
      table(
        [
          groups[q.dimension],
          'Résultat',
          ...(ret ? ['Retours', 'Trop récents', 'Incertains'] : ['Mesures', 'Profils']),
        ],
        body,
      ),
    );
    view.append(
      note(
        (ret
          ? 'Retours sur profils comparables. '
          : 'Mesures utilisées sur observations trouvées. ') +
          (q.dimension === 'time' ? 'Les intervalles sans observation ne sont pas tracés. ' : '') +
          'Un profil peut figurer dans plusieurs groupes. Le total est calculé séparément.',
      ),
    );
  }
  if (q.filters.event === 'hesitation' || q.filters.event === 'recovered')
    view.append(
      note(
        'Un blocage ne suffit pas à distinguer un souci de micro, de reconnaissance ou de récitation.',
      ),
    );
  if (q.metric === 'count')
    view.append(
      note(
        'Un rang ou un cumul ne se totalise pas pour compter les actions. Pour cela choisis « Actions ».',
      ),
    );
  return view;
}

const visitMeasures = {
  gap_ms: 'Délai avant le prochain retour',
  active_ms: 'Temps actif',
  elapsed_ms: 'Durée totale',
  idle_ms: 'Temps en pause',
  lag_ms: 'Plus long délai de réception',
  events: 'Nombre d’actions',
};
const msUnits = {
  1: 'Millisecondes',
  1000: 'Secondes',
  60000: 'Minutes',
  3600000: 'Heures',
  86400000: 'Jours',
  604800000: 'Semaines',
};
function findVisits(mark) {
  const measure = select('condition', { '': 'Toutes les visites', ...visitMeasures }, '');
  const status = select('exitType', { '': 'Tous les états', ...blanks }, '');
  const view = select(
    'presentation',
    { episodes: 'Une ligne par visite', participants: 'Une ligne par profil' },
    'episodes',
  );
  const unit = select('durationUnit', msUnits, 60000);
  const low = input('durationFrom', 'number', '', {
    min: 0,
    step: 'any',
    placeholder: 'Sans minimum',
  });
  const high = input('durationTo', 'number', '', {
    min: 0,
    step: 'any',
    placeholder: 'Sans maximum',
  });
  const range = box(
    'xp-fields',
    label('Minimum inclus', low),
    label('Maximum exclu', high),
    label('Unité', unit),
  );
  const explain = note('');
  const pane = detail('Durée et retour entre deux visites');
  const btn = button('Autour d’une heure', () => {
    measure.value = 'gap_ms';
    unit.value = '60000';
    low.value = 55;
    high.value = 65;
    status.value = '';
    view.value = 'participants';
    sync();
    mark();
  });
  function reset() {
    measure.value = status.value = low.value = high.value = '';
    view.value = 'episodes';
    unit.value = '60000';
    sync();
  }
  const clear = button('Sans condition', () => {
    reset();
    mark();
  });
  const summary = pane.querySelector('summary');
  const fields = box(
    'xp-fields',
    label('Rechercher par', measure),
    label('Fin de visite', status),
    label('Présentation', view),
  );
  add(pane, box('xp-builder', box('xp-shortcuts', btn, clear), fields, range, explain));
  function sync() {
    const on = !!measure.value,
      isCount = measure.value === 'events';
    range.hidden = !on;
    for (const c of [low, high]) c.disabled = !on || pane.hidden;
    unit.closest('label').hidden = isCount;
    low.step = high.step = isCount ? '1' : 'any';
    summary.textContent =
      on || status.value || view.value !== 'episodes'
        ? 'Condition · ' + (visitMeasures[measure.value] ?? blanks[status.value] ?? 'Profils')
        : 'Durée et retour entre deux visites';
    explain.textContent =
      measure.value === 'gap_ms'
        ? 'Chaque sortie est comparée à l’ouverture suivante du même profil dans la période. Un retour plus proche n’est jamais ignoré, même s’il ne correspond pas aux autres filtres.'
        : on
          ? 'Un minimum seul signifie « au moins ». Un maximum seul signifie « moins de ». Une durée inconnue ne compte jamais pour zéro.'
          : 'Pour une heure à cinq minutes près, choisis « Autour d’une heure ». Tu peux modifier toutes les valeurs.';
  }
  pane.addEventListener('change', sync);
  function options() {
    if (!measure.value && !status.value && view.value === 'episodes') return {};
    const m = measure.value || 'events',
      data = { measure: m, view: view.value };
    if (status.value) data.status = status.value;
    for (const [key, field] of [
      ['min', low],
      ['max', high],
    ]) {
      if (!measure.value || field.value === '') continue;
      const real = field.valueAsNumber * (m === 'events' ? 1 : Number(unit.value));
      const n = Math.round(real);
      if (!Number.isSafeInteger(n) || n < 0 || Math.abs(n - real) > 1e-6) throw Error('range');
      data[key] = n;
    }
    if (data.max != null && data.max <= (data.min ?? 0)) throw Error('range');
    return data;
  }
  sync();
  return {
    pane,
    reset,
    options,
    set(on) {
      pane.hidden = !on;
      sync();
    },
  };
}
function visitFacts(r, q, who) {
  const s = r.summary;
  if (
    !s ||
    r.measure !== q.measure ||
    r.view !== q.view ||
    !Number.isSafeInteger(s.selected_visits) ||
    s.selected_visits > s.comparable_visits ||
    s.comparable_visits > s.total_visits
  )
    throw Error('response');
  const disp = (x) =>
    x == null ? 'Non mesurable' : q.measure === 'events' ? fmt(x, 2) : amount(x);
  const condition = [
    visitMeasures[q.measure],
    q.min != null ? 'Au moins ' + disp(q.min) : '',
    q.max != null ? 'Moins de ' + disp(q.max) : '',
    q.status ? blanks[q.status] : '',
  ]
    .filter(Boolean)
    .join(' · ');
  const result = box(
    'xp-series',
    el('h2', condition),
    tiles(
      [
        'Visites retenues',
        fmt(s.selected_visits),
        'Sur ' + counted(s.comparable_visits, 'mesurable'),
      ],
      [
        'Profils concernés',
        fmt(s.selected_participants),
        'Sur ' + counted(s.comparable_participants, 'comparable'),
      ],
      ['Médiane', disp(s.value_median), 'Par visite retenue'],
      ['Mesure absente', fmt(s.missing_visits), 'Sur ' + counted(s.total_visits, 'visite')],
    ),
  );
  if (!s.total_visits) result.append(note('Aucune visite disponible avec ces filtres.'));
  else if (!s.comparable_visits)
    result.append(
      note(
        'Des visites existent mais cette mesure manque. Élargis la période ou change de condition.',
      ),
    );
  else if (!s.selected_visits)
    result.append(note('Aucune visite mesurable ne répond à cette condition.'));
  else
    result.append(
      detail(
        'Voir la répartition',
        'Minimum · ' +
          disp(s.value_min) +
          '    /    Moyenne · ' +
          disp(s.value_avg) +
          '    /    Maximum · ' +
          disp(s.value_max),
        'Dans 95 % des visites retenues, la valeur ne dépasse pas ' + disp(s.value_p95) + '.',
        'Un même profil peut contribuer plusieurs visites. Un retour manquant peut encore arriver.',
      ),
    );
  if (q.view === 'participants' && r.items.length)
    result.append(
      note('Choisis le code pour retrouver toutes les visites de ce profil dans la période.'),
      table(
        ['Profil', 'Visites retenues', 'Médiane', 'Minimum', 'Maximum'],
        r.items.map((p) => [
          button(identity(p.participant), () => who(p.participant), 'inline'),
          fmt(p.selected_visits) + ' / ' + fmt(p.comparable_visits),
          disp(p.value_median),
          disp(p.value_min),
          disp(p.value_max),
        ]),
      ),
    );
  return result;
}
function comparisonSummary(r, other, q, interval, utc) {
  const left = r.summary,
    right = other.summary;
  const rate = q.metric === 'return',
    timed = q.metric.endsWith('_ms') && q.aggregate !== 'count';
  const show = (n) => (rate ? fmt(n * 100, 2) + ' %' : timed ? amount(n) : fmt(n, 3));
  const showGroup = (row) =>
    row.n === 0 ? 'Aucune donnée' : Number.isFinite(row.value) ? show(row.value) : 'Non mesurable';
  const comparable =
    left.n > 0 && right.n > 0 && Number.isFinite(left.value) && Number.isFinite(right.value);
  const diff = comparable ? left.value - right.value : null;
  const gap = comparable
    ? (diff > 0 ? '+' : diff < 0 ? '−' : '') +
      (rate
        ? fmt(Math.abs(diff) * 100, 2) + (Math.abs(diff) * 100 === 1 ? ' point' : ' points')
        : show(Math.abs(diff)))
    : 'Non comparable';
  const denominator = (s) =>
    rate
      ? fmt(s.returned) +
        (s.returned === 1 ? ' retour sur ' : ' retours sur ') +
        fmt(s.eligible) +
        (s.eligible === 1 ? ' profil comparable' : ' profils comparables')
      : fmt(s.participants) + (s.participants === 1 ? ' profil' : ' profils');
  const elapsed = r.through_ms - q.from_ms,
    compared = other.through_ms - interval.from_ms;
  const warnings = [];
  if (r.through_ms < q.to_ms)
    warnings.push(
      'La période choisie est en cours. Les données s’arrêtent au ' +
        exact(r.through_ms - 1, utc) +
        '.',
    );
  if (other.through_ms < interval.to_ms)
    warnings.push(
      'La référence est en cours. Les données s’arrêtent au ' +
        exact(other.through_ms - 1, utc) +
        '.',
    );
  if (elapsed !== compared)
    warnings.push(
      'Les durées observées diffèrent. ' +
        amount(elapsed) +
        ' pour la période choisie et ' +
        amount(compared) +
        ' pour la référence. Les volumes bruts sont sensibles à cet écart.',
    );
  return box(
    'xp-series',
    el('h3', 'Comparer les deux périodes'),
    tiles(
      ['Période choisie', showGroup(left), denominator(left)],
      ['Période de référence', showGroup(right), denominator(right)],
      ['Écart', gap, 'Pour la même mesure, avec les mêmes filtres'],
    ),
    warnings.length ? el('p', warnings.join(' '), 'xp-warning') : null,
    note(
      'Référence du ' +
        exact(interval.from_ms, utc) +
        ' au ' +
        exact(interval.to_ms, utc) +
        '. Les groupes détaillés ci dessous portent sur la période choisie.',
    ),
  );
}

export function explore(main, ctx, target) {
  const root = box('xp');
  const zoneName = new Intl.DateTimeFormat().resolvedOptions().timeZone;
  const zone = select(
    'zone',
    {
      local: zoneName ? 'Heure locale · ' + zoneName : 'Heure locale',
      utc: 'Temps universel · UTC',
    },
    'local',
  );
  let utc = false,
    composing = false,
    participant = null,
    revision = 0,
    task = null;
  const scope = scoping(ctx.q);
  const from = input('startAt', 'datetime-local', '', { step: '0.001', required: true });
  const to = input('endAt', 'datetime-local', '', { step: '0.001', required: true });
  const firstDay = () => Math.floor(Date.now() / dayMs) * dayMs - 89 * dayMs;
  const tomorrow = () => firstDay() + 90 * dayMs;
  const datesPanel = detail('Période et heures');
  const periodName = datesPanel.querySelector('summary');
  const updatePeriod = () => {
    const show = (field) =>
      field.value
        ? field.value.slice(8, 10) +
          '/' +
          field.value.slice(5, 7) +
          ' à ' +
          (field.value.length > 16
            ? field.value.slice(11).replace(/:00(?:\.000)?$/, '')
            : field.value.slice(11)
          ).replace('.', ',')
        : 'à préciser';
    periodName.textContent = 'Période · du ' + show(from) + ' au ' + show(to) + (utc ? ' UTC' : '');
  };
  function dates(a, b) {
    from.value = stamp(a, utc);
    to.value = stamp(b, utc);
    from.original = { label: from.value, utc, ms: a };
    to.original = { label: to.value, utc, ms: b };
    updatePeriod();
  }
  for (const field of [from, to]) {
    field.addEventListener('input', () => {
      field.original = null;
      updatePeriod();
    });
    field.addEventListener('invalid', () => {
      datesPanel.open = true;
    });
  }
  dates(
    Math.max(firstDay(), Date.parse(ctx.q.from + 'T00:00Z')),
    Math.min(tomorrow(), Date.parse(ctx.q.to + 'T00:00Z') + dayMs),
  );
  if (target?.period) dates(target.period.from_ms, target.period.to_ms);
  const comparison = select(
    'referenceChoice',
    {
      none: 'Sans comparaison',
      previous: 'Période précédente',
      custom: 'Dates et heures au choix',
    },
    'none',
  );
  const a = input('referenceFrom', 'datetime-local', '', { step: '0.001', required: true });
  const b = input('referenceTo', 'datetime-local', '', { step: '0.001', required: true });
  const compareFields = box(
    'xp-fields',
    label('Comparer avec', comparison),
    label('Début de référence', a),
    label('Fin de référence', b),
  );
  for (const control of [a, b])
    control.addEventListener('input', () => {
      control.original = null;
    });
  function configureComparison() {
    compareFields.hidden = !composing;
    const show = composing && comparison.value === 'custom';
    for (const control of [a, b]) {
      control.disabled = !show;
      control.closest('label').hidden = !show;
    }
    if (show && !a.value && !b.value) {
      const x = ctx.prior
        ? Date.parse(ctx.prior.from + 'T00:00Z')
        : Math.max(firstDay(), Date.now() - 14 * dayMs);
      const y = ctx.prior ? Date.parse(ctx.prior.to + 'T00:00Z') + dayMs : x + 7 * dayMs;
      a.value = stamp(x, utc);
      b.value = stamp(y, utc);
      a.original = { label: a.value, utc, ms: x };
      b.original = { label: b.value, utc, ms: y };
    }
  }
  comparison.onchange = configureComparison;
  function previousBounds(q) {
    if (comparison.value === 'none') return null;
    const custom = comparison.value === 'custom';
    const from_ms = custom
      ? readStamp(a, utc)
      : q.from_ms - (Math.min(Date.now() + 1, q.to_ms) - q.from_ms);
    const to_ms = custom ? readStamp(b, utc) : q.from_ms;
    if (from_ms < firstDay() || from_ms > Date.now() || to_ms <= from_ms || to_ms > tomorrow())
      throw Error('reference');
    return { from_ms, to_ms };
  }
  const pin = box('xp-scope'),
    form = el('form', null, 'panel xp-form');
  form.autocomplete = 'off';
  const output = box('xp-output');
  const feedback = el('p', null, 'xp-feedback');
  feedback.setAttribute('role', 'status');
  const live = el('small', null, 'xp-help');
  const submit = el('button', 'Afficher les visites', 'primary');
  submit.type = 'submit';
  const mark = () => {
    ++revision;
    feedback.textContent = 'Sélection modifiée. Valide pour voir les résultats.';
    output.replaceChildren();
    live.textContent = '';
  };
  const builder = measureForm(scope, mark),
    search = findVisits(mark);
  const visits = button('Visites', () => selectMode(false)),
    stats = button('Créer une mesure', () => selectMode(true));
  const tabs = box('xp-tabs', visits, stats);
  tabs.setAttribute('role', 'group');
  tabs.setAttribute('aria-label', 'Type de lecture');
  function selectMode(on, load = true) {
    composing = on;
    visits.setAttribute('aria-pressed', String(!on));
    stats.setAttribute('aria-pressed', String(on));
    builder.set(on);
    search.set(!on);
    configureComparison();
    submit.textContent = on ? 'Calculer' : 'Afficher les visites';
    if (load) {
      mark();
      if (!on) form.requestSubmit();
    }
  }
  const clearPin = button('Tous les profils', () => pick(null), 'inline');
  function pick(id, load = true) {
    if (id && !codeOK(id)) return;
    participant = id;
    search.reset();
    if (id) {
      pin.replaceChildren(
        el('strong', 'Profil ' + identity(id)),
        button('Ouvrir le dossier', () => {
          try {
            const { from_ms, to_ms } = selected();
            ctx.openReader(id, { from_ms, to_ms });
          } catch {
            feedback.textContent = 'Vérifie la période et les filtres avant d’ouvrir le dossier.';
          }
        }),
        clearPin,
      );
      scope.clear();
    } else pin.replaceChildren();
    pin.hidden = !id;
    selectMode(false, load);
    if (load) focus(tabs);
  }
  pin.hidden = true;
  const presets = box(
    'xp-shortcuts',
    ...[1, 7, 30, 90].map((n) =>
      button(n === 1 ? '24 heures' : n + ' jours', () => {
        const now = Date.now();
        dates(Math.max(firstDay(), now - dayMs * n), now);
        mark();
      }),
    ),
  );
  const help = detail(
    'Comment lire ces visites',
    'Une visite commence quand l’application devient visible et finit quand elle passe en arrière plan. Une brève interruption peut réduire le temps actif sans ouvrir une autre visite.',
    'Chaque code suit un profil qui a accepté le relevé détaillé sur cet appareil. Les personnes sans compte peuvent participer. Les anciennes statistiques restent dans les autres rubriques.',
    'La période inclut le début et exclut la fin. Les visites sont classées par heure d’entrée. Quand elle manque, la première action sert à les situer. Les actions reçues en retard peuvent compléter une visite.',
    'Les heures viennent du téléphone. Un arrêt forcé peut laisser la sortie inconnue. Choisis UTC pour distinguer les deux occurrences d’une même heure au passage à l’heure d’hiver.',
    'Les données détaillées sont conservées 90 jours. Un code peut changer sans qu’une nouvelle personne ait installé Ihfaz. Le nombre de codes ne donne pas le nombre total de lecteurs.',
  );
  const clearFilters = button(
    'Effacer les filtres',
    () => {
      scope.clear();
      mark();
    },
    'inline',
  );
  scope.pane.append(clearFilters);
  add(
    datesPanel,
    box(
      'xp-fields xp-time',
      label('À partir du', from),
      label('Jusqu’au', to),
      label('Fuseau horaire', zone),
    ),
    box('line xp-range', presets, el('small', 'Fin exclue · 90 derniers jours disponibles')),
  );
  add(
    form,
    box('line', tabs, help),
    pin,
    datesPanel,
    builder.form,
    compareFields,
    search.pane,
    scope.pane,
    box('line xp-start', submit, feedback),
  );
  add(root, form, live, output);
  main.append(root);
  selectMode(false, false);
  form.addEventListener('input', mark);
  zone.onchange = () => {
    const previous = utc;
    utc = zone.value === 'utc';
    mark();
    for (const field of [from, to, a, b]) {
      if (!field.value) continue;
      try {
        const ms = readStamp(field, previous);
        field.value = stamp(ms, utc);
        field.original = { label: field.value, utc, ms };
      } catch (e) {
        field.value = '';
        field.original = null;
        feedback.textContent =
          e.message === 'overlap'
            ? 'Heure locale en double. Saisis la borne manquante en UTC.'
            : 'Heure non disponible. Saisis la borne manquante.';
      }
    }
    updatePeriod();
  };
  function selected() {
    const from_ms = readStamp(from, utc),
      to_ms = readStamp(to, utc);
    if (from_ms < firstDay() || to_ms > tomorrow() || to_ms <= from_ms || from_ms > Date.now())
      throw Error('date');
    return {
      from_ms,
      to_ms,
      filters: scope.read(),
      ...(participant ? { participant } : {}),
      ...(composing ? builder.options() : search.options()),
    };
  }
  const errors = {
    date: 'Choisis un début dans les 90 derniers jours et une fin plus tardive, au plus tard à minuit UTC ce soir.',
    interval:
      'Utilise des secondes entières. Choisis un intervalle positif et un délai total de 90 jours au maximum.',
    event:
      'Dans les filtres, choisis l’action à mesurer pour ne pas additionner des valeurs différentes.',
    version: 'Vérifie la version publique de l’app et le numéro de la version installée.',
    range:
      'Vérifie les bornes. Le maximum doit dépasser le minimum. Utilise des millisecondes ou des quantités entières.',
    reference:
      'La période de référence doit rester dans les 90 derniers jours. Tu peux choisir d’autres dates.',
    response: 'Le relevé reçu est incomplet. Relance la lecture.',
    overlap:
      'Cette heure existe deux fois lors du changement d’heure. Choisis UTC et saisis l’heure exacte.',
  };
  function validate(method, r, q) {
    if (
      r?.schema !== 1 ||
      !Array.isArray(r.items) ||
      r.items.length > q.limit ||
      r.from_ms !== q.from_ms ||
      r.to_ms !== q.to_ms ||
      !Number.isSafeInteger(r.asof_ms) ||
      !Number.isSafeInteger(r.through_ms) ||
      r.through_ms > q.to_ms ||
      (r.next != null &&
        (typeof r.next !== 'object' || Array.isArray(r.next) || r.next.asof_ms !== r.asof_ms))
    )
      throw Error('response');
    if (method === 'actions' && (r.participant !== q.participant || r.visit !== q.visit))
      throw Error('response');
    if (
      ['episodes', 'episode_search'].includes(method) &&
      r.items.some(
        (v) =>
          !codeOK(v.participant) ||
          (q.view !== 'participants' && !codeOK(v.visit)) ||
          (q.participant && v.participant !== q.participant),
      )
    )
      throw Error('response');
    if (
      method === 'explore' &&
      (r.metric !== q.metric || r.dimension !== q.dimension || r.aggregate !== q.aggregate)
    )
      throw Error('response');
  }
  async function request(method, q, accept, restore, reference) {
    const mine = ++revision;
    feedback.textContent = 'Lecture en cours…';
    const current = () => root.isConnected && revision === mine;
    const before = task;
    if (before) await before.catch(() => {});
    if (!current()) return;
    try {
      task = ctx.call(method, { p_query: q });
      const data = await task;
      if (!current()) return;
      validate(method, data, q);
      let other = null;
      if (reference) {
        const compareQuery = { ...q, ...reference, limit: 1, dimension: 'none' };
        delete compareQuery.cursor;
        task = ctx.call(method, { p_query: compareQuery });
        other = await task;
        if (!current()) return;
        validate(method, other, compareQuery);
      }
      feedback.textContent = '';
      accept(data, other);
      live.textContent =
        'Relevé du ' +
        exact(data.asof_ms, utc) +
        (data.through_ms < q.to_ms ? ' · Période encore en cours' : '') +
        (Object.keys(q.filters).length ? ' · ' + filterText(q.filters) : '');
    } catch (e) {
      if (!current()) return;
      feedback.textContent =
        e.status === 400
          ? 'Ces critères ne sont pas disponibles. Vérifie les heures et les filtres.'
          : (errors[e.message] ?? 'Lecture impossible. Vérifie la connexion et réessaie.');
      const back = restore ? button('Revenir à la liste', restore, 'inline') : null;
      output.replaceChildren(
        box(
          'line',
          button('Réessayer', () => request(method, q, accept, restore, reference)),
          back,
        ),
      );
    } finally {
      if (mine === revision) task = null;
    }
  }
  function read(
    method,
    base,
    previous = [],
    cursor = null,
    visit = null,
    back = null,
    scroll = false,
    reference = null,
  ) {
    const payload = {
      ...base,
      limit: ['episodes', 'episode_search'].includes(method) ? 15 : 30,
      ...(cursor ? { cursor } : {}),
    };
    const showList = () => read(method, base, previous, cursor, visit, back, true, reference);
    const showActions = (v) => {
      read(
        'actions',
        {
          from_ms: base.from_ms,
          to_ms: base.to_ms,
          filters: {},
          participant: v.participant,
          visit: v.visit,
        },
        [],
        null,
        v,
        showList,
        true,
      );
    };
    void request(
      method,
      payload,
      (r, other) => {
        const prev = button('Précédent', () =>
          read(method, base, previous.slice(0, -1), previous.at(-1), visit, back, true, reference),
        );
        const next = button('Suivant', () =>
          read(method, base, [...previous, cursor], r.next, visit, back, true, reference),
        );
        prev.disabled = previous.length === 0;
        next.disabled = !r.next;
        const control = box('xp-pager', prev, el('small', 'Page ' + (previous.length + 1)), next);
        const body = box('panel xp-data');
        if (method === 'episodes') {
          const header = box(
            'line',
            el('h2', participant ? 'Visites de ce profil' : 'Visites récentes'),
            el('small', 'De la plus récente à la plus ancienne'),
          );
          const what = note(
            'Choisis un code pour voir les autres visites de ce profil sur la période. « Voir » ouvre le détail.',
          );
          add(
            body,
            header,
            r.items.length ? what : null,
            r.items.length
              ? episodeRows(r.items, utc, showActions, pick)
              : note(
                  'Aucune visite détaillée pour cette sélection. Ce relevé commence avec le nouvel accord. Les autres rubriques conservent les bilans disponibles.',
                ),
          );
        } else if (method === 'episode_search') {
          body.append(visitFacts(r, base, pick));
          if (base.view === 'episodes' && r.items.length)
            body.append(episodeRows(r.items, utc, showActions, pick));
        } else if (method === 'actions') {
          add(
            body,
            el('h2', 'Actions dans cette visite'),
            r.items.length
              ? timeline(r.items, utc)
              : note(
                  'La visite n’est plus disponible. Le partage peut avoir été retiré depuis le relevé.',
                ),
          );
        } else {
          const analysis = measureReport(r, base, utc, pick);
          if (other) analysis.children[1].after(comparisonSummary(r, other, base, reference, utc));
          body.append(analysis);
        }
        if (previous.length || r.next) body.append(control);
        output.replaceChildren();
        if (visit && r.items.length) output.append(visitIntro(visit, utc, pick, back));
        else if (back) output.append(button('‹ Revenir à la liste', back, 'inline'));
        output.append(body);
        if (scroll) focus(output);
      },
      back,
      reference,
    );
  }
  function run(scroll) {
    try {
      const q = selected();
      output.replaceChildren();
      live.textContent = '';
      const reference = composing ? previousBounds(q) : null;
      read(
        composing ? 'explore' : q.measure ? 'episode_search' : 'episodes',
        q,
        [],
        null,
        null,
        null,
        scroll,
        reference,
      );
    } catch (e) {
      feedback.textContent = errors[e.message] ?? 'Vérifie la sélection.';
      if (e.message === 'date' || e.message === 'overlap') datesPanel.open = true;
      if (e.message === 'range') search.pane.open = true;
      if (e.message === 'event') scope.controls.event.focus();
    }
  }
  form.onsubmit = (e) => {
    e.preventDefault();
    run(true);
  };
  if (target?.code) {
    pick(target.code, false);
    if (target.event && Object.hasOwn(actions, target.event)) scope.set('event', target.event);
  }
  run(false);
}
