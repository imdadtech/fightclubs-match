export interface GuideSection {
  /** Ancre de la section : `/guide#annonces`. */
  id: string;
  title: string;
  /** Une phrase qui dit à quoi sert la fonction. */
  summary: string;
  steps: string[];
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
      "Inscris ton club : nom, ville, fédération et disciplines enseignées. Chaque fédération regroupe ses propres disciplines.",
      "Ajoute tes combattants depuis « Profil », un par un.",
      "Active les notifications pour être prévenu des propositions, des réponses et des nouvelles annonces.",
    ],
  },
  {
    id: "combattants",
    title: "Ajouter un combattant",
    summary: "Une fiche complète te permet de trouver des adversaires compatibles.",
    steps: [
      "Étape 1 : choisis la fédération, puis les disciplines pratiquées. Seules les disciplines de la fédération choisie sont proposées.",
      "Renseigne le palmarès de chaque discipline : combats, victoires (dont KO et TKO) et défaites.",
      "Étape 2 : identité, date de naissance, sexe, poids et taille.",
      "Tu préfères que le combattant remplisse lui-même sa fiche ? Envoie-lui le lien à usage unique : il est valable 14 jours et ne demande aucun compte.",
    ],
    tips: ["Un combattant peut avoir plusieurs catégories de poids : il apparaît dans les recherches de chacune."],
  },
  {
    id: "adversaires",
    title: "Trouver un adversaire",
    summary: "Cherche parmi les combattants des autres clubs et propose un combat.",
    steps: [
      "Dans « Adversaires », choisis ton combattant : ses critères sont préremplis (discipline, poids, expérience). Ajuste-les si besoin.",
      "Parcours les résultats, puis ouvre une fiche pour voir le détail.",
      "La fiche détaillée se débloque avec 1 crédit, une seule fois : elle reste ensuite accessible.",
      "Clique sur « Proposer ce combat ». Le club adverse est prévenu.",
      "Suis la réponse dans « Notifications ». Quand le club accepte, ses coordonnées s'affichent pour organiser le combat.",
    ],
  },
  {
    id: "annonces",
    title: "Publier une annonce",
    summary: "Fais connaître un combat à tous les clubs concernés, sans chercher un par un.",
    steps: [
      "Dans « Annonces », crée une nouvelle annonce. Choisis un combattant pour lui chercher un adversaire, ou « Aucun combattant précis » pour chercher un combattant (gala, tournoi…).",
      "Indique la discipline, la catégorie de poids, la date, le lieu et, si tu veux, l'expérience demandée et la bourse. Le formulaire annonce combien de clubs seront prévenus.",
      "À la publication, chaque club compatible reçoit un e-mail et une notification.",
      "Les clubs répondent en proposant un combattant. Accepte ou décline chaque réponse : en cas d'acceptation, les coordonnées sont échangées.",
      "Quand l'affaire est réglée, clôture l'annonce : adversaire trouvé, combat annulé ou autre raison.",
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
      "Crée l'interclub : nom, date et clubs invités. Un club hors FightClubs se saisit à la main.",
      "Règle l'écart de poids maximum (3 kg par défaut) et l'écart d'âge toléré entre tranches d'âge voisines (aucun par défaut).",
      "Ajoute les boxeurs de chaque club. Un combattant FightClubs se reprend de sa fiche ; sinon, saisis son âge, son poids et son nombre de combats.",
      "Consulte les propositions de sparring, valide celles qui te conviennent, ou change l'adversaire d'un boxeur.",
      "Le programme regroupe les sparrings validés : tu peux le partager.",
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
      "Dans « Événements », crée l'événement : type, date, lieu, disciplines et affiche.",
      "Un gala ou un tournoi est mis en avant les 7 jours qui précèdent sa date. Un stage l'est dès sa publication.",
      "Après sa date, l'événement n'est plus affiché.",
    ],
  },
  {
    id: "credits",
    title: "Les crédits",
    summary: "Les crédits servent à débloquer la fiche détaillée d'un adversaire.",
    steps: [
      "Chaque fiche détaillée coûte 1 crédit, une seule fois.",
      "Dans « Crédits », consulte ton solde et ton historique, et achète un lot de crédits par carte bancaire.",
    ],
    tips: ["Publier une annonce, répondre à une annonce et organiser un interclub ne coûtent aucun crédit."],
  },
];
