/** @type {import('next').NextConfig} */
const nextConfig = {
  transpilePackages: ["@osint/shared", "@osint/database"],
  reactStrictMode: true,
};

export default nextConfig;
