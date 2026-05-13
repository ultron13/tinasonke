import { Link } from 'react-router-dom';

export function NotFoundPage() {
  return (
    <main className="not-found">
      <section className="state-card">
        <h1>Page not found</h1>
        <p>The page you requested does not exist.</p>
        <Link className="button button-primary" to="/">
          Return to dashboard
        </Link>
      </section>
    </main>
  );
}
