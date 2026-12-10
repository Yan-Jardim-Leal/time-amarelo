// Marca do app: a placa triangular de "atenção" da sinalização de segurança.
export const TRI_PATH = 'M32 6 60 56H4Z'

export default function SignalMark({ size = 56, className }) {
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 64 64"
      role="img"
      aria-label="Sinal Amarelo"
    >
      <defs>
        <linearGradient id="sinal-grad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ff751f" />
          <stop offset="1" stopColor="#9d0000" />
        </linearGradient>
      </defs>
      <path
        d={TRI_PATH}
        fill="url(#sinal-grad)"
        stroke="var(--grafite)"
        strokeWidth="5"
        strokeLinejoin="round"
      />
      <path d="M32 24v16" stroke="var(--grafite)" strokeWidth="6" strokeLinecap="round" />
      <circle cx="32" cy="48" r="3.6" fill="var(--grafite)" />
    </svg>
  )
}
