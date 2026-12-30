import {
  el,
  add,
  txt,
  block,
  box,
  table,
  button,
  input,
  select,
  label,
  note,
  detail,
  time,
  day,
  fmt,
} from './commun.js';
import { drawEconomics } from './economie.js';
const sources = {
  app: 'Application',
  mail: 'Courriel',
  beta: 'TestFlight',
  store: 'App Store',
  internal: 'Essai interne',
};
const area = {
  navigation: 'Navigation',
  voice: 'Reconnaissance',
  audio: 'Écoute',
  account: 'Compte',
  backup: 'Sauvegarde',
  progress: 'Progrès',
  display: 'Affichage',
  reading: 'Lecture',
  reliability: 'Stabilité',
  other: 'Autre',
};
const topics = { bug: 'Problème', idea: 'Idée', question: 'Question' };
const priority = { normal: 'Normale', critical: 'Critique', high: 'Haute', low: 'Faible' };
const ticketStages = {
  new: 'À examiner',
  investigate: 'Enquête',
  fixing: 'En correction',
  verify: 'À valider',
  done: 'Résolu',
};
const trialStages = {
  draft: 'À étudier',
  test: 'En essai',
  review: 'À interpréter',
  keep: 'À retenir',
  drop: 'Écarté',
};
const feature = {
  review: 'Révision',
  coaching: 'Accompagnement',
  family: 'Famille',
  offline: 'Accès hors connexion',
  planning: 'Planning',
  stats: 'Analyse des progrès',
  other: 'Autre piste',
};
const metric = {
  return: 'Taux de retour',
  complete: 'Séances terminées',
  interest: 'Intérêt exprimé',
  weekly: 'Retour à une semaine',
  adoption: 'Adoption de l’option',
};
const labels = {
  title: 'Titre court',
  source: 'Origine',
  topic: 'Type',
  area: 'Rubrique',
  priority: 'Priorité',
  count: 'Signalements liés',
  build: 'Version de l’app',
  stage: 'État',
  feature: 'Piste',
  metric: 'Indicateur',
  target: 'Cible en %',
  baseline: 'Départ en %',
  observed: 'Résultat en %',
  sample: 'Taille du groupe',
  from: 'Du',
  to: 'Au',
  price: 'Prix envisagé en $ US',
};
const val = (x) => (Number.isFinite(x) ? fmt(x, 2) + ' %' : 'À mesurer');
const msg =
  'Échec de l’enregistrement. Le tableau a pu changer sur un autre ordinateur. Actualise avant de réessayer.';
