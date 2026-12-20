import { AuthShell } from '@/components/auth/AuthShell'
import { Icon } from '@/components/Icon'

export default function SemAcesso() {
  return (
    <AuthShell>
      <div style={{ width: 52, height: 52, borderRadius: 14, background: 'var(--wab)', color: 'var(--wa)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <Icon n="lock" s={24} />
      </div>
      <h2 style={{ fontSize: 26, marginTop: 18 }}>Seu acesso não está liberado</h2>
      <p className="mut">Fale com a organização do Smart Summit: patrocinio@smartsummit.com.br</p>
      <a className="btn" href="/sair" style={{ marginTop: 12 }}><Icon n="out" s={16} />Sair</a>
    </AuthShell>
  )
}
