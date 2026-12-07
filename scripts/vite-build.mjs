import { build as viteBuild } from 'vite';

export async function build() {
  await viteBuild({ configFile: false, build: { ssr: 'src/entry-server.tsx', outDir: '.ssr', emptyOutDir: true } });
}

export async function compile() {
  return import('../.ssr/entry-server.js');
}
