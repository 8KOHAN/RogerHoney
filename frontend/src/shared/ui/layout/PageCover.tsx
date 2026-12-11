import type { ReactNode } from "react";
import "./PageCover.css";

type PageCoverProps = {
  className?: string;
  number: string;
  title: ReactNode;
  emphasis: ReactNode;
  description: string;
  children?: ReactNode;
};

export function PageCover({
  className = "",
  number,
  title,
  emphasis,
  description,
  children,
}: PageCoverProps) {
  return (
    <section className={`page-cover ${className}`.trim()} aria-labelledby="page-cover-title">
      <div className="page-cover-overlay" aria-hidden="true" />
      {children}
      <div className="wrap page-cover-content">
        <span className="cover-number">{number}</span>
        <h1 id="page-cover-title">
          {title}
          <em>{emphasis}</em>
        </h1>
        <p>{description}</p>
      </div>
    </section>
  );
}
