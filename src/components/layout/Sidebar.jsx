import { NavLink } from 'react-router-dom'
import Icon from '../ui/Icon'

const navigation = [
  { id: 'dashboard', label: 'Dashboard', icon: 'dashboard' },
  { id: 'inventory', label: 'สินค้าและสต็อก', icon: 'inventory' },
  { id: 'sales', label: 'บันทึกการขาย', icon: 'sales' },
  { id: 'history', label: 'ประวัติการขาย', icon: 'history' },
]

export default function Sidebar({ user, lowStockCount, onLogout, onNavigate }) {
  return (
    <aside className="sidebar">
      <NavLink className="brand" to="/dashboard" onClick={() => onNavigate('dashboard')}>
        <span className="brand-mark">ม</span>
        <span>
          <strong>มินิมาร์ท</strong>
          <small>ระบบจัดการร้านค้า</small>
        </span>
      </NavLink>

      <div className="sidebar-label">เมนูหลัก</div>
      <nav className="sidebar-nav" aria-label="เมนูหลัก">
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
      <div className="sidebar-help">
        <div className="help-icon"><Icon name="box" size={18} /></div>
        <strong>จัดการร้านได้ง่ายขึ้น</strong>
        <p>ข้อมูลสินค้าและยอดขายจัดเก็บอย่างปลอดภัยบน Supabase</p>
      </div>
      <div className="sidebar-profile">
        <div className="avatar">{user.email?.slice(0, 1).toUpperCase() || 'U'}</div>
        <div>
          <strong>{user.email}</strong>
          <span>บัญชีร้านค้า</span>
        </div>
        <span className="profile-dot" aria-label="ออนไลน์" />
      </div>
      <button className="sidebar-logout" onClick={onLogout}>
        <Icon name="logout" size={17} />
        <span>ออกจากระบบ</span>
      </button>
    </aside>
  )
}
