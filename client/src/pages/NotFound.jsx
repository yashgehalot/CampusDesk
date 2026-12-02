import { Link } from "react-router-dom";

export default function NotFound() {
  return <div className="empty-state not-found"><div className="not-found-code">404</div><h1>Page not found</h1><p>The page you're looking for doesn't exist or may have moved.</p><Link className="button button-primary" to="/">Back to overview</Link></div>;
}