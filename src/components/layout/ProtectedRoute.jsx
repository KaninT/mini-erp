import { Navigate, Outlet } from 'react-router-dom'
import { useAuth } from '../../context/useAuth'
import { CenteredState } from '../ui/PageHeading'

export default function ProtectedRoute() {
  const { user, loading } = useAuth()

  if (loading) {
    return <CenteredState>กำลังตรวจสอบการเข้าสู่ระบบ...</CenteredState>
  }

  return user ? <Outlet /> : <Navigate to="/login" replace />
}
