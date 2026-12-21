'use client'
import { useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import * as tus from 'tus-js-client'
import { sbBrowser } from '@/lib/supabase/client'
import { Icon } from './Icon'
import { registerVersion } from '@/app/portal/actions'
import { registerVersionGestao } from '@/app/gestao/actions'

const MAX = Number(process.env.NEXT_PUBLIC_MAX_UPLOAD_MB || 50)
const fmt = (b: number) => (b >= 1048576 ? `${(b / 1048576).toFixed(1).replace('.', ',')} MB` : `${Math.max(1, Math.round(b / 1024))} KB`)

/** Envio em partes (protocolo TUS do Supabase Storage): retoma se a conexão cair */
export function Uploader({ pid, item, accept, hint, label, gestao, compact }: { pid: string; item: string; accept: string[]; hint: string; label: string; gestao?: boolean; compact?: boolean }) {
  const router = useRouter()
  const inp = useRef<HTMLInputElement>(null)
  const up = useRef<tus.Upload | null>(null)
  const [st, setSt] = useState<{ name: string; sent: number; total: number } | null>(null)
  const [erro, setErro] = useState('')
  const max = item.startsWith('art:') ? MAX : Math.min(MAX, 50)

  async function start(file: File) {
    setErro('')
    const ext = (file.name.split('.').pop() || '').toLowerCase()
    if (!accept.includes(ext)) return setErro(`Formato .${ext} não aceito. Use: ${accept.map((a) => a.toUpperCase()).join(', ')}.`)
    if (file.size > max * 1048576) return setErro(`Arquivo acima de ${max} MB.`)
    const { data } = await sbBrowser().auth.getSession()
    const token = data.session?.access_token
    if (!token) return setErro('Sessão expirada. Entre de novo.')
    const safe = file.name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-zA-Z0-9._-]+/g, '-').slice(-120)
    const path = `${pid}/${item.replace(':', '-')}/${Date.now()}-${safe}`
    setSt({ name: file.name, sent: 0, total: file.size })
    const u = new tus.Upload(file, {
      endpoint: `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/upload/resumable`,
      retryDelays: [0, 3000, 5000, 10000, 20000],
      headers: { authorization: `Bearer ${token}`, apikey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, 'x-upsert': 'false' },
      uploadDataDuringCreation: true,
      removeFingerprintOnSuccess: true,
      chunkSize: 6 * 1024 * 1024,
      metadata: { bucketName: 'entregas', objectName: path, contentType: file.type || 'application/octet-stream', cacheControl: '3600' },
      onError: (e) => {
        setSt(null)
        setErro('O envio falhou: ' + (e.message.includes('row-level security') ? 'sem permissão para enviar nesta participação.' : e.message.split('\n')[0]))
      },
      onProgress: (sent, total) => setSt({ name: file.name, sent, total }),
      onSuccess: async () => {
        const r = gestao ? await registerVersionGestao(pid, item, path, file.name, file.size) : await registerVersion(item, path, file.name, file.size)
        setSt(null)
        if (r?.error) setErro(r.error)
        else router.refresh()
      },
    })
    up.current = u
    const prev = await u.findPreviousUploads()
    if (prev.length) u.resumeFromPreviousUpload(prev[0])
    u.start()
  }

  if (compact) {
    const pct = st && st.total ? Math.floor((100 * st.sent) / st.total) : 0
    return (
      <div>
        <label className="btn sm" style={{ cursor: st ? 'default' : 'pointer' }} title={`${hint} · até ${max} MB`}>
          <Icon n="upload" s={14} />{st ? `Enviando… ${pct}%` : label}
          <input ref={inp} type="file" className="vh" disabled={!!st} accept={accept.map((a) => '.' + a).join(',')} onChange={(e) => { const f = e.target.files?.[0]; if (f) start(f); e.target.value = '' }} />
        </label>
        {erro && <p className="sm" role="alert" style={{ margin: '4px 0 0', color: 'var(--er)' }}>{erro}</p>}
      </div>
    )
  }
  if (st) {
    const pct = st.total ? Math.floor((100 * st.sent) / st.total) : 0
    return (
      <div className="upz" style={{ cursor: 'default' }}>
        <div className="row" style={{ justifyContent: 'space-between', width: '100%', flexWrap: 'nowrap' }}>
          <b style={{ fontWeight: 500, overflowWrap: 'anywhere', textAlign: 'left' }}>{st.name}</b>
          <button type="button" className="btn sm ghost" onClick={() => { up.current?.abort(true); setSt(null) }}>Cancelar</button>
        </div>
        <div className="bar" style={{ width: '100%', height: 8, flex: 'none' }}><i style={{ width: `${pct}%`, height: 8 }} /></div>
        <div className="sm soft" aria-live="polite">Enviando em partes de 6 MB · {pct}% · {fmt(st.sent)} de {fmt(st.total)}</div>
      </div>
    )
  }
  return (
    <>
      <label
        className="upz"
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => { e.preventDefault(); const f = e.dataTransfer.files[0]; if (f) start(f) }}
      >
        <span style={{ color: 'var(--acci)' }}><Icon n="upload" s={24} /></span>
        <span><b style={{ fontWeight: 600, color: 'var(--acci)' }}>{label}</b> ou arraste o arquivo até aqui</span>
        <span className="sm soft">{hint} · até {max} MB</span>
        <input ref={inp} type="file" className="vh" accept={accept.map((a) => '.' + a).join(',')} onChange={(e) => { const f = e.target.files?.[0]; if (f) start(f); e.target.value = '' }} />
      </label>
      {erro && <p className="sm" role="alert" style={{ margin: 0, color: 'var(--er)' }}>{erro}</p>}
    </>
  )
}
