import Link from 'next/link';

export default function NotFound() {
  return (
    <main className="min-h-screen flex items-center justify-center p-6">
      <div className="text-center space-y-2">
        <h1 className="text-xl font-semibold">Page not found</h1>
        <p className="text-sm opacity-70">
          <Link href="/" className="underline hover:no-underline">
            Return to the converter
          </Link>
        </p>
      </div>
    </main>
  );
}
