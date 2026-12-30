import { endpoint, apikey } from './acces.js';
if (window.self !== window.top) {
  document.body.replaceChildren();
  throw Error('Ouvrir cette page directement.');
}
import {
  $,
  el,
  add,
  box,
  txt,
  svg,
  icon,
  day,
  date,
  shift,
  days,
  time,
  windowLabel,
  button,
  input,
  select,
  label,
  detail,
  codeNames,
  choices,
  display,
} from './commun.js';
import { show, showAvailability, showDelivery } from './indicateurs.js';
import { manage } from './projets.js';
import { explore } from './exploration.js';
import { lecteur } from './lecteur.js';
for (let r of [74, 149, 211, 230, 296, 303])
  $('seal').append(svg('circle', { r, stroke: 'currentColor', opacity: 0.32, fill: 'none' }));
for (let i = 0; i < 16; i++) {
  const g = svg('g', {
    transform: 'rotate(' + 22.5 * i + ')',
    stroke: 'currentColor',
    fill: 'none',
  });
  for (let [j, d] of [
    'M0 0 L-35 -86 L0 -213 L35 -86 Z',
    'M0 -76 L-60 -196 L0 -295 L60 -196 Z',
    'M0 -152 L-40 -228 L0 -280 L40 -228 Z',
    'M0 -231 L0 -305',
  ].entries())
    g.append(svg('path', { d, opacity: [0.88, 0.65, 0.3, 0.35][j] }));
  g.append(svg('circle', { cx: 0, cy: -296, r: 3, fill: 'currentColor' }));
  $('seal').append(g);
}

