'use client'
import { track } from '@/lib/analytics'
import Link from 'next/link'
import { useSession, signOut } from 'next-auth/react'

interface HeaderProps {
  rightContent?: React.ReactNode
}

// Client-side so server pages (dashboard, feedback) can render a sign-out control
export function SignOutButton({
  className,
  children = 'Sign out',
}: {
  className?: string
  children?: React.ReactNode
}) {
  return (
    <button
      onClick={() => {
        track('journey_action', { action: 'sign_out', outcome: 'started' })
        void signOut()
      }}
      className={className ?? 'text-sm text-gray-400 hover:text-gray-600'}>
      {children}
    </button>
  )
}

export default function Header({ rightContent }: HeaderProps) {
  const { data: session } = useSession()

  return (
    <header className="border-b border-gray-100 bg-white px-6 py-4">
      <div className="max-w-5xl mx-auto flex items-center justify-between">
        <Link href="/"
              className="flex items-center gap-2 text-base font-medium text-gray-900">
          <img src="/interquis-logo.png" alt="" className="h-8 w-auto" />
          <span>Inter
          <span className="text-indigo-500">
            quis
          </span></span>
        </Link>

        <div className="flex items-center gap-4">
          {rightContent ?? (
            session ? (
              <>
                <span className="text-sm text-gray-400">
                  {session.user.name?.split(' ')[0]}
                </span>
                <SignOutButton />
              </>
            ) : (
              <>
                <Link href="/login"
                      className="text-sm text-gray-500 hover:text-gray-900">
                  Log in
                </Link>
                <Link href="/register"
                      className="btn-primary text-sm py-2 px-4">
                  Get started free
                </Link>
              </>
            )
          )}
        </div>
      </div>
    </header>
  )
}
