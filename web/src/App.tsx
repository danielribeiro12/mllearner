import { BrowserRouter, Link, Route, Routes } from 'react-router'
import { DemoPage } from './app/DemoPage'

export default function App() {
  return (
    <BrowserRouter basename={import.meta.env.BASE_URL}>
      <Routes>
        <Route path="/" element={<DemoPage />} />
        <Route
          path="*"
          element={
            <p className="page">
              Nothing here yet. <Link to="/">Back to the demo</Link>
            </p>
          }
        />
      </Routes>
    </BrowserRouter>
  )
}
