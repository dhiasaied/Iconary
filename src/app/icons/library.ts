import {
  above, arc, around, below, blend, blob, both, box, cap, circle, cut, ellipse, lens, line, mirror, poly, ring, star,
  taper, turn, union, wave,
} from './sdf.ts';
import type { Point, Sdf } from './sdf.ts';

export interface IconDrawing {
  id: string;
  name: string;
  category: CategoryId;
  tags: string[];
  main: Sdf;
  accent?: Sdf;
}

export const CATEGORIES = [
  { id: 'home', name: 'Home' },
  { id: 'food', name: 'Food' },
  { id: 'nature', name: 'Nature' },
  { id: 'animals', name: 'Animals' },
  { id: 'tools', name: 'Tools' },
  { id: 'travel', name: 'Travel' },
  { id: 'play', name: 'Play' },
  { id: 'interface', name: 'Interface' },
] as const;
export type CategoryId = (typeof CATEGORIES)[number]['id'];

const icon = (category: CategoryId, name: string, tags: string, main: Sdf, accent?: Sdf): IconDrawing => ({
  id: name.toLowerCase().replaceAll(' ', '-'),
  name,
  category,
  tags: tags.split(' '),
  main,
  accent,
});

const spiral: Point[] = Array.from({ length: 40 }, (_, i) => {
  const a = (i / 39) * Math.PI * 3.6 + 0.6;
  const r = 0.5 + (i / 39) * 4.9;
  return [13.5 + r * Math.cos(a), 11 + r * Math.sin(a)];
});
const envelopeOfAir = taper(12, 9, 7.6, 12, 16.6, 2.6);
const kite = poly([[12, 1.9], [19, 9], [12, 17], [5, 9]], 0.4);

