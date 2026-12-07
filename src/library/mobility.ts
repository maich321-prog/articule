// Mobilité du matin (v2) : exercices, routines, bilan et principes. Données seulement.
// « formation » = vient de « La routine articulaire » (Clovis Guillois, kiné), timecode vérifié sur la vidéo.
// « complement » = choisi en plus par Claude pour un boxeur (contrôle et force en fin d'amplitude).
import type { MobLevel, MobVersion } from '../domain/types'

export const FORMATION = {
  title: 'La routine articulaire',
  author: 'Clovis Guillois',
  url: 'https://guilloisclovis.podia.com/9d950966-7a29-44f3-855a-fb75888c6759',
}

export type MobZone = 'cou' | 'epaules' | 'bras' | 'colonne' | 'hanches' | 'genoux' | 'chevilles' | 'equilibre'

export const ZONE_LABEL: Record<MobZone, string> = {
  cou: 'cou',
  epaules: 'épaules',
  bras: 'coudes et poignets',
  colonne: 'colonne',
  hanches: 'hanches',
  genoux: 'genoux',
  chevilles: 'chevilles',
  equilibre: 'équilibre et contrôle',
}

export interface MobDose {
  /** Répétitions (par sens si perDir). */
  reps?: number
  perDir?: boolean
  /** Durée tenue ou travaillée, en secondes (minuteur). */
  sec?: number
  perSide?: boolean
  sets: number
  /** Secondes par répétition (rythme), pour estimer la durée. */
  repSec?: number
}

export interface MobExercise {
  id: string
  name: string
  short?: string
  zone: MobZone
  source: 'formation' | 'complement'
  timecode?: string
  /** Pour un complément : pourquoi il est là. */
  why?: string
  minLevel?: MobLevel
  goal: string
  targets: string
  start: string
  steps: string[]
  breath: string
  tempo: string
  feel: string
  mistakes: string[]
  easier: string
  harder: string
  stop: string
  /** À montrer au kiné/médecin avant de pousser (antécédent). */
  kine?: string
  /** Minuteur proposé même si la dose est en répétitions. */
  timer?: number
  dose: Record<MobLevel, MobDose>
}

// Les rotations contrôlées : toujours la dose de la formation (3 par sens). Ce qui change avec le niveau,
// c'est la qualité : plus lent, plus de tension, des pauses dans les coins les plus durs (le temps par répétition monte).
const CARS = (perSide: boolean, repSec = 6): Record<MobLevel, MobDose> => ({
  1: { reps: 3, perDir: true, perSide, sets: 1, repSec },
  2: { reps: 3, perDir: true, perSide, sets: 1, repSec: repSec + 1 },
  3: { reps: 3, perDir: true, perSide, sets: 1, repSec: repSec + 2 },
})

const BREATH_CARS = '(Claude, la formation ne parle pas de respiration) Respire lentement par le nez pendant tout le mouvement. Ne bloque jamais ta respiration, même quand tu serres.'
const TEMPO_CARS = 'Le plus lentement possible, « millimètre par millimètre » (formation) : 6 à 10 s par tour.'
const SACCADE = 'Si le mouvement « saute » d’un coup (saccade), reviens juste avant et repasse plus lentement (formation, 48:02).'
const STOP_ANGLE = 'Douleur ou blocage du côté de l’angle qui se ferme (pincement, « ça coince ») : tu t’arrêtes juste avant et tu continues le cercle plus petit. Douleur vive, fourmillements, vertige : tu arrêtes l’exercice.'

