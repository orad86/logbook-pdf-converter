/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  output: 'export',
  images: { unoptimized: true },
  trailingSlash: true,
  // Next 16.2.6 added a cross-origin guard on dev-only resources
  // (/_next/webpack-hmr, etc.). Playwright's smoke spec connects via
  // 127.0.0.1 while Next defaults to localhost, so the HMR WebSocket
  // handshake fails and surfaces as a console error that breaks the
  // "no uncaught console errors" assertion. Allow 127.0.0.1 explicitly
  // — production output is `output: 'export'` and doesn't touch this.
  allowedDevOrigins: ['127.0.0.1', 'localhost'],
};

export default nextConfig;