export const ICONS: IconDrawing[] = [
  // Home
  icon('home', 'House', 'home building roof door',
    cut(union(poly([[12, 3], [21.4, 11.3], [2.6, 11.3]], 0.9), box(12, 15.6, 15, 12, 1.4)), box(12, 18.6, 5.4, 9, 1)),
    box(12, 18.4, 3.4, 6.4, 0.8)),
  icon('home', 'Key', 'unlock password access open',
    turn(union(cut(circle(7, 12, 5.6), circle(6, 12, 2)), cap(12, 12, 21.4, 12, 2.8), cap(17, 12, 17, 15.6, 2.4), cap(21, 12, 21, 16.2, 2.4)), -45)),
  icon('home', 'Lamp', 'light desk read bright',
    union(cap(12, 13, 12, 20, 2.2), box(12, 20.8, 11, 2.6, 1.2)),
    poly([[8.3, 3.2], [15.7, 3.2], [19.6, 12.2], [4.4, 12.2]], 0.8)),
  icon('home', 'Chair', 'seat sit furniture',
    union(box(12, 14.4, 15, 3.4, 1.4), cap(6.4, 15, 5.6, 21, 2.2), cap(17.6, 15, 18.4, 21, 2.2), cap(8.4, 9, 8.4, 14, 1.8), cap(15.6, 9, 15.6, 14, 1.8)),
    box(12, 6.4, 12.4, 8, 2.2)),
  icon('home', 'Bed', 'sleep night rest hotel',
    union(cap(2.7, 5, 2.7, 20, 2.4), cap(21.3, 14, 21.3, 20, 2.4), box(12, 16.6, 19, 3.6, 0.6)),
    union(box(7.2, 11.9, 5.2, 3.6, 1.6), box(15.9, 11.5, 9.6, 4.4, 1.8))),
  icon('home', 'Alarm Clock', 'time wake morning hour',
    union(ring(12, 13, 7.1, 2.6), mirror(cap(6.4, 19, 4.8, 21.2, 2.2))),
    union(line([[12, 9], [12, 13], [14.8, 14.6]], 2), mirror(cut(circle(4.8, 5, 3), circle(12, 13, 9.4))))),
  icon('home', 'Plant', 'pot leaf garden green',
    union(cap(12, 16, 12, 9, 1.8), lens(12.2, 14.4, 3, 6, 5), lens(11.8, 14.4, 21, 6, 5), lens(12, 11, 12, 1.4, 5)),
    union(box(12, 16.4, 13, 2.8, 0.8), poly([[7.3, 17], [16.7, 17], [15.4, 21.6], [8.6, 21.6]], 0.7))),
  icon('home', 'Umbrella', 'rain weather cover',
    cut(both(circle(12, 12, 10), above(12.6)), circle(5.4, 13.4, 2.6), circle(12, 13.4, 2.6), circle(18.6, 13.4, 2.6)),
    union(cap(12, 11, 12, 19.4, 2), arc(9.8, 19.4, 2.2, 2, 0, 170))),

  // Food
  icon('food', 'Mug', 'coffee tea drink hot',
    union(box(10, 15, 13.4, 13, 2.8), cut(ring(16.8, 14.4, 3.7, 2.2), box(10, 15, 13.4, 13, 2.8))),
    union(wave(7.2, 2.4, 6.6, 0.7, 0.8, 1.7), wave(12.6, 2.4, 6.6, 0.7, 0.8, 1.7))),
  icon('food', 'Apple', 'fruit healthy school',
    cut(blend(2.4, circle(8, 13.2, 5.4), circle(16, 13.2, 5.4), circle(9.8, 17.2, 4.6), circle(14.2, 17.2, 4.6)), taper(12, 5.4, 1.6, 12, 9, 0.5)),
    lens(11.8, 8, 17.4, 1.8, 3.8)),
  icon('food', 'Cherry', 'fruit pair sweet',
    union(circle(6.9, 17, 4.7), circle(17, 17.6, 4.5)),
    union(line([[7.4, 13], [8.8, 8.6], [12.4, 3.4]], 1.7), line([[17, 14], [15.8, 8.6], [12.4, 3.4]], 1.7), lens(12.4, 3.2, 21, 5.8, 4))),
  icon('food', 'Ice Cream', 'cone dessert summer cold',
    poly([[6.9, 13.6], [17.1, 13.6], [12, 21.8]], 0.8),
    blend(1.2, circle(12, 7.6, 5.7), circle(7.2, 10.8, 1.9), circle(16.8, 10.8, 1.9), circle(12, 11.2, 2))),
  icon('food', 'Pizza', 'slice cheese lunch',
    cut(poly([[4.9, 8.4], [19.1, 8.4], [12, 21.2]], 0.9), circle(9.2, 11.4, 2.3), circle(14.6, 13.6, 2.3)),
    union(cap(4.2, 4.8, 19.8, 4.8, 3.6), circle(9.2, 11.4, 1.5), circle(14.6, 13.6, 1.5))),
  icon('food', 'Carrot', 'vegetable garden rabbit',
    turn(cut(taper(12, 10, 3.9, 12, 21.6, 0.7), cap(8, 12, 11, 12, 1.1), cap(13.4, 15, 17, 15, 1.1)), 38),
    turn(union(lens(12, 6.6, 12, 0.4, 3.2), lens(11.6, 6.8, 7.4, 1.6, 2.8), lens(12.4, 6.8, 16.6, 1.6, 2.8)), 38)),
  icon('food', 'Fried Egg', 'breakfast yolk cook',
    blob([[4, 7], [10, 2.6], [16, 4.4], [21.4, 9], [19.6, 14.6], [17.6, 20], [11, 20.4], [6.4, 19], [2.4, 14]]),
    circle(11.4, 11.4, 4.2)),
  icon('food', 'Cupcake', 'cake dessert party birthday',
    cut(poly([[5.9, 15], [18.1, 15], [16.3, 21.2], [7.7, 21.2]], 0.8), cap(9.6, 16.4, 10.1, 20, 1.1), cap(14.4, 16.4, 13.9, 20, 1.1)),
    union(box(12, 11.4, 17, 4.6, 2.3), box(12, 7.7, 11.4, 4.6, 2.3), circle(12, 4, 2.1))),

  // Nature
  icon('nature', 'Sun', 'weather bright day light', circle(12, 12, 5), around(cap(12, 1.9, 12, 3.9, 2.2), 8)),
  icon('nature', 'Moon', 'night sleep dark',
    cut(circle(10.8, 12.6, 9.2), circle(15.6, 9, 7.8)), star(17.4, 7, 4.2, 0.5, 5, 0.4)),
  icon('nature', 'Rain', 'weather cloud wet',
    union(circle(7, 10.4, 4.5), circle(12.6, 7.6, 5.6), circle(17.8, 11, 3.9), box(12.4, 12.4, 14, 5, 2.4)),
    union(cap(7.6, 17.6, 6.4, 20.8, 2), cap(12.7, 17.6, 11.5, 20.8, 2), cap(17.8, 17.6, 16.6, 20.8, 2))),
  icon('nature', 'Leaf', 'plant green eco',
    cut(lens(3.6, 20.4, 21.4, 2.6, 12), cap(2, 22, 15.4, 8.6, 3)), cap(3, 21, 14.8, 9.2, 1.5)),
  icon('nature', 'Flower', 'bloom garden spring',
    cut(around(circle(12, 5.9, 3.9), 6), circle(12, 12, 4.4)), circle(12, 12, 3.2)),
  icon('nature', 'Pine Tree', 'forest wood winter',
    union(poly([[12, 2.6], [16.4, 8], [7.6, 8]], 0.8), poly([[12, 5.6], [18.4, 13], [5.6, 13]], 0.8), poly([[12, 9.6], [20.4, 18], [3.6, 18]], 0.8)),
    box(12, 20.6, 3.4, 3.8, 0.8)),
  icon('nature', 'Mushroom', 'forest fungus autumn',
    cut(both(ellipse(12, 12.4, 10, 10), above(12.8)), circle(8, 8.2, 1.7), circle(14.2, 6, 1.5), circle(16.6, 10, 1.3)),
    box(12, 17.8, 6.6, 8, 2.4)),
  icon('nature', 'Drop', 'water liquid rain', taper(12, 14.6, 7.2, 12, 2.8, 0.6), arc(12, 14.6, 3.9, 1.9, 95, 175)),

  // Animals
  icon('animals', 'Cat', 'pet kitten face',
    union(box(12, 13.8, 18, 14.4, 6.8), mirror(poly([[4.2, 3.6], [10.4, 8.6], [4.6, 13]], 1))),
    union(mirror(circle(8, 12.6, 1.4)), poly([[11, 15.6], [13, 15.6], [12, 16.6]], 0.6))),
  icon('animals', 'Fish', 'sea water swim',
    cut(lens(1.8, 12, 18, 12, 11.6), circle(6.8, 10.8, 1.3)),
    union(poly([[16.8, 12], [21.4, 6.6], [21.4, 17.4]], 0.8), arc(4.6, 12, 6.2, 1.5, -32, 32))),
  icon('animals', 'Bird', 'fly wing sing',
    cut(union(circle(9, 8.6, 5.6), taper(11, 13, 6.2, 20.6, 19, 1.2), cap(9.6, 18, 9.6, 21.4, 1.5), cap(13, 18, 13, 21.4, 1.5)), circle(7.6, 7.6, 1.2)),
    union(poly([[1.8, 9.2], [4, 7.8], [4, 10.6]], 0.6), lens(8.6, 11.6, 18, 15.8, 5))),
  icon('animals', 'Paw', 'pet dog cat track',
    blend(2, circle(12, 15, 3.9), circle(8.6, 18, 3), circle(15.4, 18, 3)),
    mirror(union(taper(4.4, 11.8, 2.3, 4.2, 10.4, 1.9), taper(9, 6.4, 2.5, 8.8, 4.6, 2)))),
  icon('animals', 'Bear', 'face wild teddy',
    cut(union(circle(12, 13.2, 8.6), mirror(circle(5.2, 6, 3.4))), mirror(circle(8.4, 11.2, 1.2))),
    cut(ellipse(12, 16.4, 4.2, 3.4), ellipse(12, 15.2, 1.6, 1.1))),
  icon('animals', 'Snail', 'slow shell garden',
    union(box(12, 20, 19, 3.6, 1.8), cap(4.4, 19, 4.4, 12.4, 3.4), cap(4, 12, 2.4, 8, 1.4), cap(4.8, 12, 6.2, 8, 1.4)),
    cut(circle(13.8, 11, 7.4), line(spiral, 1.3))),
  icon('animals', 'Butterfly', 'insect wing garden',
    mirror(union(turn(ellipse(6.6, 8, 5.2, 4.4), 0), circle(7.6, 16.6, 3.8))),
    union(cap(12, 7, 12, 19, 2.4), cap(12, 6, 9.8, 2.6, 1.3), cap(12, 6, 14.2, 2.6, 1.3))),
  icon('animals', 'Whale', 'sea ocean big',
    cut(union(both(ellipse(10, 11.6, 8.6, 8.8), below(11)), taper(14.6, 16, 4, 20, 10, 1.4), lens(16, 6.8, 20.4, 10.8, 3.6), lens(23.2, 7.4, 19.4, 10.8, 3.4)), circle(6, 14, 1.2)),
    union(cap(9.4, 8.4, 9.4, 6, 1.7), arc(6.9, 6, 2.5, 1.7, 215, 360), arc(11.9, 6, 2.5, 1.7, 180, 325))),

  // Tools
  icon('tools', 'Hammer', 'build repair nail',
    turn(union(box(9.6, 5.4, 8.8, 6, 1.2), taper(14, 5, 2.4, 20.6, 7.2, 0.7)), 40),
    turn(box(11.8, 15.8, 3.2, 13, 1.4), 40)),
  icon('tools', 'Scissors', 'cut paper craft',
    cut(mirror(taper(13.6, 14.4, 1.3, 7, 2.8, 0.9)), circle(12, 11.2, 0.75)), mirror(ring(7.2, 18.2, 2.8, 2.2))),
  icon('tools', 'Pencil', 'write edit draw',
    turn(union(box(12, 11, 5.8, 11, 0.4), poly([[9.8, 18], [14.2, 18], [12, 21.8]], 0.7)), 45),
    turn(box(12, 2.9, 5.8, 3.4, 1.1), 45)),
  icon('tools', 'Paintbrush', 'paint art colour',
    turn(union(taper(12, 1.8, 1, 12, 10, 1.7), box(12, 12.6, 5.4, 3, 0.7)), 42),
    turn(blob([[9.3, 15.2], [12, 15], [14.7, 15.2], [15.3, 18.4], [12, 23], [8.7, 18.4]]), 42)),
  icon('tools', 'Wrench', 'fix repair settings',
    turn(cut(union(circle(12, 5.6, 5.2), box(12, 14.4, 4.2, 15, 2.1)), box(12, 2.2, 3.6, 7, 0.8), circle(12, 19.6, 0.9)), 42)),
  icon('tools', 'Ruler', 'measure length size',
    turn(cut(box(12, 12, 21, 8.4, 1.2), cap(5.4, 7.6, 5.4, 10.4, 1.2), cap(9.8, 7.6, 9.8, 11.8, 1.2), cap(14.2, 7.6, 14.2, 10.4, 1.2), cap(18.6, 7.6, 18.6, 11.8, 1.2)), -45)),
  icon('tools', 'Gear', 'settings machine options',
    cut(union(circle(12, 12, 7.2), around(box(12, 3.6, 4.2, 4.4, 0.9), 8)), circle(12, 12, 3.7)), circle(12, 12, 2.4)),
  icon('tools', 'Magnet', 'attract metal pull',
    union(both(ring(12, 10, 6, 5), above(10)), mirror(box(6, 12.4, 5, 5.4))), mirror(box(6, 19, 5, 4.6, 0.6))),

  // Travel
  icon('travel', 'Car', 'drive road vehicle',
    cut(union(box(12, 14.4, 21, 6.4, 2.4), poly([[7.4, 6.4], [15.6, 6.4], [18.4, 12], [5.2, 12]], 1)), circle(6.6, 17.8, 3.4), circle(17.4, 17.8, 3.4), box(9, 9.2, 3.8, 3, 0.6), box(14.4, 9.2, 3.8, 3, 0.6)),
    union(circle(6.6, 17.8, 2.4), circle(17.4, 17.8, 2.4))),
  icon('travel', 'Bus', 'transport city road',
    cut(union(box(12, 11.4, 17.6, 17.4, 3), mirror(box(6.6, 20.4, 3.4, 3.4, 1))), box(12, 9, 13.8, 7, 1.4), mirror(circle(6.9, 16.4, 1.2))),
    box(12, 9, 11.4, 4.6, 0.8)),
  icon('travel', 'Sailboat', 'sea wind ship',
    union(poly([[3.4, 16.8], [20.6, 16.8], [17.8, 20.8], [6.2, 20.8]], 0.9), poly([[9.8, 6.4], [9.8, 13.2], [4.6, 13.2]], 0.7)),
    poly([[12.9, 2.8], [12.9, 13.2], [19.8, 13.2]], 0.8)),
  icon('travel', 'Rocket', 'space launch start',
    turn(cut(both(lens(12, 0, 12, 21, 9.6), above(16.6)), circle(12, 8.8, 1.9)), 45),
    turn(union(mirror(poly([[6.4, 11.6], [4, 17.4], [7, 16.4]], 0.7)), taper(12, 19, 1.7, 12, 22.4, 0.6)), 45)),
  icon('travel', 'Tent', 'camp outdoor night',
    cut(poly([[12, 4.2], [21.2, 19.8], [2.8, 19.8]], 1), poly([[12, 11.4], [16, 21], [8, 21]], 0.4)),
    poly([[12, 15], [14, 20], [10, 20]], 0.8)),
  icon('travel', 'Compass', 'direction north map', ring(12, 12, 9, 2.6),
    turn(cut(poly([[12, 5.8], [14.4, 12], [12, 18.2], [9.6, 12]], 0.4), circle(12, 12, 0.9)), 38)),
  icon('travel', 'Map Pin', 'place location address',
    cut(taper(12, 9.4, 7.4, 12, 21.4, 0.7), circle(12, 9.4, 3.8)), circle(12, 9.4, 2.4)),
  icon('travel', 'Hot Air Balloon', 'fly sky float',
    cut(both(envelopeOfAir, above(17.4)), lens(12, -3, 12, 21, 7.4)),
    union(both(envelopeOfAir, above(17.4), lens(12, -2, 12, 20, 4.8)), box(12, 20.8, 5, 3, 0.8))),

  // Play
  icon('play', 'Gamepad', 'game controller console',
    blend(1.5, box(12, 10.8, 20, 9.4, 4.7), taper(5.6, 13, 3.8, 4.4, 17.6, 2.2), taper(18.4, 13, 3.8, 19.6, 17.6, 2.2)),
    union(cap(5.4, 10.8, 9.2, 10.8, 1.6), cap(7.3, 8.9, 7.3, 12.7, 1.6), circle(15.4, 12, 1.2), circle(18.2, 9.6, 1.2))),
  icon('play', 'Dice', 'game luck roll five', box(12, 12, 19, 19, 4.4),
    union(circle(12, 12, 1.8), circle(7.4, 7.4, 1.8), circle(16.6, 7.4, 1.8), circle(7.4, 16.6, 1.8), circle(16.6, 16.6, 1.8))),
  icon('play', 'Trophy', 'win cup award prize',
    union(both(taper(12, 0, 5.6, 12, 9, 5.2), below(2.4)), cut(mirror(ring(6.4, 6.6, 3, 1.9)), box(12, 6, 10, 9)), cap(12, 13, 12, 18, 2.6)),
    union(box(12, 20.2, 12, 3.4, 1.1), star(12, 7.4, 3.2, 0.5, 5, 0.3))),
  icon('play', 'Star', 'favourite rate best', star(12, 12.8, 11, 0.52, 5, 1), star(12, 12.8, 5, 0.52, 5, 0.5)),
  icon('play', 'Puzzle', 'piece solve jigsaw',
    cut(union(box(10.2, 13.8, 15.2, 15.2, 1.4), circle(10.2, 4.8, 2.7), circle(19.2, 13.8, 2.7)), circle(3.6, 13.8, 2.6), circle(10.2, 20.4, 2.6))),
  icon('play', 'Kite', 'wind fly summer',
    union(both(kite, (x, y) => x - 11.5, (x, y) => y - 8.5), both(kite, (x, y) => 12.5 - x, (x, y) => 9.5 - y), wave(12, 17, 22, 1.4, 1, 1.6)),
    union(both(kite, (x, y) => 12.5 - x, (x, y) => y - 8.5), both(kite, (x, y) => x - 11.5, (x, y) => 9.5 - y))),
  icon('play', 'Basketball', 'sport ball game',
    cut(circle(12, 12, 10), cap(12, 0, 12, 24, 1.2), cap(0, 12, 24, 12, 1.2), ring(1.6, 12, 6.4, 1.2), ring(22.4, 12, 6.4, 1.2))),
  icon('play', 'Music', 'note song sound',
    union(turn(ellipse(6.2, 18.2, 3.7, 2.9), -18, 6.2, 18.2), turn(ellipse(17, 16.2, 3.7, 2.9), -18, 17, 16.2), cap(8.8, 17.6, 8.8, 7, 2.1), cap(19.6, 15.6, 19.6, 5, 2.1)),
    poly([[8.5, 5], [19.9, 2.8], [19.9, 6], [8.5, 8.2]], 0.8)),

  // Interface
  icon('interface', 'Heart', 'love like favourite',
    mirror(taper(7.4, 8.8, 5.5, 12, 19.6, 1.6)), arc(7.6, 9, 2.7, 1.8, 170, 265)),
  icon('interface', 'Bell', 'alert notification ring',
    union(both(taper(12, 8.4, 5.6, 12, 15, 7), above(16.4)), box(12, 16.6, 20, 3.2, 1.6), circle(12, 2.8, 1.5)),
    both(circle(12, 19.4, 3), below(19.4))),
  icon('interface', 'Search', 'find look magnifier zoom', ring(10, 10, 6.8, 2.9), cap(16.6, 16.6, 20.6, 20.6, 3.6)),
  icon('interface', 'Lock', 'secure private password',
    cut(box(12, 15.6, 17, 12, 2.6), taper(12, 14.4, 1.7, 12, 18.4, 0.8)),
    cut(union(arc(12, 7.8, 4.4, 2.6, 180, 360), box(7.6, 9, 2.6, 3), box(16.4, 9, 2.6, 3)), below(10))),
  icon('interface', 'Envelope', 'mail letter message email',
    cut(box(12, 12.4, 21, 15.6, 2.4), line([[1.4, 6.6], [12, 14.2], [22.6, 6.6]], 1.5)), circle(12, 14.2, 2.9)),
  icon('interface', 'Bookmark', 'save read later',
    poly([[6, 3.2], [18, 3.2], [18, 20.4], [12, 15.8], [6, 20.4]], 1.1), star(12, 9.4, 4, 0.5, 5, 0.4)),
  icon('interface', 'Chat', 'talk message comment speech',
    union(box(12, 10, 20, 14, 4.6), poly([[5.4, 14], [11, 15.6], [5.6, 20.4]], 0.9)),
    union(circle(7.4, 10, 1.6), circle(12, 10, 1.6), circle(16.6, 10, 1.6))),
  icon('interface', 'Camera', 'photo picture image',
    cut(union(box(12, 13.6, 21, 14.4, 3), box(12, 6, 9, 5, 1.6)), circle(12, 13.6, 5)), ring(12, 13.6, 2.9, 1.8)),
];