// Every view starts with a founder's question and a concrete way to answer it.
// The guide is folded so it never pushes the figures off a small screen.
const pages = [
  [
    'Vue d’ensemble',
    'Les lecteurs ouvrent l’app. Combien vont au bout de leur séance ?',
    'Commence par les visites et les séances terminées. Une visite peut inclure plusieurs séances, ou aucune. Pour connaître la part des séances menées à terme, compare les séances démarrées et terminées dans « Apprentissage ».',
    'Un chiffre indisponible indique qu’il manque une source ou une mesure. En cas de chute soudaine, ouvre « Fiabilité » avant de modifier l’app.',
  ],
  [
    'Acquisition',
    'Après avoir vu la fiche App Store, combien de lecteurs téléchargent Ihfaz ?',
    'Compare les consultations de la fiche et les premiers téléchargements avant et après un changement de capture. Choisis des périodes de même durée avec autant de jours reçus.',
    'Un lecteur peut consulter plusieurs fois la fiche. Pour le taux de conversion, utilise la valeur calculée par Apple. Les installations privées de TestFlight restent à part.',
  ],
  [
    'Premiers pas',
    'Où aider les nouveaux lecteurs à réussir leur première séance ?',
    'Regarde la première ouverture, puis la première séance. Un lecteur arrivé dimanche peut réciter pour la première fois lundi. Les compteurs de la période peuvent donc concerner des personnes différentes.',
    'Si les demandes de micro augmentent et que les séances stagnent, regarde les refus et les échecs du micro dans « Reconnaissance ».',
  ],
  [
    'Utilisateurs',
    'Qui utilise Ihfaz et qui a déjà sauvegardé ses progrès ?',
    'Une adresse confirmée donne un compte. Un code de suivi regroupe les actions d’un profil sur un appareil. Importer ses progrès ne recrée pas les visites passées.',
    'Pour étudier les invités, ouvre « Filtres et comparaison » et choisis « Invité » dans « Profil ». Pour examiner un seul parcours, ouvre « Dossier lecteur ».',
  ],
  [
    'Engagement',
    'Quels écrans occupent le plus de temps ?',
    'Le temps actif exclut les pauses identifiées. La durée médiane coupe les visites mesurées en deux groupes de même taille, les plus courtes et les plus longues.',
    'Une durée qui augmente peut refléter plus de pratique ou plus d’attente. Regarde aussi les séances terminées et les blocages.',
  ],
  [
    'Fidélisation',
    'Combien de lecteurs reviennent après leur première visite ?',
    'Pour mesurer les retours entre 30 et 36 heures après la première visite, choisis « Dans un intervalle » et « Heures ». Indique 30 comme délai et 6 dans « Pendant ».',
    'Un profil arrivé il y a 20 heures reste hors du calcul jusqu’à la fin de cette période. Tu évites ainsi de compter un départ trop tôt.',
  ],
  [
    'Apprentissage',
    'Quelle place occupent la répétition et la récitation de mémoire ?',
    'Une même séance peut contenir plusieurs répétitions. Pour comparer les modes, sélectionne « Apprendre » puis « Tester » dans les filtres, sur les mêmes dates.',
    'Une séance réussie décrit le résultat du jour. Ouvre « Fidélisation » pour voir si ces profils reviennent pratiquer.',
  ],
  [
    'Reconnaissance',
    'Après un blocage, combien de fois le suivi reprend ?',
    'Un blocage correspond à un mot sur lequel Ihfaz s’est arrêté. Une reprise signifie que le mot a ensuite été reconnu. Un indice ou un passage au mot suivant reste une action distincte.',
    'Compare les blocages par séance entre deux versions. Un lecteur qui pratique deux fois plus peut avoir davantage de blocages, même si le suivi fonctionne aussi bien.',
  ],
  [
    'Parcours',
    'Quel écran précède un départ en cours de séance ?',
    'Une transition correspond au passage d’un écran à un autre. Un même lecteur peut répéter plusieurs fois ce trajet.',
    'Repère un enchaînement fréquent puis ouvre « Visites et analyses ». Vérifie les actions juste avant un départ et si le profil est revenu.',
  ],
  [
    'Fiabilité',
    'Quels incidents empêchent de se connecter ou de continuer une séance ?',
    'Un service qui répond peut encore rencontrer un problème de livraison. Si les codes tardent, commence par la connexion puis compare les demandes de courriel aux remises et aux refus.',
    'Pour une fermeture soudaine de l’app, regarde les rapports de panne par version. Une visite sans sortie connue ne suffit pas à établir un plantage.',
  ],
  [
    'Retours',
    'Que disent les lecteurs de leur expérience ?',
    'Lis les messages pour comprendre la situation. Compare les sujets récurrents avec les mesures de la version concernée. Un même problème peut se retrouver dans plusieurs sources.',
    'Garde un intitulé général quand tu crées un sujet à résoudre. Les coordonnées et le texte des messages restent dans leur boîte d’origine.',
  ],
  [
    'Coûts et rentabilité',
    'Combien coûterait le service avec plus de lecteurs ?',
    'Commence par le coût de l’offre gratuite avec le nombre de lecteurs actifs prévu. Fais ensuite varier un seul choix à la fois, par exemple le prix ou la part de lecteurs abonnés.',
    'Les résultats décrivent des hypothèses. Enregistrer un scénario ne déclenche aucun achat et ne change aucun tarif.',
  ],
  [
    'Expériences',
    'Quel résultat justifierait de garder un changement ?',
    'Avant l’essai, choisis un résultat à améliorer et un point à protéger. Par exemple, chercher à augmenter les premières séances terminées sans provoquer plus de départs après blocage.',
    'Fixe la durée et le critère de décision avant de regarder les résultats. Le tableau garde tes notes. Il ne déploie aucune modification sur les téléphones.',
  ],
  [
    'Visites et analyses',
    'Que se passe pendant une visite et combien de temps avant la suivante ?',
    'Choisis « Voir » sur une ligne pour lire les actions dans l’ordre. Le code court regroupe les visites du même profil. « Dossier lecteur » permet de retrouver le mot attendu à un instant précis.',
    'Dans « Créer une mesure », choisis la période, les actions et la façon de les compter. Les filtres d’une visite sélectionnent la visite entière. Ceux d’une mesure par action ne retiennent que les actions correspondantes.',
  ],
  [
    'Historique détaillé',
    'Quelles actions expliquent une évolution sur la durée ?',
    'Cette rubrique dépend des archives disponibles. Pour les visites récentes, ouvre « Visites et analyses ». Une période sans archives ne permet pas de reconstituer des actions manquantes.',
    'Le téléphone indique l’heure de l’action. La réception peut être plus tardive, par exemple après une coupure de réseau. Garde le même repère horaire pour comparer deux périodes.',
  ],
  [
    'Dossier lecteur',
    'Retrouve les visites, les blocages et les reprises d’un seul profil.',
    'Pour un invité, utilise son code de suivi. Pour un compte, tu peux aussi rechercher l’adresse complète si cette recherche a été autorisée. Les anciens profils invités restent séparés.',
    'Chaque ligne situe le mot attendu, jamais les paroles du lecteur. Pour analyser un arrêt, compare le mode, le passage et la suite de la visite.',
  ],
];
const groups = { 0: 'Pilotage', 4: 'Usage', 9: 'Opérations', 11: 'Développement', 13: 'Explorer' };
let token = null,
  mail = '',
  exp = 0,
  turn = 0,
  timer,
  expiry,
  lastRequest = 0,
  report = null,
  index = 0,
  busy = false;
const today = () => date(Date.now());
const earliest = () => shift(today(), -89);
const query = (length = 14) => ({
  from: shift(today(), 1 - length),
  to: today(),
  filters: {},
  inactive_days: 7,
  regular_days: 3,
  retention: { anchor: 'open', kind: 'exact', delay_min: 1440, width_min: 1440 },
});
let selection = query(),
  prior = null,
  custom = false,
  historyView = null;
