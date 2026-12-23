import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  experimental: {
    serverActions: { bodySizeLimit: '2mb' },
    // Telas visitadas há pouco reabrem na hora, direto do cache do navegador (ações de salvar sempre atualizam)
    staleTimes: { dynamic: 30, static: 180 },
  },
}

export default nextConfig
