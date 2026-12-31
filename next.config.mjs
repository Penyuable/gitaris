/** @type {import('next').NextConfig} */
const config = {
  // The dev toolbar otherwise intercepts the first touch control on phones.
  devIndicators: false,
  // A running dev server must not overwrite the production server's chunks.
  distDir: process.env.NODE_ENV === "development" ? ".next-dev" : ".next",
};

export default config;
