import { t } from "../../i18n";

export interface GuideImage {
  /** Fichier de `public/guide/`, généré par `npm run guide:shots`. */
  src: string;
  alt: string;
  /** Dimensions de l'image (840 × 720 par défaut, pour une capture de l'écran d'un ordinateur). */
  width?: number;
  height?: number;
}

export interface GuideStep {
  text: string;
  image?: GuideImage;
}

export interface GuideSection {
  /** Ancre de la section : `/guide#annonces`. */
  id: string;
  title: string;
  /** Une phrase qui dit à quoi sert la fonction. */
  summary: string;
  steps: GuideStep[];
  /** À retenir : règles et limites à connaître avant de se lancer. */
  tips?: string[];
}

/** Contenu du guide utilisateur. Les règles décrites ici doivent rester celles de l'application. */
export const guideSections = (credits: boolean): GuideSection[] => [
  {
    id: "demarrer",
    title: t("Démarrer"),
    summary: t("Créer le compte de ton club et préparer tes combattants."),
    steps: [
      { text: t("Sur téléphone, ouvre le menu de la page d'accueil avec le bouton ☰ en haut à droite."), image: { src: "/guide/menu-ferme.png", alt: t("Page d'accueil sur téléphone avec le bouton menu en haut à droite"), width: 390, height: 360 } },
      { text: t("Le menu s'affiche en plein écran : Guide, Se connecter et S'inscrire. Une fois connecté, tu y trouves « Mon espace »."), image: { src: "/guide/menu-ouvert.png", alt: t("Menu plein écran avec les liens Guide, Se connecter et S'inscrire"), width: 390, height: 640 } },
      { text: t("Inscris ton club : nom, ville, fédération et disciplines enseignées. Chaque fédération regroupe ses propres disciplines.") },
      { text: t("Ajoute tes combattants depuis « Profil », un par un."), image: { src: "/guide/profil.png", alt: t("Liste des combattants du club dans l'onglet Profil") } },
      { text: t("Active les notifications pour être prévenu des propositions, des réponses et des nouvelles annonces.") },
    ],
  },
  {
    id: "combattants",
    title: t("Ajouter un combattant"),
    summary: t("Une fiche complète te permet de trouver des adversaires compatibles."),
    steps: [
      { text: t("Étape 1 : choisis la fédération, puis les disciplines pratiquées. Seules les disciplines de la fédération choisie sont proposées."), image: { src: "/guide/combattant-federation.png", alt: t("Formulaire Nouveau combattant : les fédérations FFB et FFKMDA sont cochées et leurs disciplines apparaissent dessous") } },
      { text: t("Renseigne le palmarès de chaque discipline : combats, victoires (dont KO et TKO) et défaites.") },
      { text: t("Étape 2 : identité, date de naissance, sexe, poids et taille.") },
      { text: t("Tu préfères que le combattant remplisse lui-même sa fiche ? Envoie-lui le lien à usage unique : il est valable 14 jours et ne demande aucun compte.") },
    ],
    tips: [t("Un combattant peut avoir plusieurs catégories de poids : il apparaît dans les recherches de chacune.")],
  },
  {
    id: "adversaires",
    title: t("Trouver un adversaire"),
    summary: t("Cherche parmi les combattants des autres clubs et propose un combat ou un sparring."),
    steps: [
      { text: t("Dans « Adversaires », choisis ton combattant : ses critères sont préremplis (discipline, poids, expérience). Ajuste-les si besoin."), image: { src: "/guide/adversaires-criteres.png", alt: t("Écran Trouver un adversaire avec les critères préremplis pour le combattant choisi") } },
      { text: t("Parcours les résultats, puis ouvre une fiche pour voir le détail."), image: { src: "/guide/adversaires-resultats.png", alt: t("Liste des combattants compatibles, avec leur catégorie de poids et leur niveau de compatibilité") } },
      ...(credits ? [{ text: t("La fiche détaillée se débloque avec 1 crédit, une seule fois : elle reste ensuite accessible.") }] : []),
      { text: t("Clique sur « Proposer ce combat ». Le club adverse est prévenu.") },
      { text: t("Suis la réponse dans « Notifications ». Quand le club accepte, ses coordonnées s'affichent pour organiser le combat.") },
      { text: t("Pour mettre les gants sans combat, choisis « Un sparring » en haut de la recherche, puis « Proposer un sparring » sur la fiche.") },
    ],
    tips: [t("Un sparring accepté échange vos coordonnées. Il n'a pas de résultat et ne change pas le palmarès.")],
  },
  {
    id: "annonces",
    title: t("Publier une annonce"),
    summary: t("Fais connaître un combat, un sparring ou un interclub à tous les clubs concernés, sans chercher un par un."),
    steps: [
      { text: t("Dans « Annonces », crée une nouvelle annonce et choisis son type : combat, sparring ou interclub. Pour un combat ou un sparring, choisis le combattant concerné, ou « Aucun combattant précis » pour chercher un combattant (gala, tournoi…)."), image: { src: "/guide/annonce-formulaire.png", alt: t("Formulaire Nouvelle annonce avec le nombre de clubs qui la recevront") } },
      { text: t("Indique la discipline, la catégorie de poids, la date, le lieu et, si tu veux, l'expérience demandée et la bourse (combat seulement). Le formulaire annonce combien de clubs seront prévenus.") },
      { text: t("À la publication, chaque club compatible reçoit un e-mail et une notification.") },
      {
        text: credits
          ? t("Les clubs répondent en proposant un combattant. Tu vois son profil, mais pas son club : débloque-le avec 1 crédit pour voir le club et ses coordonnées. Accepte ou décline chaque réponse.")
          : t("Les clubs répondent en proposant un combattant. Tu vois son club et son profil. Accepte ou décline chaque réponse."),
      },
      { text: t("Quand l'affaire est réglée, clôture l'annonce : adversaire trouvé, combat annulé ou autre raison."), image: { src: "/guide/annonce-detail.png", alt: t("Détail d'une annonce active avec le bouton Clôturer l'annonce et le rappel qu'elle ne se modifie pas") } },
      { text: t("Pour un interclub, indique la date, le lieu, les disciplines et ton message. L'annonce part aux clubs de ton département (d'après le code postal) qui pratiquent une de ces disciplines.") },
      { text: t("Les clubs répondent « Nous participons » en choisissant leurs boxeurs, depuis « Notifications », onglet « Annonces ». Dans « Annonces », accepte ou décline chaque club : en l'acceptant, tu peux l'ajouter à l'un de tes interclubs avec ses boxeurs.") },
    ],
    tips: [
      t("Une annonce publiée ne se modifie pas. Pour changer la date, le lieu ou les critères, clôture l'ancienne annonce puis publie-en une nouvelle : les clubs concernés sont prévenus de la nouvelle."),
      t("Une annonce de combat ou de sparring se clôture toute seule le jour prévu. Les réponses encore en attente sont alors déclinées."),
    ],
  },
  {
    id: "interclubs",
    title: t("Organiser un interclub"),
    summary: t("Réunis les boxeurs de plusieurs clubs et valide des sparrings équilibrés."),
    steps: [
      { text: t("Crée l'interclub : nom, date et clubs invités. Un club hors FightClubs se saisit à la main.") },
      { text: t("Règle l'écart de poids maximum (3 kg par défaut) et l'écart d'âge toléré entre tranches d'âge voisines (aucun par défaut).") },
      {
        text: t("Chaque club choisit ses boxeurs, compétiteurs et loisirs. Les clubs invités sont prévenus et le font depuis « Interclubs », rubrique « Clubs qui t'invitent » ; pour ton club, utilise « Choisir mes boxeurs »."),
        image: { src: "/guide/interclub-selection.png", alt: t("Écran Mes boxeurs : les compétiteurs et les loisirs du club à cocher") },
      },
      { text: t("Les loisirs sont les adhérents sans fiche combattant, ajoutés dans « Présences ». Leur sexe, leur date de naissance et leur poids sont demandés la première fois ; le poids se met ensuite à jour sur leur fiche d'adhérent.") },
      { text: t("Pour un club hors FightClubs, ou un boxeur de passage, ajoute-le à la main : âge, poids et nombre de combats.") },
      { text: t("Consulte les propositions de sparring, valide celles qui te conviennent, ou change l'adversaire d'un boxeur."), image: { src: "/guide/interclub-propositions.png", alt: t("Propositions de sparring entre deux clubs, avec le verdict de compatibilité") } },
      { text: t("Le programme regroupe les sparrings validés : tu peux le partager.") },
    ],
    tips: [
      t("Un club n'a aucun boxeur tant qu'il n'a pas choisi. La sélection se modifie jusqu'au jour de l'interclub ; retirer un boxeur supprime ses sparrings."),
      t("La plateforme propose, l'entraîneur décide : tu peux choisir un adversaire hors seuils, avec un avertissement."),
      t("Une proposition automatique met face à face des boxeurs de clubs différents, du même sexe, dans l'écart de poids maximum."),
      t("Une alerte signale un débutant face à un boxeur expérimenté."),
    ],
  },
  {
    id: "evenements",
    title: t("Publier un événement"),
    summary: t("Mets en avant un gala, un tournoi ou un stage sur la page d'accueil du site."),
    steps: [
      { text: t("Dans « Événements », crée l'événement : type, date, lieu, disciplines et affiche."), image: { src: "/guide/evenement-formulaire.png", alt: t("Formulaire Publier un événement") } },
      { text: t("Un gala ou un tournoi est mis en avant les 7 jours qui précèdent sa date. Un stage l'est dès sa publication.") },
      { text: t("Après sa date, l'événement n'est plus affiché.") },
    ],
  },
  {
    id: "presences",
    title: t("Suivre les présences"),
    summary: t("Fais l'appel à chaque séance et suis l'assiduité de tes adhérents."),
    steps: [
      { text: t("Ouvre « Présences » : sur ordinateur dans le menu de gauche, sur téléphone depuis « Profil ».") },
      { text: t("Crée tes cours (par exemple « Adultes, boxe anglaise »).") },
      { text: t("Ajoute tes adhérents et inscris-les à leurs cours. « Ajouter mes combattants » reprend les fiches existantes sans les ressaisir.") },
      { text: t("À chaque séance, fais l'appel : tout le monde est présent par défaut, touche les absents. Tu peux noter un motif.") },
      { text: t("Dans les statistiques, consulte les présences et absences de chacun sur le mois, la saison ou depuis le début.") },
    ],
    tips: [
      t("Seules les séances dont l'appel est validé comptent. Un appel se corrige ou se supprime à tout moment."),
      t("Les adhérents et les motifs d'absence sont visibles par ton club seulement. Seuls les adhérents que tu inscris à un interclub sont visibles par l'organisateur, sans les motifs d'absence. N'y note pas de détails médicaux."),
      t("Le suivi des présences est gratuit."),
    ],
  },
  ...(credits
    ? [
      {
        id: "credits",
        title: t("Les crédits"),
        summary: t("Les crédits servent à débloquer la fiche détaillée d'un adversaire."),
        steps: [
          { text: t("Chaque fiche détaillée coûte 1 crédit, une seule fois.") },
          { text: t("Dans « Crédits », consulte ton solde et ton historique, et achète un lot de crédits par carte bancaire."), image: { src: "/guide/credits.png", alt: t("Écran Crédits avec le solde, l'achat et l'historique") } },
        ],
        tips: [t("Publier une annonce, répondre à une annonce et organiser un interclub ne coûtent aucun crédit. Seul le déblocage coûte 1 crédit : celui d'une fiche détaillée, ou celui du club d'un combattant proposé en réponse à ton annonce.")],
      },
      ]
    : []),
];
