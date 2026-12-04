import { Navigate, Outlet } from 'react-router-dom'
import { useAuth } from '../../context/useAuth'
import { useLanguage } from '../../context/useLanguage'
import { CenteredState } from '../ui/PageHeading'

export default function ProtectedRoute() {
  const { user, loading } = useAuth()
  const { t } = useLanguage()

  if (loading) {
    return <CenteredState>{t('กำลังตรวจสอบการเข้าสู่ระบบ...')}</CenteredState>
  }

  return user ? <Outlet /> : <Navigate to="/login" replace />
}