const list: MobExercise[] = [
  {
    id: 'cars_cou',
    name: 'Rotations contrôlées du cou',
    short: 'Cou',
    zone: 'cou',
    source: 'formation',
    timecode: '10:32',
    goal: 'Faire le tour complet du cou, vertèbre par vertèbre, pour garder un cou mobile et solide (utile pour encaisser et garder le menton rentré).',
    targets: 'Colonne cervicale (les 7 vertèbres du cou) et les petits muscles profonds du cou.',
    start: 'Debout. Tout le corps est une statue, sauf le cou : les épaules ne bougent pas.',
    steps: [
      'Enroule le cou vers l’avant, une vertèbre après l’autre, menton vers le sternum.',
      'Fais glisser le menton le long de la clavicule jusqu’à regarder derrière ton épaule droite.',
      'Regarde en haut dans le coin de la pièce (le cou part en arrière), puis passe dans l’autre coin en haut.',
      'Regarde derrière ton épaule gauche, remets le menton sur la clavicule et reviens au centre. Puis l’autre sens.',
    ],
    breath: BREATH_CARS,
    tempo: TEMPO_CARS,
    feel: 'Un étirement sur le côté et l’arrière du cou, de la chaleur. Le cou peut craquer légèrement sans douleur : c’est normal.',
    mistakes: ['Bouger le cou en un seul bloc au lieu de vertèbre par vertèbre.', 'Lever l’épaule quand tu inclines la tête (l’oreille va vers l’épaule, pas l’inverse).', 'Tourner vite, comme un échauffement de cours de sport.'],
    easier: 'Fais seulement des demi-cercles devant (d’une épaule à l’autre en passant par le menton).',
    harder: 'Serre légèrement tout le corps (poings serrés, ventre gainé) pour que seul le cou bouge, et marque une pause de 2 s là où c’est le plus dur.',
    stop: STOP_ANGLE,
    dose: CARS(false, 8),
  },
  {
    id: 'cars_omoplate',
    name: 'Rotations contrôlées des omoplates',
    short: 'Omoplates',
    zone: 'epaules',
    source: 'formation',
    timecode: '14:44',
    goal: 'Apprendre à bouger l’omoplate seule dans tous les sens : la base d’une épaule saine pour frapper et garder la garde.',
    targets: 'Omoplate (articulation scapulo-thoracique), trapèzes, dentelé, rhomboïdes.',
    start: 'Debout, bras tendu, main posée sur la couture du pantalon : elle peut monter et descendre, mais pas partir devant ou derrière. Coude tendu, buste immobile.',
    steps: [
      'Monte l’épaule vers l’oreille, le plus haut possible.',
      'Fais le tour d’une horloge : en haut-avant, avant, en bas-avant, en bas, en bas-arrière, arrière, en haut-arrière.',
      'Passe par chaque minute de l’horloge (un vrai cercle, pas un hexagone), le plus grand possible.',
      'Même nombre dans l’autre sens, puis l’autre épaule.',
    ],
    breath: BREATH_CARS,
    tempo: TEMPO_CARS,
    feel: 'Les muscles autour de l’omoplate travaillent ; un peu de chaleur entre les omoplates.',
    mistakes: ['Pencher le buste sur le côté pour monter plus haut.', 'Plier le coude ou laisser la main quitter la couture.', 'Faire de petits cercles rapides.'],
    easier: 'Fais-le à deux épaules en même temps, ou face à un miroir.',
    harder: 'Bras tendu devant toi ou tenu à 90° sur le côté (sous la hauteur de l’épaule), et serre le poing.',
    stop: STOP_ANGLE,
    dose: CARS(true),
  },
  {
    id: 'cars_epaule',
    name: 'Rotations contrôlées de l’épaule',
    short: 'Épaule',
    zone: 'epaules',
    source: 'formation',
    timecode: '17:21',
    goal: 'Explorer tout le cercle de l’épaule en mélangeant montée, rotation et passage en arrière : l’épaule garde toute son amplitude et tu apprends à la contrôler seule.',
    targets: 'Articulation de l’épaule (gléno-humérale), coiffe des rotateurs, deltoïdes, grand dorsal, pectoraux.',
    start: 'Debout, bras tendu le long du corps, coude tendu, poing fermé (ou main ouverte : garde la même du début à la fin). Repère : imagine une croix sur ton biceps, c’est elle qui tourne (pas l’avant-bras).',
    steps: [
      'Tourne la croix du biceps au maximum vers l’extérieur (comme pour essorer un torchon) et croise le bras devant toi vers l’intérieur.',
      'Monte vers le plafond, centimètre par centimètre, en gardant la rotation extérieure. En haut, bloqué : change de rotation sur place (vers l’intérieur), comme si le bras était dans un tube.',
      'Pars sur le côté puis le plus loin possible en arrière (recule loin du mur devant toi), en gardant la rotation intérieure, et redescends : le dos de la main revient contre la cuisse.',
      'Autre sens : rotation intérieure, bras en arrière le plus loin possible sans pencher le buste, en haut change vers l’extérieur, croise devant et redescends.',
    ],
    breath: BREATH_CARS,
    tempo: TEMPO_CARS,
    feel: 'Ça tire sous l’aisselle et dans le dos (côté de l’angle qui s’ouvre) : c’est OK, tu peux aller y chercher. Le bras peut trembler un peu en haut.',
    mistakes: ['Cambrer le dos ou pencher le buste en avant pour lever plus la main.', 'Plier le coude pour aller plus loin.', 'Confondre la rotation du bras (croix du biceps) avec celle de l’avant-bras (la main qui tourne).', 'Ouvrir ou fermer la main en route.'],
    easier: 'Fais un cercle plus petit, sous la hauteur de l’épaule, ou dos contre un mur pour sentir les compensations.',
    harder: 'Poing serré fort et tout le corps gainé (on « irradie » la tension) ; pause de 3 s au point le plus dur.',
    stop: STOP_ANGLE,
    kine: 'Tu as eu une gêne à l’épaule. Si elle revient (surtout un pincement en haut du bras levé), reste sous la hauteur de l’épaule et montre le mouvement au kiné avant de reprendre le cercle complet.',
    dose: CARS(true),
  },
  {
    id: 'cars_coude',
    name: 'Rotations contrôlées du coude',
    short: 'Coude',
    zone: 'bras',
    source: 'formation',
    timecode: '23:10',
    goal: 'Plier et tendre le coude en tournant l’avant-bras au maximum : coudes et avant-bras solides pour encaisser les impacts des coups.',
    targets: 'Coude (flexion, extension), avant-bras (pronation = paume vers le bas, supination = paume vers le haut), biceps, triceps.',
    start: 'Debout, l’avant-bras libre posé sur le ventre et le coude qui travaille calé dans cette main : tu sens tout de suite si l’épaule bouge.',
    steps: [
      'Bras tendu, paume vers le plafond (supination) : plie le coude en tournant encore plus la paume vers l’extérieur, centimètre par centimètre.',
      'En haut, change de rotation : paume vers le bas (pronation).',
      'Tends le bras en tournant encore plus vers le bas à chaque centimètre. On ne change de rotation qu’en haut.',
      'Remonte en gardant la pronation, change en haut, puis repars. Fais le même nombre dans l’autre sens, puis l’autre bras.',
    ],
    breath: BREATH_CARS,
    tempo: TEMPO_CARS,
    feel: 'L’avant-bras travaille et tire un peu quand tu tournes au maximum.',
    mistakes: ['Laisser l’épaule ou le coude partir sur le côté.', 'Changer de rotation en bas.', 'Aller vite et perdre la rotation maximale.'],
    easier: 'Fais d’abord seulement la rotation (paume en haut, paume en bas), coude plié à 90°.',
    harder: 'Poing serré, tension forte, pause de 3 s bras tendu en pronation maximale.',
    stop: STOP_ANGLE,
    dose: CARS(true),
  },
  {
    id: 'cars_poignet',
    name: 'Rotations contrôlées du poignet',
    short: 'Poignet',
    zone: 'bras',
    source: 'formation',
    timecode: '26:05',
    goal: 'Faire le tour complet du poignet sans tricher avec l’avant-bras : des poignets mobiles et solides pour frapper fort sans se blesser.',
    targets: 'Poignet (flexion, extension, inclinaisons côté pouce et côté petit doigt), muscles de l’avant-bras.',
    start: 'Debout, coude plié, l’autre main posée sur l’avant-bras, juste pour sentir s’il tourne (elle ne bloque pas : c’est toi qui isoles). Main ouverte doigts tendus, ou poing fermé : garde la même du début à la fin.',
    steps: [
      'Plie le poignet au maximum (paume vers l’avant-bras).',
      'Bloqué ? Incline-le vers le petit doigt (vers le nombril), sans tourner l’avant-bras.',
      'En restant incliné, passe en extension (paume vers l’avant), puis incline vers le pouce et repasse en flexion avant de revenir dans l’axe : tu as dessiné un cercle.',
      'Fais le même nombre dans l’autre sens, puis l’autre main. Alterne main ouverte et poing fermé selon les jours.',
    ],
    breath: BREATH_CARS,
    tempo: TEMPO_CARS,
    feel: 'Ça tire dans l’avant-bras, surtout main ouverte doigts tendus.',
    mistakes: ['Tourner l’avant-bras (c’est le coude qui bouge, pas le poignet).', 'Plier les doigts pour aller plus loin.', 'Aller vite.'],
    easier: 'Fais les 4 directions séparément (plier, tendre, incliner d’un côté, de l’autre) avant de les relier.',
    harder: 'Poing serré fort ; pause de 3 s dans chaque coin du cercle.',
    stop: STOP_ANGLE,
    dose: CARS(true),
  },
  {
    id: 'cars_colonne',
    name: 'Rotations contrôlées de la colonne',
    short: 'Colonne',
    zone: 'colonne',
    source: 'formation',
    timecode: '29:44',
    goal: 'Bouger la colonne vertèbre par vertèbre dans tous les sens : un dos libre et contrôlé pour tourner le buste dans les coups et esquiver.',
    targets: 'Toute la colonne (dorsale et lombaire), muscles du dos et abdominaux.',
    start: 'Debout, pieds bien écartés, bras croisés devant toi. Le bassin est un seau rempli d’eau : il ne doit rien renverser, seul le dos bouge.',
    steps: [
      'Enroule le dos vertèbre par vertèbre, comme pour t’enrouler autour d’un mur tout proche (pas te pencher en avant), abdos serrés.',
      'Tourne : ton sternum vient au-dessus du pied droit. Ajoute l’inclinaison : enfonce l’épaule droite vers le sol, ouvre le flanc gauche.',
      'Transforme en extension, vertèbre par vertèbre : le sternum regarde le coin du plafond à droite, puis tourne vers le coin à gauche.',
      'Incline à gauche, repasse en flexion (sternum vers le pied gauche) et reviens au centre en te déroulant. Puis l’autre sens.',
    ],
    breath: 'Expire en t’enroulant, inspire en ouvrant la poitrine. Lent, sans jamais bloquer.',
    tempo: 'Très lent : un tour en 12 à 16 secondes.',
    feel: 'Ça bouge et ça tire le long du dos et sur les côtés. Au début, certaines zones semblent « bloquées en un seul morceau » : c’est ce qu’on travaille.',
    mistakes: ['Faire bouger le bassin et les hanches pour tourner plus loin.', 'Se plier en deux au milieu du dos au lieu de s’enrouler vertèbre par vertèbre.', 'Se casser en arrière au niveau du bas du dos.'],
    easier: 'Fais séparément enroulé-déroulé (avant-arrière), puis les inclinaisons, avant de relier en cercle.',
    harder: 'Mains derrière la tête, coudes ouverts, et pause de 3 s dans chaque direction.',
    stop: STOP_ANGLE + ' Douleur qui descend dans la jambe : arrête et parle-en au médecin.',
    dose: CARS(false, 12),
  },
  {
    id: 'cars_hanche',
    name: 'Rotations contrôlées de la hanche',
    short: 'Hanche',
    zone: 'hanches',
    source: 'formation',
    timecode: '35:23',
    goal: 'Le grand cercle de la hanche sur une jambe : des hanches mobiles pour les déplacements, les pivots et la puissance des coups, et de l’équilibre.',
    targets: 'Articulation de la hanche (flexion, ouverture, rotation, extension), fessiers, adducteurs, fléchisseurs de hanche. Équilibre sur la jambe d’appui.',
    start: 'Debout sur une jambe, tenu à un bâton, un meuble ou un mur : l’équilibre ne doit pas te limiter (formation). Repère : un laser sort de ta cuisse, c’est lui qui tourne. Le reste du corps est une statue.',
    steps: [
      'Décolle le pied, genou plié à 90°. Croise le genou vers l’intérieur et tourne la cuisse vers l’extérieur, au maximum.',
      'Monte le genou le plus haut possible en gardant ces rotations, puis ouvre-le sur le côté le plus loin possible, bassin fixe.',
      'Tourne la cuisse dans l’axe (le pied monte vers le plafond) et emmène le genou en arrière, loin du sol, sans pencher le buste ni creuser le dos.',
      'Reviens dans l’axe et pose. Autre sens : arrière, côté, change la rotation en montant, devant, croise, redescends. Puis l’autre jambe.',
    ],
    breath: BREATH_CARS,
    tempo: TEMPO_CARS,
    feel: 'La jambe d’appui travaille, les fessiers et l’arrière de la hanche chauffent. Ça peut trembler : c’est le contrôle qui progresse.',
    mistakes: ['Se pencher en avant pour faire monter le genou en arrière (si le genou monte « trop facilement » derrière, tu triches).', 'Laisser le genou s’effondrer vers l’intérieur au lieu de tourner la cuisse dans l’axe.', 'Tourner le bassin pour ouvrir plus.'],
    easier: 'Fais-le à quatre pattes (genoux et mains au sol) : plus stable.',
    harder: 'Poing serré et tout le corps gainé, pause de 3 s genou en arrière (la position la plus dure). Plus tard (Claude) : sans appui, pour ajouter l’équilibre.',
    stop: STOP_ANGLE + ' Pincement à l’avant de la hanche en montant le genou : cercle plus petit.',
    dose: CARS(true),
  },
  {
    id: 'cars_genou',
    name: 'Rotations contrôlées du genou',
    short: 'Genou',
    zone: 'genoux',
    source: 'formation',
    timecode: '40:03',
    goal: 'Réveiller les petites rotations du genou et les combiner avec plier/tendre : des genoux qui encaissent mieux les appuis et les pivots.',
    targets: 'Genou (flexion, extension et rotation du tibia), ischio-jambiers, quadriceps, poplité.',
    start: 'Assis au sol, une jambe pliée devant toi. Un bras passe sous la cuisse et tient l’autre coude, l’autre main posée sur le tibia pour sentir sa crête. Le talon est légèrement soulevé.',
    steps: [
      'D’abord, sens la rotation : talon au sol, pointe levée, palpe la crête du tibia et tourne la pointe du pied dedans puis dehors. La crête tourne sous tes doigts : imagine un laser qui sort du tibia.',
      'Prends la prise : le bras du même côté passe sous la cuisse et tient l’autre coude, la main libre posée à plat sur le tibia. Tes bras portent la jambe, le pied décolle.',
      'Tourne le tibia vers l’extérieur au maximum et tends la jambe en tournant encore plus à chaque centimètre. On ne change pas de rotation en haut : replie lentement et change en bas (vers l’intérieur).',
      'Tends à nouveau en gardant la rotation intérieure maximale, replie et change en bas. Même nombre dans l’autre sens, puis l’autre jambe. Oublie le pied : regarde le tibia.',
    ],
    breath: BREATH_CARS,
    tempo: TEMPO_CARS,
    feel: 'Ça tire derrière le genou en tendant ; la rotation est petite, c’est normal.',
    mistakes: ['Bouger seulement le pied (la cheville) au lieu du tibia.', 'Laisser la cuisse bouger.', 'Aller vite : la rotation disparaît.'],
    easier: 'Fais seulement les rotations du tibia, genou plié, sans tendre la jambe.',
    harder: 'Assis sur une chaise sans t’aider des mains, cuisse soulevée, et pause de 3 s jambe tendue.',
    stop: STOP_ANGLE + ' Douleur dans le genou (pas juste un étirement derrière) : tu arrêtes.',
    dose: CARS(true),
  },
  {
    id: 'cars_cheville',
    name: 'Rotations contrôlées de la cheville',
    short: 'Cheville',
    zone: 'chevilles',
    source: 'formation',
    timecode: '46:03',
    goal: 'Le tour complet de la cheville en isolant le pied : des chevilles mobiles et réactives pour le jeu de jambes et éviter les entorses.',
    targets: 'Cheville (flexion, extension, inversion, éversion), mollets, muscles du pied et du tibia.',
    start: 'Assis, même prise que pour le genou : le bras passe sous la cuisse et tient l’autre coude, la main libre sur le genou. La jambe est fixe, le pied dans le vide.',
    steps: [
      'Tire la pointe du pied vers toi le plus possible (flexion).',
      'Tourne la plante du pied vers l’intérieur (inversion), puis pousse la pointe loin devant (extension).',
      'Tourne la plante vers l’extérieur (éversion) et reviens pointe vers toi : tu as fait un cercle.',
      'Le plus lentement possible, en agrandissant le cercle jusqu’à presque crampe. Même nombre dans l’autre sens, puis l’autre pied.',
      SACCADE,
    ],
    breath: BREATH_CARS,
    tempo: TEMPO_CARS,
    feel: 'Ça tire sur le dessus du pied et dans le mollet, parfois une crampe légère sous le pied : relâche et reprends.',
    mistakes: ['Tourner la jambe au lieu du pied.', 'Crisper les orteils.', 'Faire de petits cercles rapides.'],
    easier: 'Fais séparément pointe vers toi / pointe loin, puis plante dedans / plante dehors.',
    harder: 'Debout sur l’autre jambe, sans appui, et pause de 3 s dans chaque coin.',
    stop: STOP_ANGLE,
    dose: CARS(true),
  },

  {
    id: 'orteils',
    name: 'Dissociation des orteils',
    short: 'Orteils',
    zone: 'chevilles',
    source: 'formation',
    timecode: '49:32',
    goal: 'Réveiller les petits muscles du pied, endormis par les chaussures : un pied plus solide et plus fin pour les appuis et le jeu de jambes.',
    targets: 'Orteils et muscles intrinsèques du pied (ceux qui restent dans le pied).',
    start: 'Debout ou assis, pieds nus à plat. Trois points restent collés au sol tout le temps : base du gros orteil, base du petit orteil, talon (le trépied).',
    steps: [
      'Écrase les 4 petits orteils au sol et décolle le gros orteil. Tiens 2 à 3 s.',
      'Inverse : écrase le gros orteil et décolle les 4 petits. Tiens 2 à 3 s. Une alternance = 1 répétition.',
      'Ensuite la cascade : décolle tous les orteils, puis repose-les un par un, le plus lentement possible.',
      'Au début, si rien ne bouge, ce n’est pas grave : garde l’intention, la connexion revient en une à deux semaines.',
    ],
    breath: '(Claude) Respiration normale, détendue.',
    tempo: '2 à 3 s par position.',
    feel: 'Le dessous du pied travaille, parfois une petite crampe : relâche et reprends.',
    mistakes: ['Basculer le pied sur le côté au lieu de lever l’orteil (le trépied doit rester au sol).', 'Abandonner parce que ça ne bouge pas les premiers jours.'],
    easier: 'Assis, aide-toi des doigts pour tenir les petits orteils au sol.',
    harder: 'Debout sur un pied, ou lève chaque orteil un par un.',
    stop: 'Crampe qui ne passe pas : arrête, masse le pied, reprends demain.',
    dose: { 1: { reps: 5, perSide: false, sets: 1, repSec: 6 }, 2: { reps: 6, sets: 1, repSec: 6 }, 3: { reps: 6, sets: 1, repSec: 8 } },
  },

  // ── Compléments (Claude) ──────────────────────────────────────────
  {
    id: 'transitions_90_90',
    name: 'Transitions 90/90 sans les mains',
    short: '90/90',
    zone: 'hanches',
    source: 'complement',
    why: 'Les rotations de hanche (interne et externe) sont les plus utiles pour pivoter et se placer en garde, et les plus vite perdues quand on est assis. Ici tu les contrôles activement.',
    goal: 'Passer d’un côté à l’autre en 90/90 en contrôlant la rotation interne et externe des deux hanches.',
    targets: 'Hanches (rotations), fessiers, adducteurs, tronc.',
    start: 'Assis au sol, les deux jambes pliées à 90° : une devant toi, une sur le côté. Buste droit.',
    steps: [
      'Pieds au sol, fais basculer les deux genoux de l’autre côté sans les mains (tu passes en 90/90 de l’autre côté).',
      'Une fois de l’autre côté, redresse le buste au-dessus de la jambe avant.',
      'Reviens de l’autre côté. Une transition = un côté.',
    ],
    breath: 'Expire en basculant les genoux, inspire en te redressant.',
    tempo: 'Lent : 3 s pour basculer, 2 s redressé.',
    feel: 'Les fessiers et l’intérieur des hanches travaillent. Les fesses peuvent un peu glisser : normal au début.',
    mistakes: ['S’aider des mains dès le début (garde-les juste derrière toi si besoin).', 'S’affaler en arrière.', 'Forcer un genou qui fait mal.'],
    easier: 'Mains au sol derrière toi, et écarte un peu plus les pieds.',
    harder: 'Bras tendus devant toi, puis à chaque côté : soulève le genou arrière de 2 cm et tiens 3 s (le plus dur).',
    stop: 'Douleur dans le genou ou pincement à l’avant de la hanche : réduis l’amplitude ou arrête.',
    dose: { 1: { reps: 6, sets: 1, repSec: 6 }, 2: { reps: 8, sets: 1, repSec: 6 }, 3: { reps: 8, sets: 1, repSec: 8 } },
  },
  {
    id: 'squat_profond_actif',
    name: 'Squat profond actif',
    short: 'Squat profond',
    zone: 'chevilles',
    source: 'complement',
    why: 'Une seule position qui travaille chevilles, genoux, hanches et dos ensemble, et que la vie assise fait perdre. En boxe, la flexion de cheville et de hanche sert aux appuis et à la garde basse.',
    goal: 'Tenir le squat le plus bas possible en restant actif : pousser les genoux dehors, dos long, talons au sol.',
    targets: 'Chevilles (flexion), hanches, genoux, bas du dos.',
    start: 'Debout, pieds un peu plus écartés que les hanches, pointes légèrement ouvertes.',
    steps: [
      'Descends le plus bas possible, talons au sol, en gardant le dos long.',
      'En bas, pousse les genoux vers l’extérieur avec les coudes, poitrine ouverte.',
      'Balance-toi doucement d’un pied sur l’autre, puis remonte lentement.',
    ],
    breath: 'Respiration lente par le nez, ventre qui se gonfle.',
    tempo: 'Descente en 3 s, tenue, remontée en 3 s.',
    feel: 'Ça tire dans les mollets, l’intérieur des cuisses et le bas du dos.',
    mistakes: ['Décoller les talons.', 'Laisser les genoux rentrer.', 'S’effondrer en arrondissant tout le dos sans contrôle.'],
    easier: 'Tiens-toi à un meuble ou glisse un livre sous les talons.',
    harder: 'Bras tendus au-dessus de la tête (si l’épaule va bien), ou lève un talon puis l’autre en restant en bas.',
    stop: 'Douleur dans le genou ou pincement à l’avant de la hanche : remonte un peu.',
    timer: 45,
    dose: { 1: { sec: 45, sets: 1 }, 2: { sec: 60, sets: 1 }, 3: { sec: 60, sets: 1 } },
  },
  {
    id: 'fente_basse_active',
    name: 'Fente basse active',
    short: 'Fente basse',
    zone: 'hanches',
    source: 'complement',
    why: 'L’avant de la hanche est raccourci par la position assise et freine l’extension de hanche (poussée de la jambe arrière dans le direct). Version active : on contrôle l’amplitude au lieu de juste s’étirer.',
    goal: 'Gagner de l’extension de hanche et la contrôler : fessier serré, bassin droit.',
    targets: 'Fléchisseurs de hanche (psoas, droit fémoral), fessiers.',
    start: 'Un genou au sol sur un coussin, l’autre pied devant, mains sur les hanches.',
    steps: [
      'Serre la fesse du côté du genou au sol et bascule le bassin en arrière (rentre le bas du ventre).',
      'Avance doucement le bassin sans cambrer, jusqu’à sentir l’avant de la hanche.',
      'Tiens en gardant la fesse serrée, puis change de côté.',
    ],
    breath: 'Longues expirations par la bouche pour relâcher.',
    tempo: 'Tenue continue.',
    feel: 'Ça tire à l’avant de la hanche et du haut de la cuisse du côté du genou au sol.',
    mistakes: ['Cambrer le bas du dos.', 'Relâcher la fesse.', 'Avancer le genou avant au-delà des orteils en force.'],
    easier: 'Moins d’amplitude, mains sur un appui.',
    harder: 'Lève le bras du côté du genou au sol et incline-toi de l’autre côté ; ou soulève le genou arrière de 1 cm pendant 5 s.',
    stop: 'Douleur dans le genou au sol (rajoute un coussin) ou dans le bas du dos.',
    timer: 30,
    dose: { 1: { sec: 30, perSide: true, sets: 1 }, 2: { sec: 40, perSide: true, sets: 1 }, 3: { sec: 45, perSide: true, sets: 1 } },
  },
  {
    id: 'genou_mur_cheville',
    name: 'Genou au mur (cheville)',
    short: 'Genou au mur',
    zone: 'chevilles',
    source: 'complement',
    why: 'La flexion de cheville est le test le plus simple à mesurer, et elle compte pour les appuis, le squat et la prévention des entorses.',
    goal: 'Faire avancer le genou loin devant sans décoller le talon.',
    targets: 'Cheville (flexion dorsale), mollet (soléaire).',
    start: 'Face au mur, un pied à environ 10 cm du mur, l’autre en arrière.',
    steps: [
      'Avance le genou vers le mur, dans l’axe du 2e orteil, talon collé au sol.',
      'Reste 2 s au bout, reviens. Recule le pied si c’est facile.',
      'Fais toutes les répétitions, puis change de côté.',
    ],
    breath: 'Expire en avançant le genou.',
    tempo: '2 s aller, 2 s au bout, 2 s retour.',
    feel: 'Ça tire dans le bas du mollet ou devant la cheville.',
    mistakes: ['Décoller le talon.', 'Laisser le genou partir vers l’intérieur.'],
    easier: 'Pied plus près du mur.',
    harder: 'Tiens une charge sur le genou avant, ou fais-le pied sur une marche.',
    stop: 'Pincement devant la cheville : pas plus loin (angle qui se ferme).',
    dose: { 1: { reps: 8, perSide: true, sets: 1, repSec: 6 }, 2: { reps: 10, perSide: true, sets: 1, repSec: 6 }, 3: { reps: 10, perSide: true, sets: 1, repSec: 6 } },
  },
  {
    id: 'livre_ouvert_actif',
    name: 'Livre ouvert actif (rotation du haut du dos)',
    short: 'Livre ouvert',
    zone: 'colonne',
    source: 'complement',
    why: 'La rotation du haut du dos fait la puissance des crochets et des directs, et protège l’épaule et le bas du dos.',
    goal: 'Tourner le haut du dos au maximum en gardant le bassin et les genoux immobiles.',
    targets: 'Colonne dorsale (rotation), pectoraux, épaule.',
    start: 'Couché sur le côté, genoux pliés à 90° serrés sur un coussin, bras tendus devant toi, mains l’une sur l’autre.',
    steps: [
      'Ouvre le bras du dessus vers l’arrière en suivant ta main des yeux.',
      'Va le plus loin possible sans décoller les genoux, tiens 3 s.',
      'Ramène le bras lentement. Fais toutes les répétitions puis change de côté.',
    ],
    breath: 'Expire en ouvrant.',
    tempo: '3 s ouverture, 3 s tenue, 3 s retour.',
    feel: 'Ça tire dans la poitrine et ça tourne dans le haut du dos.',
    mistakes: ['Décoller les genoux.', 'Ne tourner que le bras sans le buste.'],
    easier: 'Main posée sur la poitrine au lieu du bras tendu.',
    harder: 'En fin d’ouverture, soulève le dos de la main de 2 cm du sol et tiens 5 s.',
    stop: 'Pincement à l’avant de l’épaule : ouvre moins.',
    dose: { 1: { reps: 6, perSide: true, sets: 1, repSec: 9 }, 2: { reps: 6, perSide: true, sets: 1, repSec: 10 }, 3: { reps: 6, perSide: true, sets: 1, repSec: 12 } },
  },
  {
    id: 'cosaque',
    name: 'Fente latérale lente (cosaque)',
    short: 'Cosaque',
    zone: 'hanches',
    source: 'complement',
    minLevel: 2,
    why: 'Ouverture des adducteurs avec contrôle et force en bas : utile pour les déplacements latéraux et les esquives basses.',
    goal: 'Descendre en fente latérale profonde et remonter en contrôle.',
    targets: 'Adducteurs, hanches, chevilles, genoux.',
    start: 'Debout, pieds très écartés, pointes légèrement ouvertes.',
    steps: [
      'Descends sur une jambe, l’autre reste tendue, pointe vers le plafond.',
      'Talon au sol, buste droit, genou dans l’axe du pied.',
      'Remonte lentement, passe de l’autre côté.',
    ],
    breath: 'Inspire en haut, expire en descendant.',
    tempo: '3 s descente, 1 s en bas, 2 s remontée.',
    feel: 'Ça tire dans l’intérieur de la cuisse de la jambe tendue ; la cuisse pliée travaille.',
    mistakes: ['Décoller le talon de la jambe pliée.', 'Genou qui rentre.', 'Arrondir le dos.'],
    easier: 'Descends moins bas, ou tiens-toi à un meuble.',
    harder: 'Tiens 5 s en bas, ou ajoute un poids tenu devant la poitrine.',
    stop: 'Douleur au genou ou à l’aine : réduis.',
    dose: { 1: { reps: 5, perSide: true, sets: 1, repSec: 7 }, 2: { reps: 6, perSide: true, sets: 1, repSec: 7 }, 3: { reps: 6, perSide: true, sets: 1, repSec: 9 } },
  },
]

