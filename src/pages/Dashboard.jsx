import { useEffect, useMemo, useState } from 'react'
import {
  AlertTriangle,
  ClipboardList,
  Lightbulb,
  Percent,
  Utensils,
} from 'lucide-react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import MetricCard from '../components/MetricCard'
import SectionCard from '../components/SectionCard'
import StatusBadge from '../components/StatusBadge'
import { compartimientosOficiales } from '../data/mockData'
import { inicializarBaseSimulada } from '../services/simulatedDbService'
import {
  calcularNivelMerma,
  formatearPorcentaje,
  generarAccionSugerida,
  obtenerColorMerma,
  obtenerTonoMerma,
  ordenarPorMermaDesc,
} from '../utils/wasteUtils'

const wasteLevels = [
  { color: obtenerColorMerma('Baja'), label: '0% a 15%', name: 'Baja' },
  { color: obtenerColorMerma('Media'), label: '16% a 30%', name: 'Media' },
  { color: obtenerColorMerma('Alta'), label: '31% a 100%', name: 'Alta' },
]

function getAverage(items, selector) {
  if (!items.length) {
    return null
  }

  const total = items.reduce((sum, item) => sum + Number(selector(item) ?? 0), 0)
  return total / items.length
}

function buildCompartmentStats(details) {
  return compartimientosOficiales.map((compartimiento) => {
    const rows = details.filter((item) => item.compartimiento === compartimiento)
    const merma = getAverage(rows, (item) => item.merma)
    const nivel = calcularNivelMerma(merma)

    return {
      alimento: rows.at(-1)?.alimento ?? 'Sin registrar',
      compartimiento,
      merma: merma ?? 0,
      nivel,
      shortName: compartimiento === 'Entrada / Sopa' ? 'Entrada' : compartimiento,
    }
  })
}

function buildFoodRanking(details) {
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
    [...foodMap.values()].map((item, index) => {
      const merma = item.registros ? item.mermaTotal / item.registros : 0
      const nivel = calcularNivelMerma(merma)

      return {
        accion: generarAccionSugerida(nivel, item.compartimiento),
        alimento: item.alimento,
        compartimiento: item.compartimiento,
        merma,
        nivel,
        puesto: index + 1,
        registros: item.registros,
      }
    }),
  ).map((item, index) => ({ ...item, puesto: index + 1 }))
}

function buildTrendData(analyses) {
  const dateMap = new Map()

  analyses.forEach((item) => {
    const current = dateMap.get(item.fecha) ?? { count: 0, fecha: item.fecha, total: 0 }
    current.total += Number(item.mermaTotal ?? 0)
    current.count += 1
    dateMap.set(item.fecha, current)
  })

  return [...dateMap.values()]
    .sort((a, b) => a.fecha.localeCompare(b.fecha))
    .slice(-7)
    .map((item) => ({
      dia: item.fecha.slice(5).replace('-', '/'),
      merma: item.count ? Number((item.total / item.count).toFixed(1)) : 0,
    }))
}

