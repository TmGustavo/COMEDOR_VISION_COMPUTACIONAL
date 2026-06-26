import {
  BarChart3,
  CalendarSearch,
  ClipboardList,
  LayoutDashboard,
  Lightbulb,
  Settings,
  Trophy,
  Utensils,
} from 'lucide-react'
import { NavLink } from 'react-router-dom'

const navItems = [
  { to: '/dashboard', label: 'Resumen general', icon: LayoutDashboard },
  { to: '/menu-del-dia', label: 'Menu del dia', icon: Utensils },
  { to: '/reportes', label: 'Reportes', icon: BarChart3 },
  { to: '/ranking', label: 'Ranking de desperdicio', icon: Trophy },
  { to: '/analisis-fecha', label: 'Analisis por fecha', icon: CalendarSearch },
  { to: '/detalle-bandeja', label: 'Detalle de bandejas', icon: ClipboardList },
  { to: '/recomendaciones', label: 'Recomendaciones', icon: Lightbulb },
]

function Sidebar() {
  return (
    <aside className="sidebar">
      <div className="sidebar-brand">
        <div className="brand-mark">UNCP</div>
        <div className="brand-text">
          <strong>UNCP</strong>
          <span>Comedor Universitario</span>
          <small>Control de merma</small>
        </div>
      </div>

      <nav className="sidebar-nav" aria-label="Navegacion principal">
        <span className="nav-section-label">Menu principal</span>
        {navItems.map((item) => {
          const Icon = item.icon

          return (
            <NavLink
              className={({ isActive }) =>
                `sidebar-link${isActive ? ' active' : ''}`
              }
              key={item.to}
              to={item.to}
            >
              <span className="sidebar-link-icon">
                <Icon size={18} strokeWidth={2.2} />
              </span>
              <span>{item.label}</span>
            </NavLink>
          )
        })}
        <button
          className="sidebar-link sidebar-link-disabled"
          title="Modulo pendiente"
          type="button"
        >
          <span className="sidebar-link-icon">
            <Settings size={18} strokeWidth={2.2} />
          </span>
          <span>Configuracion</span>
        </button>
      </nav>

      <div className="sidebar-footer">
        <div className="sidebar-user-avatar">E</div>
        <div>
          <strong>Encargado</strong>
          <span>Administrador</span>
        </div>
      </div>
    </aside>
  )
}

export default Sidebar
