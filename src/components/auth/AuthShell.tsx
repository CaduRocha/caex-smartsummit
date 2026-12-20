import { Logo } from '../Icon'
import { Suspense } from 'react'
import { Flash } from '../client'

export function AuthShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="auth">
      <section className="auth-l">
        <div className="row" style={{ position: 'relative', gap: 12 }}>
          <Logo c1="#40C1AC" c2="#FFFFFF" k="#000049" s={36} />
          <span style={{ fontSize: 22, fontWeight: 700, letterSpacing: '-.02em' }}>CAEX</span>
          <span style={{ fontSize: 13, color: '#A5B4D4', borderLeft: '1px solid rgba(255,255,255,.18)', paddingLeft: 12 }}>Smart Summit</span>
        </div>
        <div className="hide-m" style={{ position: 'relative', maxWidth: 520, margin: '48px 0' }}>
          <p style={{ margin: '0 0 14px', fontSize: 13, fontWeight: 600, color: '#40C1AC' }}>Portal de gestão e patrocinadores</p>
          <h1 style={{ fontSize: 44, lineHeight: 1.08, letterSpacing: '-.03em' }}>Toda a operação dos patrocinadores em um só lugar.</h1>
          <p style={{ margin: '18px 0 0', fontSize: 17, lineHeight: 1.6, color: '#C7D2E8' }}>
            Cotas, entregas, materiais e mensagens de cada edição, com acompanhamento claro para a organização e para cada empresa.
          </p>
        </div>
        <div className="row hide-m" style={{ justifyContent: 'space-between', fontSize: 13, color: '#8494B8', position: 'relative' }}>
          <span>Smart Summit · ExpoRio Cidade Nova</span>
          <span>InvestSmart</span>
        </div>
      </section>
      <section className="auth-r">
        <div className="box">{children}</div>
      </section>
      <Suspense>
        <Flash />
      </Suspense>
    </div>
  )
}
