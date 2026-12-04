import { NavLink } from 'react-router-dom'
import Icon from '../ui/Icon'
import { useLanguage } from '../../context/useLanguage'

export default function Sidebar({ user, lowStockCount, onLogout, onNavigate, onToggleSidebar }) {
  const { t } = useLanguage()
  const navigation = [
    { id: 'dashboard', label: 'Dashboard', icon: 'dashboard' },
    { id: 'inventory', label: t('สินค้าและสต็อก'), icon: 'inventory' },
    { id: 'sales', label: t('บันทึกการขาย'), icon: 'sales' },
    { id: 'history', label: t('ประวัติการขาย'), icon: 'history' },
  ]

  return (
    <aside className="sidebar">
      <div className="brand">
        <button
          className="brand-mark brand-toggle"
          type="button"
          aria-label={t('ซ่อนแถบเมนู')}
          aria-expanded="true"
          onClick={onToggleSidebar}
        >
          <Icon name="store" />
        </button>
        <NavLink className="brand-copy" to="/dashboard" onClick={() => onNavigate('dashboard')}>
          <strong>{t('มินิมาร์ท')}</strong>
          <small>{t('ระบบจัดการร้านค้า')}</small>
        </NavLink>
      </div>

      <div className="sidebar-label">{t('เมนูหลัก')}</div>
      <nav className="sidebar-nav" aria-label={t('เมนูหลัก')}>
        {navigation.map((item) => (
          <NavLink
            className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
            key={item.id}
            to={`/${item.id}`}
            onClick={() => onNavigate(item.id)}
          >
            <Icon name={item.icon} />
            <span>{item.label}</span>
            {item.id === 'inventory' && lowStockCount > 0 && (
              <span className="nav-count">{lowStockCount}</span>
            )}
          </NavLink>
        ))}
      </nav>

      <div className="sidebar-spacer" />
      <div className="sidebar-profile">
        <div className="avatar"><Icon name="user" size={19} /></div>
        <div>
          <strong>{user.user_metadata?.display_name || user.email}</strong>
          <span>{t('บัญชีร้านค้า')}</span>
        </div>
        <span className="profile-dot" aria-label={t('ออนไลน์')} />
      </div>
      <button className="sidebar-logout" onClick={onLogout}>
        <Icon name="logout" size={17} />
        <span>{t('ออกจากระบบ')}</span>
      </button>
    </aside>
  )
}
