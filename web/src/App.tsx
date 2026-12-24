import { BrowserRouter, Route, Routes } from 'react-router'
import { Shell } from './app/Shell'

/** Every path goes to the Shell, which resolves it against the zoom routes. */
export default function App() {
  return (
    // Without React transitions, a step change happens at once, so the browser can animate between the two (journey/morph.ts).
    <BrowserRouter basename={import.meta.env.BASE_URL} useTransitions={false}>
      <Routes>
        <Route path="*" element={<Shell />} />
      </Routes>
    </BrowserRouter>
  )
}
