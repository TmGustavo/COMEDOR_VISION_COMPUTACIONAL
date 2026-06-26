import { useEffect, useMemo, useState } from 'react'
import {
  AlertTriangle,
  CalendarSearch,
  CheckCircle2,
  ClipboardList,
  Layers3,
  Percent,
  Search,
} from 'lucide-react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import MetricCard from '../components/MetricCard'
import SectionCard from '../components/SectionCard'
import StatusBadge from '../components/StatusBadge'
import { inicializarBaseSimulada } from '../services/simulatedDbService'
import {
  calcularNivelMerma,
  formatearPorcentaje,
  obtenerCompartimientoCritico,
  obtenerColorMerma,
  obtenerTonoMerma,
} from '../utils/wasteUtils'

function getAverage(items, selector) {
  if (!items.length) {
    return null
  }

  const total = items.reduce((sum, item) => sum + Number(selector(item) ?? 0), 0)
  return total / items.length
}

function buildChartData(details, menu) {
  const menuCompartments = menu?.compartimientos ?? []

  return menuCompartments.map((compartment) => {
    const detail = details.find(
      (item) =>
        item.numero === compartment.numero ||
        item.compartimiento === compartment.nombre,
    )
    const merma = detail?.merma ?? 0
    const nivel = detail?.nivel ?? calcularNivelMerma(merma)

    return {
      accion: detail?.accion ?? 'Sin análisis registrado',
      alimento: detail?.alimento ?? compartment.alimento,
      compartimiento: compartment.nombre,
      interpretacion: detail?.interpretacion ?? 'Aún no hay análisis para este compartimiento.',
      merma,
      nivel,
    }
  })
}

