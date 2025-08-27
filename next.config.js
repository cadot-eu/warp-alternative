/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  swcMinify: true,
  experimental: {
    // Disable Next.js DevTools to avoid the React Server Components bundler error
    instrumentationHook: false,
  },
  // Disable devtools in development to prevent the segment-explorer-node error
  ...(process.env.NODE_ENV === 'development' && {
    devIndicators: {
      autoPrerender: false,
    },
  }),
}

module.exports = nextConfig
