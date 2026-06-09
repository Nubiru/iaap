import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  // Dependencias nativas/serverside que no deben empaquetarse por webpack.
  serverExternalPackages: ['better-sqlite3', '@prisma/adapter-better-sqlite3'],
};

export default nextConfig;