function Dashboard() {
  const [analyses, setAnalyses] = useState([])
  const [details, setDetails] = useState([])
  const [recommendations, setRecommendations] = useState([])

  useEffect(() => {
    let isMounted = true

    inicializarBaseSimulada().then((base) => {
      if (isMounted) {
        setAnalyses(base.analisisBandejas)
        setDetails(base.analisisCompartimentos)
        setRecommendations(base.recomendaciones)
      }
    })

    return () => {
      isMounted = false
    }
  }, [])

  const chartData = useMemo(() => buildCompartmentStats(details), [details])
  const rankingData = useMemo(() => buildFoodRanking(details), [details])
  const trendData = useMemo(() => buildTrendData(analyses), [analyses])
  const mermaPromedio = getAverage(analyses, (item) => item.mermaTotal)
  const criticalCompartment = ordenarPorMermaDesc(chartData)[0]
  const topFood = rankingData[0]
  const nivelDia = calcularNivelMerma(mermaPromedio)
  const estadoDia = nivelDia === 'Sin dato' ? 'Sin dato' : `Merma ${nivelDia.toLowerCase()}`
  const recomendacionPrincipal =
    recommendations[0]?.recomendacion ??
    generarAccionSugerida(criticalCompartment?.nivel, criticalCompartment?.compartimiento)
  const daySummary = [
    {
      label: 'Merma promedio total',
      value: formatearPorcentaje(mermaPromedio),
    },
    {
      label: 'Bandejas analizadas',
      value: analyses.length,
    },
    {
      label: 'Compartimientos evaluados',
      value: compartimientosOficiales.length,
    },
    {
      label: 'Estado del día',
      value: estadoDia,
    },
  ]

  return (
    <div className="page-stack dashboard-page">
      <div className="metric-grid dashboard-kpi-grid">
        <MetricCard
          helper="Merma media del servicio registrado"
          icon={Percent}
          title="Merma promedio de hoy"
          tone={obtenerTonoMerma(nivelDia)}
          value={formatearPorcentaje(mermaPromedio)}
        />
        <MetricCard
          helper="Muestra registrada con base simulada"
          icon={ClipboardList}
          title="Bandejas analizadas"
          tone="info"
          value={analyses.length}
        />
        <MetricCard
          helper={`${formatearPorcentaje(topFood?.merma)} - ${topFood?.nivel ?? 'Sin dato'}`}
          icon={Utensils}
          title="Alimento con mayor merma"
          tone={obtenerTonoMerma(topFood?.nivel)}
          value={topFood?.alimento ?? 'Sin datos'}
        />
        <MetricCard
          helper={`${formatearPorcentaje(criticalCompartment?.merma)} de merma promedio`}
          icon={AlertTriangle}
          title="Compartimiento más crítico"
          tone={obtenerTonoMerma(criticalCompartment?.nivel)}
          value={criticalCompartment?.compartimiento ?? 'Sin datos'}
        />
        <article className="metric-card dashboard-recommendation-kpi info">
          <div className="metric-card-header">
            <span className="metric-title">Recomendación principal</span>
            <span className="metric-icon" aria-hidden="true">
              <Lightbulb size={20} />
            </span>
          </div>
          <p className="dashboard-kpi-text">{recomendacionPrincipal}</p>
        </article>
      </div>

      <div className="dashboard-chart-grid">
        <SectionCard
          subtitle="Porcentaje de merma registrado por zona de la bandeja"
          title="Merma por compartimiento"
        >
          <div className="dashboard-chart-wrapper">
            <ResponsiveContainer height="100%" width="100%">
              <BarChart data={chartData}>
                <CartesianGrid stroke="#E7EEE9" vertical={false} />
                <XAxis
                  dataKey="shortName"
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
                  formatter={(value) => [formatearPorcentaje(value), 'Merma']}
                  labelFormatter={(label) =>
                    chartData.find((item) => item.shortName === label)
                      ?.compartimiento ?? label
                  }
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

        <SectionCard
          subtitle="Comparación de fechas registradas en la base simulada"
          title="Tendencia semanal de merma promedio"
        >
          <div className="dashboard-chart-wrapper">
            <ResponsiveContainer height="100%" width="100%">
              <LineChart data={trendData}>
                <CartesianGrid stroke="#E7EEE9" vertical={false} />
                <XAxis
                  dataKey="dia"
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
                <Line
                  activeDot={{ r: 6 }}
                  dataKey="merma"
                  dot={{ r: 4 }}
                  stroke="#006B3F"
                  strokeWidth={3}
                  type="monotone"
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </SectionCard>
      </div>

      <div className="dashboard-lower-grid">
        <SectionCard
          subtitle="Alimentos ordenados por porcentaje de desperdicio"
          title="Ranking de alimentos con mayor desperdicio"
        >
          <div className="dashboard-ranking-list">
            {rankingData.slice(0, 5).map((item) => {
              const tone = obtenerTonoMerma(item.nivel)

              return (
                <article className="dashboard-ranking-row" key={item.alimento}>
                  <span className="dashboard-ranking-number">{item.puesto}</span>
                  <div className="dashboard-ranking-food">
                    <strong>{item.alimento}</strong>
                    <span>{item.compartimiento}</span>
                  </div>
                  <strong className={`dashboard-ranking-value ${tone}`}>
                    {formatearPorcentaje(item.merma)}
                  </strong>
                  <StatusBadge label={item.nivel} tone={tone} />
                </article>
              )
            })}
          </div>
        </SectionCard>

        <SectionCard subtitle="Lectura operativa del turno actual" title="Resumen del día">
          <div className="dashboard-summary-grid">
            {daySummary.map((item) => (
              <div className="dashboard-summary-card" key={item.label}>
                <span>{item.label}</span>
                <strong>{item.value}</strong>
              </div>
            ))}
          </div>
        </SectionCard>

        <SectionCard
          subtitle="Rangos usados para colorear gráficos y estados"
          title="Leyenda de niveles de merma"
        >
          <div className="dashboard-legend-list">
            {wasteLevels.map((level) => (
              <div className="dashboard-legend-item" key={level.name}>
                <span
                  className="dashboard-legend-dot"
                  style={{ background: level.color }}
                />
                <div>
                  <strong>{level.name}</strong>
                  <span>{level.label}</span>
                </div>
              </div>
            ))}
          </div>
        </SectionCard>
      </div>
    </div>
  )
}

export default Dashboard
