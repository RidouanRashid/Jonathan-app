// Zijbalk-iconen voor de laptop/web-lay-out (sectie 8/9, Figma node 201:1884 "Zijbalk").
// Inline SVG (niet <img src>) zodat `currentColor` de tekstkleur van het nav-item kan volgen
// — actief (wit) vs. inactief (on-dark-muted) — zonder 2 losse bestanden per icoon.
type IconProps = { className?: string }

export function IconHome({ className }: IconProps) {
  return (
    <svg className={className} width="18" height="18" viewBox="0 0 18 18" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M3 8.25L9 3L15 8.25V15H11.25V10.5H6.75V15H3V8.25Z" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" stroke="currentColor" />
    </svg>
  )
}

export function IconCal({ className }: IconProps) {
  return (
    <svg className={className} width="18" height="18" viewBox="0 0 18 18" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M4.5 3.75H13.5C14.3284 3.75 15 4.42157 15 5.25V13.5C15 14.3284 14.3284 15 13.5 15H4.5C3.67157 15 3 14.3284 3 13.5V5.25C3 4.42157 3.67157 3.75 4.5 3.75Z" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" stroke="currentColor" />
      <path d="M3 7.5H15M6.75 2.25V5.25M11.25 2.25V5.25" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" stroke="currentColor" />
    </svg>
  )
}

export function IconInbox({ className }: IconProps) {
  return (
    <svg className={className} width="18" height="18" viewBox="0 0 18 18" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M3 9.75L5.25 3.75H12.75L15 9.75V14.25H3V9.75Z" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" stroke="currentColor" />
      <path d="M3 9.75H6.75L7.5 11.25H10.5L11.25 9.75H15" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" stroke="currentColor" />
    </svg>
  )
}

export function IconMsg({ className }: IconProps) {
  return (
    <svg className={className} width="18" height="18" viewBox="0 0 18 18" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path
        d="M15.75 9C15.7444 10.0215 15.478 11.0247 14.9762 11.9144C14.4743 12.8042 13.7536 13.5511 12.8824 14.0844C12.0111 14.6177 11.0181 14.9197 9.99741 14.9618C8.97675 15.0039 7.96224 14.7847 7.05 14.325L3 15L3.75 11.55C3.41185 9.9587 3.71969 8.29825 4.6058 6.93392C5.49191 5.56959 6.8837 4.61315 8.475 4.275C10.0663 3.93685 11.7268 4.24469 13.0911 5.1308C14.4554 6.01691 15.4118 7.4087 15.75 9Z"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        stroke="currentColor"
      />
    </svg>
  )
}

export function IconUsers({ className }: IconProps) {
  return (
    <svg className={className} width="18" height="18" viewBox="0 0 18 18" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M9 6C9 7.24264 7.99264 8.25 6.75 8.25C5.50736 8.25 4.5 7.24264 4.5 6C4.5 4.75736 5.50736 3.75 6.75 3.75C7.99264 3.75 9 4.75736 9 6Z" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" stroke="currentColor" />
      <path d="M2.25 15C2.25 12.75 4.5 11.25 6.75 11.25C9 11.25 11.25 12.75 11.25 15" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" stroke="currentColor" />
      <path d="M14.625 6.75C14.625 7.78553 13.7855 8.625 12.75 8.625C11.7145 8.625 10.875 7.78553 10.875 6.75C10.875 5.71447 11.7145 4.875 12.75 4.875C13.7855 4.875 14.625 5.71447 14.625 6.75Z" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" stroke="currentColor" />
      <path d="M12 11.25C14.25 11.25 15.75 12.75 15.75 15" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" stroke="currentColor" />
    </svg>
  )
}

export function IconUpload({ className }: IconProps) {
  return (
    <svg className={className} width="18" height="18" viewBox="0 0 18 18" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M9 12V3M12.75 6.75L9 3L5.25 6.75M3 15H15" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" stroke="currentColor" />
    </svg>
  )
}

export function IconUser({ className }: IconProps) {
  return (
    <svg className={className} width="18" height="18" viewBox="0 0 18 18" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M12 6C12 7.65685 10.6569 9 9 9C7.34315 9 6 7.65685 6 6C6 4.34315 7.34315 3 9 3C10.6569 3 12 4.34315 12 6Z" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" stroke="currentColor" />
      <path d="M3 15.75C3 12.75 6 11.25 9 11.25C12 11.25 15 12.75 15 15.75" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" stroke="currentColor" />
    </svg>
  )
}

export function IconTrend({ className }: IconProps) {
  return (
    <svg className={className} width="18" height="18" viewBox="0 0 18 18" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M2.25 12.75L6.75 8.25L9.75 11.25L15.75 5.25" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" stroke="currentColor" />
    </svg>
  )
}

export function IconChev({ className }: IconProps) {
  return (
    <svg className={className} width="14" height="14" viewBox="0 0 14 14" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M5.25 3.5L8.75 7L5.25 10.5" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" stroke="currentColor" />
    </svg>
  )
}
