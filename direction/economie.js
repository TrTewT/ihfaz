// Prix en USD hors taxes. Voir le chiffrage de la session 51 et les tarifs de la 50.
// Ce module ne lit aucun compte, n'écrit rien et ne contacte aucun fournisseur.
export const edition = '2026-12-29';
export const audiences = [1_000, 10_000, 100_000, 1_000_000];
export const tarifs = {
  posthog: [[1e6, 0], [2e6, .00005], [15e6, .0000343], [50e6, .0000295],
    [100e6, .0000218], [250e6, .000015], [Infinity, .000009]],
  identified: [[1e6, 0], [2e6, .000198], [15e6, .0000697], [50e6, .000036],
    [100e6, .0000146], [250e6, .0000037], [Infinity, .000001]],
  sentryTeam: [[50_000, 0], [100_000, .0003625], [500_000, .0002188],
    [10e6, .0001875], [20e6, .0001625], [Infinity, .00015]],
  ses: [[10e6, .16 / 1000], [100e6, .14 / 1000], [Infinity, .11 / 1000]],
  mixpanel: [[2,0],[2.5,50],[3,94],[5,281],[10,720],[12.5,945],[15,1170],[17.5,1395],
    [20,1575],[25,2013],[30,2450],[35,2888],[40,3237],[50,3892],[60,4256],[70,4620]],
  compute: {Micro:10, Small:15, Medium:60, Large:110, XL:210, '2XL':410, '4XL':960, '8XL':1870},
};
export const base = {
  version:1, offre:0,
  n:10000, // installations actives du mois, pas des personnes
  visites:8, seances:1, accord:50, compte:20, diagnostic:40, erreurs100:0.5,
  internes:22, ph:3, echantillon:100, jours:90, journal:12,
  octets:500, sauvegarde:5000, tailleBase:20, sortieMo:0.75, codes:0.4, pic:3,
  pointe:15, relais:0, marge:25, calcul:'Micro', restauration:0, externes:0,
  prix:4.99, conversion:2, commission:30, remboursements:3, rc:0, variable:0,
  initial:0, coutCourriel:null, tauxCAD:null, lot:6, plafondCodes:30, charge:0,
};
export const profils = {
  pilote:{n:10,accord:100,diagnostic:100,compte:100,codes:2,calcul:'Gratuit'},
  reference:{},
  invites:{n:100000,compte:0},
  refus:{n:100000,compte:0,accord:0,diagnostic:0},
  sobre:{internes:12,ph:2,jours:30},
  soutenu:{visites:20,internes:28,lot:7,ph:4,accord:80,diagnostic:70,compte:40,codes:1,erreurs100:2},
  maximum:{n:100000,compte:0,accord:100,diagnostic:100},
};
export const ranges = {
  version:[1,1], offre:[0,5],
  n:[0,10000000], visites:[1,200], seances:[0,10], accord:[0,100], compte:[0,100],
  diagnostic:[0,100], erreurs100:[0,100], internes:[1,200], ph:[0,200], echantillon:[0,100],
  jours:[1,90], journal:[1,120], octets:[100,10000], sauvegarde:[100,50000],
  tailleBase:[0,1000000], sortieMo:[0,1000], codes:[0,100], pic:[1,30], pointe:[1,100],
  relais:[0,1], marge:[0,500], restauration:[0,1], externes:[0,100000000],
  prix:[0,10000], conversion:[0,100], commission:[0,100], remboursements:[0,100],
  rc:[0,1], variable:[0,10000], initial:[0,10000000], coutCourriel:[0,1e8], tauxCAD:[0.01,100],
  lot:[1,40],plafondCodes:[1,1e7],charge:[0,1000000],
};
export const isInt = new Set(['version','offre','n','visites','internes','ph','jours','journal','octets','sauvegarde','relais','restauration','rc','initial','lot','plafondCodes']);
export function check(x) {
  if(Object.keys(x).length!==Object.keys(base).length)throw Error('Liste de champs invalide');
  for(const [key,[min,max]] of Object.entries(ranges)) {
    const v=x[key];
    if(v===null && (key==='coutCourriel'||key==='tauxCAD'))continue;
    if(!Number.isFinite(v)||v<min||v>max||(isInt.has(key)&&!Number.isInteger(v)))throw Error('Valeur à corriger pour '+key);
  }
  if(x.ph>x.internes)throw Error('Les actions PostHog font partie du total des actions internes.');
  if(Math.round(x.prix*100)/100!==x.prix)throw Error('Le prix doit être exprimé au cent près.');
  if(!['Gratuit', ...Object.keys(tarifs.compute)].includes(x.calcul))throw Error('Capacité inconnue');
}
export function calculer(input={},joursMois=30) { return bilan(input,joursMois); }
export function tranche(n, grille) {
  let debut=0, total=0;
  for(const [fin,tarif] of grille) {
    total+=Math.max(0,Math.min(n,fin)-debut)*tarif;
    if(n<=fin)break;
    debut=fin;
  }
  return total;
}
export function posthog(n, profils=false) {
  return tranche(n,tarifs.posthog)+(profils?tranche(n,tarifs.identified):0);
}
export const sentry = n=>n>5000 ? 29+tranche(n,tarifs.sentryTeam) : 0;
export const ses = n=>tranche(n,tarifs.ses);
export const mixpanel = n=>tarifs.mixpanel.find(([lim])=>n<=lim*1e6)?.[1]??null;
export function resend(n,pointe) {
  if(n<=3000 && pointe<=100) return 0;
  // Hypothèse prudente de dépassements en milliers entiers.
  const plans=[[50,20,.90],[100,35,.90],[200,160,.80],[500,350,.70],[1000,650,.65],[1500,825,.52],[2500,1150,.46]];
  if(n>2500000) return null;
  return Math.min(...plans.map(([m,b,r])=>b+Math.max(0,Math.ceil(n/1000)-m)*r));
}
export const rcFrais = brut=>brut>=2500 ? brut*.01 : 0;
export function produit(x,k,prix=x.prix) {
  const brut=k*Math.round(prix*100)/100;
  const retours=brut*x.remboursements/100;
  const commissions=(brut-retours)*x.commission/100;
  const rc=x.rc ? rcFrais(brut):0;
  const fraisDirects=x.variable*k;
  return {brut,retours,commissions,rc,fraisDirects,net:brut-retours-commissions-rc-fraisDirects};
}
// Le saut de commission RevenueCat casse la monotonie globale. Étudier les deux
// intervalles et calculer le seuil durable, y compris juste après le saut.
export function seuilDurable(x,charges,unitePrix=false) {
  const parAbonne=(1-x.remboursements/100)*(1-x.commission/100);
  const y=unitePrix?Math.floor(x.n*x.conversion/100+1e-9):x.prix;
  if(!y) return charges===0&&!unitePrix ? 0:null;
  const pas=unitePrix?0.01:1;
  const fixe=charges+(unitePrix?x.variable*y:0);
  const margeOff=y*parAbonne-(unitePrix?0:x.variable);
  const margeOn=margeOff-(x.rc ? .01*y : 0);
  const entier=v=>Math.ceil(v/pas-1e-9);
  if(margeOn<=0) return null;
  const s=entier(fixe/margeOff);
  const marche=x.rc ? entier(2500/y) : Infinity;
  const resultat=s<marche && marche*pas*margeOn>=fixe-1e-9 ? s : Math.max(marche,entier(fixe/margeOn));
  return Number.isFinite(resultat) ? resultat*pas : null;
}
// Hypothèse de pleine couverture. Six passages par demi-heure pour les
// contrôles hébergés. GitHub vérifie les mêmes trois sondes chaque heure.
// Les deux contrôles internes produisent des journaux, sans appel de fonction.
export function sondes(joursMois=30) {
  if(!Number.isInteger(joursMois)||joursMois<28||joursMois>31)throw Error('Nombre de jours du mois invalide');
  const heures=joursMois*24;
  const cycles=heures*60/5;
  const interieur=2*cycles,exterieur=3*cycles,github=3*heures;
  const fixes=exterieur+github;
  return {interieur,exterieur,github,fixes,heures,libresGratuit:500000-fixes,libresPro:2000000-fixes};
}
export function bilan(input={},joursMois=30) {
  const x={...base,...input};check(x);
  const controles=sondes(joursMois);
  const {n,visites:v,internes,jours}=x;
  const actifs=Math.round(n*x.compte/100);
  const participants=Math.round(n*x.accord/100);
  const diagnostics=Math.round(n*x.diagnostic/100);
  const visites=participants*v;
  const evenements=visites*internes;
  const actionsOptionnelles=Math.round(visites*x.ph*x.echantillon/100);
  const erreurs=Math.round(diagnostics*v*x.erreurs100/100);
  const codesRecurrents=Math.round(actifs*x.codes);
  const codes=codesRecurrents+x.initial;
  const maxJour=x.initial+Math.ceil(codesRecurrents*x.pic/joursMois);
  const maxHeure=Math.ceil(maxJour*x.pointe/100);
  const brevoOk=maxJour<=300;
  const tarifSES=ses(codes);
  const coutMail=x.coutCourriel??(brevoOk?0:tarifSES);
  const modeMail=x.coutCourriel!==null?'Devis saisi':brevoOk?'Brevo gratuit':'Amazon SES simulé';
  const lots=visites*Math.ceil(internes/x.lot);
  const relaisMobile=x.relais?lots:0;
  const fonctions=controles.fixes+relaisMobile;
  const brutGo=evenements*x.octets*jours/joursMois/1e9;
  // Fenêtre indépendante de trente jours, avec une borne haute des
  // installations distinctes ayant effectivement transmis une erreur.
  const erreursRetenues=Math.ceil(erreurs*30/joursMois);
  const diagnosticGo=(erreursRetenues*350+Math.min(erreursRetenues,diagnostics)*1000)/1e9;
  // Recouvrement maximal comptes/mesure : borne prudente pour les deux anciens bilans.
  const resumesGo=Math.min(actifs,participants)*v*(1+x.seances)*300*90/joursMois/1e9;
  const journalGo=actifs*v*x.seances*x.journal*x.sauvegarde/1e9;
  const supportGo=participants?(participants*2000+1e6)/1e9:0;
  const profilsGo=actifs*12000/1e9+supportGo;
  const baseGo=x.tailleBase*1024*1024/1e9;
  const baseTotalGo=baseGo+brutGo+diagnosticGo+resumesGo+journalGo+profilsGo;
  const disqueGo=Math.ceil(baseTotalGo*(1+x.marge/100));
  const sortieGo=.05+(actifs*x.sortieMo*1e6+lots*2000)/1e9;
  const logGo=(lots+actifs*v*4+controles.interieur+controles.fixes)*1000/1e9;
  const free=baseTotalGo<=.5 && actifs<=50000 && sortieGo<=5 && logGo<=1 && fonctions<=500000;
  const calcul=x.calcul==='Gratuit'?'Micro':x.calcul;
  const pro={
    socle:25, calcul:tarifs.compute[calcul]-10, disque:Math.max(0,disqueGo-8)*.125,
    auth: Math.max(0,actifs-100000)*.00325, sortie:Math.max(0,sortieGo-250)*.09,
    logs:Math.max(0,logGo-20)*.5, appels:Math.max(0,Math.ceil((fonctions-2e6)/1e6))*2,
    restauration:x.restauration ? 100 : 0,
  };
  const proTotal=Object.values(pro).reduce((a,b)=>a+b,0);
  const gratuitDemande=x.calcul==='Gratuit';
  const gratuitUtilise=gratuitDemande&&free&&!x.restauration;
  const supa=gratuitUtilise ? 0:proTotal;
  // Les deux connexions partenaires sont désactivées. Les hypothèses saisies
  // chiffrent une variante séparée sans modifier les 38 champs enregistrés.
  const apple=99/12;
  const horsApple=supa+coutMail;
  const budget=horsApple+apple+x.externes+n*x.charge;
  const optionPH=posthog(actionsOptionnelles),optionSentry=sentry(erreurs);
  const avecPartenaires=budget+optionPH+optionSentry;
  const option={ph:actionsOptionnelles,erreurs,prixPH:optionPH,prixSentry:optionSentry,
    budget:avecPartenaires,seuil:seuilDurable(x,avecPartenaires)};
  const clients=Math.floor(x.n*x.conversion/100+1e-9);
  const vente=produit(x,clients);
  const seuil=seuilDurable(x,budget);
  const prixMin=seuilDurable(x,budget,true);
  const risques=[];
  const garde=125*1e6;
  const tauxMoyen=evenements/joursMois;
  const premierJourMax=Math.ceil(tauxMoyen*x.pic);
  const enveloppe=(brutGo+supportGo)*1e9/garde;
  if(enveloppe>1)risques.push('Le stockage des mesures dépasse la limite du pilote. Réduire les volumes ou déplacer les analyses avant de grandir.');
  else if(enveloppe>=.7)risques.push('Plus de 70 % du stockage des mesures serait occupé. Préparer la suite dès maintenant.');
  if(premierJourMax>200000)risques.push('Les jours de pointe dépassent le plafond quotidien de mesures du pilote.');
  if(diagnosticGo>.015||Math.ceil(erreurs*x.pic/joursMois)>4096)risques.push('Les diagnostics dépassent un plafond du pilote. Vérifier leur couverture avant de lire les tendances.');
  if(!free)risques.push('Une limite du forfait gratuit de la base serait dépassée.');
  if(gratuitUtilise)risques.push('La base gratuite ne fournit pas de sauvegarde quotidienne automatique.');
  if(!brevoOk&&x.coutCourriel===null)risques.push('Le pic dépasse 300 courriels par jour. Le calcul utilise alors le tarif d’un autre service. Demande un devis à Brevo avant de choisir.');
  if(maxHeure>x.plafondCodes)risques.push('Les codes dépassent la limite horaire simulée. Vérifier le réglage du service de connexion.');
  if(!gratuitUtilise&&(pro.disque+pro.auth+pro.sortie+pro.logs+pro.appels)>0)risques.push('Le total inclut des dépassements théoriques du forfait Pro. Une limite de dépense peut bloquer leur usage.');
  if(!participants)risques.push('Sans accord de mesure, aucune conclusion sur la pratique à partir des actions internes.');
  if(!diagnostics)risques.push('Aucun diagnostic attendu. Ce scénario ne prouve pas une absence de panne.');
  return {x,actifs,participants,diagnostics,visites,evenements,ph:0,erreurs,codes,maxJour,maxHeure,
    brevoOk,tarifSES,coutMail,modeMail,lots,fonctions,brutGo,resumesGo,journalGo,profilsGo,baseGo,baseTotalGo,
    disqueGo,sortieGo,logGo,free,gratuitDemande,gratuitUtilise,pro,proTotal,supa,prixPH:0,prixSentry:0,apple,horsApple,
    controles,joursMois,relaisMobile,option,
    budget,clients,vente,resultat:vente.net-budget,seuil,prixMin,risques,
    seuilPct:n&&seuil!==null ? seuil/n*100:null,coutUnitaire:n?budget/n:null,
    capaciteBruteJours:tauxMoyen?Math.max(0,garde-supportGo*1e9)/(x.octets*tauxMoyen):null,
    supportGo,enveloppe,premierJourMax,diagnosticGo};
}