const refetchAllowed = () =>
  !document.hidden &&
  index < 10 &&
  !$('view').querySelector('details[open],dialog[open],form:focus-within') &&
  !$('filters').open &&
  !$('view').contains(document.activeElement);

function outil(name, url, explanation) {
  const link = el('a', 'Ouvrir ' + name);
  link.href = url;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  link.referrerPolicy = 'no-referrer';
  link.setAttribute('aria-label', link.textContent + ' dans un nouvel onglet');
  return add(txt(explanation + ' '), link);
}
function focusTitle() {
  $('heading').focus({ preventScroll: true });
  window.scrollTo({ top: 0, behavior: 'instant' });
}
function navigate(i, target) {
  if (!report || !pages[i]) return;
  if (!token || Date.now() >= exp) return reset(expired);
  if ($('filters').open) $('filters').close();
  const entering = i === 9 && index !== 9;
  if (index === 9 && i !== 9) clearReadouts();
  index = i;
  render(target);
  if (entering) readServices();
  focusTitle();
}
let menuGroup;
$('page').onchange = () => navigate(Number($('page').value));
pages.forEach(([text], i) => {
  if (groups[i]) {
    $('nav').append(el('small', groups[i]));
    menuGroup = el('optgroup');
    menuGroup.label = groups[i];
    $('page').append(menuGroup);
  }
  menuGroup.append(new Option(text, String(i)));
  const item = button('', () => navigate(i));
  item.dataset.page = String(i);
  $('nav').append(add(item, icon(i), el('span', text)));
});
function configure() {
  const q = selection;
  const panel = $('filter-fields');
  panel.replaceChildren();
  const a = days(q.from, q.to);
  const dt = (name, d) => input(name, 'date', d, { min: earliest(), max: today(), required: true });
  const start = dt('from', q.from),
    end = dt('to', q.to);
  const compare = select(
    'compare',
    { none: 'Sans comparaison', last: 'Période précédente', pick: 'Autres dates' },
    prior ? 'pick' : 'none',
  );
  const compareFrom = dt('previous', prior?.from ?? shift(q.from, -a)),
    compareTo = dt('previousEnd', prior?.to ?? shift(q.from, -1));
  const fields = box(
    'fields',
    label('Début comparé', compareFrom),
    label('Fin comparée', compareTo),
  );
  compare.onchange = () => {
    fields.hidden = compare.value !== 'pick';
    compareFrom.disabled = compareTo.disabled = fields.hidden;
  };
  compare.onchange();
  panel.append(
    el('h3', 'Période'),
    box('fields', label('Du', start), label('Au', end)),
    txt(
      'Les mesures individuelles couvrent les 90 derniers jours. Le jour en cours est incomplet.',
    ),
    label('Comparer avec', compare),
    fields,
    el('h3', 'Visites à étudier'),
  );
  const scope = box('fields');
  for (const [k, title] of Object.entries(codeNames)) {
    const v = q.filters[k] ?? '';
    const f = choices[k]
      ? select(k, { '': 'Toutes les valeurs', ...choices[k] }, v)
      : input(k, 'text', v, {
          pattern: k === 'build' ? '[0-9]{1,9}' : '[0-9]{1,5}[.][0-9]{1,5}[.][0-9]{1,5}',
          placeholder: k === 'build' ? 'Ex. 12' : 'Ex. 1.0.0',
          maxLength: 17,
        });
    scope.append(label(title, f));
  }
  panel.append(
    scope,
    txt(
      'Les critères doivent se rencontrer sur une même action. Le bilan inclut ensuite toute la visite. Les visites de retour peuvent différer. Les comptes, les avis, les données Apple et les pannes restent distincts.',
    ),
    txt(
      'Pour un filtre sur la première semaine, seules les personnes ayant sept jours de recul peuvent entrer dans le groupe. Une association ne prouve pas une cause.',
    ),
    el('h3', 'Habitudes'),
    box(
      'fields',
      label(
        'Régulier dès ce nombre de jours actifs',
        input('regular_days', 'number', q.regular_days, { min: 1, max: 90, required: true }),
      ),
      label(
        'Inactif après ce nombre de jours',
        input('inactive_days', 'number', q.inactive_days, { min: 1, max: 90, required: true }),
      ),
    ),
  );
  $('filter-note').textContent = '';
  if (!$('filters').open) $('filters').showModal();
}
$('choose').onclick = configure;
const cancel = () => {
  $('period').value = custom ? 'custom' : String(days(selection.from, selection.to));
};
$('filters').addEventListener('cancel', cancel);
$('cancel').onclick = () => {
  cancel();
  $('filters').close();
};
$('defaults').onclick = () => {
  $('filters').close();
  void refresh(query(), null, false);
};
$('filter-form').onsubmit = (e) => {
  e.preventDefault();
  const values = Object.fromEntries(new FormData(e.target));
  const fail = (msg) => {
    $('filter-note').textContent = msg;
  };
  if (values.from > values.to) return fail('La date de début doit précéder la date de fin.');
  const q = {
    from: values.from,
    to: values.to,
    filters: {},
    retention: selection.retention,
    regular_days: +values.regular_days,
    inactive_days: +values.inactive_days,
  };
  for (const k of Object.keys(codeNames)) if (values[k]) q.filters[k] = values[k];
  if (q.from === selection.from && q.to === selection.to && selection.cohort_from) {
    q.cohort_from = selection.cohort_from;
    q.cohort_to = selection.cohort_to;
  }
  const n = days(q.from, q.to);
  const p =
    values.compare === 'pick'
      ? { from: values.previous, to: values.previousEnd }
      : values.compare === 'last'
        ? { from: shift(q.from, -n), to: shift(q.from, -1) }
        : null;
  if (p && (p.from < earliest() || p.to > today() || p.from > p.to))
    return fail('Choisis une comparaison comprise dans les 90 derniers jours.');
  if (p && days(p.from, p.to) !== n)
    return fail(
      'Choisis deux périodes de la même durée pour comparer chaque jour. Ici, ' + n + ' jours.',
    );
  $('filters').close();
  void refresh(q, p, true);
};
function render(target) {
  historyView?.dispose();
  historyView = null;
  $('page').value = String(index);
  $('page-icon').replaceChildren(icon(index));
  const [h, sub, meaning, example] = pages[index];
  $('heading').textContent = h;
  $('subheading').textContent = sub;
  $('updated').textContent = 'Dernier relevé · ' + time(report.board.asof);
  const main = $('view');
  main.replaceChildren();
  const guide = detail('Comment lire cette rubrique', meaning, example);
  guide.className = 'founder-guide';
  if (index === 2)
    guide.append(
      outil(
        'PostHog',
        'https://eu.posthog.com/login',
        'PostHog sert à comparer les visites qui commencent, celles où le micro est prêt et celles qui atteignent le bilan. Un relevé d’essai reste un exemple. Pour les mots attendus, ouvre « Dossier lecteur ».',
      ),
    );
  if (index === 9)
    guide.append(
      outil(
        'Sentry',
        'https://sentry.io/auth/login/',
        'Sentry regroupe les incidents techniques similaires. Sélectionne la version concernée pour vérifier si un problème se répète. Un essai de surveillance ne compte pas comme une panne chez un lecteur.',
      ),
    );
  const shortcuts = box('founder-links', guide);
  if ([0, 3, 7, 8, 13].includes(index))
    shortcuts.append(button('Chercher un lecteur', () => navigate(15), 'inline'));
  main.append(shortcuts);
  const fixed = index >= 11;
  $('controls').hidden = fixed;
  const filters = $('selection');
  filters.replaceChildren();
  filters.hidden = fixed;
  if (!fixed) {
    filters.append(el('span', windowLabel(selection), 'tag'));
    if (selection.to === today()) filters.append(el('span', 'Aujourd’hui en cours', 'tag warm'));
    if (prior) filters.append(el('span', 'Comparé au ' + windowLabel(prior), 'tag warm'));
    if (Object.keys(selection.filters).length && index !== 1 && index < 10) {
      for (const [k, v] of Object.entries(selection.filters)) {
        const tag = button(
          codeNames[k] + ' · ' + display(k, v) + ' ×',
          () => {
            const copy = { ...selection.filters };
            delete copy[k];
            void refresh({ ...selection, filters: copy });
          },
          'tag',
        );
        tag.setAttribute('aria-label', 'Retirer le filtre ' + codeNames[k]);
        filters.append(tag);
      }
    }
    if (custom || Object.keys(selection.filters).length || prior)
      filters.append(button('Réinitialiser', () => refresh(query(), null, false), 'inline'));
  }
  for (const item of $('nav').querySelectorAll('button')) {
    if (+item.dataset.page === index) item.setAttribute('aria-current', 'page');
    else item.removeAttribute('aria-current');
  }
  const context = {
    q: selection,
    prior,
    report,
    navigate,
    openReader: (code, period) => navigate(15, { code, period }),
    openVisits: (code, period, event) => navigate(13, { code, period, event }),
    refresh,
    filter: (k, v) => refresh({ ...selection, filters: { ...selection.filters, [k]: v } }),
    applied: (q) => refresh(q, prior, custom),
    settings: configure,
    today: today(),
    earliest: earliest(),
    call: rpc,
    savePlan,
    removePlan,
    rerender: render,
  };
  if (index < 11) show(main, index, context);
  if (index === 9) for (const source of readouts) source.paint();
  if (index >= 10 && index < 13) manage(main, index, context);
  if (index === 13) explore(main, context, target);
  if (index === 14) void mountHistory(main, context);
  if (index === 15) {
    $('updated').textContent = 'Consultation privée';
    historyView = lecteur(main, context, target, (stamp) => {
      $('updated').textContent = stamp
        ? 'Dossier consulté le ' + time(new Date(stamp).toISOString())
        : 'Consultation privée';
    });
  }
}
// This optional view does not participate in opening the board. In particular
// an older server without the historical RPC must keep its other views.
async function mountHistory(main, context) {
  const panel = box('stream', txt('Préparation des filtres…'));
  panel.setAttribute('aria-label', 'Historique détaillé');
  main.append(panel);
  const current = () => panel.isConnected && index === 14 && !!token && Date.now() < exp;
  try {
    const { eventHistory } = await import('./flux.js');
    if (!current()) return;
    historyView = eventHistory(panel, context, current, () => {
      if (current())
        $('updated').textContent = 'Historique consulté le ' + time(new Date().toISOString());
    });
  } catch {
    if (current())
      panel.replaceChildren(
        txt(
          'Impossible d’ouvrir l’historique. Actualise la page ou consulte les autres rubriques.',
          'empty',
        ),
      );
  }
}
function alertMessage(text) {
  $('alert').textContent = text;
  $('alert').hidden = !text;
}
const expired = 'Session terminée. Demande un nouveau code.';
const denied = 'Accès réservé à la direction. Vérifie ton adresse ou recommence la connexion.';
async function rpc(method, args = {}, controller) {
  const currentToken = token;
  if (!token || Date.now() >= exp) {
    if (token) reset(expired);
    throw Error('session');
  }
  try {
    const r = await send('/rest/v1/rpc/ihfaz_' + method, args, currentToken, controller);
    if (!token || token !== currentToken || Date.now() >= exp) throw Error('session');
    return r;
  } catch (e) {
    if (currentToken === token && [401, 403].includes(e.status)) reset(denied);
    throw e;
  }
}
async function savePlan(kind, data, id = undefined) {
  if (!report?.plans || busy) throw Error('unavailable');
  const store = report.plans;
  const previous = store.find((r) => r.id === id);
  if (id && !previous) throw Error('stale');
  const key = id ?? crypto.randomUUID();
  const row = await rpc('save_plan', {
    p_kind: kind,
    p_id: key,
    p_version: previous?.version ?? 0,
    p_data: data,
  });
  if (!report || store !== report.plans) throw Error('stale');
  if (data === null) {
    if (!row?.removed) throw Error('stale');
    store.splice(
      store.findIndex((r) => r.id === id),
      1,
    );
  } else {
    if (row?.id !== key || row.kind !== kind || !row.version) throw Error('stale');
    if (previous) store.splice(store.indexOf(previous), 1);
    store.unshift(row);
  }
  return row;
}
async function removePlan(kind, id) {
  return savePlan(kind, null, id);
}
async function send(path, payload, bearer = null, ctrl = new AbortController()) {
  const limit = setTimeout(() => ctrl.abort(), 15000);
  try {
    const headers = { apikey, 'Content-Type': 'application/json' };
    if (bearer) headers.Authorization = 'Bearer ' + bearer;
    const r = await fetch(endpoint + path, {
      method: 'POST',
      redirect: 'error',
      credentials: 'omit',
      cache: 'no-store',
      headers,
      body: JSON.stringify(payload),
      signal: ctrl.signal,
    });
    if (!r.ok) throw Object.assign(Error(), { status: r.status });
    return r.status === 204 ? {} : await r.json();
  } finally {
    clearTimeout(limit);
  }
}

