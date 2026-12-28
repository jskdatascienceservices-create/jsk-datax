/** @type {import('next').NextConfig} */
const nextConfig = {
  // The front page used to live at /home and the founder's letter at /about.
  // Both are now sections of "/", but those URLs have already been shared, so
  // they keep working instead of 404ing on somebody who saved the link.
  async redirects() {
    return [
      { source: "/home", destination: "/", permanent: true },
      { source: "/about", destination: "/#about", permanent: true },
    ];
  },
};

export default nextConfig;
