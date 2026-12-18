export function BrandMark({ size = 24 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
    >
      <rect x="6" y="10" width="32" height="32" rx="8" fill="#C6F36B" />
      <rect x="26" y="22" width="32" height="32" rx="8" fill="#FF824A" fillOpacity="0.94" />
      <circle cx="32" cy="32" r="7" fill="#321B38" />
    </svg>
  );
}
