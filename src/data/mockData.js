export const compartimientosOficiales = [
  'Entrada / Sopa',
  'Segundo',
  'Agua',
  'Fruta',
  'Postre',
]

export const menuFormularioInicial = {
  fecha: '2026-06-26',
  turno: 'Almuerzo',
  nombreMenu: '',
  compartimientos: compartimientosOficiales.map((nombre, index) => ({
    alimento: '',
    nombre,
    numero: index + 1,
  })),
}

export const turnosMock = ['Todos', 'Desayuno', 'Almuerzo']
export const nivelesMermaMock = ['Todos', 'Baja', 'Media', 'Alta']
export const estadosRecomendacionMock = [
  'Todas',
  'Pendiente',
  'Revisada',
  'En seguimiento',
]
