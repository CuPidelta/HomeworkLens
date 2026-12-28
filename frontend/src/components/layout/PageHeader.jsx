function PageHeader({
  eyebrow = 'INSTRUCTOR WORKSPACE',
  title,
  subtitle,
  children,
}) {
  return (
    <header className="page-header">
      <div className="page-heading">
        <p className="page-eyebrow">{eyebrow}</p>
        <h1>{title}</h1>
        {subtitle && <p className="page-subtitle">{subtitle}</p>}
      </div>
      {children}
    </header>
  )
}

export default PageHeader
