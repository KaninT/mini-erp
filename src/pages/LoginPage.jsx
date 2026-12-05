import { useState } from 'react'
import { Navigate } from 'react-router-dom'
import { useAuth } from '../context/useAuth'
import { invokeApi } from '../lib/api'
import { useLanguage } from '../context/useLanguage'
import LanguageSwitch from '../components/ui/LanguageSwitch'
import Icon from '../components/ui/Icon'
import { SignupErrorDialog, SignupSuccessDialog } from '../components/ui/Dialogs'

const signupErrorMessages = {
  'A valid username, email, and password are required': 'กรุณาตรวจสอบชื่อผู้ใช้ อีเมล และรหัสผ่านอีกครั้ง',
  'This username or email is already in use': 'ชื่อผู้ใช้หรืออีเมลนี้ถูกใช้แล้ว กรุณาใช้ข้อมูลอื่น',
  'Signup service is not configured': 'ไม่สามารถสมัครสมาชิกได้ในขณะนี้ กรุณาลองใหม่ภายหลัง',
  'Could not create account': 'ไม่สามารถสร้างบัญชีได้ กรุณาลองใหม่อีกครั้ง',
  'Database request failed': 'เกิดข้อผิดพลาดในการบันทึกข้อมูล กรุณาลองใหม่',
  'Internal server error': 'เกิดข้อผิดพลาดของระบบ กรุณาลองใหม่',
}

