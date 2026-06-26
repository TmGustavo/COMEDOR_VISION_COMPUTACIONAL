import {
  calcularNivelMerma,
  generarAccionSugerida,
} from '../utils/wasteUtils'

const SIMDB_PATHS = {
  imagenesResultados: '/simdb/imagenes_resultados.txt',
  menus: '/simdb/menus.txt',
  recomendaciones: '/simdb/recomendaciones.txt',
}

const STORAGE_KEYS = {
  analisisBandejas: 'simdb:analisisBandejas',
  analisisCompartimentos: 'simdb:analisisCompartimentos',
  imagenesResultados: 'simdb:imagenesResultados',
  menus: 'simdb:menus',
  recomendaciones: 'simdb:recomendaciones',
}

function canUseStorage() {
  return typeof window !== 'undefined' && Boolean(window.localStorage)
}

function readStorage(key, fallback = []) {
  if (!canUseStorage()) {
    return fallback
  }

  const rawValue = window.localStorage.getItem(key)

  if (!rawValue) {
    return fallback
  }

  try {
    return JSON.parse(rawValue)
  } catch {
    return fallback
  }
}

function writeStorage(key, value) {
  if (canUseStorage()) {
    window.localStorage.setItem(key, JSON.stringify(value))
  }

  return value
}

function hasStorageKey(key) {
  return canUseStorage() && window.localStorage.getItem(key) !== null
}

async function fetchJson(path) {
  const response = await fetch(path, { cache: 'no-store' })

  if (!response.ok) {
    throw new Error(`No se pudo leer ${path}`)
  }

  return response.json()
}

async function ensureStorageData(key, loader) {
  if (hasStorageKey(key)) {
    return readStorage(key)
  }

  const data = await loader()
  return writeStorage(key, data)
}

function getTrayLabel(imagenId) {
  return `Bandeja #${imagenId.replace('bandeja_', '')}`
}

function getInterpretacion(nivel, compartimiento) {
  if (nivel === 'Alta') {
    return `Merma alta detectada en ${compartimiento}.`
  }

  if (nivel === 'Media') {
    return `Merma moderada detectada en ${compartimiento}.`
  }

  if (nivel === 'Baja') {
    return `Buena aceptación en ${compartimiento}.`
  }

  return 'No hay información suficiente.'
}

function getObservation(nivel) {
  if (nivel === 'Alta') {
    return 'Merma alta detectada en la bandeja simulada.'
  }

  if (nivel === 'Media') {
    return 'Merma moderada detectada en la bandeja simulada.'
  }

  if (nivel === 'Baja') {
    return 'Buena aceptación general en la bandeja simulada.'
  }

  return 'Análisis simulado sin clasificación.'
}

export function crearAnalisisDesdeResultado(imagenResultado, menu) {
  const nivelMerma = calcularNivelMerma(imagenResultado.mermaTotal)
  const analisisId = `analisis_${imagenResultado.imagenId}`
  const compartimientos = imagenResultado.resultado.map((item) => {
    const menuCompartment = menu?.compartimientos.find(
      (compartment) =>
        compartment.numero === item.numero ||
        compartment.nombre === item.compartimiento,
    )
    const nivel = calcularNivelMerma(item.porcentajeMerma)

    return {
      accion: generarAccionSugerida(nivel, item.compartimiento),
      alimento: menuCompartment?.alimento ?? 'Sin registrar',
      analisisId,
      compartimiento: item.compartimiento,
      fecha: imagenResultado.fecha,
      hora: imagenResultado.hora,
      id: `${analisisId}_${item.numero}`,
      imagenId: imagenResultado.imagenId,
      interpretacion: getInterpretacion(nivel, item.compartimiento),
      menuId: imagenResultado.menuId,
      merma: item.porcentajeMerma,
      nivel,
      numero: item.numero,
      porcentajeMerma: item.porcentajeMerma,
      precision: imagenResultado.precision,
      turno: imagenResultado.turno,
    }
  })

  return {
    analisisBandeja: {
      estado: nivelMerma,
      fecha: imagenResultado.fecha,
      hora: imagenResultado.hora,
      id: analisisId,
      imagenId: imagenResultado.imagenId,
      imagenNombre: imagenResultado.imagenNombre,
      label: getTrayLabel(imagenResultado.imagenId),
      menu: menu?.nombreMenu ?? 'Menú no registrado',
      menuId: imagenResultado.menuId,
      mermaTotal: imagenResultado.mermaTotal,
      nivelMerma,
      observacion: getObservation(nivelMerma),
      precision: imagenResultado.precision,
      turno: imagenResultado.turno,
    },
    analisisCompartimentos: compartimientos,
  }
}

function getInitialAnalyses(imagenesResultados, menus) {
  const firstImage = imagenesResultados[0]
  const menu = menus.find((item) => item.id === firstImage?.menuId)

  if (!firstImage || !menu) {
    return {
      analisisBandejas: [],
      analisisCompartimentos: [],
    }
  }

  const initialAnalysis = crearAnalisisDesdeResultado(firstImage, menu)

  return {
    analisisBandejas: [initialAnalysis.analisisBandeja],
    analisisCompartimentos: initialAnalysis.analisisCompartimentos,
  }
}

