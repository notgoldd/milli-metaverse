/** 밀리 책 아이콘 (로고가 아닌 임시 엠블럼) */
export function BookMark({ size = 22, color = '#2b2118' }: { size?: number; color?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden>
      <path d="M3 5.5c0-.8.7-1.5 1.5-1.5H10c1.1 0 2 .9 2 2v13.5c0-.8-.7-1.5-1.5-1.5h-6c-.8 0-1.5-.7-1.5-1.5z" fill={color} />
      <path d="M21 5.5c0-.8-.7-1.5-1.5-1.5H14c-1.1 0-2 .9-2 2v13.5c0-.8.7-1.5 1.5-1.5h6c.8 0 1.5-.7 1.5-1.5z" fill={color} opacity=".7" />
    </svg>
  )
}
