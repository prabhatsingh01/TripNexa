import { Link } from 'react-router-dom';
import { Compass } from 'lucide-react';
import Seo from '../components/Seo';

export default function NotFound() {
  return (
    <section className="container-x flex min-h-[80vh] flex-col items-center justify-center pt-24 text-center">
      <Seo title="Page not found" noindex />
      <Compass className="h-16 w-16 text-sky" />
      <h1 className="mt-4 text-4xl font-extrabold sm:text-5xl">Looks like you're off the map</h1>
      <p className="mt-3 max-w-md text-slate-600">The page you were looking for doesn't exist or may have moved.</p>
      <div className="mt-7 flex flex-wrap justify-center gap-3">
        <Link to="/" className="btn-primary">Back to home</Link>
        <Link to="/destinations" className="btn-outline">Explore destinations</Link>
      </div>
    </section>
  );
}
