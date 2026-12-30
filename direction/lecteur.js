// The address is used in a single authenticated POST. Later reads use one
// explicitly resolved code. No storage, URL parameter, history or export.
import {
  add,
  el,
  txt,
  box,
  button,
  select,
  label,
  input,
  fmt,
  table,
  tiles,
  tile,
  block,
  detail,
  choices,
} from './commun.js';
import { actions, codeOK, identity, stamp, readStamp, exact } from './exploration.js';
import { croiser } from './croiser.js';

const DAY = 86400000;
const observable = {
  hesitation: 'Suivi arrêté',
  recovered: 'Mot reconnu après un arrêt',
  hint: 'Indice demandé',
  skip: 'Mot passé',
};
const integer = (n, min = 0, max = Number.MAX_SAFE_INTEGER) =>
  Number.isSafeInteger(n) && n >= min && n <= max;
const keysAre = (val, keys) =>
  val &&
  typeof val === 'object' &&
  !Array.isArray(val) &&
  Object.keys(val).sort().join(' ') === keys;
const check = (ok) => {
  if (!ok) throw Error('incomplete');
};
const idOK = (id) =>
  typeof id === 'string' && /^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/.test(id);

export function verifyReader(r, q) {
  check(
    keysAre(r, 'asof_ms items next participants schema') && r.schema === 1 && integer(r.asof_ms, 1),
  );
  check(
    Array.isArray(r.participants) &&
      r.participants.every(codeOK) &&
      new Set(r.participants).size === r.participants.length &&
      (!q.code || r.participants.every((k) => k === q.code)),
  );
  const validTime = (t) => integer(t, q.from_ms, Math.min(q.to_ms - 1, r.asof_ms));
  check(Array.isArray(r.items) && r.items.length <= 100);
  check(
    r.items.every(
      (row, i) =>
        keysAre(row, 'at_ms ayah kind mode participant surah word') &&
        r.participants.includes(row.participant) &&
        validTime(row.at_ms) &&
        row.at_ms <= (i ? r.items[i - 1].at_ms : (q.cursor?.at_ms ?? q.to_ms)) &&
        Object.hasOwn(choices.mode, row.mode) &&
        Object.hasOwn(observable, row.kind) &&
        integer(row.surah, 1, 114) &&
        integer(row.ayah, 1, 286) &&
        integer(row.word, 1, 286),
    ),
  );
  check(
    r.next === null ||
      (keysAre(r.next, 'at_ms id') &&
        validTime(r.next.at_ms) &&
        idOK(r.next.id) &&
        r.items.length > 0 &&
        r.next.at_ms === r.items.at(-1).at_ms &&
        (!q.cursor ||
          q.cursor.at_ms > r.next.at_ms ||
          (q.cursor.at_ms === r.next.at_ms && q.cursor.id > r.next.id))),
  );
  return r;
}
function validSummary(r, range) {
  const s = r?.summary;
  check(
    r?.schema === 1 &&
      r.from_ms === range.from_ms &&
      r.to_ms === range.to_ms &&
      r.dimension === 'event' &&
      r.metric === 'events' &&
      r.aggregate === 'count' &&
      integer(r.asof_ms, 1) &&
      s &&
      integer(s.participants, 0, 1) &&
      integer(s.n) &&
      integer(s.visits) &&
      integer(s.sessions) &&
      Array.isArray(r.items) &&
      r.items.length <= 100 &&
      r.next === null,
  );
  check(
    r.items.every(
      (row) =>
        typeof row?.label === 'string' &&
        integer(row.n) &&
        integer(row.visits) &&
        integer(row.sessions),
    ) &&
      new Set(r.items.map((row) => row.label)).size === r.items.length &&
      r.items.reduce((n, x) => n + x.n, 0) === s.n,
  );
  return r;
}
function totals(r) {
  const s = r.summary;
  const count = (event) => fmt(r.items.find((row) => row.label === event)?.n ?? 0);
  return tiles(
    tile(
      'Visites',
      fmt(s.visits),
      'Avec une action sur la période',
      'Une ouverture au premier plan commence une visite. Si la visite a commencé avant la période, ses actions peuvent encore apparaître ici.',
    ),
    tile(
      'Séances',
      fmt(s.sessions),
      'Avec une action de séance',
      'Une séance commencée puis interrompue compte aussi. Regarde les fins de séance dans le détail des actions.',
    ),
    tile(
      'Blocages',
      count('hesitation'),
      'Arrêts du suivi',
      'Ihfaz attend encore le mot prévu. Le total comprend aussi les arrêts pour lesquels la position du mot n’est pas disponible.',
    ),
    tile(
      'Reprises',
      count('recovered'),
      'Mots reconnus après un arrêt',
      'La reprise peut concerner un blocage plus ancien. Une demande d’indice ou un passage manuel est compté séparément.',
    ),
  );
}
function actionList(r, open) {
  const issues = r.items.filter(
    (row) => ['mic_denied', 'mic_error', 'audio_error', 'app_error'].includes(row.label) && row.n,
  );
  const complications = issues.length
    ? block(
        'Micro, audio et incidents',
        txt(
          'Ces alertes sont distinctes des mots non reconnus. Un refus de micro peut être un choix du lecteur. Choisis une alerte pour voir les visites concernées.',
        ),
        box(
          'quick',
          ...issues.map((row) =>
            button(actions[row.label] + ' · ' + fmt(row.n), () => open(row.label)),
          ),
        ),
      )
    : null;
  return detail(
    'Toutes les actions de ce profil · ' + fmt(r.summary.n),
    'Choisis une action pour retrouver les visites concernées. Une séance peut figurer dans plusieurs lignes. Les rapports de panne iOS sont comptés séparément dans « Fiabilité ».',
    ...(complications ? [complications] : []),
    table(
      ['Action', 'Nombre', 'Visites concernées', 'Séances concernées'],
      [...r.items]
        .sort((x, y) => y.n - x.n)
        .map((x) => [
          Object.hasOwn(actions, x.label)
            ? button(actions[x.label], () => open(x.label), 'inline')
            : 'Action non classée',
          fmt(x.n),
          fmt(x.visits),
          fmt(x.sessions),
        ]),
    ),
  );
}
const sourceLink = () => {
  const link = el('a', 'Tanzil Project');
  link.href = 'https://tanzil.net/';
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  link.referrerPolicy = 'no-referrer';
  return link;
};
async function wordList(rows, stillHere) {
  const panel = block('Mots attendus');
  if (!rows.length) {
    panel.append(
      txt(
        'Aucune position reçue sur cette période. Les versions antérieures peuvent signaler un blocage sans préciser le mot.',
      ),
    );
    return panel;
  }
  // Same static import for every user and every reference, only if needed.
  // The display stays useful if the separate text resource cannot be loaded.
  const lexicon = await import('./mots.js').catch(() => null);
  if (!stillHere()) return;
  let missing = false;
  const lines = rows.map((row) => {
    const word = lexicon?.wordAt(row);
    if (!word) missing = true;
    const arabic = el('bdi', word ?? 'Indisponible', 'reader-word');
    if (word) {
      arabic.lang = 'ar';
      arabic.dir = 'rtl';
    }
    return [
      exact(row.at_ms, false),
      choices.mode[row.mode],
      observable[row.kind],
      arabic,
      'Sourate ' + row.surah + ' · verset ' + row.ayah + ' · mot ' + row.word,
    ];
  });
  panel.append(
    txt(
      'Voici le mot que l’app attendait. Un arrêt peut venir de la lecture, du bruit ou de la reconnaissance. Les paroles du lecteur ne sont jamais enregistrées.',
    ),
    table(['Heure locale', 'Mode', 'Observation', 'Mot attendu', 'Position'], lines),
    add(
      el('small'),
      'Texte de référence © 2007 à 2026 ',
      sourceLink(),
      ', édition Uthmani 1.1. La position suit le découpage d’Ihfaz.',
    ),
  );
  if (missing)
    panel.append(
      txt(
        'Une partie du texte de référence est indisponible. Utilise les positions pour retrouver le passage dans Ihfaz.',
        'xp-warning',
      ),
    );
  return panel;
}

