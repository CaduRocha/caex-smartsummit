'use client'
import { useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import * as tus from 'tus-js-client'
import { sbBrowser } from '@/lib/supabase/client'
import { Icon } from './Icon'
import { registerDocumento } from '@/app/gestao/actions'

const MAX = Math.min(50, Number(process.env.NEXT_PUBLIC_MAX_UPLOAD_MB || 50))

/** Formulário "Adicionar documento": nome, destino (todos ou uma cota) e arquivo, enviado em partes */
export function DocumentoForm({ eventId, quotas }: { eventId: string; quotas: { id: string; nome: string }[] }) {
  const router = useRouter()
  const up = useRef<tus.Upload | null>(null)
  const [nome, setNome] = useState('')
  const [quota, setQuota] = useState('')
  const [file, setFile] = useState<File | null>(null)
  const [avisar, setAvisar] = useState(false)
  const [pct, setPct] = useState<number | null>(null)
  const [erro, setErro] = useState('')

  async function enviar(e: React.FormEvent) {
    e.preventDefault()
    setErro('')
    if (!nome.trim()) return setErro('Informe o nome do documento.')
    if (!file) return setErro('Escolha o arquivo.')
    if (file.size > MAX * 1048576) return setErro(`Arquivo acima de ${MAX} MB.`)
    const { data } = await sbBrowser().auth.getSession()
    const token = data.session?.access_token
    if (!token) return setErro('Sessão expirada. Entre de novo.')
    const safe = file.name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-zA-Z0-9._-]+/g, '-').slice(-120)
    const path = `${eventId}/${Date.now()}-${safe}`
    setPct(0)
    const u = new tus.Upload(file, {
      endpoint: `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/upload/resumable`,
      retryDelays: [0, 3000, 5000, 10000, 20000],
      headers: { authorization: `Bearer ${token}`, apikey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, 'x-upsert': 'false' },
      uploadDataDuringCreation: true,
      removeFingerprintOnSuccess: true,
      chunkSize: 6 * 1024 * 1024,
      metadata: { bucketName: 'documentos', objectName: path, contentType: file.type || 'application/octet-stream', cacheControl: '3600' },
      onError: (err) => { setPct(null); setErro('O envio falhou: ' + (err.message.includes('row-level security') ? 'sem permissão para enviar documentos.' : err.message.split('\n')[0])) },
      onProgress: (sent, total) => setPct(total ? Math.floor((100 * sent) / total) : 0),
      onSuccess: async () => {
        const r = await registerDocumento(eventId, nome.trim(), quota || null, path, file.name, file.size, avisar)
        setPct(null)
        if (r?.error) return setErro(r.error)
        setNome(''); setFile(null); setQuota(''); setAvisar(false)
        router.refresh()
      },
    })
    up.current = u
    u.start()
  }

  const busy = pct !== null
  return (
    <form onSubmit={enviar} className="card pad" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <h2 style={{ fontSize: 17 }}>Adicionar documento</h2>
      <div className="grid2">
        <div className="f"><label htmlFor="dn">Nome do documento</label><input id="dn" className="in-t" value={nome} onChange={(e) => setNome(e.target.value)} placeholder="Ex.: Manual de montagem" disabled={busy} /></div>
        <div className="f">
          <label htmlFor="dq">Disponível para</label>
          <select id="dq" className="in-t" value={quota} onChange={(e) => setQuota(e.target.value)} disabled={busy}>
            <option value="">Todos os patrocinadores</option>
            {quotas.map((q) => <option key={q.id} value={q.id}>Somente cota {q.nome}</option>)}
          </select>
        </div>
      </div>
      <div className="f">
        <label htmlFor="df">Arquivo</label>
        <input id="df" type="file" className="in-t" onChange={(e) => setFile(e.target.files?.[0] ?? null)} disabled={busy} />
        <small>Até {MAX} MB. Qualquer formato.</small>
      </div>
      <label className="chk"><input type="checkbox" checked={avisar} onChange={(e) => setAvisar(e.target.checked)} disabled={busy} />Avisar os patrocinadores por e-mail</label>
      {erro && <p className="sm" role="alert" style={{ margin: 0, color: 'var(--er)' }}>{erro}</p>}
      <div className="row">
        <button type="submit" className="btn pri" disabled={busy}><Icon n="upload" s={16} />{busy ? `Enviando… ${pct}%` : 'Enviar documento'}</button>
        {busy && <button type="button" className="btn ghost" onClick={() => { up.current?.abort(true); setPct(null) }}>Cancelar</button>}
      </div>
    </form>
  )
}
