function StatusBadge({ label, tone = 'neutral' }) {
  const toneClass =
    {
      high: 'danger',
      info: 'info',
      low: 'success',
      medium: 'warning',
    }[tone] ?? tone

  return (
    <span className={`status-badge ${toneClass}`}>
      <span className="status-dot" aria-hidden="true" />
      {label}
    </span>
  )
}

export default StatusBadge
