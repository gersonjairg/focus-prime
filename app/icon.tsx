import { ImageResponse } from 'next/og'

// Route segment config
export const runtime = 'edge'

// Image metadata
export const size = {
  width: 32,
  height: 32,
}
export const contentType = 'image/png'

// Image generation
export default function Icon() {
  return new ImageResponse(
    (
      <div
        style={{
          fontSize: 24,
          background: 'transparent',
          width: '100%',
          height: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: 'white',
        }}
      >
        <svg
          width="32"
          height="32"
          viewBox="0 0 32 32"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          {/* Background circle - dark */}
          <circle cx="16" cy="16" r="16" fill="#0f0f0f" />

          {/* Target circles - white */}
          <circle cx="16" cy="16" r="13" strokeWidth="1.5" stroke="white" fill="none" />
          <circle cx="16" cy="16" r="8" strokeWidth="1.5" stroke="white" fill="none" />
          <circle cx="16" cy="16" r="2.5" strokeWidth="1.2" stroke="white" fill="white" />

          {/* Lightning bolt - yellow/gold with white border */}
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="1.5"
            stroke="white"
            d="M17 5L8 18h10l-1 9 11-14h-10l1-8z"
            fill="#fbbf24"
          />
        </svg>
      </div>
    ),
    {
      ...size,
    }
  )
}
