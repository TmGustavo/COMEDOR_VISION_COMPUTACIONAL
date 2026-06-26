import { useEffect, useMemo, useState } from 'react'
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardCheck,
  Lightbulb,
  ListChecks,
  MessageSquarePlus,
  RefreshCw,
  Target,
} from 'lucide-react'
import MetricCard from '../components/MetricCard'
import SectionCard from '../components/SectionCard'
import StatusBadge from '../components/StatusBadge'
import {
  compartimientosOficiales,
  estadosRecomendacionMock,
} from '../data/mockData'
import {
  guardarRecomendacion,
  inicializarBaseSimulada,
} from '../services/simulatedDbService'
import {
  filtrarPorCompartimiento,
  formatearPorcentaje,
  generarAccionSugerida,
  obtenerCompartimientoCritico,
  obtenerTonoMerma,
} from '../utils/wasteUtils'

function getStateTone(state) {
  if (state === 'Revisada') {
    return 'success'
  }

  if (state === 'En seguimiento') {
    return 'info'
  }

  return 'warning'
}

function Recomendaciones() {
  const filterOptions = {
    compartimientos: ['Todos', ...compartimientosOficiales],
    estados: estadosRecomendacionMock,
    prioridades: ['Todas', 'Alta', 'Media', 'Baja'],
  }
  const [recommendations, setRecommendations] = useState([])
  const [details, setDetails] = useState([])
  const [filters, setFilters] = useState({
    compartimiento: 'Todos',
    estado: 'Todas',
    prioridad: 'Todas',
  })

  useEffect(() => {
    let isMounted = true

    inicializarBaseSimulada().then((base) => {
      if (isMounted) {
        setRecommendations(base.recomendaciones)
        setDetails(base.analisisCompartimentos)
      }
    })

    return () => {
      isMounted = false
    }
  }, [])

  const filteredRecommendations = useMemo(() => {
    const byCompartment = filtrarPorCompartimiento(
      recommendations,
      filters.compartimiento,
    )

    return byCompartment.filter((item) => {
      const matchesPriority =
        filters.prioridad === 'Todas' || item.prioridad === filters.prioridad
      const matchesState =
        filters.estado === 'Todas' || item.estado === filters.estado

      return matchesPriority && matchesState
    })
  }, [filters, recommendations])
  const recommendationSummary = useMemo(
    () => ({
      accionesRegistradas: recommendations.filter((item) => item.accionTomada)
        .length,
      activas: recommendations.length,
      prioridadAlta: recommendations.filter((item) => item.prioridad === 'Alta')
        .length,
      revisadas: recommendations.filter((item) => item.estado !== 'Pendiente')
        .length,
    }),
    [recommendations],
  )
  const criticalCompartment = obtenerCompartimientoCritico(details)
  const lowWasteCompartments =
    details
      .filter((item) => item.nivel === 'Baja')
      .map((item) => item.compartimiento)
      .filter((item, index, list) => list.indexOf(item) === index)
      .join(' y ') || 'sin registros'
  const summaryRecommendation =
    recommendations.find((item) => item.prioridad === 'Alta')?.recomendacion ??
    generarAccionSugerida(
      criticalCompartment?.nivel,
      criticalCompartment?.compartimiento,
    )

  function updateFilter(name, value) {
    setFilters((currentFilters) => ({
      ...currentFilters,
      [name]: value,
    }))
  }

  function updateRecommendation(id, updates) {
    setRecommendations((currentRecommendations) => {
      const nextRecommendations = currentRecommendations.map((item) => {
        if (item.id !== id) {
          return item
        }

        const updatedRecommendation = { ...item, ...updates }
        guardarRecomendacion(updatedRecommendation)
        return updatedRecommendation
      })

      return nextRecommendations
    })
  }

  function markAsReviewed(id) {
    updateRecommendation(id, { estado: 'Revisada' })
    alert('Recomendación marcada como revisada')
  }

  function registerAction(id) {
    updateRecommendation(id, {
      accionTomada: 'Acción tomada registrada de forma simulada.',
      estado: 'En seguimiento',
    })
    alert('Acción tomada registrada de forma simulada')
  }

  function setInFollowUp(id) {
    updateRecommendation(id, { estado: 'En seguimiento' })
    alert('Recomendación puesta en seguimiento')
  }

  return (
    <div className="page-stack recommendations-page">
      <div className="metric-grid recommendations-kpi-grid">
        <MetricCard
          helper="Acciones sugeridas por el sistema"
          icon={Lightbulb}
          title="Recomendaciones activas"
          tone="info"
          value={recommendationSummary.activas}
        />
        <MetricCard
          helper="Atender primero"
          icon={AlertTriangle}
          title="Prioridad alta"
          tone="danger"
          value={recommendationSummary.prioridadAlta}
        />
        <MetricCard
          helper="Ya fueron validadas por el encargado"
          icon={CheckCircle2}
          title="Recomendaciones revisadas"
          tone="success"
          value={recommendationSummary.revisadas}
        />
        <MetricCard
          helper="Acciones documentadas"
          icon={ClipboardCheck}
          title="Acciones registradas"
          tone="warning"
          value={recommendationSummary.accionesRegistradas}
        />
      </div>

      <SectionCard
        subtitle="Filtra las recomendaciones por prioridad, estado y compartimiento."
        title="Filtros"
      >
        <div className="recommendations-filter-grid">
          <label className="reports-field">
            <span>Prioridad</span>
            <select
              onChange={(event) => updateFilter('prioridad', event.target.value)}
              value={filters.prioridad}
            >
              {filterOptions.prioridades.map((option) => (
                <option key={option}>{option}</option>
              ))}
            </select>
          </label>
          <label className="reports-field">
            <span>Estado</span>
            <select
              onChange={(event) => updateFilter('estado', event.target.value)}
              value={filters.estado}
            >
              {filterOptions.estados.map((option) => (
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
        </div>
      </SectionCard>

      <SectionCard
        action={
          <span className="reports-result-count">
            {filteredRecommendations.length} recomendación
            {filteredRecommendations.length === 1 ? '' : 'es'}
          </span>
        }
        subtitle="Acciones sugeridas a partir de los datos simulados de merma"
        title="Lista de recomendaciones"
      >
        <div className="recommendations-list">
          {filteredRecommendations.map((item) => (
            <article
              className={`recommendation-detail-card ${obtenerTonoMerma(item.prioridad)}`}
              key={item.id}
            >
              <div className="recommendation-detail-header">
                <div>
                  <span className="recommendation-id">Recomendación #{item.id}</span>
                  <h3>{item.problema}</h3>
                  <p>
                    {item.compartimiento} - {item.alimento}
                  </p>
                </div>
                <div className="recommendation-badges">
                  <StatusBadge
                    label={`Prioridad ${item.prioridad}`}
                    tone={obtenerTonoMerma(item.prioridad)}
                  />
                  <StatusBadge label={item.estado} tone={getStateTone(item.estado)} />
                </div>
              </div>

              <div className="recommendation-detail-grid">
                <div className="recommendation-detail-box">
                  <strong>Evidencia</strong>
                  <span>{item.evidencia}</span>
                </div>
                <div className="recommendation-detail-box">
                  <strong>Interpretación</strong>
                  <span>{item.interpretacion}</span>
                </div>
                <div className="recommendation-detail-box recommendation-detail-wide">
                  <strong>Recomendación</strong>
                  <span>{item.recomendacion}</span>
                </div>
                {item.accionTomada ? (
                  <div className="recommendation-detail-box recommendation-detail-wide">
                    <strong>Acción tomada</strong>
                    <span>{item.accionTomada}</span>
                  </div>
                ) : null}
              </div>

              <div className="recommendation-actions">
                <button
                  className="menu-button menu-button-secondary"
                  onClick={() => markAsReviewed(item.id)}
                  type="button"
                >
                  <ListChecks size={18} />
                  Marcar como revisada
                </button>
                <button
                  className="menu-button menu-button-secondary"
                  onClick={() => registerAction(item.id)}
                  type="button"
                >
                  <MessageSquarePlus size={18} />
                  Registrar acción tomada
                </button>
                <button
                  className="menu-button menu-button-ghost"
                  onClick={() => setInFollowUp(item.id)}
                  type="button"
                >
                  <RefreshCw size={18} />
                  Poner en seguimiento
                </button>
              </div>
            </article>
          ))}
        </div>

        {filteredRecommendations.length === 0 ? (
          <div className="empty-state">
            No hay recomendaciones que coincidan con los filtros seleccionados.
          </div>
        ) : null}
      </SectionCard>

      <SectionCard
        subtitle="Lectura consolidada para toma de decisiones"
        title="Resumen general de recomendaciones"
      >
        <div className="recommendations-summary">
          <span className="metric-icon" aria-hidden="true">
            <Target size={22} />
          </span>
          <p>
            El sistema identifica como principal punto crítico el compartimiento{' '}
            {criticalCompartment?.compartimiento ?? 'sin datos'}, asociado al
            alimento {criticalCompartment?.alimento ?? 'sin registrar'}, con una
            merma promedio de {formatearPorcentaje(criticalCompartment?.merma)}.
            La recomendación prioritaria es: {summaryRecommendation} Los
            compartimientos {lowWasteCompartments} presentan baja merma o registros
            sin criticidad alta.
          </p>
        </div>
      </SectionCard>
    </div>
  )
}

export default Recomendaciones
