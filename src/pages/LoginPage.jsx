import { useState } from 'react'
import { Navigate } from 'react-router-dom'
import { useAuth } from '../context/useAuth'
import { isSupabaseConfigured, supabase } from '../lib/supabaseClient'
import { CenteredState } from '../components/ui/PageHeading'
import { useLanguage } from '../context/useLanguage'
import LanguageSwitch from '../components/ui/LanguageSwitch'

export default function LoginPage() {
  const { user, error: authError } = useAuth()
  const { language, t } = useLanguage()
  const [mode, setMode] = useState('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  if (user) return <Navigate to="/dashboard" replace />

  if (!isSupabaseConfigured) {
    return (
      <CenteredState>
        <section className="setup-card">
          <span className="auth-brand-mark">{language === 'en' ? 'M' : 'ม'}</span>
          <div className="eyebrow">{t('ตั้งค่าครั้งแรก')}</div>
          <h1>{t('เชื่อมต่อ Supabase')}</h1>
          <p>{t('เพิ่ม URL และ publishable key ของโปรเจกต์ Supabase ในไฟล์')} <code>.env.local</code></p>
          <pre>{`VITE_SUPABASE_URL=https://cxyuwlemnfrgaamazcnn.supabase.co\nVITE_SUPABASE_PUBLISHABLE_KEY=your-publishable-key`}</pre>
          <p>{t('จากนั้นรันสคริปต์')} <code>supabase/schema.sql</code> {t('ใน Supabase SQL Editor แล้วเริ่มแอปใหม่')}</p>
          <LanguageSwitch className="auth-language-switch" />
        </section>
      </CenteredState>
    )
  }
  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setMessage('')
    setIsSubmitting(true)

    try {
      if (mode === 'login') {
        const { error: signInError } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        })
        if (signInError) throw signInError
      } else {
        const { data, error: signUpError } = await supabase.auth.signUp({
          email: email.trim(),
          password,
        })
        if (signUpError) throw signUpError
        if (!data.session) {
          setMessage('สมัครสมาชิกแล้ว กรุณาตรวจสอบอีเมลเพื่อยืนยันบัญชีก่อนเข้าสู่ระบบ')
        }
      }
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <main className="auth-screen">
      <div className="auth-decoration auth-decoration-one" />
      <div className="auth-decoration auth-decoration-two" />
      <section className="auth-card">
        <div className="auth-brand">
          <span className="auth-brand-mark">{language === 'en' ? 'M' : 'ม'}</span>
          <span>
            <strong>{t('มินิมาร์ท')}</strong>
            <small>{t('ระบบจัดการร้านค้า')}</small>
          </span>
        </div>
        <div className="eyebrow">{t(mode === 'login' ? 'ยินดีต้อนรับกลับ' : 'เริ่มต้นใช้งาน')}</div>
        <h1>{t(mode === 'login' ? 'เข้าสู่ระบบ' : 'สร้างบัญชีร้านค้า')}</h1>
        <p className="auth-description">
          {t(mode === 'login'
            ? 'เข้าสู่ระบบเพื่อจัดการสินค้าและยอดขายของคุณ'
            : 'สมัครด้วยอีเมลเพื่อเริ่มจัดการร้านค้าของคุณ')}
        </p>

        <form className="auth-form" onSubmit={handleSubmit}>
          <label>
            <span>{t('อีเมล')}</span>
            <input
              autoComplete="email"
              autoFocus
              type="email"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="name@example.com"
            />
          </label>
          <label>
            <span>{t('รหัสผ่าน')}</span>
            <input
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
              minLength="6"
              required
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder={t('อย่างน้อย 6 ตัวอักษร')}
            />
          </label>
          {(error || authError) && <div className="auth-error" role="alert">{error || authError}</div>}
          {message && <div className="auth-message" role="status">{t(message)}</div>}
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
              setMode(mode === 'login' ? 'signup' : 'login')
              setError('')
              setMessage('')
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
    </main>
  )
}
