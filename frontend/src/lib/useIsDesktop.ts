import { useEffect, useState } from 'react'

const QUERY = '(min-width: 1024px)'

// Sectie 8/9: mobiel vs. laptop/web is bewust een JS-conditionele render, geen CSS
// hidden/lg:-klasse — anders staan BEIDE versies van een scherm tegelijk in de DOM (alleen
// visueel verborgen), en matcht elke `getByText()` die toevallig in allebei voorkomt
// (trainingstitels, naam, tags, …) 2 keer, wat bestaande en toekomstige Playwright-tests
// breekt zodra een scherm een desktop-variant krijgt.
export function useIsDesktop(): boolean {
  const [isDesktop, setIsDesktop] = useState(() => window.matchMedia(QUERY).matches)

  useEffect(() => {
    const mql = window.matchMedia(QUERY)
    const onChange = (e: MediaQueryListEvent) => setIsDesktop(e.matches)
    mql.addEventListener('change', onChange)
    return () => mql.removeEventListener('change', onChange)
  }, [])

  return isDesktop
}
