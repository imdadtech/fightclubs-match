import avif960 from "./onboarding/images/onboarding-960.avif";
import avif1440 from "./onboarding/images/onboarding-1440.avif";
import avif1920 from "./onboarding/images/onboarding-1920.avif";
import avif2560 from "./onboarding/images/onboarding-2560.avif";
import webp960 from "./onboarding/images/onboarding-960.webp";
import webp1440 from "./onboarding/images/onboarding-1440.webp";
import webp1920 from "./onboarding/images/onboarding-1920.webp";
import webp2560 from "./onboarding/images/onboarding-2560.webp";
import jpg1440 from "./onboarding/images/onboarding-1440.jpg";

/**
 * Photo de l'écran d'inscription, déclinée depuis `onboarding-main-image.jpg` (original, non livré) en plusieurs
 * largeurs : AVIF, sinon WebP, sinon JPEG.
 */
export const onboardingImage = {
  avif: `${avif960} 960w, ${avif1440} 1440w, ${avif1920} 1920w, ${avif2560} 2560w`,
  webp: `${webp960} 960w, ${webp1440} 1440w, ${webp1920} 1920w, ${webp2560} 2560w`,
  jpg: jpg1440,
};
