import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import Layout from './components/Layout'
import AnalisisPorFecha from './pages/AnalisisPorFecha'
import Dashboard from './pages/Dashboard'
import DetalleBandeja from './pages/DetalleBandeja'
import MenuDelDia from './pages/MenuDelDia'
import Ranking from './pages/Ranking'
import Recomendaciones from './pages/Recomendaciones'
import Reportes from './pages/Reportes'
import './App.css'

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<Navigate to="/dashboard" replace />} />
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/menu-del-dia" element={<MenuDelDia />} />
          <Route path="/reportes" element={<Reportes />} />
          <Route path="/ranking" element={<Ranking />} />
          <Route path="/analisis-fecha" element={<AnalisisPorFecha />} />
          <Route path="/detalle-bandeja" element={<DetalleBandeja />} />
          <Route path="/recomendaciones" element={<Recomendaciones />} />
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}

export default App
