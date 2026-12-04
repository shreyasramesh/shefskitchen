import type { Recipe } from '../types/recipe';

export const CRAFT_COCKTAILS: Recipe[] = [
  {
    slug: 'spicy-mango-margarita',
    title: 'Spicy Mango Margarita',
    collections: ['Cocktails & Drinks'],
    serves: 'Makes 2 cocktails · Prep 5 min',
    lines: [
      { t: 'Chilli-lime rim', h: true },
      { t: '1 lime wedge', h: false },
      { t: '1 tbsp flaky salt + 1/2 tsp Kashmiri chilli powder or Tajin', h: false },
      { t: 'Cocktail', h: true },
      { t: '3 oz blanco tequila', h: false },
      { t: '1 1/2 oz ripe mango puree', h: false },
      { t: '1 oz fresh lime juice', h: false },
      { t: '3/4 oz Cointreau or triple sec', h: false },
      { t: '1/2 oz agave syrup', h: false },
      { t: '3 thin jalapeño slices', h: false },
      { t: 'Ice, for shaking and rocks glasses', h: false }
    ],
    groups: [
      { name: 'Chilli-lime rim', from: 0, to: 2 },
      { name: 'Cocktail', from: 3, to: 10 }
    ],
    steps: [
      'Rub the rims of two rocks glasses with the lime wedge and dip into the chilli-salt plate. Fill with fresh ice.',
      'Muddle the jalapeño slices gently in a shaker with the lime juice and agave.',
      'Add tequila, mango puree, Cointreau, and plenty of ice. Shake hard for 12 seconds until frost forms.',
      'Double-strain into the prepared glasses and garnish with a lime wheel.'
    ],
    cells: [
      { label: 'rim glasses', col: 0, span: [0, 2], full: false, track: 0, shared: false, merge: false, timer: null, step: 0 },
      { label: 'muddle', col: 0, span: [3, 9], full: false, track: 1, shared: false, merge: false, timer: null, step: 1 },
      { label: 'shake with ice', col: 1, span: [3, 10], full: false, track: 1, shared: false, merge: false, timer: null, step: 2 },
      { label: 'strain & garnish', col: 2, span: null, full: true, track: -1, shared: true, merge: true, timer: null, step: 3 }
    ],
    tracks: 2
  },
  {
    slug: 'cardamom-espresso-martini',
    title: 'Cardamom Espresso Martini',
    collections: ['Cocktails & Drinks'],
    serves: 'Makes 2 cocktails · Prep 6 min',
    lines: [
      { t: 'Cardamom syrup', h: true },
      { t: '2 green cardamom pods, lightly crushed', h: false },
      { t: '1 oz simple syrup', h: false },
      { t: 'Martini', h: true },
      { t: '3 oz vodka', h: false },
      { t: '2 oz freshly pulled espresso, chilled', h: false },
      { t: '1 oz coffee liqueur (Kahlua)', h: false },
      { t: 'Ice cubes, for hard shake', h: false },
      { t: '6 whole coffee beans, to garnish', h: false }
    ],
    groups: [
      { name: 'Cardamom syrup', from: 0, to: 2 },
      { name: 'Martini', from: 3, to: 8 }
    ],
    steps: [
      'Steep the crushed cardamom pods in warm simple syrup for 5 minutes, then strain.',
      'Combine vodka, chilled espresso, coffee liqueur, and 3/4 oz cardamom syrup in a shaker with ice.',
      'Shake vigorously for 15 seconds to build a thick, velvety crema foam.',
      'Double-strain into chilled coupe glasses and float 3 coffee beans on each.'
    ],
    cells: [
      { label: 'steep syrup', col: 0, span: [0, 2], full: false, track: 0, shared: false, merge: false, timer: 5, step: 0 },
      { label: 'hard shake', col: 0, span: [3, 7], full: false, track: 1, shared: false, merge: false, timer: null, step: 2 },
      { label: 'strain & float', col: 1, span: null, full: true, track: -1, shared: true, merge: true, timer: null, step: 3 }
    ],
    tracks: 2
  },
  {
    slug: 'masala-chai-old-fashioned',
    title: 'Masala Chai Old Fashioned',
    collections: ['Cocktails & Drinks'],
    serves: 'Makes 1 cocktail · Prep 4 min',
    lines: [
      { t: '2 oz bourbon or rye whiskey', h: false },
      { t: '1/2 oz spiced masala chai syrup', h: false },
      { t: '2 dashes Angostura bitters', h: false },
      { t: '1 large clear ice cube', h: false },
      { t: '1 wide orange peel strip + 1 cinnamon stick', h: false }
    ],
    groups: [{ name: null, from: 0, to: 4 }],
    steps: [
      'Add bourbon, chai syrup, and bitters to a mixing glass with ice.',
      'Stir smoothly for 25 seconds until deeply chilled and silky.',
      'Strain over a single large ice cube in a rocks glass.',
      'Express the orange peel oils over the glass and garnish with the cinnamon stick.'
    ],
    cells: [
      { label: 'stir chilled', col: 0, span: [0, 2], full: false, track: 0, shared: false, merge: false, timer: null, step: 1 },
      { label: 'pour over ice', col: 1, span: [3, 3], full: false, track: 0, shared: false, merge: false, timer: null, step: 2 },
      { label: 'express & serve', col: 2, span: null, full: true, track: -1, shared: true, merge: false, timer: null, step: 3 }
    ],
    tracks: 1
  }
];
