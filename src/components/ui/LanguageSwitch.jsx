import { useLanguage } from '../../context/useLanguage'

export default function LanguageSwitch({ className = '' }) {
  const { language, setLanguage, t } = useLanguage()

  return (
    <div className={`language-switch ${className}`} role="group" aria-label={t('ภาษา')}>
      <button
        type="button"
        className={language === 'th' ? 'active' : ''}
        aria-pressed={language === 'th'}
        onClick={() => setLanguage('th')}
      >
        ไทย
      </button>
      <button
        type="button"
        className={language === 'en' ? 'active' : ''}
        aria-pressed={language === 'en'}
        onClick={() => setLanguage('en')}
      >
        English
      </button>
    </div>
  )
}
