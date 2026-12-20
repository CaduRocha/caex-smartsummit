'use client'
import { useEffect, useState } from 'react'

/** Se o link do e-mail caiu aqui com a sessão no endereço (#access_token=…), manda para a tela de definir senha. */
export function HashRedirect() {
  const [erro, setErro] = useState('')
  useEffect(() => {
    const raw = window.location.hash
    if (!raw) return
    const h = new URLSearchParams(raw.slice(1))
    if (h.get('access_token') && h.get('refresh_token')) {
      window.location.replace('/definir-senha' + raw)
    } else if (h.get('error')) {
      setErro(
        h.get('error_code') === 'otp_expired'
          ? 'Este link expirou ou já foi usado. Peça um novo convite à organização, ou use "Esqueci minha senha".'
          : 'Não foi possível validar o link. Peça um novo à organização.',
      )
      history.replaceState(null, '', window.location.pathname + window.location.search)
    }
  }, [])
  if (!erro) return null
  return (
    <p role="alert" style={{ margin: '0 0 20px', padding: '12px 14px', background: '#FEF2F2', border: '1px solid #FECACA', color: '#991B1B', fontSize: 14, borderRadius: 8 }}>
      {erro}
    </p>
  )
}