export async function inicializarBaseSimulada() {
  const menus = await ensureStorageData(STORAGE_KEYS.menus, () =>
    fetchJson(SIMDB_PATHS.menus),
  )
  const imagenesResultados = await ensureStorageData(
    STORAGE_KEYS.imagenesResultados,
    () => fetchJson(SIMDB_PATHS.imagenesResultados),
  )
  const recomendaciones = await ensureStorageData(STORAGE_KEYS.recomendaciones, () =>
    fetchJson(SIMDB_PATHS.recomendaciones),
  )
  const initialAnalyses = getInitialAnalyses(imagenesResultados, menus)
  const analisisBandejas = await ensureStorageData(
    STORAGE_KEYS.analisisBandejas,
    () => Promise.resolve(initialAnalyses.analisisBandejas),
  )
  const analisisCompartimentos = await ensureStorageData(
    STORAGE_KEYS.analisisCompartimentos,
    () => Promise.resolve(initialAnalyses.analisisCompartimentos),
  )

  return {
    analisisBandejas,
    analisisCompartimentos,
    imagenesResultados,
    menus,
    recomendaciones,
  }
}

export async function resetearBaseSimulada() {
  if (canUseStorage()) {
    Object.values(STORAGE_KEYS).forEach((key) => {
      window.localStorage.removeItem(key)
    })
  }

  const menus = await fetchJson(SIMDB_PATHS.menus)
  const imagenesResultados = await fetchJson(SIMDB_PATHS.imagenesResultados)
  const recomendaciones = await fetchJson(SIMDB_PATHS.recomendaciones)
  const initialAnalyses = getInitialAnalyses(imagenesResultados, menus)

  writeStorage(STORAGE_KEYS.menus, menus)
  writeStorage(STORAGE_KEYS.imagenesResultados, imagenesResultados)
  writeStorage(STORAGE_KEYS.recomendaciones, recomendaciones)
  writeStorage(STORAGE_KEYS.analisisBandejas, initialAnalyses.analisisBandejas)
  writeStorage(
    STORAGE_KEYS.analisisCompartimentos,
    initialAnalyses.analisisCompartimentos,
  )

  return {
    analisisBandejas: initialAnalyses.analisisBandejas,
    analisisCompartimentos: initialAnalyses.analisisCompartimentos,
    imagenesResultados,
    menus,
    recomendaciones,
  }
}

export async function obtenerMenus() {
  await inicializarBaseSimulada()
  return readStorage(STORAGE_KEYS.menus)
}

export async function guardarMenu(menu) {
  const menus = await obtenerMenus()
  const menuId = menu.id ?? `menu_${Date.now()}`
  const nextMenu = { ...menu, id: menuId }
  const nextMenus = menus.some((item) => item.id === menuId)
    ? menus.map((item) => (item.id === menuId ? nextMenu : item))
    : [...menus, nextMenu]

  return writeStorage(STORAGE_KEYS.menus, nextMenus)
}

export async function obtenerImagenesResultados() {
  await inicializarBaseSimulada()
  return readStorage(STORAGE_KEYS.imagenesResultados)
}

export async function obtenerAnalisisBandejas() {
  await inicializarBaseSimulada()
  return readStorage(STORAGE_KEYS.analisisBandejas)
}

export async function guardarAnalisisBandeja(analisis) {
  const analisisBandejas = await obtenerAnalisisBandejas()
  const nextAnalisis = analisisBandejas.some((item) => item.id === analisis.id)
    ? analisisBandejas.map((item) => (item.id === analisis.id ? analisis : item))
    : [...analisisBandejas, analisis]

  return writeStorage(STORAGE_KEYS.analisisBandejas, nextAnalisis)
}

export async function obtenerAnalisisCompartimentos() {
  await inicializarBaseSimulada()
  return readStorage(STORAGE_KEYS.analisisCompartimentos)
}

export async function guardarAnalisisCompartimentos(detalles) {
  const currentDetails = await obtenerAnalisisCompartimentos()
  const detailList = Array.isArray(detalles) ? detalles : [detalles]
  const detailIds = new Set(detailList.map((item) => item.id))
  const analysisIds = new Set(detailList.map((item) => item.analisisId))
  const nextDetails = [
    ...currentDetails.filter(
      (item) => !detailIds.has(item.id) && !analysisIds.has(item.analisisId),
    ),
    ...detailList,
  ]

  return writeStorage(STORAGE_KEYS.analisisCompartimentos, nextDetails)
}

export async function obtenerRecomendaciones() {
  await inicializarBaseSimulada()
  return readStorage(STORAGE_KEYS.recomendaciones)
}

export async function guardarRecomendacion(recomendacion) {
  const recomendaciones = await obtenerRecomendaciones()
  const recomendacionId = recomendacion.id ?? `rec_${Date.now()}`
  const nextRecomendacion = { ...recomendacion, id: recomendacionId }
  const nextRecomendaciones = recomendaciones.some(
    (item) => item.id === recomendacionId,
  )
    ? recomendaciones.map((item) =>
        item.id === recomendacionId ? nextRecomendacion : item,
      )
    : [...recomendaciones, nextRecomendacion]

  return writeStorage(STORAGE_KEYS.recomendaciones, nextRecomendaciones)
}
