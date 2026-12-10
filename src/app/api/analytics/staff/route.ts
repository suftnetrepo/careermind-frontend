import { auth } from '@/lib/auth'
import { api } from '@/lib/api'

export const dynamic = 'force-dynamic'

export async function GET() {
  const session = await auth()
  const me = session?.accessToken && !session.error
    ? await api.auth.me(session.accessToken, { cache: 'no-store' }).catch(() => null)
    : null

  return new Response(null, {
    status: me?.is_admin ? 204 : 403,
    headers: { 'Cache-Control': 'private, no-store' },
  })
}
