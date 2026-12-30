import {
  el,
  add,
  txt,
  block,
  box,
  meter,
  table,
  button,
  input,
  select,
  label,
  note,
  chart,
  tiles,
  tile,
  detail,
  time,
  day,
  span,
  fmt,
  percent,
  pct,
  display,
  areaNames,
  names,
  outcomes,
  codeNames,
  windowLabel,
  shift,
  days,
} from './commun.js';

const columns = {
  participants: [
    'Profils observés',
    'Un code de participation distinct avec au moins une action sur la période. Un changement de profil, une réinstallation ou un autre téléphone peuvent créer un nouveau code.',
    'Utilise ce chiffre pour suivre la couverture. Ne le présente pas comme un nombre de personnes.',
  ],
  visits: [
    'Visites',
    'Chaque ouverture au premier plan après une mise en arrière plan commence une visite. Une interruption brève suspend seulement le compteur.',
    'Compare leur fréquence au nombre de profils. Les visites commencées avant le premier jour sont exclues.',
  ],
  started: [
    'Séances démarrées',
    'Une séance distincte où le micro a été prêt ou qui a produit un bilan, même si le micro a été relancé plusieurs fois.',
    'Compare avec les séances terminées avant de modifier l’entrée dans une séance.',
  ],
  finished: [
    'Séances terminées',
    'Nombre de séances distinctes avec une fin observée. Une fin peut inclure une aide, un passage volontaire ou une sauvegarde difficile.',
    'Un bilan atteint ne signifie pas que le texte est mémorisé.',
  ],
  succeeded: [
    'Séances réussies',
    'Séances terminées dont tous les passages prévus ont été validés, sans saut observé.',
    'Examine aussi les blocages. Ce résultat ne démontre pas une mémorisation durable.',
  ],
  left: [
    'Départs en séance',
    'Sorties observées sans événement de fin pour la même séance pendant la période.',
    'Un passage en arrière plan ou une lecture qui continue hors de la période peut brouiller le résultat.',
  ],
  first_opens: [
    'Premières ouvertures',
    'Première ouverture mesurée de chaque profil. L’accord peut être donné longtemps après l’installation.',
    'Vérifie le début du parcours. Une ouverture ne prouve pas un téléchargement.',
  ],
  installs_seen: [
    'Installations observées',
    'Première participation observée une seule fois sur cette installation. Les mises à jour ne déclenchent pas ce signal une seconde fois.',
    'Compare la tendance aux chiffres Apple. Une réinstallation peut être comptée à nouveau.',
  ],
  first_sessions: [
    'Premières séances',
    'Première séance dont le micro est prêt ou qui a un bilan pour ce profil.',
    'Situe le moment où les participants essaient la récitation.',
  ],
  first_successes: [
    'Premières réussites',
    'Première séance avec tous les passages validés par ce profil.',
    'Compare plusieurs périodes. Il peut s’agir de lecteurs arrivés avant le début de la période.',
  ],
  guests: [
    'Mode invité',
    'Codes distincts actifs sans compte connecté sur cet appareil.',
    'Mesure les usages qui resteraient invisibles avec les seuls comptes.',
  ],
  accounts: [
    'Mode connecté',
    'Codes distincts avec activité alors qu’un compte était connecté.',
    'Plusieurs téléphones peuvent utiliser le même compte. Ces codes sont indépendants de la sauvegarde.',
  ],
  dau: [
    'Actifs sur un jour',
    'Codes distincts avec ouverture le dernier jour de la période.',
    'Si le dernier jour est aujourd’hui, les visites de ce soir manquent encore.',
  ],
  wau: [
    'Actifs sur sept jours',
    'Codes distincts ayant ouvert l’app dans les sept jours qui finissent à la date choisie.',
    'Compare des jours de semaine similaires. La fenêtre dépend des données encore conservées.',
  ],
  mau: [
    'Actifs sur trente jours',
    'Codes distincts ayant ouvert l’app durant les trente jours qui finissent à la date choisie.',
    'Donne une mesure de portée mensuelle qui exclut les installations sans participation.',
  ],
  average_ms: [
    'Durée moyenne',
    'Temps visible total divisé par le nombre de visites terminées, pauses exclues.',
    'Une visite longue peut faire monter la moyenne. Compare la médiane.',
  ],
  median_ms: [
    'Visite médiane',
    'La moitié des visites terminées dure au plus ce temps.',
    'Regarde la distribution pour distinguer le survol d’une séance complète.',
  ],
  p95_ms: [
    'Visites longues',
    'Durée sous laquelle se trouvent 95 % des visites terminées.',
    'Une visite longue peut être une lecture attentive ou un écran oublié.',
  ],
  average_gap_ms: [
    'Entre deux visites',
    'Intervalle moyen entre deux ouvertures du même profil dans les observations disponibles.',
    'Seuls les profils qui reviennent contribuent à cette durée.',
  ],
  median_gap_ms: [
    'Retour médian',
    'Médiane du délai entre deux ouvertures successives du même profil.',
    'Un délai court peut aussi traduire une interruption.',
  ],
  median_success_delay_ms: [
    'Délai médian',
    'Entre première ouverture observée et première réussite pour les profils dont ces deux points sont connus.',
    'Ce délai inclut le temps passé hors de l’application. Les profils sans réussite ne sont pas inclus.',
  ],
  interruptions: [
    'Visites interrompues',
    'Une visite sans fermeture repérée au prochain lancement ou lors d’un changement de profil.',
    'Ne conclus pas à un plantage. Vérifie les rapports d’erreur pour cette version.',
  ],
};
const labels = {
  site: 'Site public',
  connexion: 'Service de connexion',
  base: 'Base de données',
  veille: 'Fonctionnement de la veille',
  courriel: 'Courriels du service',
};
const states = {
  ok: 'Disponible',
  incident: 'Incident',
  inconnu: 'Inconnu',
  attention: 'À vérifier',
  vide: 'Aucune demande',
  pause: 'En pause',
};
const monitoringTargets = ['site', 'connexion', 'base', 'veille'];
const monitoringNames = { ...labels, veille: 'Surveillance interne' };
const monitorDate = new Intl.DateTimeFormat('fr-CA', {
  timeZone: 'America/Toronto',
  dateStyle: 'medium',
  timeStyle: 'medium',
});
const monitorTime = new Intl.DateTimeFormat('fr-CA', {
  timeZone: 'America/Toronto',
  timeStyle: 'medium',
});
function timeTag(timestamp, full = false) {
  const stamp = el('time', (full ? monitorDate : monitorTime).format(timestamp));
  stamp.dateTime = new Date(timestamp).toISOString();
  stamp.title = monitorDate.format(timestamp) + ' (Québec)';
  return stamp;
}
function monitoringPanel() {
  const link = el('a', 'Historique et alertes');
  link.href = 'https://dashboard.uptimerobot.com/monitors';
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  link.referrerPolicy = 'no-referrer';
  link.setAttribute('aria-label', 'Historique et alertes sur UptimeRobot, nouvel onglet');
  const heading = el('h2', 'Disponibilité des services');
  heading.id = 'uptime-heading';
  const panel = el('section', null, 'panel uptime');
  panel.setAttribute('aria-labelledby', heading.id);
  const body = box('uptime-body');
  body.id = 'uptime-readout';
  body.setAttribute('role', 'status');
  body.setAttribute('aria-live', 'polite');
  body.setAttribute('aria-atomic', 'true');
  return add(
    panel,
    box('line uptime-head', heading, link),
    body,
    txt(
      'UptimeRobot vérifie les services toutes les cinq minutes. Les heures du Québec indiquent quand Ihfaz a consulté ses résultats. « Actualiser » demande un relevé qui peut être conservé une minute.',
      'uptime-help',
    ),
  );
}

