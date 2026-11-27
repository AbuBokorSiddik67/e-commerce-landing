export function PageLoader({ label = 'Loading' }: { label?: string }) {
  return (
    <div
      className="page-loader"
      role="status"
      aria-live="polite"
      aria-label={label}
    >
      <span className="page-loader-mark" aria-hidden="true">
        <span className="page-loader-ring" />
      </span>
      <p>{label}…</p>
      <span className="page-loader-brand">RADO-FASHION</span>
    </div>
  );
}