function tracker(host, ctx, kind) {
  const trial = kind === 'trial';
  const stages = trial ? trialStages : ticketStages;
  const list = ctx.report.plans.filter((x) => x.kind === kind);
  const layout = box('work-list'),
    out = box('edit');
  const header = box(
    'line',
    el('h2', trial ? 'Hypothèses de travail' : 'Problèmes et suggestions'),
    button(trial ? 'Nouvelle hypothèse' : 'Ajouter un sujet', () => edit(), 'primary'),
  );
  const status = el('p');
  status.setAttribute('role', 'status');
  host.append(layout);
  const activeOnly = select('stageFilter', { all: 'Tous les états', ...stages }, 'all');
  activeOnly.setAttribute('aria-label', 'Filtrer par état');
  const grid = box('');
  if (list.length)
    layout.append(
      header,
      out,
      box('line', el('small', fmt(list.length) + ' fiches enregistrées'), activeOnly),
      grid,
    );
  else
    layout.append(
      header,
      out,
      txt(
        trial
          ? 'Enregistre une idée, son objectif mesurable et les dates du test.'
          : 'Crée un sujet à partir des retours ou d’un essai personnel.',
        'empty',
      ),
    );
  const starter = trial
    ? {
        title: '',
        feature: 'review',
        metric: 'weekly',
        from: ctx.today,
        to: ctx.today,
        target: 20,
        baseline: null,
        observed: null,
        sample: 0,
        price: 0,
        stage: 'draft',
      }
    : {
        title: '',
        topic: 'bug',
        source: 'mail',
        area: 'other',
        priority: 'normal',
        count: 1,
        build: 0,
        stage: 'new',
      };
  function rows() {
    const filtered = list.filter(
      (x) => activeOnly.value === 'all' || x.data.stage === activeOnly.value,
    );
    grid.replaceChildren(
      table(
        trial
          ? ['Hypothèse', 'Indicateur', 'Départ', 'Cible', 'Résultat', 'Groupe', 'État']
          : ['Sujet', 'Priorité', 'Origine', 'Nombre', 'Version', 'État'],
        filtered.map((r) => {
          const x = r.data;
          const open = button(x.title, () => edit(r), 'inline');
          return trial
            ? [
                open,
                metric[x.metric],
                val(x.baseline),
                val(x.target),
                val(x.observed),
                fmt(x.sample),
                stages[x.stage],
              ]
            : [
                open,
                el(
                  'span',
                  priority[x.priority],
                  ['high', 'critical'].includes(x.priority) ? 'amber' : '',
                ),
                sources[x.source],
                fmt(x.count),
                x.build || 'Inconnue',
                stages[x.stage],
              ];
        }),
        'Aucune fiche dans cet état.',
      ),
    );
  }
  rows();
  activeOnly.onchange = rows;
  function edit(row, preset) {
    const f = el('form', null, 'editor');
    const data = row?.data ?? { ...starter, ...preset };
    const group = box('fields three');
    const menus = {
      source: sources,
      topic: topics,
      area,
      priority,
      stage: stages,
      feature,
      metric,
    };
    const title = input('title', 'text', data.title, {
      maxLength: 86,
      minLength: 3,
      required: true,
      placeholder: trial ? 'Ex. Une révision courte le soir' : 'Ex. Démarrage du micro lent',
      autocomplete: 'off',
    });
    for (const key of Object.keys(starter).filter((k) => k !== 'title')) {
      const optional = ['baseline', 'observed'].includes(key);
      const whole = ['build', 'sample', 'count'].includes(key);
      const control = menus[key]
        ? select(key, menus[key], data[key])
        : ['from', 'to'].includes(key)
          ? input(key, 'date', data[key], { required: true })
          : input(key, 'number', data[key], {
              required: !optional,
              min: key === 'count' ? 1 : 0,
              max: whole ? 99999999 : key === 'price' ? 10000 : 100,
              step: whole ? 1 : 0.01,
              placeholder: optional ? 'Inconnu' : '',
            });
      group.append(label(labels[key], control));
    }
    const submit = el('button', row ? 'Enregistrer les changements' : 'Enregistrer', 'primary');
    submit.type = 'submit';
    const actions = box(
      'quick',
      submit,
      button('Annuler', () => out.replaceChildren()),
    );
    const log = box('revision');
    status.textContent = '';
    f.append(
      label('Titre du sujet', title),
      txt(
        'Garde uniquement le sujet. Ne copie ni coordonnées, ni extrait de message, ni donnée personnelle.',
      ),
      group,
      txt(
        trial
          ? 'Les résultats sont saisis à partir de tes observations. Laisser un champ vide indique qu’il reste à mesurer. Un prix ici ne change jamais l’application.'
          : 'Résume le problème sans recopier de données personnelles. Indique zéro si tu ne connais pas la version de l’app. Le compteur correspond au nombre de retours liés au sujet.',
      ),
      actions,
      status,
      log,
    );
    if (row) {
      actions.append(
        button('Historique', async () => {
          try {
            const entries = await ctx.call('plan_history', { p_id: row.id });
            if (!f.isConnected) return;
            log.replaceChildren(
              table(
                ['Révision', 'Date', 'État', trial ? 'Résultat' : 'Occurrences', 'Consulter'],
                entries.map((x) => [
                  fmt(x.version),
                  time(x.stamp),
                  stages[x.data.stage],
                  trial ? val(x.data.observed) : fmt(x.data.count),
                  detail(
                    'Détail',
                    ...Object.entries(x.data).map(([k, v]) =>
                      txt(labels[k] + ' · ' + (menus[k]?.[v] ?? v ?? 'Inconnu')),
                    ),
                  ),
                ]),
              ),
            );
          } catch {
            status.textContent = 'Historique indisponible.';
          }
        }),
        button(
          'Supprimer',
          () => {
            log.replaceChildren(
              txt('Supprimer cette fiche et son historique ? Cette action est définitive.'),
              box(
                'quick',
                button('Conserver', () => log.replaceChildren()),
                button(
                  'Confirmer la suppression',
                  async () => {
                    try {
                      await ctx.removePlan(kind, row.id);
                      if (f.isConnected) ctx.rerender();
                    } catch {
                      status.textContent = msg;
                    }
                  },
                  'danger',
                ),
              ),
            );
          },
          'quiet',
        ),
      );
    }
    f.onsubmit = async (e) => {
      e.preventDefault();
      const values = Object.fromEntries(new FormData(f));
      values.title = values.title.trim();
      for (const key of Object.keys(values))
        if (!menus[key] && !['title', 'from', 'to'].includes(key))
          values[key] = values[key] === '' ? null : +values[key];
      if (values.title.length < 3 || /[@<>]|\d{6}|:\/\//.test(values.title)) {
        status.textContent = 'Choisis un titre court sans adresse, numéro personnel ou lien.';
        return;
      }
      if (trial && (values.from > values.to || (values.observed != null && !values.sample))) {
        status.textContent =
          'Vérifie les dates et indique la taille du groupe si un résultat est renseigné.';
        return;
      }
      submit.disabled = true;
      try {
        await ctx.savePlan(kind, values, row?.id);
        if (!f.isConnected) return;
        ctx.rerender();
        const note = el('p', 'Fiche enregistrée.', 'mint');
        note.setAttribute('role', 'status');
        document.querySelector('.work-list')?.prepend(note);
      } catch {
        status.textContent = msg;
      } finally {
        submit.disabled = false;
      }
    };
    out.replaceChildren(f);
    title.focus();
    title.select();
  }
  return edit;
}
// Fetch only while this private tab is in view. Never cache a body in the
// general report or copy it into the permanent issue tracker.
function inbox(ctx, edit) {
  const { from, to } = ctx.report.board;
  const list = box('reader-inbox');
  const status = el('p');
  status.setAttribute('role', 'status');
  const actions = box('quick');
  const panel = block(
    'Messages des lecteurs',
    txt('Les messages les plus récents s’affichent en premier. Les heures sont celles du Québec.'),
    status,
    list,
    actions,
  );
  const cursors = [null];
  async function load(page) {
    const before = cursors[page];
    actions.replaceChildren();
    status.textContent = 'Ouverture des messages…';
    try {
      const result = await ctx.call('messages', { p_from: from, p_to: to, p_before: before });
      if (!panel.isConnected) return;
      if (
        !Array.isArray(result?.items) ||
        typeof result.more !== 'boolean' ||
        result.items.length > 25 ||
        (result.more && !result.items.length)
      )
        throw Error('messages');
      const rows = result.items.map((m) => {
        if (
          !Number.isSafeInteger(m.id) ||
          typeof m.body !== 'string' ||
          !['idea', 'bug'].includes(m.topic) ||
          !Number.isInteger(m.build) ||
          !Number.isFinite(Date.parse(m.stamp))
        )
          throw Error('message');
        const body = txt(m.body, 'reader-message');
        body.dir = 'auto';
        const item = box(
          'notice',
          box(
            '',
            box(
              'line',
              el('strong', topics[m.topic] + ' · ' + time(m.stamp)),
              el('small', 'Version ' + (m.build || 'd’essai')),
            ),
            body,
          ),
        );
        if (edit)
          item.append(
            button(
              'Créer un sujet',
              () =>
                edit(null, {
                  source: 'app',
                  topic: m.topic,
                  area: 'other',
                  build: m.build,
                  count: 1,
                  title: '',
                }),
              'inline',
            ),
          );
        return item;
      });
      list.replaceChildren(...rows);
      status.textContent = rows.length
        ? 'Page ' +
          fmt(page + 1) +
          ' · ' +
          fmt(rows.length) +
          (rows.length === 1 ? ' message' : ' messages')
        : 'Aucun message reçu sur cette période.';
      if (page > 0) actions.append(button('Plus récents', () => load(page - 1)));
      if (result.more) {
        cursors[page + 1] = result.items.at(-1).id;
        actions.append(button('Plus anciens', () => load(page + 1)));
      }
      if (status.dataset.open) status.scrollIntoView({ block: 'nearest' });
      status.dataset.open = '1';
    } catch {
      if (!panel.isConnected) return;
      list.replaceChildren();
      status.textContent = 'Impossible de charger les messages pour le moment.';
      actions.append(button('Réessayer', () => load(page)));
    }
  }
  void load(0);
  return panel;
}

