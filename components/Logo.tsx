interface LogoProps {
  className?: string;
  size?: number;
}

export default function Logo({ className = "w-6 h-6", size }: LogoProps) {
  return (
    <svg
      className={className}
      width={size}
      height={size}
      fill="none"
      viewBox="0 0 24 24"
      xmlns="http://www.w3.org/2000/svg"
    >
      {/* Target circles - white stroke */}
      <circle cx="12" cy="12" r="10" strokeWidth={1.5} stroke="white" fill="none" />
      <circle cx="12" cy="12" r="6" strokeWidth={1.5} stroke="white" fill="none" />
      <circle cx="12" cy="12" r="2" strokeWidth={1.5} stroke="white" fill="white" />
      {/* Lightning bolt - yellow/gold with white border */}
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={1.5}
        stroke="white"
        d="M13 2L3 14h8l-1 8 10-12h-8l1-8z"
        fill="#fbbf24"
      />
    </svg>
  );
}
