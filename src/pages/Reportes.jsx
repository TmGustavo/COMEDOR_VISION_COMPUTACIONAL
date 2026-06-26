import { useEffect, useMemo, useState } from 'react'
import {
  AlertTriangle,
  BarChart3,
  Download,
  FileSpreadsheet,
  Printer,
  Search,
  Utensils,
} from 'lucide-react'
import MetricCard from '../components/MetricCard'
import SectionCard from '../components/SectionCard'
import StatusBadge from '../components/StatusBadge'
import {
  compartimientosOficiales,
  nivelesMermaMock,
  turnosMock,
} from '../data/mockData'
import { inicializarBaseSimulada } from '../services/simulatedDbService'
import {
  filtrarPorCompartimiento,
  filtrarPorNivel,
  formatearPorcentaje,
  obtenerTonoMerma,
  ordenarPorMermaDesc,
} from '../utils/wasteUtils'

function formatDisplayDate(date) {
  const [year, month, day] = date.split('-')
  return `${day}/${month}/${year}`
}

function getAverage(items, selector) {
  if (!items.length) {
    return null
  }

  const total = items.reduce((sum, item) => sum + Number(selector(item) ?? 0), 0)
  return total / items.length
}

function getUniqueCount(items, selector) {
  return new Set(items.map(selector)).size
}

function buildRows(details, analyses) {
  return details.map((item) => {
    const bandejas = analyses.filter(
      (analysis) => analysis.fecha === item.fecha && analysis.turno === item.turno,
    ).length

    return {
      alimento: item.alimento,
      analisisId: item.analisisId,
      bandejas,
      compartimiento: item.compartimiento,
      fecha: formatDisplayDate(item.fecha),
      fechaIso: item.fecha,
      id: item.id,
      merma: item.merma,
      nivel: item.nivel,
      turno: item.turno,
    }
  })
}

function filterRows(rows, filters) {
  const initialDate = new Date(`${filters.fechaInicial}T00:00:00`)
  const finalDate = new Date(`${filters.fechaFinal}T23:59:59`)

  return filtrarPorNivel(
    filtrarPorCompartimiento(rows, filters.compartimiento),
    filters.nivel,
  ).filter((row) => {
    const rowDate = new Date(`${row.fechaIso}T00:00:00`)
    const matchesDate = rowDate >= initialDate && rowDate <= finalDate
    const matchesShift = filters.turno === 'Todos' || row.turno === filters.turno
    const matchesFood =
      filters.alimento === 'Todos' || row.alimento === filters.alimento

    return matchesDate && matchesShift && matchesFood
  })
}

function getDayWithHighestWaste(rows) {
  const dateMap = new Map()

  rows.forEach((row) => {
    const current = dateMap.get(row.fecha) ?? { count: 0, fecha: row.fecha, total: 0 }
    current.total += Number(row.merma ?? 0)
    current.count += 1
    dateMap.set(row.fecha, current)
  })

  return ordenarPorMermaDesc(
    [...dateMap.values()].map((item) => ({
      fecha: item.fecha,
      merma: item.count ? item.total / item.count : 0,
    })),
  )[0]
}

