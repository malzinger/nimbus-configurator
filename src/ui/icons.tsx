import type { ReactNode } from 'react'

function Icon({ children }: { children: ReactNode }) {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {children}
    </svg>
  )
}

export const LinkIcon = () => (
  <Icon>
    <path d="M8.3 11.7a3 3 0 0 0 4.3 0l2.8-2.8a3 3 0 1 0-4.3-4.3l-1 1" />
    <path d="M11.7 8.3a3 3 0 0 0-4.3 0l-2.8 2.8a3 3 0 1 0 4.3 4.3l1-1" />
  </Icon>
)
export const ImageIcon = () => (
  <Icon>
    <path d="M10 3v9m0 0 3.5-3.5M10 12 6.500 8.500" />
    <path d="M3.500 13v2.500a1.500 1.500 0 0 0 1.500 1.500h10a1.500 1.500 0 0 0 1.500-1.500V13" />
  </Icon>
)
export const ArIcon = () => (
  <Icon>
    <path d="M10 2.800 16 6.200v7.300l-6 3.700-6-3.700V6.200z" />
    <path d="M4 6.300 10 10l6-3.700M10 10v7" />
  </Icon>
)
