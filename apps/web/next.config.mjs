import {assertStagingConfiguration} from '../../scripts/assert-staging-config.mjs';
assertStagingConfiguration();
/** @type {import('next').NextConfig} */
// A fixed build id keeps unchanged pages byte-identical between builds, so a release
// uploads only the files that really changed (see scripts/hostinger-release.py).
const nextConfig={reactStrictMode:true,generateBuildId:async()=>'septlion',async headers(){return process.env.SEPTLION_DEPLOYMENT==='staging'?[{source:'/:path*',headers:[{key:'X-Robots-Tag',value:'noindex, nofollow'}]}]:[]},distDir:process.env.SEPTLION_TEST_RUNTIME==='1'?'.next-test':'.next',
 // Stable CSS file names: a design change then replaces only the CSS file itself, not the
 // reference to it inside every page, so a release stays small (see docs/DEPLOY.md).
 // The site's .htaccess serves these files with no-cache so visitors always get the new design.
 webpack(config,{dev}){if(!dev)for(const p of config.plugins){if(p?.constructor?.name?.includes('CssExtract')){p.options.filename='static/css/[name].css';p.options.chunkFilename='static/css/[name].css';}}return config;}}; export default nextConfig;
