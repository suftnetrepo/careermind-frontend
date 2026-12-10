import { auth } from '@/lib/auth'
import type { NextRequest } from 'next/server'

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000'
const sections = new Set(['overview', 'users', 'interviews', 'revenue'])
const noStore = { 'Cache-Control': 'private, no-store' }

function error(detail: string, status: number) {
  return Response.json({ detail }, { status, headers: noStore })
}

export async function GET(request: NextRequest, { params }: { params: Promise<{ section: string }> }) {
  const { section } = await params
  if (!sections.has(section)) return error('Admin endpoint not found', 404)

  const session = await auth()
  if (!session?.accessToken || session.error) return error('Please sign in again', 401)

  const upstream = new URL(`/api/v1/admin/${section}`, API_URL)
  const page = request.nextUrl.searchParams.get('page')
  if (page !== null && (section === 'users' || section === 'interviews')) {
    upstream.searchParams.set('page', page)
  }

  // The backend verifies the session token and admin role for each request.
  let response: Response
  try {
    response = await fetch(upstream, {
      headers: { Authorization: `Bearer ${session.accessToken}` },
      cache: 'no-store',
    })
  } catch {
    return error('Could not reach the admin service', 502)
  }

  if (response.status >= 500) return error('The admin service could not load this data', response.status)
  if (response.status === 403) return error('Admin access required', 403)

  return new Response(response.body, {
    status: response.status,
    headers: {
      ...noStore,
      'Content-Type': response.headers.get('Content-Type') ?? 'application/json',
    },
  })
}
