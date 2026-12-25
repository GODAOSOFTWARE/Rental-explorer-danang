export function GoogleIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.5 12.27c0-.85-.08-1.68-.22-2.48H12v4.69h6.45a5.5 5.5 0 0 1-2.39 3.62v3h3.87c2.26-2.09 3.57-5.17 3.57-8.83z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.07 7.93-2.9l-3.87-3c-1.07.72-2.45 1.15-4.06 1.15-3.12 0-5.76-2.11-6.7-4.95H1.3v3.1A12 12 0 0 0 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.3 14.3a7.2 7.2 0 0 1 0-4.6V6.6H1.3a12 12 0 0 0 0 10.8l4-3.1z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.76 0 3.34.6 4.58 1.8l3.44-3.44C17.95 1.18 15.24 0 12 0A12 12 0 0 0 1.3 6.6l4 3.1c.94-2.84 3.58-4.95 6.7-4.95z"
      />
    </svg>
  );
}

export function YandexIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <circle cx="12" cy="12" r="12" fill="#FC3F1D" />
      <path
        fill="#fff"
        d="M13.5 18.2h2.2V5.8h-3.1c-3.1 0-4.7 1.6-4.7 4 0 1.9.9 3 2.5 4.1L7.5 18.2H10l2.8-4.2-1-.7c-1.2-.8-1.8-1.6-1.8-3 0-1.4.9-2.3 2.6-2.3h.9v10.2z"
      />
    </svg>
  );
}

export function VkIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <rect width="24" height="24" rx="6" fill="#0077FF" />
      <path
        fill="#fff"
        d="M12.7 16.5c-4.7 0-7.4-3.2-7.5-8.5h2.4c.1 3.9 1.8 5.6 3.1 5.9V8H13v3.4c1.3-.1 2.7-1.7 3.2-3.4h2.3c-.4 2-1.8 3.6-2.9 4.2 1.1.5 2.7 1.8 3.3 4.3h-2.5c-.5-1.7-1.8-3-3.4-3.1v3.1h-.3z"
      />
    </svg>
  );
}

export function TelegramIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <circle cx="12" cy="12" r="12" fill="#26A5E4" />
      <path
        fill="#fff"
        d="M17.5 7.4L15.4 17.2c-.15.7-.56.87-1.14.54l-3.15-2.32-1.52 1.46c-.17.17-.31.31-.63.31l.22-3.2 5.83-5.27c.25-.22-.06-.35-.39-.13L7.42 13.1l-3.1-.97c-.67-.21-.69-.67.14-1l12.1-4.66c.56-.2 1.05.14.94.93z"
      />
    </svg>
  );
}

export function FacebookIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <circle cx="12" cy="12" r="12" fill="#1877F2" />
      <path
        fill="#fff"
        d="M15.1 12.7l.4-2.6h-2.5V8.4c0-.7.35-1.4 1.45-1.4h1.15V4.8s-1.05-.18-2.05-.18c-2.1 0-3.45 1.27-3.45 3.56v1.92H7.8v2.6h2.3V19h2.9v-6.3h2.1z"
      />
    </svg>
  );
}

export function InstagramIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="ig-grad-haviland" x1="0%" y1="100%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#F58529" />
          <stop offset="50%" stopColor="#DD2A7B" />
          <stop offset="100%" stopColor="#515BD4" />
        </linearGradient>
      </defs>
      <rect width="24" height="24" rx="6" fill="url(#ig-grad-haviland)" />
      <rect x="6" y="6" width="12" height="12" rx="3.6" fill="none" stroke="#fff" strokeWidth="1.8" />
      <circle cx="12" cy="12" r="3" fill="none" stroke="#fff" strokeWidth="1.8" />
      <circle cx="15.7" cy="8.3" r="1" fill="#fff" />
    </svg>
  );
}

export function ThreadsIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <rect width="24" height="24" rx="6" fill="#111111" />
      <path
        fill="none"
        stroke="#fff"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M16.5 11.4c-.1-3.3-2-5-4.7-5-2.9 0-5.1 2.2-5.1 5.6 0 3.4 2.1 5.6 5.2 5.6 2.1 0 3.7-.9 4.5-2.5M14.7 11.7c-.2-1.7-1.2-2.6-2.7-2.6-1.5 0-2.5.9-2.5 2.2 0 1.3.9 2.1 2.4 2.1 1.7 0 2.9-.9 2.9-2.9 0-2.3-1.4-4-3.7-4"
      />
    </svg>
  );
}

export function EuIdIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <rect width="24" height="24" rx="6" fill="#003399" />
      <circle cx="12" cy="5.5" r="1" fill="#FFCC00" />
      <circle cx="12" cy="18.5" r="1" fill="#FFCC00" />
      <circle cx="5.5" cy="12" r="1" fill="#FFCC00" />
      <circle cx="18.5" cy="12" r="1" fill="#FFCC00" />
      <circle cx="7.4" cy="7.4" r="0.95" fill="#FFCC00" />
      <circle cx="16.6" cy="7.4" r="0.95" fill="#FFCC00" />
      <circle cx="7.4" cy="16.6" r="0.95" fill="#FFCC00" />
      <circle cx="16.6" cy="16.6" r="0.95" fill="#FFCC00" />
      <text
        x="12"
        y="14.2"
        textAnchor="middle"
        fill="#FFFFFF"
        fontSize="6.5"
        fontWeight="700"
        fontFamily="sans-serif"
      >
        EU
      </text>
    </svg>
  );
}