/** Grosses articulations qui ont un 2e tour dans la version approfondie. */
export const BIG_JOINTS = ['cars_epaule', 'cars_colonne', 'cars_hanche', 'cars_cheville']

export const MOB_EXERCISES: Record<string, MobExercise> = Object.fromEntries(list.map((e) => [e.id, e]))

/** Même ordre dans les trois versions : du cou aux chevilles, puis les compléments. */
export const MOB_ROUTINES: Record<MobVersion, string[]> = {
  // Express : les 5 articulations essentielles, à la dose minimale de la formation.
  express: ['cars_cou', 'cars_epaule', 'cars_colonne', 'cars_hanche', 'cars_cheville'],
  // Quotidienne : toute la routine de la formation (du cou aux orteils) + 2 compléments.
  quotidienne: ['cars_cou', 'cars_omoplate', 'cars_epaule', 'cars_coude', 'cars_poignet', 'cars_colonne', 'cars_hanche', 'transitions_90_90', 'cars_genou', 'cars_cheville', 'orteils', 'squat_profond_actif'],
  // Approfondie : 2e tour des grosses articulations + compléments de force en fin d'amplitude.
  approfondie: [
    'cars_cou', 'cars_omoplate', 'cars_epaule', 'cars_coude', 'cars_poignet', 'cars_colonne', 'livre_ouvert_actif', 'cars_hanche', 'transitions_90_90',
    'fente_basse_active', 'cosaque', 'cars_genou', 'cars_cheville', 'genou_mur_cheville', 'orteils', 'squat_profond_actif',
  ],
}

