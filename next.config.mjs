/** @type {import('next').NextConfig} */
const config = {
  // A running dev server must not overwrite the production server's chunks.
  distDir: process.env.NODE_ENV === "development" ? ".next-dev" : ".next",
};

export default config;