// The only request triggers are explicit entry into Fiabilité and Actualiser.
// Routine dashboard updates only repaint the previously fetched result.
function fieldsOf(value, shape) {
  return (
    !!value &&
    typeof value === 'object' &&
    !Array.isArray(value) &&
    Object.keys(value).sort().join(' ') === shape
  );
}
function utcReading(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d{1,9})?Z$/.test(value))
    return NaN;
  const ms = Date.parse(value);
  // Date.parse normalises some impossible calendar dates.
  return Number.isFinite(ms) && new Date(ms).toISOString().slice(0, 19) === value.slice(0, 19)
    ? ms
    : NaN;
}
function parseAvailability(data) {
  if (
    !fieldsOf(data, 'asOf checks schema') ||
    data.schema !== 1 ||
    !Array.isArray(data.checks) ||
    data.checks.length !== 4
  )
    return null;
  const asOf = utcReading(data.asOf),
    received = Date.now();
  // The reader's clock need not match the host to the millisecond. Use the
  // same one-minute bound as ihfaz_signal_api.apply. A server ahead of this
  // computer must not gain any extra display time from that difference.
  if (!Number.isFinite(asOf) || asOf > received + 60000) return null;
  const remaining = new Set(['site', 'connexion', 'base', 'veille']);
  const checks = [];
  for (const row of data.checks) {
    if (
      !fieldsOf(row, 'cible etat vu') ||
      !remaining.delete(row.cible) ||
      !['ok', 'incident', 'attention', 'inconnu'].includes(row.etat)
    )
      return null;
    const vu = row.vu === null ? null : utcReading(row.vu);
    if (vu !== null && (!Number.isFinite(vu) || vu > asOf)) return null;
    checks.push({ cible: row.cible, etat: row.etat, vu });
  }
  return { asOf, checks, received: Math.max(received, asOf), tick: performance.now() };
}
function parseDelivery(data) {
  if (
    !fieldsOf(data, 'asOf days from schema to') ||
    data.schema !== 1 ||
    !Array.isArray(data.days) ||
    data.days.length > 30
  )
    return null;
  const asOf = utcReading(data.asOf),
    received = Date.now();
  if (!Number.isFinite(asOf) || asOf > received + 60000) return null;
  const to = date(asOf),
    from = shift(to, -29);
  if (data.to !== to || data.from !== from) return null;
  const counts = ['demandes', 'livres', 'bloques', 'invalides', 'definitifs', 'temporaires'];
  const days = [];
  let previous = null;
  for (const row of data.days) {
    if (
      !fieldsOf(row, 'bloques definitifs demandes invalides jour livres temporaires') ||
      typeof row.jour !== 'string' ||
      !/^\d{4}-\d\d-\d\d$/.test(row.jour) ||
      !Number.isFinite(utcReading(row.jour + 'T00:00:00Z')) ||
      row.jour < from ||
      row.jour > to ||
      (previous !== null && row.jour >= previous)
    )
      return null;
    const item = { jour: row.jour };
    for (const key of counts) {
      const n = row[key];
      if (!Number.isSafeInteger(n) || n < 0 || n > 2147483647) return null;
      item[key] = n;
    }
    previous = row.jour;
    days.push(item);
  }
  return { asOf, from, to, days, received: Math.max(received, asOf), tick: performance.now() };
}

