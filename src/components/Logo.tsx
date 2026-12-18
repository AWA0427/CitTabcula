import { Link } from 'react-router-dom';

export function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <Link to="/" className="brand group" aria-label="CitTabcula 证链表 首页">
      <span className="seal transition-transform duration-200 group-hover:-rotate-3">证</span>
      {!compact && (
        <span className="leading-none">
          <span className="brand-name block">CitTabcula</span>
          <span className="brand-sub block mt-1">证链表</span>
        </span>
      )}
    </Link>
  );
}
