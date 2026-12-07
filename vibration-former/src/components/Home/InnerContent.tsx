// src/components/Home/InnerContent.tsx
import type { ReactNode } from 'react'

interface InnerContentProps {
  children?: ReactNode
}

const InnerContent = ({ children }: InnerContentProps) => {
  return (
    <main className="flex-1 overflow-y-auto px-6 py-10">
      {children}
    </main>
  )
}

export default InnerContent
