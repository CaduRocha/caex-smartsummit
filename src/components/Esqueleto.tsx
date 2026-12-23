/** Esqueleto genérico de página: aparece na hora enquanto os dados da tela chegam */
export function Esqueleto() {
  return (
    <div role="status" aria-busy="true" aria-label="Carregando" style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div className="sk" style={{ height: 14, width: 220 }} />
        <div className="sk" style={{ height: 30, width: 320 }} />
        <div className="sk" style={{ height: 14, width: 460, maxWidth: '100%' }} />
      </div>
      <div className="card pad" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <div key={i} className="sk" style={{ height: 22, width: `${96 - i * 6}%` }} />
        ))}
      </div>
    </div>
  )
}
