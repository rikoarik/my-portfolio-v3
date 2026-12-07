import FuzzyCritterFooter from './fuzzy-critter-footer';

export default function FuzzyCritterFooterDemo() {
  return <>
    <div style={{ minHeight: '80svh', display: 'grid', placeContent: 'center', gap: 10 }}>
      <p>Scroll down</p>
      <span aria-hidden="true">↓</span>
    </div>
    <FuzzyCritterFooter />
  </>;
}
