import type {NextConfig} from 'next';

// Hardening headers that do not restrict scripts, styles or images, so the UI is unchanged.
const securityHeaders=[
  {key:'X-Content-Type-Options',value:'nosniff'},
  {key:'Referrer-Policy',value:'strict-origin-when-cross-origin'},
  {key:'X-Frame-Options',value:'DENY'},
  {key:'Permissions-Policy',value:'camera=(), microphone=(), geolocation=()'},
  {key:'Content-Security-Policy',value:"frame-ancestors 'none'; base-uri 'self'; object-src 'none'; form-action 'self'"}
];

const nextConfig:NextConfig={
  async headers(){return [
    {source:'/(.*)',headers:securityHeaders},
    // The folder name carries the font version, so its files never change.
    {source:'/fonts/pretendard-1.3.9/:file*',headers:[{key:'Cache-Control',value:'public, max-age=31536000, immutable'}]},
  ];}
};

export default nextConfig;
