import NewsFrame from "./NewsFrame";
import NewsSection from "./NewsSection";

/** Section « Actualités » de l'espace club : le même mur que l'accueil, sans quitter le menu du club. */
function ClubNews() {
  return (
    <NewsFrame>
      <NewsSection primaryPublish />
    </NewsFrame>
  );
}

export default ClubNews;
