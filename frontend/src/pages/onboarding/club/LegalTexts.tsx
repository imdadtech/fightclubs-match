import { locale } from "../../../i18n";
import * as en from "./LegalTexts.en";
import * as es from "./LegalTexts.es";
import * as fr from "./LegalTexts.fr";

export const { TermsText, PrivacyText } = { fr, en, es }[locale];
