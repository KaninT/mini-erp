import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../../context/useAuth'
import { useLanguage } from '../../context/useLanguage'
import { CenteredState } from '../ui/PageHeading'

export default function ProtectedRoute({ allowDashboardPreview = false }) {
  const { user, loading } = useAuth()
  const { t } = useLanguage()
  const location = useLocation()

  if (loading) {
    return <CenteredState>{t('กำลังตรวจสอบการเข้าสู่ระบบ...')}</CenteredState>
  }

  const isDashboardPreview =
    allowDashboardPreview && !user && location.pathname === '/dashboard'

  return user || isDashboardPreview ? <Outlet /> : <Navigate to="/login" replace />
}