// Only this region is refreshed on a monitor response or when a reading
// expires. Its content is rebuilt exclusively from the validated fields.
export function showAvailability(host, snapshot, loading, now) {
  const status = box('uptime-stamp');
  const grid = box('uptime-grid');
  const limit = 15 * 60000;
  let next = Infinity,
    unknown = 0;
  const recent = snapshot && now - snapshot.asOf <= limit;
  for (const target of monitoringTargets) {
    const row = snapshot?.checks.find((c) => c.cible === target);
    const hasDate = Number.isFinite(row?.vu);
    const fresh = recent && hasDate && now - row.vu <= limit;
    const state = fresh ? row.etat : 'inconnu';
    if (state === 'inconnu') unknown++;
    else next = Math.min(next, row.vu + limit + 1);
    const light = el('span', null, 'uptime-light');
    light.setAttribute('aria-hidden', 'true');
    const when = el('small');
    if (hasDate) add(when, 'Consulté à ', timeTag(row.vu), fresh ? '' : ' · Expiré');
    else when.textContent = loading ? 'Consultation en cours…' : 'Aucun horaire reçu';
    const card = box(
      'uptime-card',
      el('h3', monitoringNames[target]),
      box('uptime-result', light, el('strong', states[state])),
      when,
    );
    card.dataset.target = target;
    card.dataset.state = state;
    grid.append(card);
  }
  if (loading) status.textContent = 'Lecture des contrôles extérieurs…';
  else if (!snapshot)
    status.textContent = 'Relevé extérieur indisponible. Utilise « Actualiser » pour réessayer.';
  else {
    add(status, 'Relevé du ', timeTag(snapshot.asOf, true));
    if (!recent) status.append(' · Relevé trop ancien. Utilise « Actualiser ».');
    else if (unknown) status.append(' · Un état inconnu ne confirme ni panne ni disponibilité.');
  }
  host.dataset.phase = loading ? 'loading' : snapshot ? 'ready' : 'unavailable';
  host.replaceChildren(status, grid);
  return next;
}

const mailMetrics = [
  ['demandes', 'Demandes d’envoi'],
  ['livres', 'Remis aux serveurs'],
  ['temporaires', 'Refus temporaires'],
  ['definitifs', 'Refus définitifs'],
  ['bloques', 'Bloqués'],
  ['invalides', 'Adresses invalides'],
];
function deliveryPanel() {
  const title = el('h2', 'Remise des courriels');
  title.id = 'delivery-heading';
  const body = box('delivery-body');
  body.id = 'delivery-readout';
  const panel = el('section', null, 'panel delivery');
  panel.setAttribute('aria-labelledby', title.id);
  return add(
    panel,
    box('line', title, el('small', 'Brevo · 30 jours calendaires en UTC')),
    body,
    txt(
      'Les chiffres couvrent les courriels de service, dont les codes de connexion. Une remise signifie que le serveur du destinataire a accepté le message. Elle ne garantit pas sa présence dans la boîte de réception.',
      'delivery-help',
    ),
    detail(
      'Comprendre les chiffres',
      'Une demande correspond à un envoi demandé au service. Un refus temporaire peut donner lieu à une nouvelle tentative. Un refus définitif indique que le serveur a rejeté le message de façon permanente.',
      'Les messages bloqués sont arrêtés par le service. Les adresses invalides sont comptées séparément. Ces catégories peuvent se recouper.',
      'Un écart entre demandes et remises ne suffit pas pour conclure à une panne ou mesurer un retard. Les chiffres de la journée en cours peuvent évoluer.',
      'Ce relevé est indépendant des filtres de visite et des quatre contrôles de disponibilité. « Actualiser » peut réutiliser les chiffres de la dernière minute.',
    ),
  );
}
function deliveryTable(rows, archive = false) {
  return table(
    ['Jour UTC', ...(archive ? ['Ancien état'] : []), ...mailMetrics.map(([, name]) => name)],
    rows.map((row) => [
      day(row.jour, true),
      ...(archive ? [states[row.etat] ?? 'Inconnu'] : []),
      ...mailMetrics.map(([key]) => fmt(row[key])),
    ]),
  );
}
function archivedDelivery(signals, covered) {
  // Keep the historical channel separate. Never combine or add two snapshots
  // of a single date, even when the optional current reading is unavailable.
  const archived = new Map();
  for (const row of [...(signals?.history ?? []), ...(signals?.last ?? [])]) {
    if (
      row?.cible !== 'courriel' ||
      row.source !== 'brevo' ||
      covered.has(row.jour) ||
      typeof row.jour !== 'string' ||
      !/^\d{4}-\d\d-\d\d$/.test(row.jour) ||
      !mailMetrics.every(
        ([k]) => Number.isSafeInteger(row[k]) && row[k] >= 0 && row[k] <= 2147483647,
      )
    )
      continue;
    archived.set(row.jour, row);
  }
  if (!archived.size) return null;
  const rows = [...archived.values()].sort((a, b) => b.jour.localeCompare(a.jour));
  const result = detail(
    'Archives internes',
    'Les anciennes observations sont conservées à part. Les dates déjà reçues dans le rapport du service ne sont pas répétées. Ces archives sont exclues des totaux.',
    deliveryTable(rows, true),
  );
  result.classList.add('delivery-archive');
  return result;
}
function missingDates(snapshot, covered) {
  const periods = [];
  let start;
  for (let i = 0; i <= 30; i++) {
    const d = shift(snapshot.from, i);
    if (i < 30 && !covered.has(d)) start ??= d;
    else if (start) {
      const end = shift(d, -1);
      periods.push(
        start === end ? day(start, true) : 'Du ' + day(start, true) + ' au ' + day(end, true),
      );
      start = null;
    }
  }
  return periods;
}
export function showDelivery(host, snapshot, loading, now, signals) {
  const deadline = snapshot ? snapshot.asOf + 45 * 60000 : 0;
  const stale = snapshot && now > deadline;
  const status = box('delivery-status');
  status.setAttribute('role', 'status');
  status.setAttribute('aria-live', 'polite');
  const rows = snapshot?.days ?? [];
  const covered = new Set(rows.map((row) => row.jour));
  const phase = loading
    ? 'loading'
    : !snapshot
      ? 'unavailable'
      : stale
        ? 'stale'
        : rows.length
          ? 'ready'
          : 'empty';
  host.dataset.phase = phase;
  host.replaceChildren(status);
  if (loading) {
    status.textContent = 'Consultation du rapport de remise…';
    return Infinity;
  }
  if (!snapshot) {
    status.textContent = 'Rapport de remise indisponible. Utilise « Actualiser » pour réessayer.';
  } else {
    const period = 'Du ' + day(snapshot.from, true) + ' au ' + day(snapshot.to, true) + ' inclus';
    const count =
      rows.length === 1 ? '1 jour reçu sur 30' : fmt(rows.length) + ' jours reçus sur 30';
    add(
      status,
      el('strong', period + ' · ' + count),
      add(
        el('small'),
        stale ? 'Ancien relevé du ' : 'Relevé du ',
        timeTag(snapshot.asOf, true),
        ' (heure du Québec)',
      ),
    );
    if (stale)
      status.append(
        txt(
          'Ce relevé a plus de 45 minutes. Actualise les chiffres avant de décider.',
          'delivery-warning',
        ),
      );
    if (!rows.length) {
      status.append(
        txt('Aucun rapport reçu pour cette période. Le nombre d’envois reste inconnu.'),
      );
    } else {
      const latest = rows[0];
      const latestDay = day(latest.jour, true);
      const context =
        latest.jour === snapshot.to
          ? 'Dernier jour disponible · ' + latestDay + ' (journée en cours lors du relevé).'
          : 'Aucun chiffre pour le ' +
            day(snapshot.to, true) +
            '. Dernier jour disponible · ' +
            latestDay +
            '.';
      status.append(txt(context, 'delivery-latest'));
      const totals = box('delivery-totals');
      totals.setAttribute('aria-label', 'Totaux des jours reçus uniquement');
      for (const [key, name] of mailMetrics) {
        const value = rows.reduce((acc, row) => acc + row[key], 0);
        const card = box('delivery-count', el('span', name), el('strong', fmt(value)));
        card.dataset.metric = key;
        totals.append(card);
      }
      host.append(txt('Totaux des jours reçus uniquement', 'delivery-caption'), totals);
      const daily = detail('Voir les chiffres par jour', deliveryTable(rows));
      daily.classList.add('delivery-daily');
      host.append(daily);
      if (covered.size < 30)
        host.append(
          detail(
            'Jours sans rapport (' + (30 - covered.size) + ')',
            'Ces dates sont absentes du relevé et ne comptent pas comme des zéros.',
            ...missingDates(snapshot, covered),
          ),
        );
    }
  }
  const archive = archivedDelivery(signals, covered);
  if (archive) host.append(archive);
  return snapshot && !stale ? deadline + 1 : Infinity;
}
const issueNames = {
  fatal: 'Erreur bloquante',
  exception: 'Erreur imprévue',
  native_crash: 'Plantage signalé par iOS',
  font: 'Chargement de la police',
  database: 'Livre indisponible',
  network: 'Réseau',
  microphone: 'Microphone',
  auth: 'Connexion',
  backup: 'Sauvegarde',
  restore: 'Restauration',
};
const metric = (i, name, r) =>
  r === undefined
    ? i?.events?.find((e) => e.name === name)
    : i?.outcomes?.find((e) => e.name === name && e.result === r);