// Each source has a separate request, expiry and value scoped to this view.
// A failed or slow response can never overwrite the other one or sign out the reader.
function privateReadout(id, path, parse, draw) {
  let value = null,
    reading = null,
    expires;
  function clear() {
    clearTimeout(expires);
    reading?.abort();
    reading = null;
    value = null;
  }
  function paint() {
    clearTimeout(expires);
    const host = $(id);
    if (index !== 9 || !token || !report || !host) return;
    if (Date.now() >= exp) return reset(expired);
    const now = value
      ? Math.max(Date.now(), value.received + performance.now() - value.tick)
      : Date.now();
    const next = draw(host, value, !!reading, now, report.signals);
    // A local expiry only changes what is displayed. It never starts a request.
    if (Number.isFinite(next) && !document.hidden)
      expires = setTimeout(paint, Math.max(1, Math.ceil(next - now)));
  }
  async function read() {
    if (index !== 9 || !token || !report || reading || document.hidden) return;
    if (Date.now() >= exp) return reset(expired);
    const owner = token,
      request = new AbortController();
    reading = request;
    value = null;
    paint();
    try {
      const data = await send(path, {}, owner, request);
      if (request === reading && !request.signal.aborted && owner === token && Date.now() < exp)
        value = parse(data);
    } catch {
      if (request === reading) value = null;
    } finally {
      if (request === reading) {
        reading = null;
        paint();
      }
    }
  }
  function visibility() {
    if (!document.hidden) return paint();
    clearTimeout(expires);
    if (reading) clear();
  }
  return { read, paint, clear, visibility };
}
const readouts = [
  privateReadout(
    'uptime-readout',
    '/functions/v1/ihfaz-uptime',
    parseAvailability,
    showAvailability,
  ),
  privateReadout('delivery-readout', '/functions/v1/ihfaz-delivery', parseDelivery, showDelivery),
];
function clearReadouts() {
  for (const source of readouts) source.clear();
}
function readServices() {
  for (const source of readouts) void source.read();
}
function reset(msg = '') {
  ++turn;
  historyView?.dispose();
  historyView = null;
  clearReadouts();
  const previous = token;
  token = null;
  report = null;
  exp = 0;
  index = 0;
  mail = '';
  clearInterval(timer);
  clearTimeout(expiry);
  selection = query();
  prior = null;
  custom = false;
  $('period').value = '14';
  $('filters').close();
  $('filter-fields').replaceChildren();
  $('selection').replaceChildren();
  $('subheading').textContent = '';
  busy = false;
  $('view').replaceChildren();
  $('heading').textContent = '';
  $('updated').textContent = '';
  $('office').hidden = true;
  $('access').hidden = false;
  $('login').hidden = false;
  $('verify').hidden = true;
  $('code').value = '';
  $('email').value = '';
  $('title').textContent = 'Accès privé';
  $('intro').textContent = 'Utilise l’adresse de direction pour recevoir ton code de connexion.';
  $('note').textContent = msg;
  $('alert').textContent = '';
  $('alert').hidden = true;
  lock(false);
  if (previous) void send('/auth/v1/logout?scope=local', {}, previous).catch(() => {});
}
function lock(mode) {
  busy = mode;
  for (const el of document.querySelectorAll(
    '#access form button, #access form input, #refresh, #period, #choose',
  ))
    el.disabled = mode;
}
const retryMessage = 'Connexion impossible. Vérifie ton accès à Internet et réessaie.';
async function requestCode() {
  if (busy) return;
  const addr = $('email').value.trim().toLowerCase();
  if (!addr) return;
  if (Date.now() - lastRequest < 60000) {
    $('note').textContent = 'Attends une minute entre deux demandes.';
    return;
  }
  const current = ++turn;
  lock(true);
  $('note').textContent = 'Demande en cours…';
  try {
    await send('/auth/v1/otp', { email: addr, create_user: false });
    if (current !== turn) return;
    lastRequest = Date.now();
    mail = addr;
    $('login').hidden = true;
    $('verify').hidden = false;
    $('code').value = '';
    $('title').textContent = 'Vérifie ta boîte';
    $('intro').textContent =
      'Entre le dernier code reçu par courriel. Il reste valable dix minutes.';
    $('note').textContent = '';
    lock(false);
    $('code').focus();
  } catch (e) {
    if (current === turn)
      $('note').textContent =
        e.status === 429
          ? 'Trop de demandes. Attends avant de réessayer.'
          : e.status
            ? 'Vérifie ton adresse de direction ou demande un nouvel accès.'
            : retryMessage;
  } finally {
    if (current === turn) lock(false);
  }
}