// Ce composant ne dispose d'aucune clé. Seuls les deux rappels fournis par
// l'espace privé peuvent modifier les scénarios, après une action explicite.
const offres = ['Offre à définir','Plan de révision','Bilan approfondi','Objectifs personnalisés','Parcours guidé','Offre groupée'];
const exemples = {
  reference:'Activité courante', pilote:'Essai privé', invites:'Invités sans compte',
  sobre:'Mesures allégées', soutenu:'Activité intense', maximum:'Tous les invités participent',
  refus:'Aucune mesure transmise',
};
const libelles = {
  n:'Installations actives', prix:'Prix mensuel en $ US', conversion:'Part abonnée en %',
  externes:'Autres dépenses fixes en $ US', commission:'Commission en %',
  remboursements:'Montants remboursés en %', variable:'Coût par abonné en $ US',
  charge:'Autre coût par actif en $ US', tauxCAD:'Dollars canadiens par $ US',
  visites:'Visites par actif', seances:'Séances par visite', compte:'Actifs avec compte en %',
  accord:'Mesure autorisée en %', diagnostic:'Diagnostic autorisé en %',
  erreurs100:'Erreurs par cent visites', internes:'Actions par visite', ph:'Actions par visite si PostHog est activé',
  echantillon:'Part simulée pour PostHog en %', jours:'Jours de mesures brutes', codes:'Codes par compte',
  pic:'Pic du jour, fois la moyenne', pointe:'Part sur une heure en %', plafondCodes:'Codes autorisés par heure',
  initial:'Codes supplémentaires au lancement', coutCourriel:'Devis courriel par mois en $ US',
  journal:'Mois de progression accumulés', octets:'Octets par action', sauvegarde:'Octets par séance sauvegardée',
  tailleBase:'Base initiale en Mio', sortieMo:'Envoi par compte en Mo', marge:'Marge de disque en %',
  lot:'Actions par envoi en moyenne', calcul:'Capacité de la base', restauration:'Restauration à la minute',
  relais:'Relais des envois mobiles', rc:'Gestion des achats par RevenueCat', offre:'Offre envisagée',
};
const fEco = (v,dec=0,min=0)=>v===null?'Indisponible':v.toLocaleString('fr-CA',{maximumFractionDigits:dec,minimumFractionDigits:min});
const monnaie = (v,dec=2)=>v===null?'Indisponible':fEco(v,dec,dec)+' $';
const pctEco = v=>v===null?'Sans base de calcul':v>0&&v<.001?'Moins de 0,001 %':fEco(v,3)+' %';
const nbEco = v=>fEco(v,4);
const taillesEco = [
  ['offre','n','prix','conversion','externes'],
  ['commission','remboursements','variable','charge','rc','tauxCAD'],
  ['visites','seances','compte','accord','diagnostic','erreurs100'],
  ['internes','ph','echantillon','jours','lot','relais'],
  ['codes','initial','pic','pointe','plafondCodes','coutCourriel'],
  ['calcul','restauration','journal','octets','sauvegarde','tailleBase','sortieMo','marge'],
];
const detailsEco = [
  ['Ton hypothèse','Un actif représente une installation qui ouvre Ihfaz au cours du mois. Indique aussi ton salaire, le support, la publicité, le domaine et les autres outils dans les dépenses fixes.'],
  ['Frais et devise','Les commissions portent sur les ventes après remboursements. Le coût par abonné s’ajoute au coût par actif. Le taux de change sert uniquement à afficher un équivalent canadien.'],
  ['Visites et comptes','Les visites sont des ouvertures. Plusieurs séances de pratique peuvent avoir lieu au cours d’une même visite. Les pourcentages de comptes, de mesure et de diagnostic sont indépendants.'],
  ['Actions analysées','Une visite de test simulée a produit 22 actions en quatre envois, avec une pause. Ajuste ce volume à la pratique observée. Les champs PostHog servent uniquement au comparatif des services facultatifs.'],
  ['Codes de connexion','Les codes supplémentaires sont regroupés le premier jour. La limite horaire dépend du réglage réel de connexion. Un devis saisi remplace le prix simulé des courriels.'],
  ['Base de données','La durée de progression représente l’ancienneté du service simulé. Elle ne change aucune règle de conservation. Choisis une puissance pour comparer les tarifs, puis vérifie les performances en charge.'],
];
const dEco = (tag,contenu,cls)=>{
  const el=document.createElement(tag);
  if(contenu!==undefined)el.textContent=contenu;
  if(cls)el.className='eco-'+cls;
  return el;
};
const blocEco = (cls,...enfants)=>{const el=dEco('div',undefined,cls);el.append(...enfants);return el};
const btnEco = (titre,fn,cls)=>{
  const el=dEco('button',titre,cls);el.type='button';el.addEventListener('click',fn);return el;
};
function menuEco(label,options) {
  const el=dEco('select');
  el.setAttribute('aria-label',label);
  for(const [v,t] of options) {
    const op=dEco('option',t);op.value=v;el.append(op);
  }
  return el;
}
function champEco(key) {
  const lib=libelles[key],ligne=dEco('label',undefined,'champ');
  const ouiNon=[[0,'Non'],[1,'Oui']];
  let el;
  if(key==='offre') el=menuEco(lib,offres.map((v,i)=>[i,v]));
  else if(key==='calcul') el=menuEco(lib,['Gratuit',...Object.keys(tarifs.compute)].map(v=>[v,v==='Gratuit'?v:'Pro · '+v]));
  else if(['rc','relais','restauration'].includes(key))el=menuEco(lib,ouiNon);
  else {
    el=dEco('input');
    el.type='text';el.autocomplete='off';el.maxLength=20;
    el.inputMode=isInt.has(key)?'numeric':'decimal';
    el.setAttribute('aria-label',lib);
    if(base[key]===null)el.placeholder='Facultatif';
  }
  el.name=key;
  ligne.append(dEco('span',lib),el);
  return {ligne,el};
}
const termeEco = (texte,valeur,note)=>{
  const box=blocEco('chiffre',dEco('span',texte),dEco('strong',valeur),dEco('small',note));
  return box;
};
const ligneEco = (texte,valeur)=>blocEco('ligne',dEco('span',texte),dEco('b',valeur));
const divEco = (title,body)=>{
  const det=dEco('details');
  det.append(dEco('summary',title),body);return det;
};
const venteEco = b=>b.seuil===null?'Aucun seuil viable':b.seuil>b.x.n?'Hors de portée':pctEco(b.seuilPct);
const parActif = b=>b.coutUnitaire===null?'Sans actif':b.coutUnitaire<.000001?'< 0,000001 $':monnaie(b.coutUnitaire,6);
const nomEco = (b,i)=>'N° '+(i+1)+' · '+offres[b.x.offre]+' · '+fEco(b.x.n)+' actifs · '+monnaie(b.x.prix)+' · '+pctEco(b.x.conversion);
const idEco = id=>typeof id==='string'&&/^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i.test(id);
const diffEco = (v)=>v>0?'+'+monnaie(v):monnaie(v);
function carteEco(b) {
  const {x}=b;
  const montant=blocEco('montant',dEco('span','Budget mensuel estimé'),dEco('strong',monnaie(b.budget)));
  if(x.tauxCAD!==null)montant.append(dEco('small','Environ '+monnaie(b.budget*x.tauxCAD)+' CA au taux saisi.'));
  const texte=b.seuil===null?'Chaque abonnement rapporte trop peu pour couvrir les charges.':!x.n?'Aucune installation active dans cette hypothèse.':
    b.seuil>x.n?'Même si tout le monde s’abonnait, ce prix ne couvrirait pas les charges.':
    b.clients<b.seuil?'Il faudrait '+fEco(b.seuil-b.clients)+' abonnement'+(b.seuil-b.clients>1?'s':'')+' de plus pour couvrir durablement les frais.':
    b.seuil===1?'À ce prix, un abonnement suffirait à couvrir les dépenses saisies.':
    'À ce prix, '+fEco(b.seuil)+' abonnements suffiraient à couvrir les dépenses saisies.';
  const chiffres=blocEco('grille3',
    termeEco('Coût par actif',parActif(b),'Invités et comptes, par mois'),
    termeEco('Part à convertir',venteEco(b),b.seuil===null?'Marge insuffisante':b.seuil===1?'Un abonnement nécessaire':fEco(b.seuil)+' abonnements nécessaires'),
    termeEco('Solde avec cette offre',monnaie(b.resultat),b.clients===1?'Un abonnement simulé':fEco(b.clients)+' abonnements simulés'));
  const summary=blocEco('principal',montant,dEco('p',texte,'synthese'),chiffres);
  const reserves=[];
  if(!x.externes)reserves.push('salaires à ajouter');
  if(b.enveloppe>1||b.diagnosticGo>.015||b.premierJourMax>200000)reserves.push('capacité du pilote dépassée');
  if(reserves.length)summary.append(dEco('p','Prévision à ajuster · '+reserves.join(' · '),'prudence'));
  return summary;
}
function detailBudgetEco(b) {
  const x=b.x;
  const items=[
    ['Base, comptes et suivi interne',b.supa],['Codes de connexion',b.coutMail],
    ['Accès à la distribution Apple',b.apple],['Autres dépenses fixes',x.externes],
    ['Autres dépenses par actif',x.n*x.charge],
  ];
  const charges=blocEco('ventilation');
  for(const [titre,val] of items) {
    const bande=dEco('progress');bande.max=b.budget;bande.value=val;bande.setAttribute('aria-label',titre+' · '+pctEco(100*val/b.budget));
    charges.append(blocEco('cout',ligneEco(titre,monnaie(val)),bande));
  }
  charges.append(ligneEco('Coût mensuel au total',monnaie(b.budget)));
  const p=b.vente;
  const achats=blocEco('produit',
    ligneEco('Abonnements simulés',fEco(b.clients)),ligneEco('Ventes brutes',monnaie(p.brut)),
    ligneEco('Remboursements',monnaie(p.retours)),ligneEco('Commission de la boutique',monnaie(p.commissions)),
    ligneEco('Gestion des achats',monnaie(p.rc)),ligneEco('Dépenses par abonné',monnaie(p.fraisDirects)),
    ligneEco('Revenu net avant budget',monnaie(p.net)),ligneEco('Budget mensuel',monnaie(b.budget)),
    ligneEco('Solde avant impôts',monnaie(b.resultat)),
    ligneEco('Prix minimal à cette conversion',b.prixMin===null?'Non calculable':monnaie(b.prixMin)),
    dEco('p','Le seuil suppose que les ventes et les coûts se répètent chaque mois. Le prix calculé ne prouve aucune intention d’achat.'));
  return blocEco('deux',
    blocEco('fiche',dEco('h3','Où va le budget'),charges),
    blocEco('fiche',dEco('h3','Ce qu’il resterait'),achats));
}
function volumesEco(b) {
  const bdd=blocEco('fiche',dEco('h3','Base et sauvegarde'),
    ligneEco('Occupation simulée',fEco(b.baseTotalGo,3)+' Go'),
    ligneEco('Avec marge, avant minimum inclus',fEco(b.disqueGo)+' Go'),
    ligneEco('Données envoyées',fEco(b.sortieGo,2)+' Go'),ligneEco('Journaux techniques',fEco(b.logGo,2)+' Go'),
    ligneEco('Fonctions hébergées',fEco(b.fonctions)),
    ligneEco('Forfait simulé',b.gratuitUtilise?'Gratuit':b.gratuitDemande?'Pro · Micro':'Pro · '+b.x.calcul));
  if(!b.gratuitUtilise) {
    for(const [key,title] of Object.entries({socle:'Abonnement',calcul:'Puissance supplémentaire',disque:'Disque supplémentaire',auth:'Comptes supplémentaires',sortie:'Transfert supplémentaire',logs:'Journaux supplémentaires',appels:'Appels supplémentaires',restauration:'Restauration'})){
      if(b.pro[key]>0)bdd.append(ligneEco(title,monnaie(b.pro[key])));
    }
  }
  const usages=blocEco('fiche',dEco('h3','Volumes du mois'),
    ligneEco('Actifs avec compte',fEco(b.actifs)),
    ligneEco('Actifs mesurés',fEco(b.participants)),ligneEco('Visites mesurées',fEco(b.visites)),
    ligneEco('Actions internes',fEco(b.evenements)),ligneEco('Envois mobiles groupés',fEco(b.lots)),
    ligneEco('Diagnostics internes',fEco(b.erreurs)),ligneEco('Codes de connexion',fEco(b.codes)),
    ligneEco('Maximum sur une journée',fEco(b.maxJour)),ligneEco('Maximum sur une heure',fEco(b.maxHeure)),
    ligneEco('Envoi du courriel',b.modeMail),ligneEco('Stockage des mesures du pilote',pctEco(b.enveloppe*100)),
    ligneEco('Stockage des diagnostics du pilote',pctEco(b.diagnosticGo/.015*100)));
  return blocEco('deux',usages,bdd);
}