const n = (i, name, r) => metric(i, name, r)?.n ?? 0;
const safeDiv = (a, b) => (Number.isFinite(a) && b > 0 ? a / b : null);
const answer = (value, empty) => (empty ? 'Aucune mesure' : fmt(value));
const sum = (rows, key) => rows.reduce((s, r) => s + (r[key] ?? 0), 0);
function breakdown(i, dim, ctx) {
  const rows = i.breakdown.filter((r) => r.dimension === dim);
  const panel = block(codeNames[dim]);
  const max = Math.max(1, ...rows.map((r) => r.visits));
  if (!rows.length) panel.append(txt('Aucune visite pour ce critère.', 'empty'));
  for (const r of rows.slice(0, 10))
    panel.append(
      meter(display(dim, r.label), r.visits, max, fmt(r.visits) + ' visites', () =>
        ctx.filter(dim, r.label),
      ),
    );
  if (rows.length)
    panel.append(
      detail(
        'Explorer les groupes',
        txt(
          'Choisis une valeur pour filtrer les visites. Une visite peut figurer sur plusieurs lignes.',
        ),
        table(
          ['Valeur', 'Profils', 'Visites', 'Séances'],
          rows.map((r) => [
            button(display(dim, r.label), () => ctx.filter(dim, r.label), 'inline'),
            fmt(r.participants),
            fmt(r.visits),
            fmt(r.sessions),
          ]),
        ),
      ),
    );
  return panel;
}
function actions(i, keys, ctx, title = 'Actions observées') {
  const data = keys.map((k) => metric(i, k)).filter(Boolean);
  const panel = block(
    title,
    txt('Choisis une action pour retrouver les visites qui la contiennent.'),
  );
  const before = ctx.report.old?.insights;
  const rows = data.map((r) => [
    button(names[r.name] ?? r.name, () => ctx.filter('event', r.name), 'inline'),
    fmt(r.n),
    ...(before ? [before.totals.events ? fmt(n(before, r.name)) : 'Aucune mesure'] : []),
    fmt(r.participants),
    fmt(r.visits),
    fmt(r.sessions),
    span(r.median_ms),
  ]);
  panel.append(
    table(
      [
        'Action',
        'Nombre',
        ...(before ? ['Comparaison'] : []),
        'Profils',
        'Visites',
        'Séances',
        'Délai médian',
      ],
      rows,
      'Aucune de ces actions reçue pour la sélection.',
    ),
  );
  const details = i.outcomes.filter((r) => keys.includes(r.name) && r.result);
  if (details.length)
    panel.append(
      detail(
        'Décomposer les résultats',
        table(
          ['Action', 'Résultat', 'Nombre', 'Profils', 'Délai moyen'],
          details.map((r) => [
            button(
              names[r.name] ?? r.name,
              () =>
                ctx.applied({
                  ...ctx.q,
                  filters: { ...ctx.q.filters, event: r.name, result: r.result },
                }),
              'inline',
            ),
            outcomes[r.result] ?? r.result,
            fmt(r.n),
            fmt(r.participants),
            span(r.average_ms),
          ]),
        ),
      ),
    );
  return panel;
}
function acquisition(v, { report: r, q, prior }) {
  const a = r.sources,
    b = r.old?.sources;
  if (!a) {
    v.append(
      note(
        'Rapport Apple indisponible',
        'La lecture du rapport a échoué. Actualise la page ou consulte la fiabilité.',
        null,
        'warn',
      ),
    );
    return;
  }
  const team = (d, k) => d?.sources.find((t) => t.source === k);
  const value = (d, key, group) =>
    team(d, group) ? (d.totals.find((r) => r.metric === key)?.n ?? 0) : null;
  const metricTile = (k, group, title, definition, decision) => {
    const now = value(a, k, group),
      source = team(a, group),
      old =
        prior &&
        source?.reported_days === days(q.from, q.to) &&
        team(b, group)?.reported_days === days(prior.from, prior.to)
          ? value(b, k, group)
          : null;
    return tile(
      title,
      fmt(now),
      source
        ? fmt(source.reported_days) + ' jours reçus sur ' + days(q.from, q.to)
        : 'Aucun rapport reçu',
      definition,
      decision,
      now,
      old,
      prior,
    );
  };
  v.append(
    tiles(
      metricTile(
        'first_download',
        'downloads',
        'Premiers téléchargements',
        'Premiers téléchargements comptés par Apple, y compris sans création de compte.',
        'Ne les additionne pas aux téléchargements répétés. Les bêtas privées restent à part.',
      ),
      metricTile(
        'redownload',
        'downloads',
        'Nouveaux téléchargements',
        'Nouvelles installations signalées par Apple après un premier téléchargement.',
        'Un changement d’iPhone peut expliquer une partie du total.',
      ),
      metricTile(
        'product_view',
        'discovery',
        'Fiche consultée',
        'Ouvertures de la fiche de l’app. Une personne peut ouvrir la fiche plusieurs fois.',
        'Compare les visites de la fiche avant et après un changement de présentation.',
      ),
      tile(
        'Conversion officielle',
        'Indisponible',
        'Impressions uniques requises',
        'Apple déduplique les impressions sur la période. La somme des lignes par jour ou par pays ne donne pas ce total.',
        'Consulte le taux publié par Apple pour la même période avant de comparer des visuels.',
      ),
    ),
  );
  if (!team(a, 'downloads'))
    v.append(
      note(
        'La boutique n’a transmis aucun relevé pour ces dates',
        'La version privée dans TestFlight ne donne pas un nombre de ventes ou de téléchargements publics. Les appareils observés sont décomptés dans Utilisateurs.',
      ),
    );
  const trend = (source, key) =>
    source?.trend.filter((x) => x.metric === key).map((x) => ({ d: x.d, v: x.n })) ?? [];
  const values = (source, key, range) => {
    if (!source || !range) return [];
    const map = new Map(trend(source, key).map((r) => [r.d, r.v]));
    return Array.from({ length: days(range.from, range.to) }, (_, i) => {
      const d = shift(range.from, i);
      return { d, v: map.get(d) ?? null };
    });
  };
  if (team(a, 'downloads')) {
    const panel = box('');
    const mode = select(
      'frequency',
      { day: 'Par jour', week: 'Par semaine', month: 'Par mois' },
      'day',
    );
    const group = (source, range) => {
      const list = values(source, 'first_download', range);
      if (mode.value === 'day') return list;
      const data = new Map();
      for (const row of list) {
        const monday = shift(row.d, -((new Date(row.d).getUTCDay() + 6) % 7));
        const d = mode.value === 'week' ? monday : row.d.slice(0, 7) + '-01';
        const g = data.get(d) ?? { d, v: null };
        if (row.v !== null) g.v = (g.v ?? 0) + row.v;
        data.set(d, g);
      }
      return [...data.values()];
    };
    const render = () =>
      panel.replaceChildren(
        chart('Premiers téléchargements', group(a, q), {
          field: 'v',
          label: (r) => day(r.d),
          compare: group(b, prior),
          explain:
            'Somme des jours reçus. Les semaines commencent le lundi et les mois le premier. Un intervalle incomplet peut sous estimer le total.',
        }),
      );
    mode.onchange = render;
    render();
    v.append(label('Regrouper le graphique', mode), panel);
  }
  const channels = {
    search: 'Recherche',
    browse: 'Navigation',
    app: 'Autre application',
    web: 'Web',
    clip: 'Extrait d’app',
    institution: 'Établissement',
    unknown: 'Non précisé',
    all: 'Ensemble',
  };
  const region = new Intl.DisplayNames(['fr'], { type: 'region' });
  v.append(
    box(
      'pair',
      block(
        'Origine des téléchargements',
        table(
          ['Origine', 'Premiers téléchargements'],
          a.channels.map((t) => [channels[t.channel] ?? 'Autre', fmt(t.n)]),
        ),
      ),
      block(
        'Pays visibles',
        table(
          ['Pays', 'Premiers téléchargements'],
          a.countries.map((t) => [
            t.country === 'ZZ' ? 'Non précisé' : region.of(t.country),
            fmt(t.n),
          ]),
        ),
        txt(
          'Les pays sous cinq premiers téléchargements sur une journée sont masqués avant stockage. Les totaux les incluent.',
        ),
      ),
    ),
  );
  const sources = {
    downloads: 'Téléchargements',
    discovery: 'Découverte',
    preorders: 'Précommandes',
    reviews: 'Avis',
    beta_crashes: 'Plantages TestFlight',
    beta_feedback: 'Retours TestFlight',
  };
  v.append(
    block(
      'Couverture des rapports Apple',
      table(
        ['Rapport', 'Jours reçus', 'Dernier jour connu'],
        Object.entries(sources).map(([k, name]) => [
          name,
          team(a, k)?.reported_days ?? 'Indisponible',
          team(a, k) ? day(team(a, k).latest, true) : 'En attente',
        ]),
      ),
    ),
  );
}
function retention(v, { q, report: r, applied, earliest }) {
  const i = r.insights,
    ret = i.retention,
    entry = ret.selected,
    before = r.old?.insights?.retention.selected;
  const daysInput = (k, v) => input(k, 'date', v, { min: earliest, max: q.to, required: true });
  const from = daysInput('cohort_from', q.cohort_from ?? q.from),
    to = daysInput('cohort_to', q.cohort_to ?? q.to);
  const anchor = select(
    'anchor',
    {
      open: 'Première ouverture mesurée',
      session: 'Première séance',
      success: 'Première réussite',
    },
    ret.anchor,
  );
  const mode = select(
    'kind',
    { exact: 'À cette échéance', range: 'Dans un intervalle', since: 'À partir de cette échéance' },
    ret.kind,
  );
  const unit = select(
    'unit',
    {
      days: 'Jours',
      hours: 'Heures',
      minutes: 'Minutes',
      weeks: 'Semaines de 7 jours',
      months: 'Mois de 30 jours',
    },
    'days',
  );
  const factors = { days: 1440, hours: 60, minutes: 1, weeks: 10080, months: 43200 };
  const delay = input('delay', 'number', 0, { min: 0, step: 'any', required: true });
  const width = input('width', 'number', 1, { min: 0, step: 'any', required: true });
  const widthLabel = label('Pendant', width);
  const helper = txt(''),
    errors = txt('', 'error');
  let scale = 1440;
  const convert = (a, b) => {
    delay.value = String(a / scale);
    width.value = String(b / scale);
  };
  if (ret.delay_min % 60 || ret.width_min % 60) unit.value = 'minutes';
  scale = factors[unit.value];
  convert(ret.delay_min, ret.width_min);
  function hint() {
    widthLabel.hidden = width.disabled = mode.value !== 'range';
    const start = Math.round(Number(delay.value) * scale),
      end = start + (mode.value === 'range' ? Math.round(Number(width.value) * scale) : scale);
    helper.textContent =
      'Autre ouverture entre ' +
      fmt(start / 60, 3) +
      ' et ' +
      fmt(end / 60, 3) +
      ' heures après le départ, fin exclue.';
    if (mode.value === 'since')
      helper.textContent =
        'Autre ouverture au moins ' +
        fmt(start / 60, 3) +
        ' heures après le départ, jusqu’à la fin de la période.';
  }
  if (ret.kind === 'exact' && ret.width_min !== scale) {
    const match = Object.entries(factors).find(([, v]) => v === ret.width_min);
    if (match) {
      unit.value = match[0];
      scale = match[1];
      convert(ret.delay_min, ret.width_min);
    } else mode.value = 'range';
  }
  unit.onchange = () => {
    const old = scale;
    scale = factors[unit.value];
    convert(+delay.value * old, +width.value * old);
    hint();
  };
  mode.onchange = delay.oninput = width.oninput = hint;
  hint();
  const form = el('form', null, 'retention-form');
  const submit = el('button', 'Calculer', 'primary');
  submit.type = 'submit';
  const quick = box('quick');
  for (const [name, min, duration] of [
    ['J1', 1440, 1440],
    ['J7', 10080, 1440],
    ['J30', 43200, 1440],
    ['30 h', 1800, 60],
    ['36 h', 2160, 60],
    ['Semaine 1', 10080, 10080],
    ['Mois 1', 43200, 43200],
  ]) {
    quick.append(
      button(
        name,
        () => {
          mode.value = 'exact';
          scale = duration;
          unit.value = Object.entries(factors).find((x) => x[1] === duration)[0];
          convert(min, duration);
          hint();
          form.requestSubmit();
        },
        'chip',
      ),
    );
  }
  form.append(
    quick,
    box(
      'fields three',
      label('Premier événement', anchor),
      label('Arrivés du', from),
      label('Au', to),
    ),
    box(
      'fields four',
      label('Retour', mode),
      label('Unité', unit),
      label('Après', delay),
      widthLabel,
    ),
    box('line', helper, submit),
    errors,
  );
  form.onsubmit = (e) => {
    e.preventDefault();
    const raw = [+delay.value * scale, mode.value === 'range' ? +width.value * scale : scale];
    const [start, duration] = raw.map(Math.round);
    if (from.value > to.value || to.value > q.to) {
      errors.textContent = 'Vérifie la période d’arrivée.';
      return;
    }
    if (
      raw.some(
        (v, index) =>
          Math.abs(v - Math.round(v)) > 0.00001 && (index === 0 || mode.value === 'range'),
      )
    ) {
      errors.textContent =
        'La précision minimale est une minute. Choisis une valeur entière en minutes.';
      return;
    }
    if (
      start < 0 ||
      start >= 129600 ||
      !duration ||
      duration > 129600 ||
      (mode.value !== 'since' && start + duration > 129600)
    ) {
      errors.textContent = 'Choisis une fenêtre positive comprise dans les 90 jours disponibles.';
      return;
    }
    void applied({
      ...q,
      cohort_from: from.value,
      cohort_to: to.value,
      retention: { anchor: anchor.value, kind: mode.value, delay_min: start, width_min: duration },
    });
  };
  const rate = entry.eligible ? (entry.returned / entry.eligible) * 100 : null;
  const oldRate = before?.eligible ? (before.returned / before.eligible) * 100 : null;
  const count = entry.eligible + entry.immature;
  const text = entry.eligible ? percent(rate) : entry.immature ? 'Trop récent' : 'Aucun groupe';
  const period = 'Départ du ' + day(i.cohort_from) + ' au ' + day(i.cohort_to);
  const comparison =
    oldRate != null && rate != null
      ? fmt(rate - oldRate) + ' points d’écart avec la comparaison.'
      : '';
  v.append(
    block(
      'Choisir une échéance',
      form,
      detail(
        'Comment ça marche',
        'À 1,25 jour, la fenêtre quotidienne va de 30 à 54 heures. Choisis le raccourci 30 h pour voir uniquement la tranche de 30 à 31 heures, ou indique une largeur en minutes.',
        'Un retour est une autre ouverture. Les filtres concernent la visite de départ. Les jours et semaines sont des durées écoulées. Un mois de suivi correspond à 30 jours.',
      ),
    ),
    tiles(
      tile(
        'Taux de retour',
        text,
        period,
        'Retours divisés par les profils qui ont eu le temps de revenir. Chaque code compte au plus une fois.',
        comparison || 'Les profils trop récents sont exclus du calcul.',
      ),
      tile(
        'Retours',
        fmt(entry.returned),
        'Sur ' + fmt(entry.eligible) + ' profils évaluables',
        'Au moins une nouvelle ouverture dans la fenêtre choisie.',
        'Le même profil peut revenir plusieurs jours de suite.',
        entry.returned,
        before?.returned,
        r.old?.board,
      ),
      tile(
        'Trop récents',
        fmt(entry.immature),
        'Sur ' + fmt(count) + ' profils',
        'Le délai ou la fin de l’intervalle dépasse la dernière heure observée.',
        'Reviens quand les profils ont eu le temps de revenir.',
      ),
    ),
  );
  if (entry.eligible > 0 && entry.eligible < 30)
    v.append(
      note(
        'Petit groupe',
        'Avec ' +
          fmt(entry.eligible) +
          ' profils, une personne représente ' +
          pct(1, entry.eligible) +
          ' du taux. Ce résultat est descriptif.',
        '',
        'warn',
      ),
    );
  const line = (d) =>
    d?.retention.daily.map((x) => ({
      ...x,
      rate: x.eligible ? (x.returned * 100) / x.eligible : null,
    })) ?? [];
  v.append(
    chart('Retours par jour écoulé', line(i), {
      field: 'rate',
      maximum: 100,
      format: percent,
      label: (x) => 'J' + x.day,
      compare: line(r.old?.insights),
      empty: 'Aucune journée complète à comparer pour ce groupe.',
      explain:
        'Chaque point couvre une journée entière. Le dernier délai disponible varie selon la date d’arrivée. Les jours sans recul restent vides.',
    }),
    block(
      'Groupes par date de départ',
      table(
        ['Départ', 'Évaluables', 'Retours', 'Trop récents', 'Taux'],
        i.cohorts.map((c) => [
          day(c.d, true),
          fmt(c.eligible),
          fmt(c.returned),
          fmt(c.immature),
          c.eligible ? pct(c.returned, c.eligible) : 'Trop récent',
        ]),
      ),
    ),
  );
}

