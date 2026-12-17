// lucide no longer ships brand marks: these two are drawn here.

interface Props { size?: number; className?: string }

export function WhatsappIcon({ size = 20, className }: Props) {
  return (
    <svg className={className} width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M3.5 20.5l1.3-4.1A8.5 8.5 0 1 1 8 19.4z" />
      <path d="M9 8.6c0 3.4 2.9 6.4 6.4 6.4l1.1-1.6-2.1-1.1-.9.9a4.5 4.5 0 0 1-2.7-2.7l.9-.9-1.1-2.1z" />
    </svg>
  )
}

export function InstagramIcon({ size = 20, className }: Props) {
  return (
    <svg className={className} width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="3" y="3" width="18" height="18" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17.5" cy="6.5" r="0.6" fill="currentColor" />
    </svg>
  )
}
