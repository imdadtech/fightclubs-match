/** Traducción de LegalTexts.fr.tsx, pendiente de revisión por un jurista. Prevalece la versión francesa. */
import Section from "./LegalSection";

export function TermsText() {
  return (
    <>
      <Section title="1. Objeto">
        <p className="m-0">
          FightClubs pone en contacto a clubes, entrenadores, luchadores y organizadores de veladas para encontrar rival. FightClubs es un servicio de intermediación: no organizamos los combates.
        </p>
      </Section>
      <Section title="2. Tu cuenta">
        <p className="m-0">
          Te comprometes a dar información exacta sobre tu club y sobre ti, a mantener tu contraseña en secreto y a gestionar únicamente la cuenta de un club del que seas responsable.
        </p>
      </Section>
      <Section title="3. Anuncios y combates">
        <p className="m-0">
          Publicas anuncios y propones luchadores bajo tu responsabilidad. Los clubes son los únicos responsables de la seguridad de los combates: licencias, certificados médicos, seguro, categorías de peso y de experiencia, y cumplimiento de la normativa de su federación. FightClubs no garantiza ni el nivel ni la fiabilidad de los luchadores o de los clubes.
        </p>
      </Section>
      <Section title="4. Comportamiento esperado">
        <p className="m-0">
          Nada de anuncios falsos, expresiones injuriosas o discriminatorias, ni uso de los datos de contacto de otros clubes para algo distinto de organizar un combate (sin captación comercial).
        </p>
      </Section>
      <Section title="5. Suspensión">
        <p className="m-0">
          FightClubs puede suspender o eliminar una cuenta que no respete estas condiciones. Puedes eliminar tu cuenta en cualquier momento.
        </p>
      </Section>
      <Section title="6. Derecho aplicable">
        <p className="m-0">
          Estas condiciones se rigen por el derecho francés. En caso de discrepancia, prevalece la versión francesa. Última actualización: 11/2026.
        </p>
      </Section>
    </>
  );
}

export function PrivacyText() {
  return (
    <>
      <Section title="1. ¿Quién es responsable de tus datos?">
        <p className="m-0">
          Orbik hq, con quien puedes contactar en contact@orbik.tech.
        </p>
      </Section>
      <Section title="2. ¿Qué datos recogemos?">
        <p className="m-0">
          Los datos de tu club (nombre, disciplinas, ciudad, código postal, federaciones) y los tuyos (nombre, apellido, correo, teléfono, contraseña cifrada).
        </p>
      </Section>
      <Section title="3. ¿Para qué?">
        <p className="m-0">
          Para crear y hacer funcionar tu cuenta y para que otros clubes puedan contactarte a fin de organizar un combate.
        </p>
      </Section>
      <Section title="4. Qué se comparte">
        <p className="m-0">
          Tu nombre, tu apellido y solo los medios de contacto que hayas activado (correo, teléfono) son visibles para los demás clubes. Puedes desactivar un medio de contacto en cualquier momento, siempre que mantengas uno activo. No vendemos tus datos ni los usamos para publicidad.
        </p>
      </Section>
      <Section title="5. Base jurídica y plazo">
        <p className="m-0">
          Compartir tus datos de contacto se basa en tu consentimiento, que puedes retirar eliminando tu cuenta. Tus datos se conservan mientras tu cuenta esté activa y se eliminan en un plazo de [duración, p. ej. 12 meses].
        </p>
      </Section>
      <Section title="6. Tus derechos">
        <p className="m-0">
          Puedes solicitar el acceso, la rectificación, la supresión o la portabilidad de tus datos, y retirar tu consentimiento, escribiendo a contact@orbik.tech. También puedes acudir a la CNIL, la autoridad francesa de protección de datos (cnil.fr).
        </p>
      </Section>
      <Section title="7. Alojamiento y seguridad">
        <p className="m-0">
          Datos alojados en Amazon Web Services (AWS), en la región Europa (Fráncfort, Alemania), es decir, dentro de la Unión Europea. En caso de discrepancia, prevalece la versión francesa. Última actualización: 11/2026.
        </p>
      </Section>
      <Section title="8. Medición de audiencia">
        <p className="m-0">
          Solo con tu consentimiento, Google Analytics (Google) mide las páginas vistas y las acciones, sin tu nombre ni tus datos de contacto, para mejorar el servicio. Los datos pueden tratarse fuera de la Unión Europea. Puedes rechazar o cambiar de opinión en cualquier momento con «Medición de audiencia».
        </p>
      </Section>
    </>
  );
}
