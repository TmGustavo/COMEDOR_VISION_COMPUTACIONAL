import { useEffect, useState } from 'react'
import {
  CalendarDays,
  CheckCircle2,
  Clock3,
  CopyPlus,
  Eraser,
  FileText,
  RotateCcw,
  Save,
} from 'lucide-react'
import SectionCard from '../components/SectionCard'
import { menuFormularioInicial } from '../data/mockData'
import {
  guardarMenu,
  obtenerMenus,
} from '../services/simulatedDbService'

const compartmentHelp = {
  Agua: 'Bebida o refresco entregado junto con la bandeja.',
  'Entrada / Sopa': 'Registra la entrada líquida o sopa servida en la bandeja.',
  Fruta: 'Fruta asignada para el servicio del día.',
  Postre: 'Postre servido en el compartimiento final.',
  Segundo: 'Plato principal del turno, normalmente el de mayor peso.',
}

function getCompartmentId(name) {
  return name
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
}

function buildMenuCompartments(menu) {
  return menu.compartimientos.map((compartment) => ({
    ...compartment,
    food: compartment.alimento,
    help: compartmentHelp[compartment.nombre] ?? 'Alimento servido en este compartimiento.',
    icon: compartment.numero,
    id: getCompartmentId(compartment.nombre),
    name: compartment.nombre,
    number: compartment.numero,
  }))
}

