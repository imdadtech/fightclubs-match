import LanguageSelect from "../../components/molecules/LanguageSelect";
import { Link } from "react-router-dom";
import { onboardingImage } from "../../assets";
import { ClubIcon } from "../../assets/onboarding/ClubIcon";
import { EventCreatorIcon } from "../../assets/onboarding/EventCreatorIcon";
import AppLogo from "../../components/atoms/AppLogo";
import type { ProfileCardProps } from "../../components/molecules/cards/ProfileCard";
import ProfileCard from "../../components/molecules/cards/ProfileCard";
import { t } from "../../i18n";

const profiles: ProfileCardProps[] = [
  {
    href: "/onboarding/club",
    icon: <ClubIcon />,
    title: t("Un club"),
    description:
      t("Trouve un adversaire pour tes combattants : publie une annonce, les autres clubs te proposent un combat."),
  },
  {
    href: "/onboarding/individual",
    icon: <EventCreatorIcon />,
    title: t("Un promoteur"),
    description:
      t("Compose une carte, trouve des combattants. \n Publie ton gala et reçois des candidatures de clubs."),
    comingSoon: true,
  },
];

// La photo est recadrée (`object-cover`) sur toute la hauteur : sur un écran peu large, c'est la hauteur qui fixe la
// largeur utile (ratio 4:5, soit 80vh).
const IMAGE_SIZES = "(min-width: 1024px) max(50vw, 80vh), max(40vw, 80vh)";
// Sous `md`, la colonne est masquée : un pixel vide évite de télécharger la photo.
const NO_IMAGE = "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7";

function ProfilePicker() {
  return (
    <div className="min-h-screen-app bg-canvas text-ink md:flex">
      <div className="hidden md:block md:w-2/5 md:flex-none lg:w-1/2">
        <picture className="contents">
          <source media="(max-width: 767.98px)" srcSet={NO_IMAGE} />
          <source type="image/avif" srcSet={onboardingImage.avif} sizes={IMAGE_SIZES} />
          <source type="image/webp" srcSet={onboardingImage.webp} sizes={IMAGE_SIZES} />
          <img
            className="sticky top-0 h-dvh w-full bg-ink object-cover"
            src={onboardingImage.jpg}
            alt={t("Photo de boxe de Ivana Cajinasur trouvé sur Unsplash")}
            fetchPriority="high"
            decoding="async"
          />
        </picture>
      </div>
      <div className="flex min-w-0 flex-1 flex-col px-4 py-5 sm:px-8 sm:py-6 md:p-10 md:pt-8 lg:px-16">
        <div className="flex items-center justify-between gap-3">
          <AppLogo />
          <LanguageSelect />
        </div>
        <div className="flex flex-1 flex-col justify-center py-8 md:py-10">
          <h1 className="m-0 mb-2 font-display text-[clamp(34px,9vw,56px)] leading-[1.05] font-black tracking-[-0.02em] text-balance">
            {t("Tu es qui sur le ring ?")}
          </h1>
          <p className="m-0 mb-5 max-w-110 text-[16px] leading-6 sm:text-[18px] sm:leading-7 text-ink-muted">
            {t("Choisis ton profil. Tu pourras ajouter les autres plus tard.")}
          </p>

          {profiles.map((profile) => (
            <div key={profile.href} className="mb-4 last:mb-0 sm:mb-5">
              <ProfileCard {...profile} />
            </div>
          ))}

          <div className="mt-4 text-[15px] text-ink-muted">
            {t("Tu as déjà un compte ?")}{" "}
            <Link to="/login" className="font-bold underline text-red-deep">
              {t("Se connecter")}
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

export default ProfilePicker;
