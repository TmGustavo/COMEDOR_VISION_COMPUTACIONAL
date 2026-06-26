import { Bell, CalendarDays, ChevronDown, CircleHelp, Clock3 } from 'lucide-react'
import { useLocation } from 'react-router-dom'
import StatusBadge from './StatusBadge'

const pageInfo = {
  '/dashboard': {
    title: 'Resumen general',
    subtitle: 'Indicadores principales de merma alimentaria del comedor universitario.',
  },
  '/menu-del-dia': {
    title: 'Menú del día',
    subtitle: 'Registra los alimentos servidos en cada compartimiento de la bandeja.',
  },
  '/reportes': {
    title: 'Reportes',
    subtitle: 'Consulta, filtra y genera reportes de merma alimentaria.',
  },
  '/ranking': {
    title: 'Ranking de desperdicio',
    subtitle: 'Identifica los alimentos y compartimientos con mayor porcentaje de merma.',
  },
  '/analisis-fecha': {
    title: 'Análisis por fecha',
    subtitle: 'Consulta el comportamiento de la merma según el menú servido en un día específico.',
  },
  '/detalle-bandeja': {
    title: 'Detalle de bandejas',
    subtitle: 'Revisa el análisis individual de cada bandeja procesada.',
  },
  '/recomendaciones': {
    title: 'Recomendaciones',
    subtitle: 'Acciones sugeridas a partir del análisis de merma alimentaria.',
  },
}

function Header() {
  const { pathname } = useLocation()
  const currentPage = pageInfo[pathname] ?? pageInfo['/dashboard']
  const today = new Date().toISOString().slice(0, 10)

  return (
    <header className="header">
      <div className="header-copy">
        <h1>{currentPage.title}</h1>
        <p>{currentPage.subtitle}</p>
      </div>
      <div className="header-actions">
        <label className="header-field">
          <CalendarDays size={16} />
          <input aria-label="Fecha de consulta" defaultValue={today} type="date" />
        </label>
        <label className="header-field header-select-field">
          <Clock3 size={16} />
          <select aria-label="Turno" defaultValue="almuerzo">
            <option value="desayuno">Desayuno</option>
            <option value="almuerzo">Almuerzo</option>
          </select>
          <ChevronDown size={15} />
        </label>
        <StatusBadge label="Datos simulados" tone="info" />
        <button className="icon-button notification-button" title="Notificaciones" type="button">
          <Bell size={18} />
          <span aria-hidden="true" />
        </button>
        <button className="icon-button" title="Ayuda" type="button">
          <CircleHelp size={18} />
        </button>
      </div>
    </header>
  )
}

export default Header
