import { useEffect, useMemo, useState } from 'react'
import {
  AlertTriangle,
  Database,
  Percent,
  Search,
  Trophy,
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
import {
  compartimientosOficiales,
  nivelesMermaMock,
  turnosMock,
} from '../data/mockData'
import { inicializarBaseSimulada } from '../services/simulatedDbService'
import {
  calcularNivelMerma,
  filtrarPorCompartimiento,
  filtrarPorNivel,
  filtrarPorTextoAlimento,
  formatearPorcentaje,
  generarAccionSugerida,
  obtenerColorMerma,
  obtenerTonoMerma,
  ordenarPorMermaDesc,
} from '../utils/wasteUtils'

function filterByPeriod(details, filters) {
  const initialDate = new Date(`${filters.fechaInicial}T00:00:00`)
  const finalDate = new Date(`${filters.fechaFinal}T23:59:59`)

  return details.filter((item) => {
    const itemDate = new Date(`${item.fecha}T00:00:00`)
    const matchesDate = itemDate >= initialDate && itemDate <= finalDate
    const matchesShift = filters.turno === 'Todos' || item.turno === filters.turno

    return matchesDate && matchesShift
  })
}

function buildRanking(details) {
  const foodMap = new Map()

  details.forEach((item) => {
    const key = `${item.alimento}-${item.compartimiento}`
    const current = foodMap.get(key) ?? {
      alimento: item.alimento,
      compartimiento: item.compartimiento,
      mermaTotal: 0,
      registros: 0,
    }

    current.mermaTotal += Number(item.merma ?? 0)
    current.registros += 1
    foodMap.set(key, current)
  })

  return ordenarPorMermaDesc(
    [...foodMap.values()].map((item) => {
      const merma = item.registros ? item.mermaTotal / item.registros : 0
      const nivel = calcularNivelMerma(merma)

      return {
        accion: generarAccionSugerida(nivel, item.compartimiento),
        alimento: item.alimento,
        compartimiento: item.compartimiento,
        merma,
        nivel,
        registros: item.registros,
      }
    }),
  ).map((item, index) => ({ ...item, puesto: index + 1 }))
}

function Ranking() {
  const [analyses, setAnalyses] = useState([])
  const [details, setDetails] = useState([])
  const [filters, setFilters] = useState({
    busqueda: '',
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

  function updateFilter(name, value) {
    setFilters((currentFilters) => ({
      ...currentFilters,
      [name]: value,
    }))
  }

  const periodDetails = useMemo(
    () => filterByPeriod(details, filters),
    [details, filters],
  )
  const filteredRanking = useMemo(() => {
    const byFood = filtrarPorTextoAlimento(buildRanking(periodDetails), filters.busqueda)
    const byCompartment = filtrarPorCompartimiento(byFood, filters.compartimiento)

    return filtrarPorNivel(byCompartment, filters.nivel)
  }, [filters.busqueda, filters.compartimiento, filters.nivel, periodDetails])
  const topFood = filteredRanking[0]
  const periodAnalyses = analyses.filter((item) => {
    const itemDate = new Date(`${item.fecha}T00:00:00`)
    const initialDate = new Date(`${filters.fechaInicial}T00:00:00`)
    const finalDate = new Date(`${filters.fechaFinal}T23:59:59`)
    const matchesDate = itemDate >= initialDate && itemDate <= finalDate
    const matchesShift = filters.turno === 'Todos' || item.turno === filters.turno

    return matchesDate && matchesShift
  })
  const filterOptions = {
    compartimientos: ['Todos', ...compartimientosOficiales],
    niveles: nivelesMermaMock,
    turnos: turnosMock,
  }

  return (
    <div className="page-stack ranking-page">
      <div className="metric-grid ranking-kpi-grid">
        <MetricCard
          helper="Mayor porcentaje promedio registrado"
          icon={Trophy}
          title="Alimento más desperdiciado"
          tone={obtenerTonoMerma(topFood?.nivel)}
          value={topFood?.alimento ?? 'Sin datos'}
        />
        <MetricCard
          helper={topFood?.nivel ?? 'Sin dato'}
          icon={Percent}
          title="Merma más alta"
          tone={obtenerTonoMerma(topFood?.nivel)}
          value={formatearPorcentaje(topFood?.merma)}
        />
        <MetricCard
          helper="Compartimiento con mayor incidencia"
          icon={AlertTriangle}
          title="Compartimiento crítico"
          tone={obtenerTonoMerma(topFood?.nivel)}
          value={topFood?.compartimiento ?? 'Sin datos'}
        />
        <MetricCard
          helper="Datos simulados del periodo"
          icon={Database}
          title="Registros evaluados"
          tone="info"
          value={periodAnalyses.length}
        />
      </div>

      <SectionCard
        subtitle="Filtra el ranking por periodo, turno, compartimiento, nivel o alimento."
        title="Filtros del ranking"
      >
        <div className="ranking-filter-grid">
          <label className="reports-field">
            <span>Fecha inicial</span>
            <input
              onChange={(event) => updateFilter('fechaInicial', event.target.value)}
              type="date"
              value={filters.fechaInicial}
            />
          </label>
          <label className="reports-field">
            <span>Fecha final</span>
            <input
              onChange={(event) => updateFilter('fechaFinal', event.target.value)}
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
          <label className="reports-field ranking-search-field">
            <span>Búsqueda por alimento</span>
            <div className="ranking-search-control">
              <Search size={18} />
              <input
                onChange={(event) => updateFilter('busqueda', event.target.value)}
                placeholder="Ej. arroz, sopa, plátano"
                type="search"
                value={filters.busqueda}
              />
            </div>
          </label>
        </div>
      </SectionCard>

      <SectionCard
        subtitle="Ordenado de mayor a menor porcentaje de merma"
        title="Alimentos con mayor merma promedio"
      >
        <div className="ranking-horizontal-chart">
          <ResponsiveContainer height="100%" width="100%">
            <BarChart
              data={filteredRanking}
              layout="vertical"
              margin={{ bottom: 8, left: 16, right: 26, top: 8 }}
            >
              <CartesianGrid horizontal={false} stroke="#E7EEE9" />
              <XAxis
                tick={{ fill: '#66766D', fontSize: 12 }}
                tickFormatter={(value) => formatearPorcentaje(value)}
                type="number"
              />
              <YAxis
                dataKey="alimento"
                tick={{ fill: '#10231A', fontSize: 12 }}
                type="category"
                width={128}
              />
              <Tooltip
                formatter={(value) => [formatearPorcentaje(value), 'Merma promedio']}
              />
              <Bar dataKey="merma" radius={[0, 10, 10, 0]}>
                {filteredRanking.map((item) => (
                  <Cell fill={obtenerColorMerma(item.nivel)} key={item.alimento} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </SectionCard>

      <SectionCard
        action={
          <span className="reports-result-count">
            {filteredRanking.length} registro
            {filteredRanking.length === 1 ? '' : 's'}
          </span>
        }
        subtitle="Detalle del ranking filtrado"
        title="Tabla de ranking"
      >
        <div className="table-wrap">
          <table className="data-table ranking-table">
            <thead>
              <tr>
                <th>Puesto</th>
                <th>Alimento</th>
                <th>Compartimiento</th>
                <th>Merma promedio</th>
                <th>Registros</th>
                <th>Nivel</th>
                <th>Acción sugerida</th>
              </tr>
            </thead>
            <tbody>
              {filteredRanking.map((item, index) => (
                <tr key={`${item.alimento}-${item.compartimiento}`}>
                  <td>
                    <span className="ranking-table-position">{index + 1}</span>
                  </td>
                  <td>
                    <strong>{item.alimento}</strong>
                  </td>
                  <td>{item.compartimiento}</td>
                  <td>
                    <strong className={`reports-merma-value ${obtenerTonoMerma(item.nivel)}`}>
                      {formatearPorcentaje(item.merma)}
                    </strong>
                  </td>
                  <td>{item.registros}</td>
                  <td>
                    <StatusBadge label={item.nivel} tone={obtenerTonoMerma(item.nivel)} />
                  </td>
                  <td>{item.accion}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {filteredRanking.length === 0 ? (
          <div className="empty-state">
            No hay alimentos que coincidan con los filtros seleccionados.
          </div>
        ) : null}
      </SectionCard>
    </div>
  )
}

export default Ranking
