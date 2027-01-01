/** Translation of LegalTexts.fr.tsx, to be reviewed by a lawyer. The French version prevails. */
import Section from "./LegalSection";

export function TermsText() {
  return (
    <>
      <Section title="1. Purpose">
        <p className="m-0">
          FightClubs connects clubs, coaches, fighters and gala organisers to find an opponent. FightClubs is a matchmaking service: we do not organise fights.
        </p>
      </Section>
      <Section title="2. Your account">
        <p className="m-0">
          You agree to give accurate information about your club and yourself, to keep your password secret and to manage only the account of a club you are responsible for.
        </p>
      </Section>
      <Section title="3. Listings and fights">
        <p className="m-0">
          You publish listings and propose fighters under your own responsibility. Clubs remain solely responsible for the safety of fights: licences, medical certificates, insurance, weight and experience categories, and compliance with their federation's rules. FightClubs guarantees neither the level nor the reliability of fighters or clubs.
        </p>
      </Section>
      <Section title="4. Expected conduct">
        <p className="m-0">
          No false listings, no abusive or discriminatory language, and no use of other clubs' contact details for anything other than arranging a fight (no commercial solicitation).
        </p>
      </Section>
      <Section title="5. Suspension">
        <p className="m-0">
          FightClubs may suspend or delete an account that does not comply with these terms. You may delete your account at any time.
        </p>
      </Section>
      <Section title="6. Governing law">
        <p className="m-0">
          These terms are governed by French law. In case of any discrepancy, the French version prevails. Last updated: 11/2026.
        </p>
      </Section>
    </>
  );
}

export function PrivacyText() {
  return (
    <>
      <Section title="1. Who is responsible for your data?">
        <p className="m-0">
          Orbik hq, reachable at contact@orbik.tech.
        </p>
      </Section>
      <Section title="2. What data do we collect?">
        <p className="m-0">
          Your club's information (name, disciplines, city, postcode, federations) and yours (first name, last name, email, phone, encrypted password).
        </p>
      </Section>
      <Section title="3. Why?">
        <p className="m-0">
          To create and run your account, and to let other clubs contact you to arrange a fight.
        </p>
      </Section>
      <Section title="4. What is shared">
        <p className="m-0">
          Your first name, last name and only the contact methods you have switched on (email, phone) are visible to other clubs. You can switch off a contact method at any time, provided you keep one on. We do not sell your data and do not use it for advertising.
        </p>
      </Section>
      <Section title="5. Legal basis and retention">
        <p className="m-0">
          Sharing your contact details is based on your consent, which you can withdraw by deleting your account. Your data is kept while your account is active, then deleted within [period, e.g. 12 months].
        </p>
      </Section>
      <Section title="6. Your rights">
        <p className="m-0">
          You can request access to, correction, deletion or portability of your data, and withdraw your consent, by writing to contact@orbik.tech. You can also contact the CNIL, the French data protection authority (cnil.fr).
        </p>
      </Section>
      <Section title="7. Hosting and security">
        <p className="m-0">
          Data is hosted by Amazon Web Services (AWS) in the Europe region (Frankfurt, Germany), that is, within the European Union. In case of any discrepancy, the French version prevails. Last updated: 11/2026.
        </p>
      </Section>
      <Section title="8. Audience measurement">
        <p className="m-0">
          Only with your consent, Google Analytics (Google) measures page views and actions, without your name or contact details, to improve the service. Data may be processed outside the European Union. You can refuse or change your mind at any time with “Audience measurement”.
        </p>
      </Section>
    </>
  );
}
