function SectionCard({ action, children, subtitle, title }) {
  return (
    <section className="section-card">
      <div className="section-card-header">
        <div className="section-card-title">
          <h2>{title}</h2>
          {subtitle ? <span className="section-subtitle">{subtitle}</span> : null}
        </div>
        {action ? <div className="section-card-action">{action}</div> : null}
      </div>
      <div className="section-card-body">{children}</div>
    </section>
  )
}

export default SectionCard
