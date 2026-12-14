import { BrowserRouter, Route, Routes } from 'react-router'
import { Shell } from './app/Shell'

/** Every path goes to the Shell, which resolves it against the zoom routes. */
export default function App() {
  return (
    <BrowserRouter basename={import.meta.env.BASE_URL}>
      <Routes>
        <Route path="*" element={<Shell />} />
      </Routes>
    </BrowserRouter>
  )
}
