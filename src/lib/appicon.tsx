import { ImageResponse } from 'next/og'

/** Ícone do app (PNG) desenhado com as cores da marca: usado na tela inicial do celular */
export function appIcon(size: number, maskable = false) {
  const pad = maskable ? size * 0.14 : 0
  const inner = size - pad * 2
  return new ImageResponse(
    (
      <div style={{ width: size, height: size, background: '#000049', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <svg width={inner} height={inner} viewBox="0 0 64 64">
          <path d="M43 22.5A15 15 0 1 0 43 41.5" fill="none" stroke="#40C1AC" strokeWidth="7" strokeLinecap="round" />
          <circle cx="48" cy="32" r="3.5" fill="#40C1AC" />
        </svg>
      </div>
    ),
    { width: size, height: size },
  )
}