export interface MobTestDef {
  id: string
  name: string
  zone: MobZone
  sides: boolean
  unit: string
  higherIsBetter: boolean
  target: number
  targetText: string
  /** Écart gauche/droite à partir duquel on parle d'asymétrie. */
  asymmetry: number
  how: string[]
  read: string
}

export const MOB_TESTS: MobTestDef[] = [
  {
    id: 'genou_mur',
    name: 'Genou au mur',
    zone: 'chevilles',
    sides: true,
    unit: 'cm',
    higherIsBetter: true,
    target: 10,
    targetText: '10 cm ou plus',
    asymmetry: 2,
    how: [
      'Pieds nus face au mur, gros orteil à une distance mesurée du mur (mètre ruban au sol).',
      'Avance le genou pour toucher le mur, talon collé au sol, genou dans l’axe du 2e orteil.',
      'Recule le pied jusqu’à la distance maximale où le genou touche encore le mur sans décoller le talon.',
      'Note cette distance orteil-mur en cm, à gauche et à droite.',
    ],
    read: 'Moins de 10 cm : cheville raide. Un écart de 2 cm ou plus entre les deux côtés : à travailler en priorité.',
  },
  {
    id: 'squat',
    name: 'Squat profond',
    zone: 'chevilles',
    sides: false,
    unit: 'note',
    higherIsBetter: true,
    target: 2,
    targetText: '2/2',
    asymmetry: 99,
    how: [
      'Pieds largeur d’épaules, descends le plus bas possible et essaie de tenir 30 s.',
      '2 = cuisses sous l’horizontale, talons au sol, dos long, 30 s sans difficulté.',
      '1 = possible mais talons qui décollent, ou il faut se tenir, ou le dos s’effondre.',
      '0 = impossible, ou douleur.',
    ],
    read: 'Sous 2/2 : chevilles et hanches à travailler (le genou au mur dit si c’est la cheville).',
  },
  {
    id: 'hanche_90_90',
    name: 'Hanches en 90/90 (contrôle)',
    zone: 'hanches',
    sides: true,
    unit: 'note',
    higherIsBetter: true,
    target: 2,
    targetText: '2/2',
    asymmetry: 1,
    how: [
      'Assis en 90/90, buste droit, mains sur les genoux ou les bras croisés. Côté noté = jambe arrière.',
      '2 = tu soulèves le genou arrière de 2 cm et tu tiens 5 s, buste droit.',
      '1 = tu tiens le buste droit en 90/90 mais tu ne soulèves pas le genou.',
      '0 = tu ne tiens pas le buste droit sans les mains.',
    ],
    read: 'Mesure la rotation interne active de la hanche. Une note différente à gauche et à droite = asymétrie à travailler.',
  },
  {
    id: 'flexion_avant',
    name: 'Flexion avant debout',
    zone: 'colonne',
    sides: false,
    unit: 'cm',
    higherIsBetter: false,
    target: 0,
    targetText: 'toucher le sol (0 cm)',
    asymmetry: 99,
    how: [
      'Debout, pieds joints, jambes tendues sans verrouiller les genoux.',
      'Enroule-toi doucement et descends les doigts vers le sol, sans élan.',
      'Note la distance doigts-sol en cm (0 = tu touches le sol ; négatif = les doigts dépassent sous le niveau des pieds, debout sur une marche).',
    ],
    read: 'Au-dessus de 0 : arrière des jambes et dos à assouplir. C’est un test de souplesse (passif), pas de contrôle.',
  },
  {
    id: 'livre_ouvert',
    name: 'Rotation du haut du dos (livre ouvert)',
    zone: 'colonne',
    sides: true,
    unit: 'note',
    higherIsBetter: true,
    target: 2,
    targetText: '2/2',
    asymmetry: 1,
    how: [
      'Couché sur le côté, genoux pliés à 90° serrés sur un coussin, bras tendus devant.',
      'Ouvre le bras du dessus vers l’arrière, genoux immobiles. Côté noté = côté vers lequel tu tournes.',
      '2 = le dos de la main touche le sol sans forcer. 1 = moins de 10 cm du sol. 0 = plus de 10 cm.',
    ],
    read: 'Sous 2 : rotation du buste à travailler (puissance des coups). Écart entre les côtés fréquent chez un droitier.',
  },
  {
    id: 'mains_dos',
    name: 'Mains dans le dos',
    zone: 'epaules',
    sides: true,
    unit: 'cm',
    higherIsBetter: false,
    target: 18,
    targetText: '18 cm ou moins (environ une main)',
    asymmetry: 5,
    how: [
      'Debout, poings fermés. Une main passe par-dessus l’épaule, l’autre par en dessous dans le dos, en un seul mouvement.',
      'Essaie de rapprocher les poings sans forcer ni « grimper » ensuite.',
      'Mesure la distance entre les poings (un ami, ou repère au mètre ruban). Côté noté = bras du haut.',
    ],
    read: 'Plus de 18 cm ou écart de 5 cm entre les côtés : rotations de l’épaule à travailler. Une douleur pendant ce test : note-la et parles-en au médecin ou au kiné.',
  },
  {
    id: 'bras_mur',
    name: 'Bras levés dos au mur',
    zone: 'epaules',
    sides: false,
    unit: 'note',
    higherIsBetter: true,
    target: 2,
    targetText: '2/2',
    asymmetry: 99,
    how: [
      'Dos au mur, talons à 10 cm du mur, fesses, dos et tête contre le mur, bas du dos collé (pas de creux).',
      'Lève les deux bras tendus devant toi, pouces vers le haut, jusqu’au mur au-dessus de la tête.',
      '2 = les pouces touchent le mur sans cambrer. 1 = il manque moins de 10 cm. 0 = plus, ou douleur.',
    ],
    read: 'Sous 2 : épaule et haut du dos raides pour lever les bras. Douleur en haut : arrête, et montre-la au kiné (antécédent d’épaule).',
  },
  {
    id: 'poignets',
    name: 'Extension des poignets',
    zone: 'bras',
    sides: false,
    unit: 'note',
    higherIsBetter: true,
    target: 2,
    targetText: '2/2',
    asymmetry: 99,
    how: [
      'À quatre pattes, mains à plat, doigts vers l’avant, bras tendus.',
      'Avance lentement les épaules au-dessus puis au-delà des mains, paumes collées au sol.',
      '2 = les épaules dépassent les mains sans gêne. 1 = les épaules arrivent au-dessus des mains. 0 = gêne avant.',
    ],
    read: 'Sous 2 : poignets à travailler (ils encaissent chaque coup).',
  },
  {
    id: 'equilibre',
    name: 'Équilibre yeux fermés',
    zone: 'equilibre',
    sides: true,
    unit: 's',
    higherIsBetter: true,
    target: 20,
    targetText: '20 s ou plus',
    asymmetry: 5,
    how: [
      'Pieds nus, mains sur les hanches, lève un pied (genou plié devant), puis ferme les yeux.',
      'Chrono jusqu’à ce que le pied posé bouge, que le pied levé touche le sol ou que tu ouvres les yeux. Maximum 30 s.',
      'Garde le meilleur de 2 essais, à gauche et à droite.',
    ],
    read: 'Moins de 20 s ou écart de 5 s : contrôle du corps et proprioception (le sens de la position) à travailler.',
  },
]

