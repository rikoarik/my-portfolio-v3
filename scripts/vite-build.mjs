import { build as viteBuild } from 'vite';

export async function build() {
  await viteBuild({
    configFile: false,
    publicDir: false,
    ssr: { noExternal: ['gsap', '@phosphor-icons/react'] },
    build: { ssr: 'src/entry-server.tsx', outDir: '.ssr', emptyOutDir: true },
  });
}

export async function compile() {
  return import('../.ssr/entry-server.js');
}
