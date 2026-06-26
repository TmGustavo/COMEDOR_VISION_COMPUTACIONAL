function MetricCard({ helper, icon: Icon, title, tone = 'default', value }) {
  return (
    <article className={`metric-card ${tone}`}>
      <div className="metric-card-header">
        <span className="metric-title">{title}</span>
        {Icon ? (
          <span className="metric-icon" aria-hidden="true">
            <Icon size={20} />
          </span>
        ) : null}
      </div>
      <div className="metric-card-main">
        <p className="metric-value">{value}</p>
        {helper ? <span className="metric-helper">{helper}</span> : null}
      </div>
    </article>
  )
}

export default MetricCard