function calendrierEco(b) {
  const month=r=>{
    const c=r.controles;
    const inclus=r.gratuitUtilise?500000:2000000;
    return blocEco('fiche',dEco('h3','Sur '+r.joursMois+' jours'),
      ligneEco('Contrôles extérieurs toutes les 5 min',fEco(c.exterieur)),
      ligneEco('Contrôles horaires GitHub',fEco(c.github)),
      ligneEco('Total des appels de surveillance',fEco(c.fixes)),
      ligneEco('Relais des envois mobiles',fEco(r.relaisMobile)),
      ligneEco('Appels au total',fEco(r.fonctions)),
      ligneEco('Inclus dans la formule simulée',fEco(inclus)),
      ligneEco(r.fonctions>inclus?'Dépassement':'Solde disponible',fEco(Math.abs(inclus-r.fonctions))),
      ligneEco('Frais supplémentaires d’appels',monnaie(r.pro.appels)),
      ligneEco('Contrôles internes hors quota',fEco(c.interieur)),
      ligneEco('Budget total recalculé',monnaie(r.budget)));
  };
  return blocEco('explication',
    dEco('p','À volume mensuel identique, les contrôles continuent même sans visite. Ces chiffres supposent que chaque contrôle prévu est exécuté. Une nouvelle tentative augmente le total.'),
    blocEco('deux',month(b),month(bilan(b.x,31))),
    dEco('p','Les trois sondes extérieures utilisent la même réserve que les relais des envois mobiles. Les deux contrôles internes ont leur propre compteur. Les plafonds mensuels restent de 500 000 appels en gratuit ou 2 millions en Pro, y compris les mois de 31 jours.'));
}

