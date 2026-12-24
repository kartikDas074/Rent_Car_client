"use client";

import Link from "next/link";
import { Search } from "lucide-react";

export function MetricCard({
  icon: Icon,
  label,
  value,
  detail,
  tone = "orange",
}) {
  return (
    <article className="metric-card">
      <div className={`metric-icon ${tone}`}>
        {Icon && <Icon size={20} />}
      </div>
      <div>
        <p>{label}</p>
        <strong>{value}</strong>
        {detail && <small className="metric-detail">{detail}</small>}
      </div>
    </article>
  );
}

export function EmptyState({ title, description, actionHref, actionLabel = "Explore vehicles" }) {
  return (
    <section className="dashboard-empty">
      <div className="empty-icon"><Search size={22} /></div>
      <h2>{title}</h2>
      <p>{description}</p>
      {actionHref && (
        <Link className="primary-link" href={actionHref}>{actionLabel}</Link>
      )}
    </section>
  );
}

export function Section({ title, description, children, action }) {
  return (
    <section className="dashboard-section">
      <div className="section-heading">
        <div>
          <h2>{title}</h2>
          {description && <p>{description}</p>}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}
