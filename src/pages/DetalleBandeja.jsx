import { useEffect, useMemo, useState } from 'react'
import {
  BadgeCheck,
  Camera,
  ClipboardCheck,
  Clock3,
  Eye,
  FileWarning,
  Percent,
  PlayCircle,
  RotateCcw,
  Save,
  Trash2,
} from 'lucide-react'
import MetricCard from '../components/MetricCard'
import SectionCard from '../components/SectionCard'
import StatusBadge from '../components/StatusBadge'
import {
  inicializarBaseSimulada,
  resetearBaseSimulada,
} from '../services/simulatedDbService'
import {
  obtenerImagenesSimuladas,
  registrarAnalisisDesdeImagen,
} from '../services/visionSimulationService'
import {
  formatearPorcentaje,
  obtenerTonoMerma,
} from '../utils/wasteUtils'

function buildTrayViews(analyses, details) {
  return analyses.map((analysis) => ({
    ...analysis,
    compartimientos: details
      .filter((item) => item.analisisId === analysis.id)
      .sort((a, b) => a.numero - b.numero),
  }))
}

function DetalleBandeja() {
  const [trays, setTrays] = useState([])
  const [images, setImages] = useState([])
  const [selectedTrayId, setSelectedTrayId] = useState('')
  const [selectedImageId, setSelectedImageId] = useState('')
  const [observation, setObservation] = useState('')
  const [successMessage, setSuccessMessage] = useState('')
  const selectedTray = useMemo(
    () => trays.find((tray) => tray.id === selectedTrayId) ?? trays[0],
    [selectedTrayId, trays],
  )

  useEffect(() => {
    let isMounted = true

    async function loadBase() {
      const [base, simulatedImages] = await Promise.all([
        inicializarBaseSimulada(),
        obtenerImagenesSimuladas(),
      ])

      if (isMounted) {
        const trayViews = buildTrayViews(
          base.analisisBandejas,
          base.analisisCompartimentos,
        )

        setTrays(trayViews)
        setImages(simulatedImages)
        setSelectedTrayId(trayViews[0]?.id ?? '')
        setSelectedImageId(simulatedImages[0]?.id ?? '')
      }
    }

    loadBase()

    return () => {
      isMounted = false
    }
  }, [])

  useEffect(() => {
    setObservation(selectedTray?.observacion ?? '')
  }, [selectedTray])

  async function reloadBase(nextSelectedTrayId) {
    const base = await inicializarBaseSimulada()
    const trayViews = buildTrayViews(
      base.analisisBandejas,
      base.analisisCompartimentos,
    )

    setTrays(trayViews)
    setSelectedTrayId(nextSelectedTrayId ?? trayViews[0]?.id ?? '')
  }

  async function handleProcessImage() {
    if (!selectedImageId) {
      return
    }

    const analysis = await registrarAnalisisDesdeImagen(selectedImageId)
    await reloadBase(analysis.id)
    setSuccessMessage('Imagen simulada procesada correctamente.')
  }

  async function handleResetSimulatedBase() {
    const base = await resetearBaseSimulada()
    const simulatedImages = await obtenerImagenesSimuladas()
    const trayViews = buildTrayViews(
      base.analisisBandejas,
      base.analisisCompartimentos,
    )

    setTrays(trayViews)
    setImages(simulatedImages)
    setSelectedTrayId(trayViews[0]?.id ?? '')
    setSelectedImageId(simulatedImages[0]?.id ?? '')
    setSuccessMessage('Base simulada reiniciada desde archivos TXT.')
  }

  return (
    <div className="page-stack tray-detail-page">
      <SectionCard
        subtitle="Procesa una imagen de prueba y guarda el resultado en localStorage."
        title="Simular análisis por imagen"
      >
        <div className="tray-selector-row">
          <label className="reports-field">
            <span>Imagen simulada</span>
            <select
              onChange={(event) => setSelectedImageId(event.target.value)}
              value={selectedImageId}
            >
              {images.map((image) => (
                <option key={image.id} value={image.id}>
                  {image.nombre}
                </option>
              ))}
            </select>
          </label>
          <div className="tray-action-grid">
            <button
              className="menu-button menu-button-primary"
              onClick={handleProcessImage}
              type="button"
            >
              <PlayCircle size={18} />
              Procesar imagen simulada
            </button>
            <button
              className="menu-button menu-button-secondary"
              onClick={handleResetSimulatedBase}
              type="button"
            >
              <RotateCcw size={18} />
              Resetear base simulada
            </button>
          </div>
        </div>

        {successMessage ? (
          <div className="menu-success-message" role="status">
            <ClipboardCheck size={18} />
            <span>{successMessage}</span>
          </div>
        ) : null}
      </SectionCard>

      <SectionCard
        subtitle="Selecciona una bandeja procesada para revisar su análisis individual."
        title="Selector de bandeja"
      >
        <div className="tray-selector-row">
          <label className="reports-field">
            <span>Bandeja procesada</span>
            <select
              onChange={(event) => setSelectedTrayId(event.target.value)}
              value={selectedTray?.id ?? ''}
            >
              {trays.map((tray) => (
                <option key={tray.id} value={tray.id}>
                  {tray.label}
                </option>
              ))}
            </select>
          </label>
          <div className="tray-selector-meta">
            <StatusBadge
              label={`Merma ${selectedTray?.estado ?? 'Sin dato'}`}
              tone={obtenerTonoMerma(selectedTray?.estado)}
            />
            <span>ID de análisis: {selectedTray?.label ?? 'Sin análisis'}</span>
          </div>
        </div>
      </SectionCard>

      <div className="tray-detail-grid">
        <SectionCard
          subtitle="Captura de referencia simulada"
          title="Imagen de bandeja"
        >
          <div className="tray-image-placeholder">
            <Camera size={42} />
            <strong>Imagen de bandeja simulada</strong>
            <p>En la versión integrada se mostrará la foto capturada por la cámara.</p>
          </div>
        </SectionCard>

        <SectionCard subtitle={selectedTray?.menu} title="Datos generales">
          <div className="tray-info-grid">
            <div className="tray-info-item">
              <span>Fecha</span>
              <strong>{selectedTray?.fecha ?? 'Sin dato'}</strong>
            </div>
            <div className="tray-info-item">
              <span>Hora</span>
              <strong>{selectedTray?.hora ?? 'Sin dato'}</strong>
            </div>
            <div className="tray-info-item">
              <span>Turno</span>
              <strong>{selectedTray?.turno ?? 'Sin dato'}</strong>
            </div>
            <div className="tray-info-item">
              <span>Menú</span>
              <strong>{selectedTray?.menu ?? 'Sin dato'}</strong>
            </div>
            <div className="tray-info-item tray-info-wide">
              <span>Observación actual</span>
              <strong>{selectedTray?.observacion ?? 'Sin observación'}</strong>
            </div>
          </div>
        </SectionCard>
      </div>

      <div className="metric-grid tray-kpi-grid">
        <MetricCard
          helper="Porcentaje estimado sobre la bandeja"
          icon={Percent}
          title="Merma total"
          tone={obtenerTonoMerma(selectedTray?.estado)}
          value={formatearPorcentaje(selectedTray?.mermaTotal)}
        />
        <MetricCard
          helper="Clasificación automática"
          icon={FileWarning}
          title="Estado de merma"
          tone={obtenerTonoMerma(selectedTray?.estado)}
          value={selectedTray?.estado ?? 'Sin dato'}
        />
        <MetricCard
          helper="Confianza del análisis visual"
          icon={BadgeCheck}
          title="Precisión estimada"
          tone="info"
          value={formatearPorcentaje(selectedTray?.precision)}
        />
        <MetricCard
          helper="Turno asociado a la bandeja"
          icon={Clock3}
          title="Turno"
          value={selectedTray?.turno ?? 'Sin dato'}
        />
      </div>

      <SectionCard
        subtitle="Lectura por compartimiento oficial"
        title="Tabla de compartimientos"
      >
        <div className="table-wrap">
          <table className="data-table tray-detail-table">
            <thead>
              <tr>
                <th>Compartimiento</th>
                <th>Alimento</th>
                <th>Porcentaje de merma</th>
                <th>Nivel</th>
                <th>Precisión estimada</th>
              </tr>
            </thead>
            <tbody>
              {(selectedTray?.compartimientos ?? []).map((item) => (
                <tr key={item.id}>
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
                  <td>{formatearPorcentaje(item.precision)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </SectionCard>

      <SectionCard
        subtitle="Edita una observación local antes de guardar la revisión simulada."
        title="Observaciones"
      >
        <textarea
          className="tray-observation-textarea"
          onChange={(event) => setObservation(event.target.value)}
          rows={5}
          value={observation}
        />
        <div className="tray-action-grid">
          <button
            className="menu-button menu-button-secondary"
            onClick={() => alert('Observación agregada con datos simulados')}
            type="button"
          >
            <ClipboardCheck size={18} />
            Agregar observación
          </button>
          <button
            className="menu-button menu-button-secondary"
            onClick={() => alert('Bandeja marcada para revisión manual')}
            type="button"
          >
            <Eye size={18} />
            Marcar como revisión manual
          </button>
          <button
            className="menu-button menu-button-ghost tray-danger-button"
            onClick={() => alert('Análisis descartado de forma simulada')}
            type="button"
          >
            <Trash2 size={18} />
            Descartar análisis
          </button>
          <button
            className="menu-button menu-button-primary"
            onClick={() => alert('Revisión guardada de forma simulada')}
            type="button"
          >
            <Save size={18} />
            Guardar revisión
          </button>
        </div>
      </SectionCard>
    </div>
  )
}

export default DetalleBandeja