export function manage(host, index, ctx) {
  if (index === 11) {
    const saved = ctx.report.plans;
    if (!saved)
      host.append(
        note(
          'Sauvegarde indisponible',
          'Tu peux faire tes calculs ici. Les changements seront perdus si tu quittes la page.',
          '',
          'warn',
        ),
      );
    const section = box('');
    host.append(section);
    drawEconomics(
      section,
      saved
        ? {
            scenarios: saved.filter((x) => x.kind === 'scenario'),
            save: (d, id) => ctx.savePlan('scenario', d, id),
            remove: (id) => ctx.removePlan('scenario', id),
          }
        : {},
    );
    return;
  }
  if (index === 10) {
    const a = ctx.report.board.replies.filter((r) => r.area !== 'message');
    const messages = box('');
    host.append(messages);
    if (!ctx.report.board.replies_enabled)
      messages.append(
        note('Réception en pause', 'Les messages précédents restent consultables.', null, 'warn'),
      );
    const edit = ctx.report.plans ? tracker(host, ctx, 'ticket') : null;
    messages.append(inbox(ctx, edit));
    const d = block(
      'Avis rapides reçus',
      txt(
        'Avant la version 14, les lecteurs choisissaient une rubrique sans écrire de message. Une même personne peut avoir envoyé plusieurs avis.',
      ),
    );
    host.append(d);
    d.append(
      table(
        edit
          ? ['Jour', 'Retour', 'Rubrique', 'Version', 'Nombre', 'Suivre']
          : ['Jour', 'Retour', 'Rubrique', 'Version', 'Nombre'],
        a.map((r) => [
          day(r.d),
          topics[r.topic],
          area[r.area],
          r.build || 'Inconnue',
          fmt(r.n),
          ...(edit
            ? [
                button(
                  'Créer un sujet',
                  () =>
                    edit(null, {
                      source: 'app',
                      topic: r.topic,
                      area: r.area,
                      build: r.build,
                      count: r.n,
                      title: topics[r.topic] + ' · ' + area[r.area],
                    }),
                  'inline',
                ),
              ]
            : []),
        ]),
        'Aucun avis rapide reçu sur ces dates.',
      ),
    );
    host.append(
      detail(
        'Courriels, avis Apple et pièces jointes',
        txt(
          'Les courriels et les pièces jointes restent dans la boîte de contact ou chez Apple. Pour suivre un problème, crée un sujet et résume la difficulté sans recopier de données personnelles.',
        ),
      ),
    );
  } else {
    host.append(
      note(
        'Avant de lancer une offre',
        'Choisis une amélioration gratuite, une période et un indicateur. Fixe ta cible avant d’observer les résultats. Compare des groupes semblables qui ont eu le même temps pour revenir.',
        button('Voir la fidélisation', () => ctx.navigate(5)),
      ),
    );
    if (ctx.report.plans) tracker(host, ctx, 'trial');
    host.append(
      block(
        'Exemple de test sans paiement',
        txt(
          'Propose à un groupe de tester une séance courte. Compare les retours une semaine plus tard avec un groupe comparable. Note aussi les retours négatifs et les séances interrompues.',
        ),
        txt(
          'Si la répartition entre groupes n’est pas aléatoire, les lecteurs les plus motivés peuvent expliquer la différence. Une intention déclarée ne garantit pas un achat.',
        ),
        button('Simuler les coûts', () => ctx.navigate(11), 'inline'),
      ),
    );
  }
  if (!ctx.report.plans)
    host.append(
      note(
        'Fiches temporairement indisponibles',
        'Actualise la page pour retrouver ton historique.',
        null,
        'warn',
      ),
    );
}