function asDates(q) {
  return { p_from: q.from, p_to: q.to };
}
async function loadWindow(q, board) {
  const dates = asDates(q);
  const reports = {
    board: board ?? rpc('board', dates),
    insights: rpc('insights', { p_query: q }),
    sources: rpc('sources', dates),
  };
  if (q.to >= shift(today(), -29))
    reports.diag = rpc('diag_report', {
      p_from: q.from < shift(today(), -29) ? shift(today(), -29) : q.from,
      p_to: q.to,
    });
  const settled = await Promise.allSettled(Object.values(reports));
  const failures = [];
  const window = { failures };
  Object.keys(reports).forEach((name, i) => {
    const a = settled[i];
    const val = a.value;
    if (
      a.status !== 'fulfilled' ||
      !val ||
      val.to !== q.to ||
      (name !== 'diag' && val.from !== q.from) ||
      (name === 'insights' &&
        (val.schema !== 1 ||
          !val.totals ||
          val.trend?.length !== days(q.from, q.to) ||
          !val.retention?.selected)) ||
      (name === 'sources' &&
        !['sources', 'totals', 'trend', 'countries', 'channels'].every((k) =>
          Array.isArray(val[k]),
        )) ||
      (name === 'insights' &&
        (![
          'events',
          'outcomes',
          'trend',
          'areas',
          'cohorts',
          'paths',
          'breakdown',
          'distribution',
        ].every((k) => Array.isArray(val[k])) ||
          !val.quality ||
          !Array.isArray(val.retention.daily))) ||
      (name === 'diag' && !Array.isArray(val.items)) ||
      (name === 'board' && val.schema !== 1)
    )
      failures.push(name);
    else window[name] = val;
  });
  return window;
}
async function refresh(q = selection, p = prior, other = custom) {
  if (!token || busy) return;
  if (Date.now() >= exp) return reset(expired);
  const current = ++turn;
  lock(true);
  alertMessage('');
  $('refresh').textContent = 'Mise à jour…';
  try {
    // Authenticate with the primary report before asking for any additional source.
    const board = await rpc('board', asDates(q));
    if (current !== turn || !token) return;
    if (
      board?.schema !== 1 ||
      board.from !== q.from ||
      board.to !== q.to ||
      !Array.isArray(board.health?.services) ||
      !Array.isArray(board.health?.incidents) ||
      !Array.isArray(board.replies) ||
      !board.legacy
    )
      throw Error('board');
    const [now, plans, signals] = await Promise.all([
      loadWindow(q, board),
      rpc('plans').catch(() => null),
      rpc('signals').catch(() => null),
    ]);
    if (current !== turn || !token) return;
    const safePlans =
      Array.isArray(plans) &&
      plans.every(
        (x) =>
          x &&
          typeof x.data === 'object' &&
          x.data &&
          x.id &&
          ['ticket', 'scenario', 'trial'].includes(x.kind),
      )
        ? plans
        : null;
    const safeSignals =
      signals && ['last', 'history', 'incidents'].every((k) => Array.isArray(signals[k]))
        ? signals
        : null;
    if (!safePlans) now.failures.push('plans');
    if (!safeSignals) now.failures.push('signals');
    let old = null;
    if (p) {
      const previous = { ...q, ...p };
      if (q.cohort_from) {
        const delta = days(q.from, p.from) - 1;
        previous.cohort_from = shift(q.cohort_from, delta);
        previous.cohort_to = shift(q.cohort_to, delta);
      }
      if (previous.cohort_from && previous.cohort_from < earliest()) {
        delete previous.cohort_from;
        delete previous.cohort_to;
        old = await loadWindow(previous);
        if (old.insights)
          old.insights.retention = {
            ...old.insights.retention,
            selected: { eligible: 0, returned: 0, immature: 0 },
            daily: [],
          };
      } else old = await loadWindow(previous);
    }
    if (current !== turn || !token) return;
    selection = q;
    prior = p;
    custom = other;
    cancel();
    report = { ...now, plans: safePlans, signals: safeSignals, old };
    const oldTooEarly =
      p && q.cohort_from && shift(q.cohort_from, days(q.from, p.from) - 1) < earliest();
    if (oldTooEarly)
      alertMessage(
        'Comparaison incomplète. Le groupe de départ précédent remonte au delà des 90 jours disponibles.',
      );
    else if (now.failures.length || old?.failures.length)
      alertMessage(
        'Relevé partiel. Certaines sources sont indisponibles. Leurs chiffres ne sont pas remplacés par des zéros.',
      );
    render();
    if ($('access').hidden === false) {
      $('access').hidden = true;
      $('office').hidden = false;
      focusTitle();
    }
    $('note').textContent = '';
  } catch (e) {
    if (turn !== current) return;
    if (!report) return reset(retryMessage);
    cancel();
    alertMessage(
      'Échec de l’actualisation. Vérifie la date du dernier relevé avant toute décision.',
    );
  } finally {
    if (turn === current) {
      lock(false);
      $('refresh').textContent = 'Actualiser';
    }
  }
}
function auto() {
  if (document.hidden || !token) return;
  if (Date.now() >= exp) {
    reset(expired);
    return;
  }
  if (!refetchAllowed()) return;
  if (!custom && selection.to !== today()) {
    void refresh(
      { ...query(days(selection.from, selection.to)), filters: selection.filters },
      null,
      false,
    );
  } else void refresh();
}
$('login').onsubmit = (e) => {
  e.preventDefault();
  void requestCode();
};
$('again').onclick = requestCode;
$('back').onclick = () => {
  reset();
  $('email').focus();
};
$('verify').onsubmit = async (e) => {
  e.preventDefault();
  if (busy || !mail) return;
  const current = ++turn;
  lock(true);
  $('note').textContent = 'Vérification de ton accès…';
  try {
    const r = await send('/auth/v1/verify', { email: mail, token: $('code').value, type: 'email' });
    if (current !== turn) return;
    $('code').value = '';
    $('email').value = '';
    mail = '';
    if (typeof r.access_token !== 'string' || !r.access_token) return reset(retryMessage);
    token = r.access_token;
    exp = Date.now() + 30 * 60000;
    timer = setInterval(auto, 60000);
    expiry = setTimeout(() => reset(expired), 30 * 60000);
    lock(false);
    await refresh();
  } catch (e) {
    if (current !== turn) return;
    lock(false);
    $('code').value = '';
    $('code').focus();
    $('note').textContent =
      e.status === 429
        ? 'Trop de tentatives. Patiente avant de réessayer.'
        : e.status
          ? 'Code incorrect ou expiré. Utilise le dernier code reçu.'
          : retryMessage;
  }
};
$('refresh').onclick = () => {
  if ((index === 14 || index === 15) && report) {
    if (!token || Date.now() >= exp) return reset(expired);
    if (historyView) void historyView.refresh();
    else render();
    return;
  }
  if (index === 9 && !busy) readServices();
  void refresh();
};
$('period').onchange = () => {
  const v = $('period').value;
  if (v === 'custom') configure();
  else
    void refresh(
      {
        ...query(+v),
        filters: selection.filters,
        regular_days: selection.regular_days,
        inactive_days: selection.inactive_days,
        retention: selection.retention,
      },
      null,
      false,
    );
};
$('out').onclick = () => reset();
window.addEventListener('pagehide', () => reset());
document.addEventListener('visibilitychange', auto);
document.addEventListener('visibilitychange', () => {
  if (index !== 9) return;
  for (const source of readouts) source.visibility();
});
lock(false);
