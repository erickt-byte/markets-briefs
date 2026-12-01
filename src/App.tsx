import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { BriefDetail } from './pages/BriefDetail'
import { BriefList } from './pages/BriefList'

export default function App() {
  return (
    <BrowserRouter basename="/markets-briefs">
      <div className="app-shell">
        <Routes>
          <Route path="/" element={<BriefList />} />
          <Route path="/brief/:date" element={<BriefDetail />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </div>
    </BrowserRouter>
  )
}
