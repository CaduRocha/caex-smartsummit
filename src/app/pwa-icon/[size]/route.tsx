import { appIcon } from '@/lib/appicon'

const TAMANHOS: Record<string, [number, boolean]> = { '192': [192, false], '512': [512, false], 'maskable': [512, true] }

export async function GET(_: Request, { params }: { params: Promise<{ size: string }> }) {
  const { size } = await params
  const t = TAMANHOS[size]
  if (!t) return new Response('Not found', { status: 404 })
  return appIcon(t[0], t[1])
}