export default function LoginPage() {
  const { user, error: authError, acceptSession } = useAuth()
  const { t } = useLanguage()
  const [mode, setMode] = useState('login')
  const [identifier, setIdentifier] = useState('')
  const [username, setUsername] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [isPasswordVisible, setIsPasswordVisible] = useState(false)
  const [error, setError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [signupUser, setSignupUser] = useState(null)
  const [signupError, setSignupError] = useState('')

  if (user) return <Navigate to="/dashboard" replace />

  async function handleSubmit(event) {
    event.preventDefault()
    const submitMode = mode
    setError('')
    setSignupError('')
    setIsSubmitting(true)

    try {
      if (submitMode === 'login') {
        const data = await invokeApi('/login', {
          identifier: identifier.trim(),
          password,
        })
        if (!data?.session?.token || !data.session.user) {
          throw new Error(t('ไม่สามารถเข้าสู่ระบบได้ กรุณาลองอีกครั้ง'))
        }
        acceptSession(data.session)
      } else {
        const normalizedUsername = username.trim().toLowerCase()
        if (!/^[a-z0-9][a-z0-9_.-]{2,31}$/.test(normalizedUsername)) {
          throw new Error('ชื่อผู้ใช้ต้องมี 3-32 ตัว และใช้ a-z, 0-9, จุด ขีดกลาง หรือขีดล่าง')
        }

        const normalizedEmail = email.trim()
        if (normalizedEmail.length > 254
          || (normalizedEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail))) {
          throw new Error('กรุณากรอกอีเมลให้ถูกต้อง')
        }
        if (password.length < 6 || password.length > 256) {
          throw new Error('รหัสผ่านต้องมี 6-256 ตัวอักษร')
        }

        const data = await invokeApi('/signup', {
          username: normalizedUsername,
          email: normalizedEmail,
          password,
        })

        if (!data?.user?.username) {
          throw new Error(t('ไม่สามารถดำเนินการได้ กรุณาลองอีกครั้ง'))
        }
        setSignupUser(data.user)
      }
    } catch (requestError) {
      if (submitMode === 'signup') {
        setSignupError(
          signupErrorMessages[requestError.message] || requestError.message || 'ไม่สามารถดำเนินการได้ กรุณาลองอีกครั้ง',
        )
      } else {
        setError(requestError.message || t('ไม่สามารถดำเนินการได้ กรุณาลองอีกครั้ง'))
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <main className="auth-screen">
      <div className="auth-decoration auth-decoration-one" />
      <div className="auth-decoration auth-decoration-two" />
      <section className={`auth-card auth-card-${mode}`}>
        <div className="auth-brand">
          <span className="auth-brand-mark" aria-hidden="true">
            <Icon name="store" size={23} />
          </span>
          <span>
            <strong>{t('มินิมาร์ท')}</strong>
            <small>{t('ระบบจัดการร้านค้า')}</small>
          </span>
        </div>
        <div className="eyebrow">{t(mode === 'login' ? 'ยินดีต้อนรับกลับ' : 'เริ่มต้นใช้งาน')}</div>
        <h1>{t(mode === 'login' ? 'เข้าสู่ระบบ' : 'สร้างบัญชีร้านค้า')}</h1>
        <p className="auth-description">
          {t(mode === 'login'
            ? 'เข้าสู่ระบบด้วยชื่อผู้ใช้หรืออีเมลเพื่อจัดการร้านค้าของคุณ'
              : 'สมัครด้วยชื่อผู้ใช้และรหัสผ่าน อีเมลไม่บังคับ หากไม่ใส่อีเมลจะกู้คืนบัญชีทางอีเมลไม่ได้')}
        </p>

        <form className="auth-form" noValidate={mode === 'signup'} onSubmit={handleSubmit}>
          {mode === 'login' ? (
            <label>
              <span>{t('ชื่อผู้ใช้หรืออีเมล')}</span>
              <input
                autoComplete="username"
                autoFocus
                required
                value={identifier}
                onChange={(event) => setIdentifier(event.target.value)}
                placeholder={t('ชื่อผู้ใช้หรือ name@example.com')}
              />
            </label>
          ) : (
            <>
              <label>
                <span>{t('ชื่อผู้ใช้')}</span>
                <input
                  autoComplete="username"
                  autoFocus
                  maxLength="32"
                  minLength="3"
                  pattern={'[A-Za-z0-9][A-Za-z0-9._\\x2D]{2,31}'}
                  required
                  value={username}
                  onChange={(event) => setUsername(event.target.value)}
                  placeholder="username"
                />
              </label>
              <label>
                <span>{t('อีเมล (ไม่บังคับ)')}</span>
                <input
                  autoComplete="email"
                  maxLength="254"
                  type="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="name@example.com"
                />
              </label>
            </>
          )}
          <label>
            <span>{t('รหัสผ่าน')}</span>
            <div className="auth-password-field">
              <input
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                minLength="6"
                required
                type={isPasswordVisible ? 'text' : 'password'}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder={t('อย่างน้อย 6 ตัวอักษร')}
              />
              <button
                aria-label={t(isPasswordVisible ? 'ซ่อนรหัสผ่าน' : 'แสดงรหัสผ่าน')}
                aria-pressed={isPasswordVisible}
                className="auth-password-toggle"
                onClick={() => setIsPasswordVisible((visible) => !visible)}
                title={t(isPasswordVisible ? 'ซ่อนรหัสผ่าน' : 'แสดงรหัสผ่าน')}
                type="button"
              >
                <Icon name={isPasswordVisible ? 'eyeOff' : 'eye'} size={18} />
              </button>
            </div>
          </label>
          {(error || authError) && <div className="auth-error" role="alert">{error || authError}</div>}
          <button className="button button-primary auth-submit" disabled={isSubmitting}>
            {isSubmitting
              ? t('กำลังดำเนินการ...')
              : mode === 'login'
                ? t('เข้าสู่ระบบ')
                : t('สมัครสมาชิก')}
          </button>
        </form>

        <div className="auth-switch">
          {t(mode === 'login' ? 'ยังไม่มีบัญชี?' : 'มีบัญชีอยู่แล้ว?')}
          <button
            onClick={() => {
              const nextMode = mode === 'login' ? 'signup' : 'login'
              setMode(nextMode)
              if (nextMode === 'signup') setPassword('')
              setError('')
            }}
          >
            {t(mode === 'login' ? 'สมัครสมาชิก' : 'เข้าสู่ระบบ')}
          </button>
        </div>
        <div className="auth-security">
          <span>●</span> {t('ข้อมูลร้านค้าของคุณถูกแยกตามบัญชีผู้ใช้')}
        </div>
        <LanguageSwitch className="auth-language-switch" />
      </section>
      {signupUser && (
        <SignupSuccessDialog
          user={signupUser}
          onClose={() => {
            setSignupUser(null)
            setMode('login')
            setIdentifier(signupUser.username)
            setUsername('')
            setEmail('')
            setPassword('')
            setError('')
          }}
        />
      )}
      {signupError && (
        <SignupErrorDialog message={signupError} onClose={() => setSignupError('')} />
      )}
    </main>
  )
}
