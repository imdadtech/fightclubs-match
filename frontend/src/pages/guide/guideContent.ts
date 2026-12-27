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
export const GUIDE_SECTIONS: GuideSection[] = [
  {
    id: "demarrer",
    title: "Démarrer",
    summary: "Créer le compte de ton club et préparer tes combattants.",
    steps: [
      { text: "Sur téléphone, ouvre le menu de la page d'accueil avec le bouton ☰ en haut à droite.", image: { src: "/guide/menu-ferme.png", alt: "Page d'accueil sur téléphone avec le bouton menu en haut à droite", width: 390, height: 360 } },
      { text: "Le menu s'affiche en plein écran : Guide, Se connecter et S'inscrire. Une fois connecté, tu y trouves « Mon espace ».", image: { src: "/guide/menu-ouvert.png", alt: "Menu plein écran avec les liens Guide, Se connecter et S'inscrire", width: 390, height: 640 } },
      { text: "Inscris ton club : nom, ville, fédération et disciplines enseignées. Chaque fédération regroupe ses propres disciplines." },
      { text: "Ajoute tes combattants depuis « Profil », un par un.", image: { src: "/guide/profil.png", alt: "Liste des combattants du club dans l'onglet Profil" } },
      { text: "Active les notifications pour être prévenu des propositions, des réponses et des nouvelles annonces." },
    ],
  },
  {
    id: "combattants",
    title: "Ajouter un combattant",
    summary: "Une fiche complète te permet de trouver des adversaires compatibles.",
    steps: [
      { text: "Étape 1 : choisis la fédération, puis les disciplines pratiquées. Seules les disciplines de la fédération choisie sont proposées.", image: { src: "/guide/combattant-federation.png", alt: "Formulaire Nouveau combattant : les fédérations FFB et FFKMDA sont cochées et leurs disciplines apparaissent dessous" } },
      { text: "Renseigne le palmarès de chaque discipline : combats, victoires (dont KO et TKO) et défaites." },
      { text: "Étape 2 : identité, date de naissance, sexe, poids et taille." },
      { text: "Tu préfères que le combattant remplisse lui-même sa fiche ? Envoie-lui le lien à usage unique : il est valable 14 jours et ne demande aucun compte." },
    ],
    tips: ["Un combattant peut avoir plusieurs catégories de poids : il apparaît dans les recherches de chacune."],
  },
  {
    id: "adversaires",
    title: "Trouver un adversaire",
    summary: "Cherche parmi les combattants des autres clubs et propose un combat.",
    steps: [
      { text: "Dans « Adversaires », choisis ton combattant : ses critères sont préremplis (discipline, poids, expérience). Ajuste-les si besoin.", image: { src: "/guide/adversaires-criteres.png", alt: "Écran Trouver un adversaire avec les critères préremplis pour le combattant choisi" } },
      { text: "Parcours les résultats, puis ouvre une fiche pour voir le détail.", image: { src: "/guide/adversaires-resultats.png", alt: "Liste des combattants compatibles, avec leur catégorie de poids et leur niveau de compatibilité" } },
      { text: "La fiche détaillée se débloque avec 1 crédit, une seule fois : elle reste ensuite accessible." },
      { text: "Clique sur « Proposer ce combat ». Le club adverse est prévenu." },
      { text: "Suis la réponse dans « Notifications ». Quand le club accepte, ses coordonnées s'affichent pour organiser le combat." },
    ],
  },
  {
    id: "annonces",
    title: "Publier une annonce",
    summary: "Fais connaître un combat à tous les clubs concernés, sans chercher un par un.",
    steps: [
      { text: "Dans « Annonces », crée une nouvelle annonce. Choisis un combattant pour lui chercher un adversaire, ou « Aucun combattant précis » pour chercher un combattant (gala, tournoi…).", image: { src: "/guide/annonce-formulaire.png", alt: "Formulaire Nouvelle annonce avec le nombre de clubs qui la recevront" } },
      { text: "Indique la discipline, la catégorie de poids, la date, le lieu et, si tu veux, l'expérience demandée et la bourse. Le formulaire annonce combien de clubs seront prévenus." },
      { text: "À la publication, chaque club compatible reçoit un e-mail et une notification." },
      { text: "Les clubs répondent en proposant un combattant. Tu vois son profil, mais pas son club : débloque-le avec 1 crédit pour voir le club et ses coordonnées. Accepte ou décline chaque réponse." },
      { text: "Quand l'affaire est réglée, clôture l'annonce : adversaire trouvé, combat annulé ou autre raison.", image: { src: "/guide/annonce-detail.png", alt: "Détail d'une annonce active avec le bouton Clôturer l'annonce et le rappel qu'elle ne se modifie pas" } },
    ],
    tips: [
      "Une annonce publiée ne se modifie pas. Pour changer la date, le lieu ou les critères, clôture l'ancienne annonce puis publie-en une nouvelle : les clubs concernés sont prévenus de la nouvelle.",
      "Une annonce se clôture toute seule le jour du combat. Les réponses encore en attente sont alors déclinées.",
    ],
  },
  {
    id: "interclubs",
    title: "Organiser un interclub",
    summary: "Réunis les boxeurs de plusieurs clubs et valide des sparrings équilibrés.",
    steps: [
      { text: "Crée l'interclub : nom, date et clubs invités. Un club hors FightClubs se saisit à la main." },
      { text: "Règle l'écart de poids maximum (3 kg par défaut) et l'écart d'âge toléré entre tranches d'âge voisines (aucun par défaut)." },
      { text: "Ajoute les boxeurs de chaque club. Un combattant FightClubs se reprend de sa fiche ; sinon, saisis son âge, son poids et son nombre de combats." },
      { text: "Consulte les propositions de sparring, valide celles qui te conviennent, ou change l'adversaire d'un boxeur.", image: { src: "/guide/interclub-propositions.png", alt: "Propositions de sparring entre deux clubs, avec le verdict de compatibilité" } },
      { text: "Le programme regroupe les sparrings validés : tu peux le partager." },
    ],
    tips: [
      "La plateforme propose, l'entraîneur décide : tu peux choisir un adversaire hors seuils, avec un avertissement.",
      "Une proposition automatique met face à face des boxeurs de clubs différents, du même sexe, dans l'écart de poids maximum.",
      "Une alerte signale un débutant face à un boxeur expérimenté.",
    ],
  },
  {
    id: "evenements",
    title: "Publier un événement",
    summary: "Mets en avant un gala, un tournoi ou un stage sur la page d'accueil du site.",
    steps: [
      { text: "Dans « Événements », crée l'événement : type, date, lieu, disciplines et affiche.", image: { src: "/guide/evenement-formulaire.png", alt: "Formulaire Publier un événement" } },
      { text: "Un gala ou un tournoi est mis en avant les 7 jours qui précèdent sa date. Un stage l'est dès sa publication." },
      { text: "Après sa date, l'événement n'est plus affiché." },
    ],
  },
  {
    id: "presences",
    title: "Suivre les présences",
    summary: "Fais l'appel à chaque séance et suis l'assiduité de tes adhérents.",
    steps: [
      { text: "Ouvre « Présences » : sur ordinateur dans le menu de gauche, sur téléphone depuis « Profil »." },
      { text: "Crée tes cours (par exemple « Adultes, boxe anglaise »)." },
      { text: "Ajoute tes adhérents et inscris-les à leurs cours. « Ajouter mes combattants » reprend les fiches existantes sans les ressaisir." },
      { text: "À chaque séance, fais l'appel : tout le monde est présent par défaut, touche les absents. Tu peux noter un motif." },
      { text: "Dans les statistiques, consulte les présences et absences de chacun sur le mois, la saison ou depuis le début." },
    ],
    tips: [
      "Seules les séances dont l'appel est validé comptent. Un appel se corrige ou se supprime à tout moment.",
      "Les adhérents et les motifs d'absence sont visibles par ton club seulement. N'y note pas de détails médicaux.",
      "Le suivi des présences est gratuit.",
    ],
  },
  {
    id: "credits",
    title: "Les crédits",
    summary: "Les crédits servent à débloquer la fiche détaillée d'un adversaire.",
    steps: [
      { text: "Chaque fiche détaillée coûte 1 crédit, une seule fois." },
      { text: "Dans « Crédits », consulte ton solde et ton historique, et achète un lot de crédits par carte bancaire.", image: { src: "/guide/credits.png", alt: "Écran Crédits avec le solde, l'achat et l'historique" } },
    ],
    tips: ["Publier une annonce, répondre à une annonce et organiser un interclub ne coûtent aucun crédit. Seul le déblocage coûte 1 crédit : celui d'une fiche détaillée, ou celui du club d'un combattant proposé en réponse à ton annonce."],
  },
];