function MenuDelDia() {
  const [menus, setMenus] = useState([])
  const [menuDate, setMenuDate] = useState(menuFormularioInicial.fecha)
  const [shift, setShift] = useState(menuFormularioInicial.turno)
  const [menuName, setMenuName] = useState(menuFormularioInicial.nombreMenu)
  const [compartments, setCompartments] = useState(() =>
    buildMenuCompartments(menuFormularioInicial),
  )
  const [registeredCompartments, setRegisteredCompartments] = useState(() =>
    buildMenuCompartments(menuFormularioInicial),
  )
  const [successMessage, setSuccessMessage] = useState('')

  useEffect(() => {
    let isMounted = true

    obtenerMenus().then((storedMenus) => {
      const firstMenu = storedMenus[0]

      if (isMounted && firstMenu) {
        setMenus(storedMenus)
        setMenuDate(firstMenu.fecha)
        setShift(firstMenu.turno)
        setMenuName(firstMenu.nombreMenu)
        setCompartments(buildMenuCompartments(firstMenu))
        setRegisteredCompartments(buildMenuCompartments(firstMenu))
      }
    })

    return () => {
      isMounted = false
    }
  }, [])

  function updateFood(compartmentId, food) {
    setCompartments((currentCompartments) =>
      currentCompartments.map((compartment) =>
        compartment.id === compartmentId ? { ...compartment, food } : compartment,
      ),
    )
  }

  async function handleSaveMenu(event) {
    event.preventDefault()
    setRegisteredCompartments(compartments)
    await guardarMenu({
      compartimientos: compartments.map((compartment) => ({
        alimento: compartment.food,
        nombre: compartment.name,
        numero: compartment.number,
      })),
      fecha: menuDate,
      id: `menu_${menuDate}_${shift.toLowerCase()}`,
      nombreMenu: menuName || 'Menú sin nombre',
      turno: shift,
    })
    setSuccessMessage('Menú registrado correctamente con datos simulados.')
  }

  function handleUsePreviousMenu() {
    const previousMenu = menus[1] ?? menus[0] ?? menuFormularioInicial

    setMenuDate(previousMenu.fecha)
    setShift(previousMenu.turno)
    setMenuName(previousMenu.nombreMenu)
    setCompartments(buildMenuCompartments(previousMenu))
    setSuccessMessage('')
  }

  function handleSaveTemplate() {
    setSuccessMessage('Plantilla guardada temporalmente con datos simulados.')
  }

  function handleClearForm() {
    setMenuName('')
    setCompartments((currentCompartments) =>
      currentCompartments.map((compartment) => ({ ...compartment, food: '' })),
    )
    setSuccessMessage('')
  }

  return (
    <div className="page-stack menu-page">
      <section className="menu-intro">
        <div>
          <span className="menu-eyebrow">Registro diario</span>
          <h2>Menú del día</h2>
          <p>Registra los alimentos servidos en cada compartimiento de la bandeja.</p>
        </div>
        <div className="menu-intro-meta">
          <span>{menuDate}</span>
          <strong>{shift}</strong>
        </div>
      </section>

      <form className="menu-form" onSubmit={handleSaveMenu}>
        <SectionCard
          subtitle="Define la fecha, turno y nombre opcional del menú antes de registrar los alimentos."
          title="Datos generales"
        >
          <div className="menu-form-grid">
            <label className="menu-field">
              <span>Fecha del menú</span>
              <div className="menu-input-control">
                <CalendarDays size={18} />
                <input
                  onChange={(event) => setMenuDate(event.target.value)}
                  type="date"
                  value={menuDate}
                />
              </div>
            </label>

            <label className="menu-field">
              <span>Turno</span>
              <div className="menu-input-control">
                <Clock3 size={18} />
                <select
                  onChange={(event) => setShift(event.target.value)}
                  value={shift}
                >
                  <option>Desayuno</option>
                  <option>Almuerzo</option>
                </select>
              </div>
            </label>

            <label className="menu-field menu-field-wide">
              <span>Nombre general del menú, opcional</span>
              <div className="menu-input-control">
                <FileText size={18} />
                <input
                  onChange={(event) => setMenuName(event.target.value)}
                  placeholder="Ej. Menú económico de viernes"
                  type="text"
                  value={menuName}
                />
              </div>
            </label>
          </div>
        </SectionCard>

        <SectionCard
          subtitle="Completa los alimentos servidos en los 5 compartimientos oficiales."
          title="Compartimientos de la bandeja"
        >
          <div className="menu-compartment-grid">
            {compartments.map((compartment) => (
              <article className="menu-compartment-editor" key={compartment.id}>
                <div className="menu-compartment-heading">
                  <span className="menu-compartment-icon" aria-hidden="true">
                    {compartment.icon}
                  </span>
                  <div>
                    <span>Compartimiento {compartment.number}</span>
                    <strong>{compartment.name}</strong>
                  </div>
                </div>

                <label className="menu-field">
                  <span>Alimento servido</span>
                  <input
                    className="menu-food-input"
                    onChange={(event) =>
                      updateFood(compartment.id, event.target.value)
                    }
                    placeholder="Escribe el alimento servido"
                    type="text"
                    value={compartment.food}
                  />
                </label>

                <p>{compartment.help}</p>
              </article>
            ))}
          </div>

          {successMessage ? (
            <div className="menu-success-message" role="status">
              <CheckCircle2 size={18} />
              <span>{successMessage}</span>
            </div>
          ) : null}

          <div className="menu-actions">
            <button className="menu-button menu-button-primary" type="submit">
              <Save size={18} />
              Guardar menú
            </button>
            <button
              className="menu-button menu-button-secondary"
              onClick={handleUsePreviousMenu}
              type="button"
            >
              <RotateCcw size={18} />
              Usar menú anterior
            </button>
            <button
              className="menu-button menu-button-secondary"
              onClick={handleSaveTemplate}
              type="button"
            >
              <CopyPlus size={18} />
              Guardar como plantilla
            </button>
            <button
              className="menu-button menu-button-ghost"
              onClick={handleClearForm}
              type="button"
            >
              <Eraser size={18} />
              Limpiar formulario
            </button>
          </div>
        </SectionCard>
      </form>

      <SectionCard
        subtitle={
          menuName ? `Nombre: ${menuName}` : 'Vista previa actualizada al guardar el menú'
        }
        title="Resumen del menú registrado"
      >
        <div className="table-wrap">
          <table className="data-table menu-summary-table">
            <thead>
              <tr>
                <th>N°</th>
                <th>Compartimiento</th>
                <th>Alimento registrado</th>
              </tr>
            </thead>
            <tbody>
              {registeredCompartments.map((compartment) => (
                <tr key={compartment.id}>
                  <td>{compartment.number}</td>
                  <td>{compartment.name}</td>
                  <td>
                    <strong>{compartment.food || 'Sin registrar'}</strong>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </SectionCard>
    </div>
  )
}

export default MenuDelDia
