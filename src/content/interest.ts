/**
 * My Interest — personal photography from Arik's own Instagram archive.
 *
 * Source: an Instagram export. Frames with people in them were removed, so
 * 39 photographs remain. Files live in public/images/interest/instagram/ as
 * <name>.webp plus a <name>-480.webp thumbnail. Captions describe the frame
 * itself; no location is claimed because the export carries none.
 */
export type Photo = {
  name: string;
  width: number;
  height: number;
  alt: string;
  caption: string;
  /** Chapter grouping used by the page and the archive filter. */
  chapter: 'sky' | 'place' | 'street';
};

const frame = (name: string, width: number, height: number, chapter: Photo['chapter'], caption: string, alt: string): Photo =>
  ({ name, width, height, chapter, caption, alt });

export const photos: Photo[] = [
  frame('ig-03', 1200, 1200, 'sky', 'Through the branches', 'A warm sunset seen through dark tree branches'),
  frame('ig-04', 666, 666, 'sky', 'Milky way', 'The Milky Way above a dark treeline'),
  frame('ig-06', 1154, 1154, 'sky', 'Single star', 'A deep blue evening gradient with one bright star above a treeline'),
  frame('ig-07', 960, 1200, 'place', 'Old house', 'A weathered house surrounded by dense green foliage'),
  frame('ig-08', 1200, 900, 'sky', 'Low cloud', 'Layered clouds catching light above a dark horizon'),
  frame('ig-09', 1200, 900, 'sky', 'Grey weather', 'Heavy grey clouds and a streetlight above rooftops'),
  frame('ig-10', 1200, 900, 'sky', 'Before rain', 'Dense overcast sky above a dark treeline'),
  frame('ig-11', 902, 1200, 'sky', 'Soft light', 'Pale blue sky with warm streaks of cloud'),
  frame('ig-12', 900, 1200, 'sky', 'Towers in haze', 'Faint towers seen through a washed-out sky'),
  frame('ig-13', 1200, 899, 'sky', 'Burning edge', 'A bright amber cloud edge against deep grey'),
  frame('ig-14', 901, 1200, 'sky', 'Leaves and sky', 'A branch of leaves against a flat pale sky'),
  frame('ig-15', 903, 1200, 'place', 'Harbour crane', 'A yellow harbour crane above calm turquoise water'),
  frame('ig-16', 1200, 902, 'place', 'Field path', 'A narrow path through green fields under a wide sky'),
  frame('ig-17', 901, 1200, 'place', 'Edge of the field', 'A grass verge and fence under trees'),
  frame('ig-18', 901, 1200, 'place', 'Pier', 'A walkway and jetty leading out over still water'),
  frame('ig-19', 688, 815, 'sky', 'Tree line', 'A dark tree silhouette on a pale sky'),
  frame('ig-21', 1200, 902, 'place', 'Mountain village', 'A village on a slope below heavy cloud and a mountain'),
  frame('ig-23', 901, 1200, 'street', 'Power lines', 'Power lines crossing a purple and orange dusk sky'),
  frame('ig-25', 1200, 901, 'sky', 'Painted dusk', 'Dramatic pink and violet clouds over a dark treeline'),
  frame('ig-26', 1200, 900, 'place', 'Tower at dusk', 'A lattice tower silhouetted against a soft pastel sky'),
  frame('ig-27', 1200, 902, 'sky', 'Streetlight', 'A single streetlight glowing against a peach sky'),
  frame('ig-28', 1200, 901, 'sky', 'Evening structure', 'A dark frame structure against a mottled sunset sky'),
  frame('ig-30', 903, 1200, 'place', 'Ferry', 'A ferry crossing calm water at golden hour'),
  frame('ig-32', 1200, 901, 'place', 'Tea slopes', 'Terraced green slopes fading into morning haze'),
  frame('ig-33', 1200, 899, 'sky', 'After the sun', 'Blue clouds above a dark field at the end of the day'),
  frame('ig-35', 1200, 849, 'place', 'Hill station', 'A hillside settlement seen under a wide pale sky'),
  frame('ig-36', 900, 1200, 'place', 'Rice field', 'A wide green rice field under a pale sky'),
  frame('ig-37', 901, 1200, 'place', 'Timber stairs', 'An open doorway and timber staircase in a white building'),
  frame('ig-39', 901, 1200, 'place', 'Hill path', 'A green path leading toward hills under a bright sky'),
  frame('ig-40', 688, 815, 'sky', 'Still branches', 'A dark tree silhouette against a bright pale sky'),
  frame('ig-41', 901, 1200, 'place', 'Old walkway', 'A concrete walkway framed by trees'),
  frame('ig-42', 900, 1200, 'place', 'House and fence', 'A modest house behind a painted fence under trees'),
  frame('ig-43', 901, 1200, 'sky', 'Breeze', 'Leaves moving against a pale sky'),
  frame('ig-44', 902, 1200, 'place', 'Green field', 'A wide green field under a flat sky'),
  frame('ig-45', 900, 1200, 'sky', 'Wires and leaves', 'Overhead cables and leaves against bright sky'),
  frame('ig-46', 884, 1200, 'place', 'Shaded yard', 'A shaded yard with dense green trees and a low fence'),
  frame('ig-47', 902, 1200, 'place', 'Concrete grid', 'A grid of concrete blocks against a pale sky'),
  frame('ig-48', 901, 1200, 'sky', 'Boat and cloud', 'A small boat on still water beneath a wide cloud'),
  frame('ig-49', 903, 1200, 'sky', 'Open sky', 'A tree against an open blue sky'),
];

export const photoSrc = (photo: Photo) => '/images/interest/instagram/' + photo.name + '.webp';
export const photoSmall = (photo: Photo) => '/images/interest/instagram/' + photo.name + '-480.webp';

export const chapters = [
  {
    id: 'sky' as const,
    label: 'Sky',
    title: 'The same sky, different evenings.',
    body: 'Most of what I shoot is weather. The light changes for a few minutes and then it is gone, so the frames are less about a place and more about catching that window.',
  },
  {
    id: 'place' as const,
    label: 'Place',
    title: 'Ordinary places, looked at twice.',
    body: 'Fields, harbour edges, old facades. Nothing here is a landmark. I keep coming back to the same unremarkable corners until they read differently.',
  },
  {
    id: 'street' as const,
    label: 'Street',
    title: 'The last of the light.',
    body: 'The walk home, usually at dusk. The interesting part is the minute the streetlights come on and everything turns blue.',
  },
];

/** Opening order for the hero band: strongest frames first, then the rest. */
export const bandOrder = [
  'ig-25', 'ig-06', 'ig-32', 'ig-21', 'ig-15',
  'ig-18', 'ig-47', 'ig-09', 'ig-33', 'ig-12',
  'ig-03', 'ig-26', 'ig-30', 'ig-16', 'ig-48',
];

export const journey = [
  { year: '2024', title: 'Android, on site', note: 'Attendance apps with location and selfie verification.' },
  { year: '2025', title: 'Fintech at scale', note: 'Multi-tenant member apps, plus Laravel and web work.' },
  { year: '2026', title: 'Products of my own', note: 'PUAS Hub, then attendance and retail software at Dexotic Factory.' },
  { year: 'Now', title: 'Off the clock', note: 'Photography, motion, and the practice of looking.' },
];