function services(b) {
  const h = b.health;
  return block(
    'Contrôles hébergés',
    ...h.services.map((s) => {
      const healthy = s.etat === 'ok' && h.actif;
      return box(
        'service',
        el('span', null, 'led ' + (healthy ? '' : 'offline')),
        box(
          'grow',
          el('strong', labels[s.service] ?? s.service),
          el('small', time(s.dernier_controle)),
        ),
        el('span', h.actif ? (states[s.etat] ?? 'Inconnu') : 'Arrêté', healthy ? 'mint' : 'amber'),
      );
    }),
    txt(
      'Le site et le service de connexion sont contrôlés toutes les cinq minutes. Une réponse ne prouve pas la livraison du courriel.',
    ),
  );
}
function reliability(v, ctx) {
  const { board: b, diag: d, signals: s, insights: i } = ctx.report;
  v.append(
    monitoringPanel(),
    deliveryPanel(),
    txt(
      'Les contrôles des services sont indépendants des filtres de visite. Les diagnostics de l’application couvrent au plus les 30 derniers jours.',
    ),
  );
  const h = b.health;
  const recent = d
    ? 'Du ' + day(d.from) + ' au ' + day(d.to)
    : ctx.q.to < shift(ctx.today, -29)
      ? 'Période hors historique disponible'
      : 'Lecture impossible';
  const crashes = d?.items.filter((x) => x.kind === 'native_crash') ?? [];
  const partial = d?.truncated;
  v.append(
    tiles(
      tile(
        'Entretien de la base',
        b.purge ? 'À jour' : 'À vérifier',
        'Dernier bilan interne',
        'Ce contrôle indique si le nettoyage des anciennes données a été effectué récemment.',
        'Consulte les contrôles extérieurs pour vérifier la disponibilité de la base.',
      ),
      tile(
        'Pannes signalées',
        d ? fmt(d.total) : 'Indisponible',
        recent,
        'Nombre de diagnostics techniques reçus avec accord. Plusieurs incidents peuvent concerner le même profil.',
        'Zéro rapport ne garantit pas que tout fonctionne. Une panne avant ouverture peut ne jamais remonter.',
      ),
      tile(
        'Plantages iOS',
        d ? (partial ? 'Au moins ' : '') + fmt(sum(crashes, 'n')) : 'Indisponible',
        'Rapports système reçus',
        'Signaux fournis par iOS après une panne. Leur date est celle de fin du relevé système. Les changements de profil et de version peuvent limiter la couverture.',
        'Une sortie de l’app et une séance interrompue ne sont pas assimilées à une panne.',
      ),
    ),
  );
  const checks = h.services.map((x) => [
    labels[x.service] ?? 'Autre',
    fmt(x.controles_24h),
    fmt(x.erreurs_24h),
    x.controles_24h ? pct(x.controles_24h - x.erreurs_24h, x.controles_24h) : 'Sans relevé',
    x.motif ?? '',
  ]);
  v.append(
    block(
      'Contrôles internes sur 24 heures',
      table(['Service', 'Réponses', 'Échecs', 'Réussite', 'Observation'], checks),
      detail(
        'Historique des contrôles',
        table(
          ['Date', 'Service', 'Contrôles', 'Échecs', 'Inconnus'],
          (h.historique ?? []).map((r) => [
            day(r.jour),
            labels[r.service],
            fmt(r.controles),
            fmt(r.erreurs),
            fmt(r.inconnus),
          ]),
        ),
      ),
    ),
  );
  const incidents = [
    ...(h.incidents ?? []).map((x) => ({ ...x, source: 'Hébergeur' })),
    ...(s?.incidents ?? []).map((x) => ({
      ...x,
      service: x.cible,
      source: x.source === 'brevo' ? 'Courriel' : 'Extérieur',
    })),
  ].sort((a, b) => b.debut.localeCompare(a.debut));
  v.append(
    block(
      'Incidents enregistrés sur 30 jours',
      table(
        ['Origine', 'Service', 'Détection', 'Retour à la normale', 'Durée observée'],
        incidents.map((x) => [
          x.source,
          labels[x.service],
          time(x.debut),
          x.fin ? time(x.fin) : 'À confirmer',
          x.fin ? span(Date.parse(x.fin) - Date.parse(x.debut)) : 'En cours',
        ]),
        'Aucun incident remonté par les sources reliées.',
      ),
      txt(
        'Le début correspond à la première détection. Les relevés instantanés ne complètent pas cet historique. Consulte « Historique et alertes » pour les incidents de la surveillance extérieure.',
      ),
    ),
  );
  if (d) {
    const tableNames = [
      'Jour',
      'Incident',
      'Version',
      'Numéro de version',
      'Type',
      'Signaux',
      'Profils',
      'Repère',
    ];
    v.append(
      block(
        'Diagnostics de l’application',
        txt(recent + '. Les mesures ne permettent pas de retrouver un nom ou un verset.'),
        table(
          tableNames,
          d.items.map((x) => [
            day(x.d),
            issueNames[x.kind] ?? 'Autre',
            x.version,
            fmt(x.build),
            display('device', x.device),
            fmt(x.n),
            fmt(x.affected),
            x.code || 'Aucun',
          ]),
          'Aucun diagnostic reçu pour ces dates.',
        ),
        txt(
          'Un repère regroupe des erreurs similaires sur une même version de l’app. Un même profil peut figurer dans plusieurs groupes.' +
            (d.truncated ? ' Seuls les 200 groupes les plus fréquents sont affichés.' : ''),
        ),
      ),
    );
  }
  if (i)
    v.append(
      actions(
        i,
        [
          'startup',
          'login_request',
          'login_code',
          'login_result',
          'network',
          'backup',
          'restore',
          'app_interrupted',
        ],
        ctx,
        'Signaux des parcours autorisés',
      ),
    );
  if (i?.limit) {
    const cap = i.limit;
    v.append(
      block(
        'Capacité de collecte',
        meter(
          'Stockage des parcours',
          cap.bytes,
          cap.capacity_bytes,
          fmt(cap.bytes / 1e6) + ' sur ' + fmt(cap.capacity_bytes / 1e6) + ' Mo',
        ),
        meter(
          'Actions reçues aujourd’hui',
          cap.today_events,
          cap.event_limit,
          fmt(cap.today_events) + ' sur ' + fmt(cap.event_limit),
        ),
        d
          ? meter(
              'Stockage des pannes',
              d.bytes,
              d.capacity_bytes,
              fmt(d.bytes / 1e6) + ' sur ' + fmt(d.capacity_bytes / 1e6) + ' Mo',
            )
          : txt('Stockage des pannes indisponible.'),
        txt(
          'L’alerte de stockage se déclenche à ' +
            fmt(cap.warning_percent) +
            ' %. Les plafonds quotidiens sont répartis en groupes. Un groupe peut saturer avant le total, ce qui retarde les mesures.',
        ),
        button('Estimer le prochain palier', () => ctx.navigate(11), 'inline'),
      ),
    );
  }
}
export function show(v, index, ctx) {
  const { report: r, q, prior, navigate } = ctx;
  const b = r.board,
    old = r.old?.board,
    i = r.insights,
    o = r.old?.insights;
  const has = !!i?.totals.events,
    compare = !!o?.totals.events;
  const t = i?.totals ?? {},
    prev = o?.totals ?? {};

  const get = (k) => {
    const [title, definition, decision] = columns[k],
      duration = k.endsWith('_ms');
    const value = t[k],
      before = prev[k];
    const scope = duration
      ? 'Visites mesurées'
      : k === 'mau' || k === 'dau' || k === 'wau'
        ? 'Fin au ' + day(q.to)
        : 'Profils participants';
    const canShow = has || (['mau', 'wau', 'dau'].includes(k) && value > 0);
    return tile(
      title,
      !i ? 'Indisponible' : !canShow ? 'Aucune mesure' : duration ? span(value) : fmt(value),
      scope,
      definition,
      decision,
      canShow ? value : null,
      compare ? before : null,
      prior,
    );
  };
  const events = (name, result, title, why, how) => {
    const a = n(i, name, result),
      b = n(o, name, result);
    return tile(
      title,
      i ? answer(a, !has) : 'Indisponible',
      'Actions observées',
      why,
      how,
      has ? a : null,
      compare ? b : null,
      prior,
    );
  };
  const trend = (field, title, explain) =>
    chart(title, has ? i.trend : [], {
      field,
      label: (r) => day(r.d),
      compare: compare ? o.trend : [],
      empty: 'Aucun relevé d’utilisation pour ces dates.',
      explain,
    });
  const accounts = tile(
    'Comptes confirmés',
    fmt(b.accounts),
    'Total actuel, direction comprise',
    'Adresses confirmées toujours présentes. La connexion au tableau de direction peut aussi confirmer un compte.',
    'Vérifie séparément les appareils et les comptes qui ont sauvegardé des progrès.',
  );
  const current = tile(
    'Nouveaux comptes',
    fmt(b.registrations),
    'Confirmés sur la période',
    'Première confirmation d’une adresse selon le service des comptes. Un compte supprimé disparaît du relevé.',
    'Compare la tendance aux téléchargements sans supposer que tous les utilisateurs s’inscrivent.',
    b.registrations,
    old?.registrations,
    prior,
  );
  const saved = tile(
    'Progrès sauvegardés',
    fmt(b.accounts_saved),
    'Comptes avec une sauvegarde',
    'Comptes ayant au moins une écriture de progression sur le serveur à ce jour.',
    'L’accord de sauvegarde et l’enregistrement effectif sont deux étapes différentes.',
  );
  if (index === 1) return acquisition(v, ctx);
  if (index === 9) return reliability(v, ctx);
  if (index === 10) {
    const replies = b.replies;
    const src = r.sources;
    const totalSource = (s, metric) =>
      src?.sources.some((t) => t.source === s)
        ? fmt(src.totals.find((t) => t.metric === metric)?.n ?? 0)
        : 'Indisponible';
    v.append(
      tiles(
        tile(
          'Signalements',
          fmt(sum(replies, 'n')),
          'Depuis l’application',
          'Messages écrits et anciens avis rapides reçus dans Ihfaz. Un nouvel essai avec le même reçu ne compte qu’une fois.',
          'Un signalement ne prouve pas le nombre de personnes concernées.',
        ),
        tile(
          'Retours TestFlight',
          totalSource('beta_feedback', 'beta_feedback'),
          'Décomptes Apple',
          'Soumissions des testeurs, sans texte ni capture.',
          'Ouvre TestFlight pour consulter le détail privé.',
        ),
        tile(
          'Avis de la boutique',
          src?.sources.some((t) => t.source === 'reviews')
            ? fmt(
                sum(
                  src.totals.filter((t) => t.metric.startsWith('review_')),
                  'n',
                ),
              )
            : 'Indisponible',
          'Avis disponibles',
          'Décompte par note des avis reçus, distinct des évaluations sans avis.',
          'Un avis écrit et un signalement peuvent décrire le même problème.',
        ),
      ),
    );
    return;
  }
  if (index === 0) {
    const h = b.health;
    const status =
      h.actif && h.services.length === 2 && h.services.every((s) => s.etat === 'ok') && b.purge;
    const needsAttention =
      !status ||
      i?.limit?.storage_warning ||
      i?.limit?.enabled === false ||
      r.diag?.warning ||
      r.diag?.enabled === false ||
      r.signals?.incidents.some((x) => !x.fin) ||
      r.signals?.last.some((s) => ['incident', 'attention', 'inconnu'].includes(s.etat)) ||
      h.incidents.some((x) => !x.fin);
    v.append(tiles(get('participants'), get('visits'), get('finished'), accounts));
    if (needsAttention)
      v.append(
        note(
          'Un contrôle demande ton attention',
          'Consulte les incidents et la capacité disponible avant de tirer une conclusion sur les visites.',
          button('Voir la fiabilité', () => navigate(9)),
          'warn',
        ),
      );
    if (!i)
      v.append(
        note(
          'Mesures indisponibles',
          'Le service des comptes a répondu, mais la lecture des parcours a échoué.',
          button('Vérifier les services', () => navigate(9)),
          'warn',
        ),
      );
    else if (!has)
      v.append(
        note(
          Object.keys(q.filters).length
            ? 'Aucune activité pour ces filtres'
            : 'Aucune activité mesurée sur ces dates',
          'Le tableau peut compter les comptes et les sauvegardes sans avoir encore observé de visite. Cela ne permet pas de conclure que personne ne récite.',
          button('Voir la couverture', () => navigate(3)),
        ),
      );
    if (b.accounts && !b.accounts_saved)
      v.append(
        note(
          'Première sauvegarde à vérifier',
          'Sur l’iPhone, ouvre Réglages puis Mon profil. Connecte le compte et termine une séance. Ici, « Progrès sauvegardés » doit alors indiquer au moins un compte.',
          button('Voir les comptes', () => navigate(3)),
        ),
      );
    v.append(
      box(
        'pair main-pair',
        trend(
          'visits',
          'Visites par jour',
          'Une ouverture au premier plan démarre une visite. Une même personne peut ouvrir plusieurs fois.',
        ),
        services(b),
      ),
      tiles(saved, current, get('median_ms'), get('first_successes')),
      block(
        'Aller plus loin',
        box(
          'quick',
          button('Examiner les blocages', () => navigate(7)),
          button('Mesurer les retours', () => navigate(5)),
          button('Suivre les avis', () => navigate(10)),
          button('Comparer les coûts', () => navigate(11)),
        ),
      ),
    );
    return;
  }
  if (index === 3) {
    v.append(
      tiles(
        accounts,
        current,
        tile(
          'Sauvegarde activée',
          fmt(b.backup_agreements),
          'Comptes ayant donné leur accord',
          'Comptes avec accord actif pour la sauvegarde.',
          'Un compte peut être vide avant sa première séance.',
        ),
        saved,
      ),
      block(
        'Ce que tu peux compter',
        txt(
          'Un compte correspond à une adresse confirmée. Une installation est une copie de l’app sur un appareil. Un profil regroupe les actions sous un même code de suivi. Un lecteur peut donc avoir plusieurs profils.',
        ),
        txt(
          'Quand un invité se connecte, son code change. Ses visites précédentes restent à part, même s’il importe ses progrès dans son compte.',
        ),
      ),
    );
  }
  if (!i) {
    v.append(
      note(
        'Mesure indisponible',
        'La lecture des parcours n’a pas abouti. Consulte la fiabilité puis actualise.',
        button('Ouvrir la fiabilité', () => navigate(9)),
        'warn',
      ),
    );
    return;
  }
  if (!has)
    v.append(
      note(
        'Aucun relevé pour cette sélection',
        'Une période vide ne renseigne pas sur les personnes qui ont gardé leur activité sur leur téléphone.',
        button('Vérifier les filtres', ctx.settings),
      ),
    );
  if (index === 2) {
    v.append(
      tiles(
        get('first_opens'),
        get('first_sessions'),
        get('first_successes'),
        get('median_success_delay_ms'),
      ),
      trend(
        'first_opens',
        'Arrivées mesurées',
        'Les dates correspondent aux premières ouvertures mesurées. Une personne peut commencer une séance plus tard.',
      ),
      actions(
        i,
        [
          'onboarding_start',
          'onboarding_finish',
          'portion_select',
          'session_ready',
          'mic_request',
          'mic_denied',
          'mic_error',
          'mic_ready',
          'first_word',
          'session_finish',
          'guest_upgrade',
        ],
        ctx,
        'Du choix du passage au bilan',
      ),
      note(
        'Lire le parcours',
        'Ces étapes comptent les actions de la période, y compris les retours et les reprises. Leur différence ne mesure pas un abandon individuel. Pour les départs observés, ouvre Parcours.',
        button('Voir les départs', () => navigate(8)),
      ),
    );
  } else if (index === 3) {
    v.append(
      tiles(
        get('installs_seen'),
        get('guests'),
        get('accounts'),
        events(
          'guest_upgrade',
          'ok',
          'Passages au mode connecté',
          'Passages observés depuis un profil invité. Une reconnexion peut aussi être comptée.',
          'Compare la tendance aux premières confirmations, sans associer les profils.',
        ),
      ),
      box('pair', breakdown(i, 'lang', ctx), breakdown(i, 'device', ctx)),
      box('pair', breakdown(i, 'build', ctx), breakdown(i, 'platform', ctx)),
      block(
        'Qualité de la mesure',
        table(
          ['Contrôle', 'Résultat'],
          [
            ['Dernière réception arrondie à l’heure', time(i.quality.last_received_at)],
            ['Actions reçues un autre jour', fmt(i.quality.late)],
            ['Horloge en avance', fmt(i.quality.future)],
            ['Visites sans fin observée', fmt(i.quality.partial_visits)],
          ],
        ),
        txt(
          'Un téléphone hors ligne peut envoyer ses actions plus tard. Le jour en cours et les jours récents peuvent donc changer.',
        ),
      ),
      detail(
        'Statistiques des versions antérieures',
        txt(
          'Ces bilans étaient liés à un compte. Ils restent séparés pour ne pas compter deux fois une même activité.',
        ),
        table(
          ['Accords actuels', 'Profils sur la période', 'Séances', 'Visites'],
          [[b.legacy.grants, b.legacy.profiles, b.legacy.sessions, b.legacy.visits]],
        ),
      ),
    );
  } else if (index === 4) {
    v.append(
      tiles(get('dau'), get('wau'), get('mau'), get('visits')),
      trend(
        'participants',
        'Profils actifs par jour',
        'Un profil ayant au moins une action reçue sur la journée. Les totaux quotidiens ne s’additionnent pas pour mesurer des personnes uniques.',
      ),
      tiles(get('average_ms'), get('median_ms'), get('p95_ms'), get('average_gap_ms')),
      box(
        'pair',
        block(
          'Temps passé par rubrique',
          ...i.areas.map((a) =>
            meter(
              areaNames[a.area],
              a.duration_ms,
              sum(i.areas, 'duration_ms'),
              span(a.duration_ms),
              () => ctx.filter('area', a.area),
            ),
          ),
          txt('Temps au premier plan uniquement. Une lecture en arrière plan ne compte pas.'),
        ),
        block(
          'Durée des visites',
          ...i.distribution.map((d) =>
            meter(
              d.max_ms === null
                ? 'Au moins ' + fmt(d.min_ms / 60000) + ' min'
                : fmt(d.min_ms / 60000) + ' à ' + fmt(d.max_ms / 60000) + ' min',
              d.visits,
              t.complete_visits,
              fmt(d.visits),
            ),
          ),
          txt(
            'La durée maximale de chaque tranche est exclue. Seules les visites avec début et fin sont prises en compte.',
          ),
        ),
      ),
      block(
        'Rythme d’utilisation',
        table(
          ['Mesure', 'Valeur'],
          [
            ['Visites par profil', fmt(safeDiv(t.visits, t.participants))],
            ['Séances commencées par visite', fmt(safeDiv(t.started, t.visits))],
            ['Jours actifs par profil', fmt(safeDiv(t.active_days, t.participants))],
            ['Délai médian entre visites', span(t.median_gap_ms)],
          ],
        ),
        txt(
          'Moyennes sur les profils observés. Une séance peut commencer avant la période ou chevaucher deux visites.',
        ),
      ),
      actions(i, Object.keys(names), ctx),
    );
  } else if (index === 5) {
    retention(v, ctx);
    v.append(
      block(
        'Habitudes observées',
        table(
          ['Groupe', 'Profils'],
          [
            ['Réguliers', fmt(t.regular)],
            ['Occasionnels', fmt(t.occasional)],
            ['Inactifs', fmt(t.inactive)],
            ['Revenus après une pause', fmt(t.reactivated)],
          ],
        ),
        txt(
          'Réguliers dès ' +
            q.regular_days +
            ' jours actifs sur la période. Les occasionnels ont moins de jours actifs. L’inactivité commence après ' +
            q.inactive_days +
            ' jours sans ouverture, y compris pour les anciens profils encore observables. Un retour après une pause peut aussi être compté dans un autre groupe.',
        ),
        button('Changer les seuils', ctx.settings, 'inline'),
      ),
    );
  } else if (index === 6) {
    v.append(
      tiles(get('started'), get('finished'), get('succeeded'), get('left')),
      trend(
        'finished',
        'Séances terminées par jour',
        'Les passages en mode révision et les fins avec aide restent compris dans ce total.',
      ),
      box('pair', breakdown(i, 'mode', ctx), breakdown(i, 'portion', ctx)),
      tiles(
        events(
          'repetition',
          'success',
          'Répétitions validées',
          'Une répétition qui a fait progresser l’anneau.',
          'Compare aux répétitions sans progression avant d’ajuster le guide.',
        ),
        events(
          'recall',
          'early',
          'Mémoire anticipée',
          'Le texte a été masqué avant la fin de l’anneau.',
          'Observe si le raccourci est utile. Il ne mesure pas une réussite.',
        ),
        events(
          'recall',
          'target',
          'Anneaux complétés',
          'Passages automatiques au texte caché après l’objectif.',
          'Une reprise déjà masquée ne compte pas.',
        ),
        events(
          'review',
          'started',
          'Révisions lancées',
          'Ouverture d’une révision depuis Progrès. Une ouverture ne prouve pas que la révision a été terminée.',
          'Les échéances individuelles restent sur l’appareil.',
        ),
      ),
      actions(
        i,
        [
          'repetition',
          'recall',
          'passage_end',
          'review',
          'search',
          'audio_start',
          'audio_end',
          'compare',
          'bookmark',
          'tafsir',
          'read',
        ],
        ctx,
        'Pratique et outils de lecture',
      ),
      note(
        'Une réussite est un résultat de séance',
        'Pour comprendre si une méthode aide à revenir, compare deux groupes ayant le même recul, avec ou sans cette pratique pendant la première semaine.',
        button('Étudier les retours', () => navigate(5)),
      ),
    );
  } else if (index === 7) {
    const first = metric(i, 'first_word'),
      recovered = metric(i, 'recovered'),
      blocked = metric(i, 'hesitation');
    v.append(
      tiles(
        events(
          'hesitation',
          'blocked',
          'Blocages',
          'Ihfaz a arrêté la progression sur un mot et a indiqué où reprendre. Une courte hésitation sans arrêt du suivi ne compte pas.',
          'Compare les versions et le type d’appareil. Un blocage peut avoir plusieurs causes.',
        ),
        events(
          'recovered',
          'ok',
          'Reprises',
          'Le mot attendu a été accepté après un blocage.',
          'Un redémarrage volontaire peut mettre fin à l’attente sans reprise.',
        ),
        events(
          'hint',
          'blocked',
          'Indices après blocage',
          'Nombre de recours à un indice alors que l’attente était active.',
          'Vérifie si des mises à jour modifient la fréquence des demandes.',
        ),
        events(
          'session_leave',
          'blocked',
          'Départs après blocage',
          'Une sortie pendant que la progression était bloquée.',
          'Un départ ne prouve pas que le lecteur a abandonné l’app.',
        ),
      ),
      block(
        'Ce qui se passe pendant la récitation',
        table(
          ['Observation', 'Résultat'],
          [
            ['Séances avec blocage', has ? fmt(blocked?.sessions ?? 0) : 'Aucune mesure'],
            ['Blocages par séance démarrée', fmt(safeDiv(blocked?.n ?? 0, t.started))],
            ['Délai médian du premier mot', span(first?.median_ms)],
            ['Délai médian de reprise', span(recovered?.median_ms)],
            ['Segments audio terminés par reprise', fmt(safeDiv(recovered?.count, recovered?.n))],
            ['Passages volontaires après blocage', answer(n(i, 'skip', 'blocked'), !has)],
          ],
        ),
        txt(
          'Le téléphone peut traiter plusieurs morceaux de son pendant un seul essai. Le délai inclut aussi le temps de réflexion du lecteur. Un blocage seul ne permet pas de savoir si le mot a été mal prononcé ou mal reconnu.',
        ),
      ),
      box('pair', breakdown(i, 'build', ctx), breakdown(i, 'device', ctx)),
      actions(
        i,
        [
          'mic_request',
          'mic_ready',
          'mic_resume',
          'mic_denied',
          'mic_error',
          'first_word',
          'hesitation',
          'recovered',
          'hint',
          'skip',
          'restart',
          'mic_test',
        ],
        ctx,
        'Microphone et suivi',
      ),
      detail(
        'Pourquoi aucun mot n’est affiché',
        'Les signaux indiquent la situation sans conserver la voix, le texte ni la référence du passage. Un test ciblé avec des exemples autorisés reste nécessaire pour confirmer le problème.',
      ),
    );
  } else if (index === 8) {
    v.append(
      tiles(get('visits'), get('interruptions'), get('started'), get('left')),
      block(
        'Trajets entre écrans',
        table(
          ['Départ', 'Arrivée', 'Transitions', 'Visites', 'Profils'],
          i.paths.map((x) => [
            areaNames[x.src],
            areaNames[x.dst],
            fmt(x.n),
            fmt(x.visits),
            fmt(x.participants),
          ]),
        ),
        txt(
          'Deux écrans successifs dans une même visite. Une transition répétée peut avoir plusieurs origines.',
        ),
      ),
      block(
        'Première et dernière rubrique observées',
        table(
          ['Écran', 'Entrées', 'Sorties', 'Temps'],
          i.areas.map((x) => [
            areaNames[x.area],
            fmt(x.entries),
            fmt(x.exits),
            span(x.duration_ms),
          ]),
        ),
        txt('Le dernier écran observé ne prouve ni un abandon ni une panne.'),
      ),
      actions(
        i,
        [
          'onboarding_finish',
          'session_ready',
          'mic_request',
          'session_leave',
          'session_finish',
          'app_interrupted',
          'login_result',
          'feedback',
        ],
        ctx,
        'Étapes et sorties',
      ),
    );
  }
  if (i.quality.breakdown_truncated)
    v.append(
      note(
        'Répartition limitée',
        'Les cent premières valeurs de chaque catégorie sont affichées. Filtre une version pour voir son détail.',
      ),
    );
}
