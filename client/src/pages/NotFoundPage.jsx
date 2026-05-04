import { Link } from "react-router-dom";

const NotFoundPage = () => (
  <div className="flex min-h-[80vh] items-center justify-center px-6 text-center">
    <div className="max-w-md">
      <p className="text-6xl">🩸</p>
      <h1 className="mt-4 text-3xl font-bold">Page not found</h1>
      <p className="mt-2 text-slate-500 dark:text-slate-400">
        The page you're looking for doesn't exist or has moved.
      </p>
      <Link to="/" className="btn-primary mt-6 inline-flex">
        Go home
      </Link>
    </div>
  </div>
);

export default NotFoundPage;
