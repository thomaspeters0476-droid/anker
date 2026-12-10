import { Link } from 'react-router-dom'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { loadPrefs, savePrefs } from '../storage'

/** Freiwillige, widerrufliche Einwilligung zu gesundheitsbezogenen Freitexten (Art. 9 DSGVO). */
export function HealthDataConsent() {
  const { t, i18n } = useTranslation()
  const [consent, setConsent] = useState(() => loadPrefs().healthRelatedContentConsent)
  const [consentAt, setConsentAt] = useState(
    () => loadPrefs().healthRelatedContentConsentAt,
  )
  const privacyPath = '/datenschutz#gesundheitsdaten'

  return (
    <div className="settings-section health-consent-section">
      <h3>{t('privacy.healthConsent.title')}</h3>
      <p className="block-hint">{t('privacy.healthConsent.hint')}</p>
      <label className="intro-hide-check settings-check">
        <input
          type="checkbox"
          checked={consent}
          onChange={(e) => {
            const on = e.target.checked
            const at = on ? new Date().toISOString() : ''
            savePrefs({
              ...loadPrefs(),
              healthRelatedContentConsent: on,
              healthRelatedContentConsentAt: at,
            })
            setConsent(on)
            setConsentAt(at)
          }}
        />
        {t('privacy.healthConsent.checkbox')}
      </label>
      {consent && consentAt ? (
        <p className="block-hint">
          {t('privacy.healthConsent.since', {
            date: new Date(consentAt).toLocaleDateString(
              i18n.language === 'en' ? 'en-GB' : 'de-DE',
            ),
          })}
        </p>
      ) : null}
      <p className="block-hint">
        <Link to={privacyPath} target="_blank" rel="noreferrer">
          {t('privacy.healthConsent.policyLink')}
        </Link>
      </p>
    </div>
  )
}