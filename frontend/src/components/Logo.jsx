export default function Logo({ className = 'size-9' }) {
  return (
    <svg viewBox="0 0 32 32" className={className} role="img" aria-label="KYU Mart logo">
      <rect width="32" height="32" rx="9" fill="#15803d" />
      <path d="M12 12.5a4 4 0 0 1 8 0" stroke="#fde68a" strokeWidth="1.8" strokeLinecap="round" fill="none" />
      <path d="M8 12.5h16l1.5 13.5h-19Z" fill="#fff" />
      <path d="M13.2 17v6.2M13.2 20.4l4-3.4M14.6 19.4l3.2 3.8" stroke="#15803d" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" fill="none" />
    </svg>
  );
}