export function lecteur(main, ctx, target, updated) {
  const root = box('xp reader');
  const form = el('form', null, 'panel xp-form');
  form.autocomplete = 'off';
  const status = el('p', null, 'xp-feedback');
  status.setAttribute('role', 'status');
  const output = box('xp-output');
  const key = select('lookupKind', { code: 'Code de suivi', email: 'Adresse du compte' }, 'code');
  const field = input('readerQuery', 'text', '', {
    required: true,
    autocapitalize: 'none',
    autocomplete: 'off',
    spellcheck: false,
  });
  const fieldName = label('Code complet', field);
  const help = txt('', 'xp-help');
  const start = input('readerFrom', 'datetime-local', '', { step: '0.001', required: true });
  const end = input('readerTo', 'datetime-local', '', { step: '0.001', required: true });
  const oldest = () => Math.floor(Date.now() / DAY) * DAY - 89 * DAY;
  const endTime = () => oldest() + 90 * DAY;
  const initial = target?.period ?? {
    from_ms: Date.parse(ctx.q.from),
    to_ms: Date.parse(ctx.q.to) + DAY,
  };
  const dates = detail('Période');
  for (const [control, ms] of [
    [start, initial.from_ms],
    [end, initial.to_ms],
  ]) {
    control.value = stamp(ms, false);
    control.original = { label: control.value, utc: false, ms };
    control.oninput = () => {
      control.original = null;
    };
    control.oninvalid = () => {
      dates.open = true;
    };
  }
  const readPeriod = () => {
    const from_ms = readStamp(start, false),
      to_ms = readStamp(end, false);
    if (from_ms < oldest() || from_ms > Date.now() || to_ms > endTime() || to_ms <= from_ms)
      throw Error('period');
    return { from_ms, to_ms };
  };
  const dateTitle = () => {
    try {
      const r = readPeriod();
      const short = (n) =>
        new Date(n).toLocaleString('fr-CA', {
          day: 'numeric',
          month: 'short',
          hour: 'numeric',
          minute: 'numeric',
          ...(n % 60000 ? { second: 'numeric', fractionalSecondDigits: 3 } : {}),
        });
      dates.querySelector('summary').textContent =
        'Du ' + short(r.from_ms) + ' au ' + short(r.to_ms);
    } catch {
      dates.querySelector('summary').textContent = 'Période à vérifier';
    }
  };
  dateTitle();
  dates.append(
    box('xp-fields xp-time', label('Début inclus', start), label('Fin exclue', end)),
    txt(
      'Heures locales de cet ordinateur. Les détails couvrent les 90 derniers jours. Les filtres de groupe ne s’appliquent pas au dossier.',
      'xp-help',
    ),
  );
  const search = el('button', 'Rechercher', 'primary');
  search.type = 'submit';
  let ongoing = null,
    currentCode = null;
  function clear() {
    form.classList.remove('reader-found');
    ongoing?.abort();
    ongoing = null;
    currentCode = null;
    updated(null);
    output.replaceChildren();
    status.textContent = '';
    search.disabled = false;
  }
  function reset() {
    clear();
    field.value = '';
    const mail = key.value === 'email';
    field.type = mail ? 'email' : 'text';
    field.maxLength = mail ? 254 : 64;
    field.placeholder = mail ? 'Adresse complète' : '32 caractères';
    fieldName.firstChild.textContent = mail ? 'Adresse courriel' : 'Code complet';
    help.textContent = mail
      ? 'Seuls les comptes qui ont autorisé cette recherche sont accessibles. La sauvegarde des progrès ne donne pas cet accès.'
      : 'À partir de la version 14, le code apparaît dans « Réglages », puis « Vie privée », après le premier envoi reçu. Pour les versions précédentes, choisis un profil dans les visites.';
  }
  reset();
  const erase = button(
    'Effacer',
    () => {
      reset();
      field.focus();
    },
    'quiet',
  );
  const list = button('Choisir dans les visites', () => ctx.navigate(13), 'inline');
  key.onchange = reset;
  form.oninput = (event) => {
    if (currentCode && (event.target === start || event.target === end)) {
      key.value = 'code';
      const saved = currentCode;
      reset();
      field.value = saved;
    }
    clear();
    dateTitle();
  };
  form.append(
    box('reader-search', label('Rechercher par', key), fieldName, search, erase),
    help,
    dates,
    box('line', list, status),
  );
  add(root, form, output);
  main.append(root);
  function begin() {
    clear();
    status.textContent = 'Recherche en cours…';
    search.disabled = true;
    const op = new AbortController();
    ongoing = op;
    return op;
  }
  const active = (op) => ongoing === op && root.isConnected;
  function notice(message) {
    output.replaceChildren();
    status.textContent = message;
  }
  const absent =
    'Aucun dossier accessible pour cette recherche. Vérifie les dates et le code ou l’adresse complète.';
  function failed(op, e) {
    if (!active(op)) return;
    clear();
    notice(
      e.status === 404
        ? 'La recherche par adresse n’est pas encore disponible. Ouvre un profil depuis les visites.'
        : e.message === 'incomplete'
          ? 'Le relevé est incomplet. Relance la recherche.'
          : 'Impossible de lire le dossier. Vérifie la connexion et réessaie.',
    );
  }
  async function open(query) {
    const op = begin();
    try {
      const period = readPeriod();
      const request = { ...query, ...period };
      const found = await ctx
        .call('reader', { p_query: request }, op)
        .then((r) => verifyReader(r, request))
        .catch((e) => {
          if (e.status === 404 && query.code) return null;
          throw e;
        });
      if (!active(op)) return;
      const codes = found?.participants ?? [query.code];
      if (!codes.length) {
        notice(absent);
        return;
      }
      if (codes.length > 1) {
        status.textContent = 'Plusieurs profils accessibles';
        output.append(
          block(
            'Choisis un profil',
            txt('Chaque code correspond à un parcours distinct. Les visites restent séparées.'),
            box(
              'quick',
              ...codes.map((code, i) =>
                button('Profil ' + (i + 1) + ' · ' + identity(code), () => choose(code)),
              ),
            ),
          ),
        );
        return;
      }
      const code = codes[0];
      const scope = { ...period, participant: code, filters: {} };
      const [metrics, recent] = await Promise.all([
        ctx
          .call(
            'explore',
            {
              p_query: {
                ...scope,
                metric: 'events',
                dimension: 'event',
                aggregate: 'count',
                limit: 100,
              },
            },
            op,
          )
          .then((r) => validSummary(r, scope)),
        ctx.call('episodes', { p_query: { ...scope, limit: 1 } }, op),
      ]);
      if (!active(op)) return;
      check(
        recent?.schema === 1 &&
          recent.from_ms === scope.from_ms &&
          recent.to_ms === scope.to_ms &&
          Array.isArray(recent.items) &&
          recent.items.length <= 1 &&
          recent.items.every(
            (r) => r.participant === code && Object.hasOwn(choices.persona, r.persona),
          ),
      );
      const last = recent.items[0];
      if (!metrics.summary.n) {
        notice(absent);
        return;
      }
      updated(metrics.asof_ms);
      currentCode = code;
      dates.open = false;
      form.classList.add('reader-found');
      status.textContent = 'Dossier ouvert';
      output.append(
        box(
          'reader-bar',
          box(
            '',
            el('h2', (last ? choices.persona[last.persona] : 'Profil') + ' · ' + identity(code)),
            detail('Afficher le code complet', el('code', code, 'reader-id')),
          ),
          button('Visites et calculs du profil', () => ctx.openVisits(code, period)),
        ),
      );
      output.append(
        totals(metrics),
        actionList(metrics, (event) => ctx.openVisits(code, period, event)),
      );
      if (window.matchMedia('(max-width: 710px)').matches) {
        output.tabIndex = -1;
        output.focus({ preventScroll: true });
        form.scrollIntoView({ block: 'start' });
      }
      if (found) {
        if (found.items.length) output.append(compareWords(code, period, op));
        const detailHost = box('xp-output');
        output.append(detailHost);
        await showPage(detailHost, found, code, period, [], null, op);
      } else output.append(txt('Les positions des mots ne sont pas disponibles sur ce serveur.'));
    } catch (e) {
      if (['period', 'date', 'overlap'].includes(e.message)) {
        dates.open = true;
        notice(
          e.message === 'overlap'
            ? 'Cette heure existe deux fois lors du changement d’heure. Choisis une période plus large.'
            : 'Choisis un début dans les 90 derniers jours et une fin plus tardive, sans dépasser la journée en cours.',
        );
      } else failed(op, e);
    } finally {
      if (active(op)) search.disabled = false;
    }
  }
  function choose(code) {
    if (!codeOK(code)) return;
    key.value = 'code';
    reset();
    void open({ code });
  }
  // Calculate over the selected interval, never over just the visible page.
  // Fresh authorization is checked again by the service on every request.
  function compareWords(code, period, op) {
    const view = box('');
    const explain = el('small', '');
    explain.setAttribute('role', 'status');
    const compare = button(
      'Comparer les mots de la période',
      async () => {
        const progress = new AbortController();
        const stop = () => progress.abort();
        op.signal.addEventListener('abort', stop, { once: true });
        const cancel = button('Annuler le calcul', stop);
        const rows = [];
        let cursor = null;
        let until = period.to_ms;
        compare.disabled = true;
        view.replaceChildren(cancel);
        explain.textContent = 'Lecture de toutes les pages…';
        try {
          const { wordAt } = await import('./mots.js');
          do {
            if (!active(op) || progress.signal.aborted) return;
            const q = { code, ...period, to_ms: until, ...(cursor ? { cursor } : {}) };
            const r = verifyReader(await ctx.call('reader', { p_query: q }, progress), q);
            if (!active(op) || progress.signal.aborted) return;
            if (!r.participants.length) {
              clear();
              notice(absent);
              return;
            }
            until = Math.min(until, r.asof_ms + 1);
            for (const x of r.items) {
              const reference = wordAt(x);
              check(reference);
              rows.push({
                event_ms: x.at_ms,
                name: x.kind,
                mode: x.mode,
                surah: x.surah,
                ayah: x.ayah,
                word: x.word,
                position: x.surah + ':' + x.ayah + ' · mot ' + x.word,
                reference,
              });
            }
            cursor = r.next;
            explain.textContent = fmt(rows.length) + ' observations chargées';
          } while (cursor);
          if (!active(op)) return;
          croiser(view, rows, { positions: true });
          explain.textContent = fmt(rows.length) + ' observations sur toute la période';
        } catch {
          if (!active(op)) return;
          view.replaceChildren();
          explain.textContent = progress.signal.aborted
            ? 'Calcul interrompu.'
            : 'Lecture incomplète. Relance le calcul.';
        } finally {
          cancel.remove();
          op.signal.removeEventListener('abort', stop);
          compare.disabled = false;
        }
      },
      'inline',
    );
    return box('', box('line', compare, explain), view);
  }
  async function showPage(host, page, code, period, history, cursor, op) {
    const words = await wordList(page.items, () => active(op));
    if (!active(op)) return;
    const pager = box(
      'line',
      el(
        'small',
        'Page ' + (history.length + 1) + ' · ' + fmt(page.items.length) + ' observations',
      ),
    );
    const fetchPage = async (next, stack) => {
      if (!active(op)) return;
      const q = { code, ...period, ...(next ? { cursor: next } : {}) };
      host.replaceChildren(txt('Lecture en cours…'));
      try {
        const result = await ctx.call('reader', { p_query: q }, op);
        if (!active(op)) return;
        verifyReader(result, q);
        if (!result.participants.length) {
          clear();
          notice(absent);
          return;
        }
        await showPage(host, result, code, period, stack, next, op);
      } catch (e) {
        failed(op, e);
      }
    };
    if (history.length)
      pager.append(
        button('Page précédente', () => fetchPage(history.at(-1), history.slice(0, -1))),
      );
    if (page.next)
      pager.append(button('Page suivante', () => fetchPage(page.next, [...history, cursor])));
    if (history.length || page.next) words.append(pager);
    host.replaceChildren(words);
  }
  form.onsubmit = (e) => {
    e.preventDefault();
    const text = field.value.trim().toLowerCase();
    const mail = key.value === 'email';
    const value = mail ? text : text.replace(/[\s-]/gu, '');
    if (mail ? !/^[^\s@]+@[^\s@]+\.[^\s@]+$/u.test(value) : !codeOK(value)) {
      clear();
      notice(
        mail
          ? 'Vérifie l’adresse complète.'
          : 'Entre les 32 caractères du code. Un code abrégé ne suffit pas.',
      );
      field.focus();
      return;
    }
    field.value = '';
    void open({ [key.value]: value });
  };
  if (target?.code) choose(target.code);
  return {
    refresh() {
      if (currentCode) choose(currentCode);
      else {
        status.textContent = 'Lance une recherche pour actualiser ce dossier.';
        field.focus();
      }
    },
    dispose() {
      clear();
      field.value = '';
      root.remove();
    },
  };
}