export const MOB_PRINCIPLES: { title: string; text: string }[] = [
  { title: 'Formation · Tu l’utilises ou tu le perds', text: 'Le cerveau est économe : ce que tu n’utilises pas (amplitude, contrôle), il le laisse se dégrader. Une articulation se nourrit grâce au liquide synovial, produit par le mouvement. Assis 80 % du temps, on n’explore qu’une partie de nos articulations : la routine compense.' },
  { title: 'Formation · Règle n°1 : l’angle qui se ferme', text: 'Pendant un mouvement, un angle se ferme et un autre s’ouvre. Douleur ou blocage du côté de l’angle qui se ferme (ça pince, ça coince) : tu ne forces jamais, tu t’arrêtes juste avant. Tension du côté de l’angle qui s’ouvre (ça tire, comme un étirement) : tu peux y aller.' },
  { title: 'Formation · Isoler chaque articulation', text: 'Une seule articulation bouge à la fois. Si le dos se creuse quand tu lèves le bras, c’est de la triche : le mouvement est plus petit, mais c’est ton épaule qui apprend.' },
  { title: 'Formation · Explorer 100 % du cercle', text: 'Dessine le plus grand cercle possible avec chaque articulation, avec l’intention de l’agrandir à chaque instant. Sinon le cerveau se contente de 90 %, et petit à petit le cercle rétrécit.' },
  { title: 'Formation · La dose', text: 'Minimum : 3 rotations dans chaque sens, pour chaque articulation, une fois par jour, tous les jours, toute l’année, comme se brosser les dents. Plus, c’est mieux (midi, soir, en échauffement avant le sport) : c’est sans charge, pas besoin de récupérer. Mais mieux vaut ce minimum tenu que 4 fois par jour abandonnées au bout d’un mois.' },
  { title: 'Formation · Lent et sans saccade', text: 'Le plus lentement possible, millimètre par millimètre, et à chaque instant cherche à maximiser chaque composante (plus de rotation, plus d’amplitude). Si le mouvement saute d’un coup quelque part, reviens juste avant et repasse plus lentement : c’est une zone que ton cerveau ne contrôle pas encore.' },
  { title: 'Claude · Mobilité, souplesse, étirement', text: 'La souplesse, c’est l’amplitude qu’on atteint avec une aide (gravité, mains). La mobilité, c’est l’amplitude que tu contrôles tout seul, avec de la force. L’étirement est une méthode pour gagner en souplesse. Ton but : réduire l’écart entre les deux, pour être fort et précis jusqu’au bout de tes mouvements.' },
  { title: 'Claude · Matin ≠ échauffement', text: 'La routine du matin entretient et développe tes articulations, sans fatigue : elle ne gêne pas le club ni les séances dures, tu peux la faire tous les jours, même le jour de repos. Avant le club ou une séance, tu fais quand même l’échauffement de la séance (corde, shadow…) ; tu peux y glisser quelques rotations (la formation le conseille).' },
  { title: 'Claude · Respiration', text: 'La formation ne donne pas de consigne de respiration. Règle simple : respire lentement par le nez, expire dans les passages durs, ne bloque jamais ta respiration, même quand tu serres fort.' },
  { title: 'Claude · Douleur ≠ progrès', text: 'Étirement, chaleur, tremblements : normal. Pincement, douleur vive, fourmillements, douleur qui reste après : ce n’est pas un progrès. Tu réduis, et si ça dure, médecin ou kiné. La mobilité n’est pas un traitement.' },
  { title: 'Claude · Comment tu progresses', text: 'Niveau 1 : apprendre les mouvements sans compenser. Niveau 2 : plus de répétitions et de tension. Niveau 3 : force en fin d’amplitude (tenues, variantes difficiles). Tu montes quand tu es régulier, que tu te sens en contrôle et sans douleur, pas juste parce que le temps passe. Bilan toutes les 4 semaines.' },
]
