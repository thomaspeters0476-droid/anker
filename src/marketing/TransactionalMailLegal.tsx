import { isLettermintMailPublic } from './mailProvider'

export function TransactionalMailProviderName() {
  return isLettermintMailPublic() ? (
    <strong>Lettermint B.V.</strong>
  ) : (
    <strong>Resend</strong>
  )
}

/** Abschnitt 5 — Empfänger / Auftragsverarbeitung */
export function TransactionalMailRecipientListItem() {
  if (isLettermintMailPublic()) {
    return (
      <li>
        <strong>Lettermint B.V.</strong> (Willemsvaart 16 B, 8019 AB Zwolle, Niederlande) — Versand
        von E-Mails (Sync-Code, optionale Geistesblitz-Mails, Kontakt- und Kündigungsformular), nur
        soweit die jeweilige Funktion genutzt wird. Verarbeitet werden Empfängeradresse, Betreff,
        Nachrichteninhalt und ggf. Anhänge. Öffnungs- und Klick-Tracking ist bei Lettermint für diese
        Mails deaktiviert.{' '}
        <a href="https://lettermint.co/privacy-policy" rel="noopener noreferrer" target="_blank">
          Datenschutzerklärung Lettermint
        </a>
        {', '}
        <a href="https://lettermint.co/dpa" rel="noopener noreferrer" target="_blank">
          Auftragsverarbeitungsvertrag (AVV)
        </a>
        .
      </li>
    )
  }
  return (
    <li>
      <strong>Resend</strong> — Versand von E-Mails (Sync-Code, optionale Geistesblitz-Mails,
      Kontakt- und Kündigungsformular), nur soweit die jeweilige Funktion genutzt wird.
    </li>
  )
}