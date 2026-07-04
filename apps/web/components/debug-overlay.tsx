'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { usePathname } from 'next/navigation'

const PAGE_PREFIXES: Record<string, string> = {
  '/': 'HOME',
  '/login': 'LGN',
  '/register': 'REG',
  '/forgot-password': 'FPW',
  '/reset-password': 'RPW',
  '/dashboard': 'DSH',
  '/dashboard/balance': 'BAL',
  '/dashboard/transfers': 'TRF',
  '/dashboard/beneficiaries': 'BEN',
  '/dashboard/kyc': 'KYC',
  '/dashboard/settings': 'SET',
  '/dashboard/team': 'TEM',
}

type MarkerInfo = { id: string; top: number; left: number }

const TOGGLE_ID = 'fs-debug-toggle'

export function DebugOverlay() {
  const [active, setActive] = useState(false)
  const [markers, setMarkers] = useState<MarkerInfo[]>([])
  const pathname = usePathname()
  const rafRef = useRef<number>(0)

  const scan = useCallback(() => {
    const prefix = PAGE_PREFIXES[pathname] ?? 'PG'
    const counters = { B: 0, I: 0, A: 0, S: 0 }
    const results: MarkerInfo[] = []

    document.querySelectorAll<HTMLElement>('button, input, textarea, select, a[href]').forEach(el => {
      if (el.id === TOGGLE_ID) return

      const tag = el.tagName.toLowerCase()
      let type: keyof typeof counters = 'B'
      if (tag === 'input' || tag === 'textarea') type = 'I'
      else if (tag === 'a') type = 'A'
      else if (tag === 'select') type = 'S'
      counters[type]++

      const rect = el.getBoundingClientRect()
      if (rect.width === 0 || rect.height === 0) return

      results.push({
        id: `${prefix}-${type}${counters[type]}`,
        top: rect.top,
        left: rect.left,
      })
    })

    setMarkers(results)
  }, [pathname])

  const scheduleScan = useCallback(() => {
    cancelAnimationFrame(rafRef.current)
    rafRef.current = requestAnimationFrame(scan)
  }, [scan])

  useEffect(() => {
    if (!active) {
      setMarkers([])
      return
    }
    scan()
    const interval = setInterval(scan, 800)
    window.addEventListener('scroll', scheduleScan, { passive: true })
    window.addEventListener('resize', scheduleScan, { passive: true })
    return () => {
      clearInterval(interval)
      cancelAnimationFrame(rafRef.current)
      window.removeEventListener('scroll', scheduleScan)
      window.removeEventListener('resize', scheduleScan)
    }
  }, [active, scan, scheduleScan])

  useEffect(() => {
    if (active) scan()
  }, [pathname, active, scan])

  return (
    <>
      <button
        id={TOGGLE_ID}
        onClick={() => setActive(v => !v)}
        style={{
          position: 'fixed',
          bottom: 12,
          right: 12,
          zIndex: 10000,
          background: active ? '#ef4444' : '#111827',
          color: '#fff',
          border: 'none',
          borderRadius: 6,
          padding: '5px 12px',
          fontSize: 11,
          fontFamily: 'monospace',
          cursor: 'pointer',
          letterSpacing: '0.05em',
        }}
      >
        {active ? '✕ markers' : '⊞ markers'}
      </button>

      {active && markers.map(({ id, top, left }) => (
        <div
          key={id}
          style={{
            position: 'fixed',
            top: Math.max(0, top - 18),
            left,
            zIndex: 9999,
            background: '#fbbf24',
            color: '#000',
            fontSize: 9,
            fontFamily: 'monospace',
            fontWeight: 700,
            padding: '1px 5px',
            borderRadius: 3,
            pointerEvents: 'none',
            lineHeight: 1.4,
            whiteSpace: 'nowrap',
          }}
        >
          {id}
        </div>
      ))}
    </>
  )
}
