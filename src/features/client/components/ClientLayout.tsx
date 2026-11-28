import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { Eye, House, TrendingUp, UserRound } from 'lucide-react'
import { useStudentArea } from '../hooks/useStudentArea'
import { RestTimerProvider } from './RestTimer'
import './ClientLayout.css'

export default function ClientLayout() {
  const { isPreview, basePath } = useStudentArea()
  const { pathname } = useLocation()
  // While training, the session owns the whole screen; the preview's student list has no tabs
  const showTabs = !pathname.includes('/sesion/') && !(pathname.startsWith('/vista-alumno') && !isPreview)

  const tabs = [
    { to: basePath, label: 'Inicio', icon: House, end: true },
    { to: `${basePath}/progreso`, label: 'Progreso', icon: TrendingUp, end: false },
    { to: `${basePath}/perfil`, label: 'Perfil', icon: UserRound, end: false },
  ]

  return (
    <div className={`client-layout${showTabs ? ' client-layout--tabs' : ''}`}>
      {isPreview && (
        <div className="client-layout__preview" role="status">
          <Eye size={15} strokeWidth={2} aria-hidden="true" />
          <span>Vista previa: nada de lo que hagas acá se guarda.</span>
          <Link to="/vista-alumno">Cambiar alumno</Link>
          <Link to="/admin/dashboard">Volver al panel</Link>
        </div>
      )}
      <RestTimerProvider>
        <Outlet />
      </RestTimerProvider>
      {showTabs && (
        <nav className="client-tabs" aria-label="Secciones">
          {tabs.map(({ to, label, icon: Icon, end }) => (
            <NavLink key={label} to={to} end={end} className={({ isActive }) => `client-tabs__item${isActive ? ' client-tabs__item--active' : ''}`}>
              <Icon size={22} strokeWidth={1.75} aria-hidden="true" />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>
      )}
    </div>
  )
}