function partenairesEco(b) {
  const o=b.option;
  return blocEco('explication',
    dEco('p','PostHog et Sentry sont désactivés. Le budget principal inclut le suivi interne. Cette comparaison estime le prix supplémentaire de ces deux services sans les activer.'),
    blocEco('deux',
      blocEco('fiche',dEco('h3','Parcours avec PostHog'),
        ligneEco('Actions qui seraient envoyées',fEco(o.ph)),
        ligneEco('Coût supplémentaire',monnaie(o.prixPH)),
        ligneEco('Budget avec cette option',monnaie(b.budget+o.prixPH))),
      blocEco('fiche',dEco('h3','Erreurs avec Sentry'),
        ligneEco('Erreurs qui seraient envoyées',fEco(o.erreurs)),
        ligneEco('Coût supplémentaire',monnaie(o.prixSentry)),
        ligneEco('Budget avec cette option',monnaie(b.budget+o.prixSentry)))),
    ligneEco('Budget avec les deux services',monnaie(o.budget)),
    ligneEco('Abonnements nécessaires avec les deux services',o.seuil===null?'Non calculable':fEco(o.seuil)),
    dEco('p','Les frais supposent que tu autorises le forfait ou le dépassement nécessaire pour traiter tout le volume. Les offres gratuites peuvent interrompre les envois au plafond.'));
}

