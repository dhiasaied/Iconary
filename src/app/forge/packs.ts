/** The eight ways Iconary can make an icon. Colours are the defaults for each pack. */
export const PACKS = [
  { id: 'block', name: 'Block', line: 'Thick and solid, like a wooden toy.', tray: '#ffcf3f', main: '#14264a', accent: '#ff8474', trim: '#ffffff' },
  { id: 'cube', name: 'Cube', line: 'Built one small brick at a time.', tray: '#b7e84a', main: '#1c7a4a', accent: '#ffcf3f', trim: '#ffffff' },
  { id: 'paper', name: 'Papercut', line: 'Sheets of card, cut and stacked by hand.', tray: '#70bff8', main: '#2f5fe0', accent: '#ffcf3f', trim: '#ffffff' },
  { id: 'mosaic', name: 'Mosaic', line: 'Glazed tiles set in pale grout.', tray: '#ff8474', main: '#c4283c', accent: '#ffcf3f', trim: '#fff1e6' },
  { id: 'balloon', name: 'Balloon', line: 'Foil, full of air and a little wrinkled.', tray: '#a99bff', main: '#ff5d9e', accent: '#ffd65c', trim: '#ffffff' },
  { id: 'wire', name: 'Wire', line: 'One outline, bent from copper rod.', tray: '#14264a', main: '#ff9a5c', accent: '#ffe1a8', trim: '#ffffff' },
  { id: 'stitch', name: 'Stitch', line: 'Satin thread sewn onto felt.', tray: '#5fe0b5', main: '#e8443f', accent: '#fff4dc', trim: '#14264a' },
  { id: 'enamel', name: 'Enamel', line: 'Glossy colour poured inside a gold rim.', tray: '#e29bf2', main: '#4b2bb8', accent: '#ff8474', trim: '#ffc95e' },
] as const;

export type Pack = (typeof PACKS)[number];
export type PackId = Pack['id'];
export const packById = (id: PackId): Pack => PACKS.find((p) => p.id === id)!;
