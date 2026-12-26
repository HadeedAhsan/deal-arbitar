export function ScaleMark({ className = 'h-5 w-5' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 28 28"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Subtle notched receipt backing */}
      <path
        d="M8.5 3.5H19.5C20.05 3.5 20.5 3.95 20.5 4.5V23.2L18.2 21.8L16.1 23.2L14 21.8L11.9 23.2L9.8 21.8L7.5 23.2V4.5C7.5 3.95 7.95 3.5 8.5 3.5Z"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeOpacity="0.45"
        strokeLinejoin="round"
      />
      {/* Crisp balance scale beam & fulcrum */}
      <path
        d="M14 7.5V19.2M10.5 19.2H17.5"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
      />
      <path
        d="M5.5 10.5H22.5"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
      />
      <path
        d="M5.5 10.5L3.3 15.2C3.3 16.35 4.25 17 5.5 17C6.75 17 7.7 16.35 7.7 15.2L5.5 10.5Z"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
        fill="currentColor"
        fillOpacity="0.14"
      />
      <path
        d="M22.5 10.5L20.3 15.2C20.3 16.35 21.25 17 22.5 17C23.75 17 24.7 16.35 24.7 15.2L22.5 10.5Z"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
        fill="currentColor"
        fillOpacity="0.14"
      />
      <circle cx="14" cy="10.5" r="1.7" fill="currentColor" />
    </svg>
  );
}