function comparerEco(b,c) {
  const diff=Object.keys(b.x).filter(k=>b.x[k]!==c.x[k]&&k!=='version');
  const lines=blocEco('comparatif',
    dEco('p','Écart entre la simulation à l’écran et celle choisie pour comparaison.'),
    blocEco('grille3',termeEco('Budget',diffEco(b.budget-c.budget),'par mois'),
      termeEco('Solde',diffEco(b.resultat-c.resultat),'par mois'),
      termeEco('Abonnements requis',b.seuil===null||c.seuil===null?'Non calculable':fEco(b.seuil-c.seuil),'écart au seuil')));
  const val=(x,k)=>k==='offre'?offres[x[k]]:x[k]===null?'Automatique':typeof x[k]==='number'?nbEco(x[k]):x[k];
  if(!diff.length)lines.append(dEco('p','Toutes les hypothèses sont identiques.'));
  else {
    const diffs=blocEco('liste');
    for(const k of diff)diffs.append(ligneEco(libelles[k],val(c.x,k)+' → '+val(b.x,k)));
    lines.append(divEco('Voir les hypothèses modifiées ('+diff.length+')',diffs));
  }
  return lines;
}

export function drawEconomics(host,{scenarios=[],save,remove}={}) {
  const origin=host.ownerDocument;
  const root=dEco('section');root.className='ihfaz-eco';
  root.setAttribute('aria-label','Prévision des coûts et des ventes');
  const registry=[];
  for(const row of (Array.isArray(scenarios)?scenarios:[])) {
    if(!row||!row.data||!idEco(row.id))continue;
    try {
      check(row.data);
      registry.push({id:row.id,b:bilan(row.data)});
    } catch { /* Une version documentaire incompatible ne sera jamais écrasée ici. */ }
  }
  const bar=blocEco('intro',blocEco('intitule',dEco('b','Simulation · 30 jours'),dEco('p','Aucun paiement. Aucun achat. Les montants sont en dollars américains, avant taxes.')));
  const exemple=menuEco('Choisir un exemple',Object.entries(exemples));
  const etalon=Object.keys(exemples).map(p=>({b:bilan(profils[p]),titre:'Exemple · '+exemples[p]}));
  const all=[...registry.map(({b},i)=>({b,titre:nomEco(b,i)})),...etalon];
  const options=registry.map(({b},i)=>[i,nomEco(b,i)]);
  const choisi=menuEco('Simulation enregistrée',[['','Choisir une simulation'],...options]);
  const comparateur=menuEco('Comparer avec',[['','Aucune comparaison'],...all.map(({titre},i)=>[i,titre])]);
  const cliquer=(label,el)=>{const e=dEco('label',undefined,'champ');e.append(dEco('span',label),el);return e};
  const jeu=blocEco('exemples',cliquer('Exemple de départ',exemple),
    btnEco('Appliquer',()=>charger({...base,...profils[exemple.value]})));
  bar.append(jeu);
  const entree=blocEco('entree');
  const inputs=new Map();
  for(const [i,groupe] of taillesEco.entries()) {
    const [titre,aide]=detailsEco[i];
    const grille=blocEco('champs');
    for(const key of groupe) {
      const {ligne,el}=champEco(key);inputs.set(key,el);grille.append(ligne);
    }
    const contenu=blocEco('reglages',grille,dEco('p',aide));
    if(i===0)entree.append(dEco('h3',titre),contenu);
    else entree.append(divEco(titre,contenu));
  }
  const recap=blocEco('recap');
  const message=dEco('p',undefined,'message');
  message.setAttribute('role','status');
  const erreur=dEco('p',undefined,'erreur');
  erreur.setAttribute('role','alert');
  const variations=blocEco('variations');
  const detailsBudget=blocEco('budget');
  const volumes=blocEco('volumes');
  const calendrier=blocEco('calendrier');
  const partenaires=blocEco('partenaires');
  const alertes=blocEco('alertes');
  const diff=blocEco('ecarts');
  const sauvegarde=blocEco('sauvegarde');
  const personnel=registry.length>0;
  let etat=null, editionId=null, occupe=false, confirmation=null;
  const boutonSauver=btnEco('Enregistrer une copie',()=>appel('nouvelle'),'principal-btn');
  const boutonMaj=btnEco('Mettre à jour',()=>appel('miseajour'));
  const boutonRetirer=btnEco('Retirer de la liste',()=>appel('retirer'),'retrait');
  const confirmationBloc=blocEco('confirmation');
  const menuSauve=blocEco('liste-enreg',cliquer('Mes simulations',choisi),btnEco('Ouvrir',()=>{
    if(choisi.value==='') {message.textContent='Choisis une simulation dans la liste.';return}
    const item=registry[+choisi.value];if(item)charger(item.b.x,item.id);
  }));
  if(personnel)sauvegarde.append(menuSauve);
  const editionNom=dEco('p',undefined,'modification');
  if(save)sauvegarde.append(editionNom,blocEco('actions',boutonSauver,boutonMaj,boutonRetirer),confirmationBloc);
  if(Array.isArray(scenarios)&&registry.length!==scenarios.length)
    sauvegarde.append(dEco('p','Certaines simulations sont incompatibles avec cette version. Elles restent intactes.'));
  const autorise=()=>{
    boutonSauver.disabled=occupe||!etat;
    boutonMaj.hidden=!editionId;boutonMaj.disabled=occupe||!etat;
    boutonRetirer.hidden=!editionId||!remove;boutonRetirer.disabled=occupe;
  };
  const replier=()=>{confirmation=null;confirmationBloc.replaceChildren()};
  function mettreAJourListe(result,mode) {
    const indexCmp=comparateur.value===''?null:+comparateur.value;
    const idCmp=indexCmp!==null?registry[indexCmp]?.id:null;
    const exempleCmp=indexCmp!==null&&indexCmp>=registry.length?indexCmp-registry.length:null;
    const retrait=mode==='retirer';
    const id=retrait?editionId:result.id;
    if(!idEco(id)||(mode==='miseajour'&&id!==editionId))throw Error('identifiant');
    if(!retrait)check(result.data);
    const idx=registry.findIndex(row=>row.id===id);
    if(idx>=0)registry.splice(idx,1);
    if(!retrait)registry.unshift({id,b:bilan(result.data)});
    editionId=retrait?null:id;
    const saved=registry.map(({b},i)=>({b,titre:nomEco(b,i)}));
    all.splice(0,all.length,...saved,...etalon);
    const options=(items,empty)=>[new Option(empty,''),...items.map((s,i)=>new Option(s.titre,String(i)))];
    choisi.replaceChildren(...options(saved,'Choisir une simulation'));
    comparateur.replaceChildren(...options(all,'Aucune comparaison'));
    const nouv=exempleCmp!==null?registry.length+exempleCmp:registry.findIndex(row=>row.id===idCmp);
    comparateur.value=nouv<0?'':String(nouv);
    choisi.value=retrait?'':'0';
    if(registry.length&&!menuSauve.parentNode)sauvegarde.prepend(menuSauve);
    if(!registry.length)menuSauve.remove();
    editionNom.textContent=retrait?'Nouvelle simulation':'Modification de la simulation n° 1';
    if(nouv<0||!etat)diff.replaceChildren();
    else diff.replaceChildren(comparerEco(etat,all[nouv].b));
  }
  async function appel(mode) {
    if(occupe||(!etat&&mode!=='retirer'))return;
    if(mode!=='nouvelle'&&!editionId)return;
    if(mode!=='nouvelle'&&mode!==confirmation) {
      confirmation=mode;
      const confirmer=btnEco(mode==='retirer'?'Confirmer le retrait':'Confirmer la mise à jour',()=>appel(mode));
      const annuler=btnEco('Annuler',()=>{replier();(mode==='retirer'?boutonRetirer:boutonMaj).focus()});
      confirmationBloc.replaceChildren(dEco('p',mode==='retirer'?'Retirer définitivement cette simulation enregistrée ?':'Remplacer la simulation enregistrée par les valeurs affichées ?'),blocEco('actions',confirmer,annuler));
      confirmer.focus();return;
    }
    replier();
    occupe=true;autorise();
    const boutons=root.querySelectorAll('input, button, select');
    boutons.forEach(el=>{el.disabled=true});
    message.textContent='En cours…';
    try {
      const result=mode==='retirer'?await remove(editionId):mode==='nouvelle'?await save({...etat.x}):await save({...etat.x},editionId);
      if(result===false)throw Error('non confirmé');
      // Le tableau renvoie la ligne confirmée. Le simulateur local peut
      // reconstruire le composant lui-même pendant la sauvegarde.
      if(root.isConnected){
        if(mode==='retirer'?result?.removed!==true:!result?.data)throw Error('non confirmé');
        mettreAJourListe(result,mode);
      }
      message.textContent=mode==='retirer'?'Simulation retirée.':'Simulation enregistrée.';
      if(mode==='retirer'){editionId=null;editionNom.textContent='Nouvelle simulation'}
    } catch {
      message.textContent='L’opération n’a pas été confirmée. Vérifie la liste avant de réessayer.';
    } finally {
      occupe=false;boutons.forEach(el=>{el.disabled=false});autorise();
    }
  }
  const echelle=(b)=>{
    const grille=blocEco('paliers');
    const valeurs=audiences.map(n=>bilan({...b.x,n}));
    const max=Math.max(...valeurs.map(v=>v.budget));
    for(const c of valeurs) {
      const bout=btnEco('',()=>{
        inputs.get('n').value=String(c.x.n);actualiser();
        variations.querySelector('[aria-pressed="true"]')?.focus({preventScroll:true});
      });
      bout.setAttribute('aria-pressed',String(c.x.n===b.x.n));
      const bande=dEco('progress');bande.max=max;bande.value=c.budget;bande.setAttribute('aria-hidden','true');
      bout.append(dEco('span',fEco(c.x.n)+' actifs'),dEco('strong',monnaie(c.budget)),bande);
      grille.append(bout);
    }
    variations.replaceChildren(grille);
  };
  function actualiser() {
    if(occupe)return;
    replier();message.textContent='';erreur.textContent='';
    const cfg={version:1};
    let faute='';
    for(const [k,el] of inputs) {
      el.removeAttribute('aria-invalid');
      const s=el.value.trim().replace(',','.');
      if(k==='calcul'){cfg[k]=s;continue}
      if(s===''&&base[k]===null){cfg[k]=null;continue}
      const [lo,hi]=ranges[k];
      const v=Number(s);
      if(!/^(?:\d+\.?\d*|[.]\d+)$/.test(s)||!Number.isFinite(v)||v<lo||v>hi||(isInt.has(k)&&!Number.isInteger(v))) {
        el.setAttribute('aria-invalid','true');
        faute ||= 'Vérifie « '+libelles[k]+' ». Entre un nombre '+(isInt.has(k)?'entier ':'')+'de '+nbEco(lo)+' à '+nbEco(hi)+'.';
      } else cfg[k]=v;
    }
    if(!faute&&cfg.ph>cfg.internes) {
      faute='Le nombre envoyé à PostHog ne peut pas dépasser le nombre total d’actions par visite.';
      inputs.get('ph').setAttribute('aria-invalid','true');
    }
    if(!faute&&Math.round(cfg.prix*100)/100!==cfg.prix) {
      faute='Limite le prix à deux décimales.';inputs.get('prix').setAttribute('aria-invalid','true');
    }
    try { etat=faute?null:bilan(cfg) } catch { etat=null;faute='Vérifie les valeurs saisies.' }
    autorise();
    for(const k of [recap,calculs,comparaison])k.hidden=!etat;
    if(!etat){erreur.textContent=faute;return}
    const b=etat;
    recap.replaceChildren(carteEco(b));
    if(comparateur.value!=='') {
      const comparais=all[+comparateur.value];
      if(comparais)diff.replaceChildren(comparerEco(b,comparais.b));
    } else diff.replaceChildren();
    detailsBudget.replaceChildren(detailBudgetEco(b));volumes.replaceChildren(volumesEco(b));
    calendrier.replaceChildren(calendrierEco(b));partenaires.replaceChildren(partenairesEco(b));
    const avis=[...b.risques];
    if(!b.x.externes)avis.unshift('Ce budget exclut les salaires et les frais fixes supplémentaires. Pense à les inclure pour juger la rentabilité de l’entreprise.');
    alertes.replaceChildren();alertes.hidden=!avis.length;
    if(avis.length) {
      const liste=dEco('ul');for(const texte of avis)liste.append(dEco('li',texte));
      alertes.append(dEco('h3','À vérifier avant de décider'),liste);
    }
    echelle(b);
  }
  function charger(values,id=null) {
    if(occupe)return;
    editionId=id;
    for(const [key,el] of inputs) {
      el.value=values[key]===null?'':String(values[key]).replace('.',',');
    }
    choisi.value=id?String(registry.findIndex(row=>row.id===id)):'';
    editionNom.textContent=id?'Modification de la simulation n° '+(+choisi.value+1):'Nouvelle simulation';
    actualiser();
    if(origin.activeElement&&root.contains(origin.activeElement))message.textContent='Les hypothèses à l’écran ont été remplacées.';
  }
  entree.addEventListener('input',actualiser);
  entree.addEventListener('change',actualiser);
  comparateur.addEventListener('change',actualiser);
  const comparaison=blocEco('comparaison',cliquer('Comparer avec',comparateur),diff);
  const note=blocEco('explication',
    dEco('p','Les tarifs datent du 29 décembre 2026. Cette simulation ne lit aucune donnée de pratique et ne modifie aucun forfait. Les arrondis d’affichage peuvent différer d’un cent du total.'),
    dEco('p','Le budget utilise le prix de Supabase pour la base et les mesures internes. Le prix annuel Apple est réparti sur douze mois. Si le plafond gratuit de Brevo est dépassé, les codes sont estimés au tarif de remplacement Amazon SES. Le domaine, les taxes et le travail de migration restent à ajouter.'),
    dEco('p','Les programmes commerciaux de 15 % nécessitent de vérifier ton admissibilité. Le taux de 30 % est une hypothèse prudente pour la première année. RevenueCat, si choisi, coûte ici 1 % de la totalité des ventes dès 2 500 $ de ventes mensuelles.'),
    dEco('p','On arrondit le nombre d’abonnés à l’entier inférieur. Les seuils cherchent le nombre ou le prix qui couvre les charges même après un changement de tranche. Ce prix théorique n’est ni un prix conseillé ni une preuve que la boutique le propose.'),
    dEco('p','Les paliers gardent la puissance de la base et le devis saisi constants. Ils ne garantissent ni la rapidité ni la capacité du service. Les données sont des hypothèses de travail, indépendantes du filtre de dates.'));
  const calculs=blocEco('calculs',alertes,
    blocEco('projection',dEco('h3','Si l’audience grandit'),dEco('p','Choisis un palier pour appliquer cette audience aux autres hypothèses.'),variations),
    detailsBudget,divEco('Détail des volumes et de la base',volumes),
    divEco('Surveillance sur 30 ou 31 jours',calendrier),
    divEco('Coût des services facultatifs désactivés',partenaires),divEco('Comment lire ces montants',note));
  root.append(bar,recap,entree,erreur,sauvegarde,message,comparaison,calculs);
  for(const prev of host.querySelectorAll(':scope > .ihfaz-eco'))prev.remove();
  host.append(root);
  charger(base);
  return root;
}
