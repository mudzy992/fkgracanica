import { PublicText } from '../components/public/PublicText';

export default function NotFound() {
  return (
    <main className="min-h-screen bg-background text-text grid place-items-center p-8">
      <div className="text-center">
        <h1 className="text-h1 font-bold"><PublicText bs="404 — Stranica nije pronađena" en="404 — Page not found" /></h1>
        <p className="text-text-muted mt-2"><PublicText bs="Tražena stranica ne postoji ili je premještena." en="The page you requested does not exist or has moved." /></p>
      </div>
    </main>
  );
}
