import { useLanguage } from '../content/language';
import { ArrowLeft, ArrowRight, ArrowsOut as Maximize2, X } from '@phosphor-icons/react';
import { createContext, useContext, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { flushSync } from 'react-dom';
import { assetCaption, type Asset } from '../content/projects';
import { AssetImage, useReducedMotion } from './UI';

const OpenGallery = createContext<(asset: Asset, trigger: HTMLButtonElement) => void>(() => {});

export function GalleryImage({ asset, label, children }: { asset: Asset; label: string; children?: ReactNode }) {
  const open = useContext(OpenGallery);
  return <button type="button" className="gallery-image" aria-label={label} onClick={event => open(asset, event.currentTarget)}>
    {children ?? <AssetImage asset={asset} sizes="(max-width: 700px) 92vw, 46vw" />}
    <span className="project-arrow" aria-hidden="true"><Maximize2 size={19} /></span>
  </button>;
}

export function GalleryGrid({ title, assets }: { title: string; assets: Asset[] }) {
  const { t, language } = useLanguage();
  return <section className="case-gallery" aria-label={language === 'id' ? 'Galeri ' + title : title + ' gallery'}>
    <h2 className="display">{t("Gallery")}</h2>
    <div className="gallery-grid" data-single={assets.length === 1 ? 'true' : undefined}>
      {assets.map((asset, index) => {
        const caption = assetCaption(asset);
        return <figure key={asset.src}>
          <GalleryImage asset={asset} label={t('Enlarge image ') + (index + 1) + ': ' + t(asset.alt)} />
          {caption && <figcaption className="image-caption">{t(caption)}</figcaption>}
        </figure>;
      })}
    </div>
  </section>;
}

export default function Gallery({ title, assets, children }: { title: string; assets: Asset[]; children: ReactNode }) {
  const { t, language } = useLanguage();
  const dialog = useRef<HTMLDialogElement>(null);
  const [active, setActive] = useState(0);
  const reduced = useReducedMotion();
  const count = assets.length;
  const selected = assets[active];
  const caption = assetCaption(selected);

  function move(delta: number) {
    setActive(index => (index + delta + count) % count);
  }

  function keys(event: KeyboardEvent<HTMLDialogElement>) {
    if (count < 2 || !['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
    event.preventDefault();
    move(event.key === 'ArrowLeft' ? -1 : 1);
  }

  function open(asset: Asset, trigger: HTMLButtonElement) {
    const panel = dialog.current;
    const index = assets.findIndex(item => item.src === asset.src);
    if (!panel || index === -1) return;
    const source = trigger.getBoundingClientRect();
    flushSync(() => setActive(index));
    panel.showModal();
    if (reduced) return;

    const image = panel.querySelector<HTMLElement>('.image-frame');
    if (!image) return;
    const target = image.getBoundingClientRect();
    image.animate([
      { transform: `translate(${source.left - target.left}px, ${source.top - target.top}px) scale(${source.width / target.width}, ${source.height / target.height})` },
      { transform: 'none' },
    ], { duration: 420, easing: 'cubic-bezier(.22, 1, .36, 1)' });
  }

  return <OpenGallery.Provider value={open}>
    {children}
    {selected && <dialog ref={dialog} className="lightbox" aria-label={language === 'id' ? 'Galeri gambar ' + title : title + ' image gallery'} onKeyDown={keys}
      onClick={(event) => { if (event.target === event.currentTarget) event.currentTarget.close(); }}>
      <div className="lightbox-panel">
        <div className="lightbox-top">
          <h3>{title}</h3>
          <button className="icon-button" onClick={() => dialog.current?.close()} aria-label={t("Close gallery")} autoFocus><X size={25} aria-hidden="true" /></button>
        </div>
        <figure key={selected.src} className="lightbox-image">
          <AssetImage asset={selected} sizes="(max-width: 780px) 88vw, 760px" />
          {caption && <figcaption className="image-caption">{t(caption)}</figcaption>}
        </figure>
        {count > 1 && <div className="lightbox-controls">
          <button className="icon-button" onClick={() => move(-1)} aria-label={t("Previous image")}><ArrowLeft size={22} aria-hidden="true" /></button>
          <p aria-live="polite">{active + 1} {t("of")} {count}</p>
          <button className="icon-button" onClick={() => move(1)} aria-label={t("Next image")}><ArrowRight size={22} aria-hidden="true" /></button>
        </div>}
      </div>
    </dialog>}
  </OpenGallery.Provider>;
}
