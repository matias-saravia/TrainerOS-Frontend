import { Link, Outlet, useNavigate } from 'react-router-dom'
import { BookOpen, Globe, LogOut } from 'lucide-react'
import { MANUAL_URL } from '../../../lib/constants'
import { useAuth } from '../../auth'
import Logo from '../../../components/Logo'
import Sidebar from './Sidebar'
import './AdminLayout.css'
import './MobileTopbar.css'

function MobileTopbar() {
  const navigate = useNavigate()
  const { signOut } = useAuth()

  const handleLogout = async () => {
    try {
      await signOut()
    } catch (err) {
      console.error('Error logging out:', err)
    }
    navigate('/login')
  }

  return (
    <header className="mobile-topbar">
      <Logo size={24} />
      <Link className="mobile-topbar__icon" to="/admin/mi-pagina" aria-label="Mi página">
        <Globe size={20} strokeWidth={1.5} />
      </Link>
      <a className="mobile-topbar__icon" href={MANUAL_URL} target="_blank" rel="noopener" aria-label="Manual de uso">
        <BookOpen size={20} strokeWidth={1.5} />
      </a>
      <button className="mobile-topbar__logout" onClick={handleLogout} aria-label="Cerrar sesión">
        <LogOut size={20} strokeWidth={1.5} />
      </button>
    </header>
  )
}

export default function AdminLayout() {
  return (
    <div className="admin-layout">
      <Sidebar />
      <div className="admin-layout__main">
        <MobileTopbar />
        <Outlet />
      </div>
    </div>
  )
}
