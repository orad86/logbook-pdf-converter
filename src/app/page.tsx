export default function Page() {
  return (
    <main className="min-h-screen flex items-center justify-center p-6">
      <div className="max-w-xl text-center space-y-3">
        <h1 className="text-2xl font-semibold">Logbook PDF Converter</h1>
        <p className="text-sm opacity-80">
          Drop your operator&rsquo;s flight-hour PDF here to convert it into a CSV your logbook app can import.
          Your PDF never leaves the browser.
        </p>
        <p className="text-xs opacity-60">UI coming online shortly. See README for status.</p>
      </div>
    </main>
  );
}