function AnalisisPorFecha() {
  const [menus, setMenus] = useState([])
  const [analyses, setAnalyses] = useState([])
  const [details, setDetails] = useState([])
  const [filters, setFilters] = useState({
    fecha: '2026-06-26',
    turno: 'Almuerzo',
  })
  const [consultedFilters, setConsultedFilters] = useState(filters)
  const [showMessage, setShowMessage] = useState(false)

  useEffect(() => {
    let isMounted = true

    inicializarBaseSimulada().then((base) => {
      if (isMounted) {
        setMenus(base.menus)
        setAnalyses(base.analisisBandejas)
        setDetails(base.analisisCompartimentos)

        const firstMenu = base.menus[0]

        if (firstMenu) {
          setFilters({ fecha: firstMenu.fecha, turno: firstMenu.turno })
          setConsultedFilters({ fecha: firstMenu.fecha, turno: firstMenu.turno })
        }
      }
    })

    return () => {
      isMounted = false
    }
  }, [])

  const selectedMenu =
    menus.find(
      (menu) =>
        menu.fecha === consultedFilters.fecha &&
        menu.turno === consultedFilters.turno,
    ) ?? menus[0]
  const selectedAnalyses = useMemo(
    () =>
      analyses.filter(
        (item) =>
          item.fecha === consultedFilters.fecha &&
          item.turno === consultedFilters.turno,
      ),
    [analyses, consultedFilters],
  )
  const selectedDetails = useMemo(
    () =>
      details.filter(
        (item) =>
          item.fecha === consultedFilters.fecha &&
          item.turno === consultedFilters.turno,
      ),
    [details, consultedFilters],
  )
  const chartData = useMemo(
    () => buildChartData(selectedDetails, selectedMenu),
    [selectedDetails, selectedMenu],
  )
  const mermaTotal = getAverage(selectedAnalyses, (item) => item.mermaTotal)
  const criticalCompartment = obtenerCompartimientoCritico(chartData)
  const nivelDia = calcularNivelMerma(mermaTotal)
  const estadoDia = nivelDia === 'Sin dato' ? 'Sin dato' : `Merma ${nivelDia.toLowerCase()}`
  const lowWasteCompartments =
    chartData
      .filter((item) => item.nivel === 'Baja')
      .map((item) => item.compartimiento.toLowerCase())
      .join(' y ') || 'sin registros'

  function updateFilter(name, value) {
    setFilters((currentFilters) => ({
      ...currentFilters,
      [name]: value,
    }))
  }

  function handleConsult(event) {
    event.preventDefault()
    setConsultedFilters(filters)
    setShowMessage(true)
  }

  return (
    <div className="page-stack analysis-page">
      <SectionCard
        subtitle="Selecciona una fecha y turno para revisar el menú servido y la merma detectada."
        title="Consulta de análisis"
      >
        <form className="analysis-filter-form" onSubmit={handleConsult}>
          <div className="analysis-filter-grid">
            <label className="reports-field">
              <span>Selector de fecha</span>
              <input
                onChange={(event) => updateFilter('fecha', event.target.value)}
                type="date"
                value={filters.fecha}
              />
            </label>
            <label className="reports-field">
              <span>Turno</span>
              <select
                onChange={(event) => updateFilter('turno', event.target.value)}
                value={filters.turno}
              >
                <option>Desayuno</option>
                <option>Almuerzo</option>
              </select>
            </label>
            <div className="analysis-filter-action">
              <button className="menu-button menu-button-primary" type="submit">
                <Search size={18} />
                Consultar análisis
              </button>
            </div>
          </div>
        </form>

        {showMessage ? (
          <div className="analysis-consult-message" role="status">
            <CheckCircle2 size={18} />
            <span>
              Análisis actualizado para {consultedFilters.fecha} -{' '}
              {consultedFilters.turno}.
            </span>
          </div>
        ) : null}
      </SectionCard>

      <SectionCard
        subtitle={`${consultedFilters.fecha} - ${consultedFilters.turno}`}
        title="Menú servido"
      >
        <div className="analysis-menu-grid">
          {(selectedMenu?.compartimientos ?? []).map((item) => (
            <article className="analysis-menu-card" key={item.nombre}>
              <span className="analysis-menu-number">{item.numero}</span>
              <span className="analysis-menu-icon" aria-hidden="true">
                {item.numero}
              </span>
              <div>
                <strong>{item.nombre}</strong>
                <span>{item.alimento}</span>
              </div>
            </article>
          ))}
        </div>
      </SectionCard>

      <div className="metric-grid analysis-kpi-grid">
        <MetricCard
          helper="Promedio detectado en la jornada"
          icon={Percent}
          title="Merma total del día"
          tone={obtenerTonoMerma(nivelDia)}
          value={formatearPorcentaje(mermaTotal)}
        />
        <MetricCard
          helper="Muestra procesada con datos simulados"
          icon={ClipboardList}
          title="Bandejas analizadas"
          tone="info"
          value={selectedAnalyses.length}
        />
        <MetricCard
          helper="Mayor porcentaje de merma"
          icon={AlertTriangle}
          title="Compartimiento crítico"
          tone={obtenerTonoMerma(criticalCompartment?.nivel)}
          value={criticalCompartment?.compartimiento ?? 'Sin datos'}
        />
        <MetricCard
          helper="Nivel general del día"
          icon={CalendarSearch}
          title="Estado del día"
          tone={obtenerTonoMerma(nivelDia)}
          value={estadoDia}
        />
      </div>

      <SectionCard
        subtitle="Porcentaje de merma promedio por zona de la bandeja"
        title="Merma por compartimiento"
      >
        <div className="analysis-chart-wrapper">
          <ResponsiveContainer height="100%" width="100%">
            <BarChart data={chartData}>
              <CartesianGrid stroke="#E7EEE9" vertical={false} />
              <XAxis
                dataKey="compartimiento"
                tick={{ fill: '#66766D', fontSize: 12 }}
                tickLine={false}
              />
              <YAxis
                tick={{ fill: '#66766D', fontSize: 12 }}
                tickFormatter={(value) => formatearPorcentaje(value)}
                tickLine={false}
                width={42}
              />
              <Tooltip
                formatter={(value) => [formatearPorcentaje(value), 'Merma promedio']}
              />
              <Bar dataKey="merma" radius={[10, 10, 0, 0]}>
                {chartData.map((item) => (
                  <Cell
                    fill={obtenerColorMerma(item.nivel)}
                    key={item.compartimiento}
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </SectionCard>

      <SectionCard subtitle="Resultado por alimento servido" title="Detalle del análisis">
        <div className="table-wrap">
          <table className="data-table analysis-table">
            <thead>
              <tr>
                <th>Compartimiento</th>
                <th>Alimento</th>
                <th>Merma promedio</th>
                <th>Nivel</th>
                <th>Interpretación</th>
                <th>Acción sugerida</th>
              </tr>
            </thead>
            <tbody>
              {chartData.map((item) => (
                <tr key={item.compartimiento}>
                  <td>{item.compartimiento}</td>
                  <td>
                    <strong>{item.alimento}</strong>
                  </td>
                  <td>
                    <strong className={`reports-merma-value ${obtenerTonoMerma(item.nivel)}`}>
                      {formatearPorcentaje(item.merma)}
                    </strong>
                  </td>
                  <td>
                    <StatusBadge label={item.nivel} tone={obtenerTonoMerma(item.nivel)} />
                  </td>
                  <td>{item.interpretacion}</td>
                  <td>{item.accion}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </SectionCard>

      <SectionCard
        subtitle="Lectura operativa para el encargado del comedor"
        title="Interpretación del día"
      >
        <div className="analysis-interpretation">
          <span className="metric-icon" aria-hidden="true">
            <Layers3 size={22} />
          </span>
          <p>
            El mayor desperdicio se presenta en el compartimiento{' '}
            {criticalCompartment?.compartimiento ?? 'sin datos'}, asociado al
            alimento {criticalCompartment?.alimento ?? 'sin registrar'}, con una
            merma promedio de {formatearPorcentaje(criticalCompartment?.merma)}.
            Los compartimientos {lowWasteCompartments} presentan baja merma o no
            tienen registros críticos.
          </p>
        </div>
      </SectionCard>
    </div>
  )
}

export default AnalisisPorFecha
