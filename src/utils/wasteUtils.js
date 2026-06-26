export function formatKg(value) {
  return `${Number(value).toFixed(1)} kg`
}

export function formatGrams(value) {
  return `${Number(value).toFixed(0)} g`
}

export function formatPercent(value) {
  return `${Number(value).toFixed(1)}%`
}

export function calcularNivelMerma(valor) {
  if (valor === null || valor === undefined || valor === '') {
    return 'Sin dato'
  }

  if (typeof valor === 'string' && valor.trim() === '') {
    return 'Sin dato'
  }

  const numberValue = Number(valor)

  if (!Number.isFinite(numberValue) || numberValue < 0) {
    return 'Sin dato'
  }

  if (numberValue <= 15) {
    return 'Baja'
  }

  if (numberValue <= 30) {
    return 'Media'
  }

  if (numberValue <= 100) {
    return 'Alta'
  }

  return 'Sin dato'
}

export function obtenerColorMerma(nivel) {
  const colors = {
    Alta: '#EF4444',
    Baja: '#16A34A',
    Media: '#F59E0B',
    'Sin dato': '#6B7280',
  }

  return colors[nivel] ?? colors['Sin dato']
}

export function obtenerClaseMerma(nivel) {
  const classes = {
    Alta: 'status-high',
    Baja: 'status-low',
    Media: 'status-medium',
    'Sin dato': 'status-neutral',
  }

  return classes[nivel] ?? classes['Sin dato']
}

export function formatearPorcentaje(valor) {
  if (valor === null || valor === undefined) {
    return 'Sin dato'
  }

  const numberValue = Number(valor)

  if (!Number.isFinite(numberValue)) {
    return 'Sin dato'
  }

  return `${numberValue.toFixed(1)}%`
}

export function ordenarPorMermaDesc(lista) {
  return [...lista].sort((a, b) => (Number(b.merma) || 0) - (Number(a.merma) || 0))
}

export function filtrarPorCompartimiento(lista, compartimiento) {
  if (!compartimiento || compartimiento === 'Todos' || compartimiento === 'Todas') {
    return lista
  }

  return lista.filter((item) => item.compartimiento === compartimiento)
}

export function filtrarPorNivel(lista, nivel) {
  if (!nivel || nivel === 'Todos' || nivel === 'Todas') {
    return lista
  }

  return lista.filter((item) => item.nivel === nivel)
}

export function filtrarPorTextoAlimento(lista, texto) {
  const normalizedText = String(texto ?? '').trim().toLowerCase()

  if (!normalizedText) {
    return lista
  }

  return lista.filter((item) =>
    String(item.alimento ?? '').toLowerCase().includes(normalizedText),
  )
}

export function obtenerCompartimientoCritico(lista) {
  return ordenarPorMermaDesc(lista)[0]
}

export function obtenerAlimentoMayorMerma(lista) {
  return obtenerCompartimientoCritico(lista)?.alimento
}

export function generarAccionSugerida(nivel, compartimiento) {
  void compartimiento

  if (nivel === 'Alta') {
    return 'Revisar porción o aceptación del alimento.'
  }

  if (nivel === 'Media') {
    return 'Monitorear comportamiento en próximos servicios.'
  }

  if (nivel === 'Baja') {
    return 'Mantener condiciones actuales.'
  }

  return 'No hay información suficiente.'
}

export function obtenerTonoMerma(nivel) {
  if (nivel === 'Alta') {
    return 'danger'
  }

  if (nivel === 'Media') {
    return 'warning'
  }

  if (nivel === 'Baja') {
    return 'success'
  }

  return 'neutral'
}

export function getTotalWaste(record) {
  return record.compartments.reduce((total, item) => total + item.wasteKg, 0)
}

export function getTotalServed(record) {
  return record.compartments.reduce((total, item) => total + item.servedKg, 0)
}

export function getWastePercent(record) {
  const served = getTotalServed(record)

  if (!served) {
    return 0
  }

  return (getTotalWaste(record) / served) * 100
}

export function getCompartmentWastePercent(item) {
  if (!item.servedKg) {
    return 0
  }

  return (item.wasteKg / item.servedKg) * 100
}

export function getWasteTone(percent) {
  return obtenerTonoMerma(calcularNivelMerma(percent))
}

export function getWasteLabel(percent) {
  if (percent >= 31) {
    return 'Merma alta'
  }

  if (percent >= 16) {
    return 'Merma media'
  }

  return 'Merma baja'
}

export function getDailySummaries(records) {
  return records.map((record) => ({
    date: record.date,
    label: record.label,
    totalStudents: record.totalStudents,
    totalServed: getTotalServed(record),
    totalWaste: getTotalWaste(record),
    wastePercent: getWastePercent(record),
  }))
}

export function summarizeCompartments(records) {
  const summary = new Map()

  records.forEach((record) => {
    record.compartments.forEach((item) => {
      const current = summary.get(item.id) ?? {
        id: item.id,
        name: item.name,
        servedKg: 0,
        wasteKg: 0,
      }

      current.servedKg += item.servedKg
      current.wasteKg += item.wasteKg
      summary.set(item.id, current)
    })
  })

  return [...summary.values()]
    .map((item) => ({
      ...item,
      wastePercent: item.servedKg ? (item.wasteKg / item.servedKg) * 100 : 0,
    }))
    .sort((a, b) => b.wasteKg - a.wasteKg)
}

export function getTrayWasteTotal(tray) {
  return tray.compartments.reduce((total, item) => total + item.wasteGrams, 0)
}