function Reportes() {
  const [analyses, setAnalyses] = useState([])
  const [details, setDetails] = useState([])
  const [appliedFilters, setAppliedFilters] = useState(null)
  const [filters, setFilters] = useState({
    alimento: 'Todos',
    compartimiento: 'Todos',
    fechaFinal: '2026-06-27',
    fechaInicial: '2026-06-26',
    nivel: 'Todos',
    turno: 'Todos',
  })

  useEffect(() => {
    let isMounted = true

    inicializarBaseSimulada().then((base) => {
      if (isMounted) {
        setAnalyses(base.analisisBandejas)
        setDetails(base.analisisCompartimentos)
      }
    })

    return () => {
      isMounted = false
    }
  }, [])

  const rows = useMemo(() => buildRows(details, analyses), [details, analyses])
  const results = useMemo(
    () => (appliedFilters ? filterRows(rows, appliedFilters) : rows),
    [appliedFilters, rows],
  )
  const filterOptions = {
    alimentos: ['Todos', ...new Set(rows.map((item) => item.alimento))],
    compartimientos: ['Todos', ...compartimientosOficiales],
    niveles: nivelesMermaMock,
    turnos: turnosMock,
  }
  const mostWastedFood = ordenarPorMermaDesc(results)[0]
  const highestWasteDay = getDayWithHighestWaste(results)

  function updateFilter(name, value) {
    setFilters((currentFilters) => ({
      ...currentFilters,
      [name]: value,
    }))
  }

  function handleGenerateReport(event) {
    event.preventDefault()
    setAppliedFilters(filters)
  }

  return (
    <div className="page-stack reports-page">
      <SectionCard
        subtitle="Selecciona criterios para consultar la merma registrada con datos simulados."
        title="Filtros del reporte"
      >
        <form className="reports-filter-form" onSubmit={handleGenerateReport}>
          <div className="reports-filter-grid">
            <label className="reports-field">
              <span>Fecha inicial</span>
              <input
                onChange={(event) =>
                  updateFilter('fechaInicial', event.target.value)
                }
                type="date"
                value={filters.fechaInicial}
              />
            </label>

            <label className="reports-field">
              <span>Fecha final</span>
              <input
                onChange={(event) =>
                  updateFilter('fechaFinal', event.target.value)
                }
                type="date"
                value={filters.fechaFinal}
              />
            </label>

            <label className="reports-field">
              <span>Turno</span>
              <select
                onChange={(event) => updateFilter('turno', event.target.value)}
                value={filters.turno}
              >
                {filterOptions.turnos.map((option) => (
                  <option key={option}>{option}</option>
                ))}
              </select>
            </label>

            <label className="reports-field">
              <span>Compartimiento</span>
              <select
                onChange={(event) =>
                  updateFilter('compartimiento', event.target.value)
                }
                value={filters.compartimiento}
              >
                {filterOptions.compartimientos.map((option) => (
                  <option key={option}>{option}</option>
                ))}
              </select>
            </label>

            <label className="reports-field">
              <span>Alimento</span>
              <select
                onChange={(event) => updateFilter('alimento', event.target.value)}
                value={filters.alimento}
              >
                {filterOptions.alimentos.map((option) => (
                  <option key={option}>{option}</option>
                ))}
              </select>
            </label>

            <label className="reports-field">
              <span>Nivel de merma</span>
              <select
                onChange={(event) => updateFilter('nivel', event.target.value)}
                value={filters.nivel}
              >
                {filterOptions.niveles.map((option) => (
                  <option key={option}>{option}</option>
                ))}
              </select>
            </label>
          </div>

          <div className="reports-filter-actions">
            <button className="menu-button menu-button-primary" type="submit">
              <Search size={18} />
              Generar reporte
            </button>
          </div>
        </form>
      </SectionCard>

      <div className="metric-grid reports-kpi-grid">
        <MetricCard
          helper="Del periodo consultado"
          icon={BarChart3}
          title="Merma promedio del periodo"
          tone="warning"
          value={formatearPorcentaje(getAverage(results, (item) => item.merma))}
        />
        <MetricCard
          helper="Bandejas incluidas en la consulta"
          icon={FileSpreadsheet}
          title="Bandejas analizadas"
          tone="info"
          value={getUniqueCount(results, (item) => item.analisisId)}
        />
        <MetricCard
          helper={`${formatearPorcentaje(mostWastedFood?.merma)} de merma registrada`}
          icon={Utensils}
          title="Alimento más desperdiciado"
          tone={obtenerTonoMerma(mostWastedFood?.nivel)}
          value={mostWastedFood?.alimento ?? 'Sin datos'}
        />
        <MetricCard
          helper={`${formatearPorcentaje(highestWasteDay?.merma)} de merma`}
          icon={AlertTriangle}
          title="Día con mayor merma"
          tone="danger"
          value={highestWasteDay?.fecha ?? 'Sin datos'}
        />
      </div>

      <SectionCard
        action={
          <span className="reports-result-count">
            {results.length} resultado{results.length === 1 ? '' : 's'}
          </span>
        }
        subtitle={
          appliedFilters
            ? 'Resultados actualizados con los filtros seleccionados.'
            : 'Vista inicial con datos simulados disponibles.'
        }
        title="Resultados del reporte"
      >
        <div className="table-wrap">
          <table className="data-table reports-table">
            <thead>
              <tr>
                <th>Fecha</th>
                <th>Turno</th>
                <th>Compartimiento</th>
                <th>Alimento</th>
                <th>Porcentaje de merma</th>
                <th>Nivel de merma</th>
                <th>Bandejas analizadas</th>
              </tr>
            </thead>
            <tbody>
              {results.map((row) => (
                <tr key={row.id}>
                  <td>{row.fecha}</td>
                  <td>{row.turno}</td>
                  <td>{row.compartimiento}</td>
                  <td>{row.alimento}</td>
                  <td>
                    <strong className={`reports-merma-value ${obtenerTonoMerma(row.nivel)}`}>
                      {formatearPorcentaje(row.merma)}
                    </strong>
                  </td>
                  <td>
                    <StatusBadge label={row.nivel} tone={obtenerTonoMerma(row.nivel)} />
                  </td>
                  <td>{row.bandejas}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {results.length === 0 ? (
          <div className="empty-state">
            No hay resultados para los filtros seleccionados.
          </div>
        ) : null}

        <div className="reports-export-actions">
          <button
            className="menu-button menu-button-secondary"
            onClick={() => alert('Exportación PDF simulada')}
            type="button"
          >
            <Download size={18} />
            Exportar PDF
          </button>
          <button
            className="menu-button menu-button-secondary"
            onClick={() => alert('Exportación Excel simulada')}
            type="button"
          >
            <FileSpreadsheet size={18} />
            Exportar Excel
          </button>
          <button
            className="menu-button menu-button-ghost"
            onClick={() => alert('Preparando impresión simulada')}
            type="button"
          >
            <Printer size={18} />
            Imprimir
          </button>
        </div>
      </SectionCard>
    </div>
  )
}

export default Reportes
