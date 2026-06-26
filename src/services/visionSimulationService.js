import {
  crearAnalisisDesdeResultado,
  guardarAnalisisBandeja,
  guardarAnalisisCompartimentos,
  guardarRecomendacion,
  obtenerImagenesResultados,
  obtenerMenus,
} from './simulatedDbService'
import {
  generarAccionSugerida,
  obtenerCompartimientoCritico,
} from '../utils/wasteUtils'

export async function obtenerImagenesSimuladas() {
  const imagenesResultados = await obtenerImagenesResultados()

  return imagenesResultados.map((imagen) => ({
    fecha: imagen.fecha,
    hora: imagen.hora,
    id: imagen.imagenId,
    menuId: imagen.menuId,
    nombre: imagen.imagenNombre,
    turno: imagen.turno,
  }))
}

export async function procesarImagenSimulada(imagenId) {
  const [imagenesResultados, menus] = await Promise.all([
    obtenerImagenesResultados(),
    obtenerMenus(),
  ])
  const imagenResultado = imagenesResultados.find(
    (imagen) => imagen.imagenId === imagenId,
  )

  if (!imagenResultado) {
    throw new Error('No se encontró la imagen simulada seleccionada.')
  }

  const menu = menus.find((item) => item.id === imagenResultado.menuId)

  if (!menu) {
    throw new Error('No se encontró el menú asociado a la imagen simulada.')
  }

  const analysis = crearAnalisisDesdeResultado(imagenResultado, menu)

  return {
    ...analysis.analisisBandeja,
    compartimientos: analysis.analisisCompartimentos,
  }
}

export async function registrarAnalisisDesdeImagen(imagenId) {
  const [imagenesResultados, menus] = await Promise.all([
    obtenerImagenesResultados(),
    obtenerMenus(),
  ])
  const imagenResultado = imagenesResultados.find(
    (imagen) => imagen.imagenId === imagenId,
  )

  if (!imagenResultado) {
    throw new Error('No se encontró la imagen simulada seleccionada.')
  }

  const menu = menus.find((item) => item.id === imagenResultado.menuId)

  if (!menu) {
    throw new Error('No se encontró el menú asociado a la imagen simulada.')
  }

  const analysis = crearAnalisisDesdeResultado(imagenResultado, menu)
  await guardarAnalisisBandeja(analysis.analisisBandeja)
  await guardarAnalisisCompartimentos(analysis.analisisCompartimentos)

  const criticalCompartment = obtenerCompartimientoCritico(
    analysis.analisisCompartimentos,
  )

  if (criticalCompartment?.nivel === 'Alta') {
    await guardarRecomendacion({
      accionTomada: '',
      alimento: criticalCompartment.alimento,
      compartimiento: criticalCompartment.compartimiento,
      estado: 'Pendiente',
      evidencia: `Merma de ${criticalCompartment.merma}% detectada en ${analysis.analisisBandeja.label}.`,
      fecha: analysis.analisisBandeja.fecha,
      id: `rec_${analysis.analisisBandeja.id}`,
      interpretacion:
        'El porcentaje indica posible sobreporción o baja aceptación del alimento.',
      prioridad: 'Alta',
      problema: `${criticalCompartment.compartimiento} presenta merma alta.`,
      recomendacion: generarAccionSugerida(
        criticalCompartment.nivel,
        criticalCompartment.compartimiento,
      ),
      turno: analysis.analisisBandeja.turno,
    })
  }

  return {
    ...analysis.analisisBandeja,
    compartimientos: analysis.analisisCompartimentos,
  }
}
