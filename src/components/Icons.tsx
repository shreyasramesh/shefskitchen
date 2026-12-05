import React from 'react';

const ICON_PATHS: Record<string, string> = {
  eggplant: `<path d="M16 5c1.5 2 1.2 4.8-1.2 7.2-3 3-7.6 7.4-10.3 8.2-1.6.5-3-.7-2.4-2.3 1-2.8 5.6-7.6 8.8-10.2C12.7 6.5 14.5 5.4 16 5Z" fill="#B57EDC" fill-opacity=".28"/><path d="M16 5c1.5 2 1.2 4.8-1.2 7.2-3 3-7.6 7.4-10.3 8.2-1.6.5-3-.7-2.4-2.3 1-2.8 5.6-7.6 8.8-10.2C12.7 6.5 14.5 5.4 16 5Z" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" fill="none"/><path d="M13.5 4.2c1.6-1.2 3.8-1.2 5.2.3-1.2 1.5-2.8 2.2-4.4 2.2" fill="#52B788" fill-opacity=".45" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>`,
  onion: `<path d="M12 20.5c-4.2 0-7-2.8-7-6.6 0-4.6 3.8-7.4 7-10.4 3.2 3 7 5.8 7 10.4 0 3.8-2.8 6.6-7 6.6Z" fill="#D9829C" fill-opacity=".26" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"/><path d="M12 20.5c-1.4-3-1.4-8.2 0-12.5M9 19c-.9-2.2-.8-5.5.6-8.2M12 3.5V2" stroke="currentColor" stroke-width="1.45" stroke-linecap="round"/>`,
  tomato: `<circle cx="12" cy="14" r="6.8" fill="#E65F45" fill-opacity=".28" stroke="currentColor" stroke-width="1.65"/><path d="M12 7.2c0-1.8 1-3 2.8-3.7M8.4 8.2c1.4-.9 5.8-.9 7.2 0-1.1 1.4-2.3 1.9-3.6 1.9s-2.5-.5-3.6-1.9Z" fill="#52B788" fill-opacity=".45" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>`,
  garlic: `<path d="M12 4c0 2.5-1.5 3.6-3.4 4.8C6.6 10 5.5 12 5.5 14.5c0 3.2 2.8 5.5 6.5 5.5s6.5-2.3 6.5-5.5c0-2.5-1.1-4.5-3.1-5.7C13.5 7.6 12 6.5 12 4Z" fill="#E8DCC8" fill-opacity=".55" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"/><path d="M12 7.5v12.5M9.5 19.5c-.8-2.4-.7-6.2.8-9.2" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/>`,
  ginger: `<path d="M8.8 20.2c-2.6 0-4.3-1.8-3.6-4.4.6-1.9 2.6-2.7 4.4-2-.8-2 0-4.6 2-5.6 2.3-1.1 4.5.5 4.5 2.7 2.2-.4 4 1.3 3.6 3.6-.4 1.8-2.2 2.8-4 2.3-.7 2-2.6 3.4-4.5 3Z" fill="#D9A05B" fill-opacity=".32" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"/>`,
  chili: `<path d="M6.2 15.2c-.9 3.6 1.9 5.5 4.7 4.6 4.7-1.4 7.7-6.6 7.7-11.4-4.7 0-10.4 1.9-12.4 6.8Z" fill="#E04F3E" fill-opacity=".30" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"/><path d="M18.6 8.4c0-1.9 1-3 2.8-3.8" stroke="currentColor" stroke-width="1.65" stroke-linecap="round"/>`,
  herbs: `<path d="M5.5 19C5.5 10.5 12 4.8 19.5 4.8c0 7.8-5 14.2-14 14.2Z" fill="#52B788" fill-opacity=".32" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"/><path d="M5.5 19C8.5 14.2 12.2 10.5 16.5 7.6" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>`,
  spice: `<rect x="7" y="7.5" width="10" height="13" rx="2.5" fill="#E5A93B" fill-opacity=".28" stroke="currentColor" stroke-width="1.65"/><path d="M9 4h6M10 4v3.5M14 4v3.5M7 12.5h10" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>`,
  oil: `<path d="M12 3.5c3.2 4.2 6 7.5 6 10.8a6 6 0 0 1-12 0c0-3.3 2.8-6.6 6-10.8Z" fill="#EAB308" fill-opacity=".32" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"/>`,
  water: `<path d="M12 3.5c3.2 4.2 6 7.5 6 10.8a6 6 0 0 1-12 0c0-3.3 2.8-6.6 6-10.8Z" fill="#60A5FA" fill-opacity=".26" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"/>`,
  salt: `<path d="M8.2 8.5h7.6l-1 11.2a2 2 0 0 1-2 1.8h-1.6a2 2 0 0 1-2-1.8l-1-11.2Z" fill="#CBD5E1" fill-opacity=".42" stroke="currentColor" stroke-width="1.65" stroke-linejoin="round"/><path d="M7.5 8.5c0-2 2-3.2 4.5-3.2s4.5 1.2 4.5 3.2" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>`,
  potato: `<ellipse cx="12" cy="12.5" rx="7.5" ry="5.5" transform="rotate(-18 12 12.5)" fill="#D9A76A" fill-opacity=".32" stroke="currentColor" stroke-width="1.65"/><circle cx="9.5" cy="12" r=".7" fill="currentColor"/><circle cx="14.2" cy="11.2" r=".7" fill="currentColor"/>`,
  cauliflower: `<path d="M8 14.5a3.5 3.5 0 0 1-.8-6.5A4 4 0 0 1 15 6.8a3.5 3.5 0 0 1 1 6.7" fill="#F1E8D8" fill-opacity=".65" stroke="currentColor" stroke-width="1.65" stroke-linecap="round"/><path d="M7.5 14c1 3.5 2.5 5.5 4.5 5.5s3.5-2 4.5-5.5" fill="#52B788" fill-opacity=".28" stroke="currentColor" stroke-width="1.65" stroke-linecap="round"/>`,
  paneer: `<path d="M12 4.5 19.5 8.5v7L12 19.5 4.5 15.5v-7L12 4.5Z" fill="#F5E6C8" fill-opacity=".55" stroke="currentColor" stroke-width="1.65" stroke-linejoin="round"/><path d="M4.5 8.5 12 12.5l7.5-4M12 12.5v7" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/>`,
  rice: `<path d="M4.5 12.5h15a7.5 7.5 0 0 1-15 0Z" fill="#E8DCC8" fill-opacity=".45" stroke="currentColor" stroke-width="1.65" stroke-linejoin="round"/><path d="M6.5 12.5c.8-3.2 2.8-5 5.5-5s4.7 1.8 5.5 5" fill="#FFFFFF" fill-opacity=".75" stroke="currentColor" stroke-width="1.6"/>`,
  dough: `<path d="M5 14.5c0-4 3.2-7 7-7s7 3 7 7c0 2.2-1.8 3.5-4 3.5H9c-2.2 0-4-1.3-4-3.5Z" fill="#E6B980" fill-opacity=".36" stroke="currentColor" stroke-width="1.65" stroke-linejoin="round"/>`,
  avocado: `<path d="M12 20.5c-3.4 0-5.8-2.6-5.8-6.2 0-5 2.8-10.8 5.8-10.8s5.8 5.8 5.8 10.8c0 3.6-2.4 6.2-5.8 6.2Z" fill="#84CC16" fill-opacity=".28" stroke="currentColor" stroke-width="1.65"/><circle cx="12" cy="14.8" r="2.5" fill="#9A5B32" fill-opacity=".45" stroke="currentColor" stroke-width="1.55"/>`,
  lime: `<circle cx="12" cy="12" r="8" fill="#A3E635" fill-opacity=".28" stroke="currentColor" stroke-width="1.65"/><path d="M12 4v16M4 12h16M6.5 6.5l11 11M17.5 6.5l-11 11" stroke="currentColor" stroke-width="1.25" opacity=".7"/>`,
  egg: `<path d="M12 20c-3.6 0-6-2.7-6-6.2C6 9 9 4 12 4s6 5 6 9.8c0 3.5-2.4 6.2-6 6.2Z" fill="#FEF3C7" fill-opacity=".6" stroke="currentColor" stroke-width="1.65"/><circle cx="12" cy="14.2" r="2.6" fill="#F59E0B" fill-opacity=".45" stroke="currentColor" stroke-width="1.45"/>`,
  mushroom: `<path d="M5 13c0-4.2 3.1-7.5 7-7.5s7 3.3 7 7.5H5Z" fill="#C49A76" fill-opacity=".34" stroke="currentColor" stroke-width="1.65" stroke-linejoin="round"/><path d="M9.5 13v4.5a2.5 2.5 0 0 0 5 0V13" fill="#EFE4D6" fill-opacity=".55" stroke="currentColor" stroke-width="1.65"/>`,
  beans: `<path d="M9 6.5c3.5-1.5 7.5.5 8.5 4.2 1 3.7-1.2 7.5-4.8 8.3-2.8.6-5.5-.9-6.2-3.2-.5-1.6.4-2.9 1.7-3.4 1.2-.4 1.6-1.4 1.1-2.5-.6-1.3-.9-2.7-.3-3.4Z" fill="#C26D4A" fill-opacity=".30" stroke="currentColor" stroke-width="1.65" stroke-linejoin="round"/>`,
  yogurt: `<path d="M5.5 9h13l-1.4 9.2a2.5 2.5 0 0 1-2.5 2.1H9.4a2.5 2.5 0 0 1-2.5-2.1L5.5 9Z" fill="#F8FAFC" fill-opacity=".7" stroke="currentColor" stroke-width="1.65" stroke-linejoin="round"/><path d="M4.5 9h15" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>`,
  nuts: `<path d="M12 4.5c3.6 1.5 6 5 6 8.5 0 3.6-2.7 6.5-6 6.5S6 16.6 6 13c0-3.5 2.4-7 6-8.5Z" fill="#C08552" fill-opacity=".32" stroke="currentColor" stroke-width="1.65"/><path d="M12 4.5v15" stroke="currentColor" stroke-width="1.35" opacity=".65"/>`,
  bowl: `<path d="M4 11.5h16a8 8 0 0 1-16 0Z" fill="#D98A1C" fill-opacity=".18" stroke="currentColor" stroke-width="1.65" stroke-linejoin="round"/><path d="M2.5 11.5h19M9 8c0-1.6 6-1.6 6 0" stroke="currentColor" stroke-width="1.55" stroke-linecap="round"/>`,
  all: `<rect x="4" y="4" width="6.5" height="6.5" rx="1.5" fill="currentColor" fill-opacity=".12" stroke="currentColor" stroke-width="1.65"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.5" stroke="currentColor" stroke-width="1.65"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.5" stroke="currentColor" stroke-width="1.65"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.5" fill="currentColor" fill-opacity=".12" stroke="currentColor" stroke-width="1.65"/>`,
  cake: `<path d="M5 13h14v6a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 5 19v-6Z" fill="#F4A261" fill-opacity=".30" stroke="currentColor" stroke-width="1.65" stroke-linejoin="round"/><path d="M5 13c0-2.5 3-4.5 7-4.5s7 2 7 4.5" fill="#FDE68A" fill-opacity=".45" stroke="currentColor" stroke-width="1.65"/><circle cx="12" cy="6.2" r="2" fill="#E65F45" fill-opacity=".45" stroke="currentColor" stroke-width="1.5"/>`,
  chocolate: `<rect x="6" y="4.5" width="12" height="15" rx="2" fill="#7C4D33" fill-opacity=".34" stroke="currentColor" stroke-width="1.65"/><path d="M6 9.5h12M6 14.5h12M12 4.5v15" stroke="currentColor" stroke-width="1.45"/>`,
  berry: `<circle cx="9.5" cy="14" r="4" fill="#F59E0B" fill-opacity=".32" stroke="currentColor" stroke-width="1.6"/><circle cx="14.5" cy="14" r="4" fill="#E65F45" fill-opacity=".30" stroke="currentColor" stroke-width="1.6"/><path d="M12 10c0-2.5 1.2-4 3-5" stroke="currentColor" stroke-width="1.55" stroke-linecap="round"/>`,
  cocktail: `<path d="M5 6h14l-7 7.5L5 6Z" fill="#E27A53" fill-opacity=".28" stroke="currentColor" stroke-width="1.65" stroke-linejoin="round"/><path d="M12 13.5V20M8.5 20h7M15.5 6 18 3.5" stroke="currentColor" stroke-width="1.65" stroke-linecap="round"/>`,
  shaker: `<path d="M8.5 7h7l1.2 12a2 2 0 0 1-2 2H9.3a2 2 0 0 1-2-2L8.5 7Z" fill="#94A3B8" fill-opacity=".30" stroke="currentColor" stroke-width="1.65" stroke-linejoin="round"/><path d="M9.5 7l.8-3h3.4l.8 3M7.8 11h8.4" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>`,
  spirit: `<path d="M10 3.5h4v3.2l2.5 3.3v9a1.5 1.5 0 0 1-1.5 1.5h-6A1.5 1.5 0 0 1 7.5 19v-9L10 6.7V3.5Z" fill="#D98A1C" fill-opacity=".28" stroke="currentColor" stroke-width="1.65" stroke-linejoin="round"/><path d="M7.5 13h9" stroke="currentColor" stroke-width="1.45"/>`,
  ice: `<rect x="5" y="10" width="8" height="8" rx="1.8" fill="#60A5FA" fill-opacity=".28" stroke="currentColor" stroke-width="1.6"/><rect x="11" y="6" width="8" height="8" rx="1.8" fill="#93C5FD" fill-opacity=".30" stroke="currentColor" stroke-width="1.6"/>`,
  espresso: `<path d="M5 9h11v6a4.5 4.5 0 0 1-4.5 4.5h-2A4.5 4.5 0 0 1 5 15V9Z" fill="#7C4D33" fill-opacity=".30" stroke="currentColor" stroke-width="1.65" stroke-linejoin="round"/><path d="M16 10.5h2a2 2 0 0 1 0 4h-2" stroke="currentColor" stroke-width="1.55" stroke-linecap="round"/>`,
  knife: `<path d="M4.5 19.5c5.8 0 13-6.5 15-15-5.6 1-10.2 3.8-13 8.4-1.4 2.3-2 4.6-2 6.6Z" fill="#94A3B8" fill-opacity=".28" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"/><path d="M4.5 19.5 3 21" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>`,
  flame: `<path d="M12 20.5c-3.8 0-6-2.5-6-6 0-2.8 1.9-4.8 2.9-6.6.5 1.4 1.4 1.9 2.3 1.9.8-2.6 1.8-5.3 3.6-7.3 1.9 2.8 5.2 5.7 5.2 10.4 0 3.5-2.2 7.6-8 7.6Z" fill="#E27A53" fill-opacity=".32" stroke="currentColor" stroke-width="1.65" stroke-linejoin="round"/>`,
  blend: `<path d="M7.5 3.5h9l-1.4 8.5H8.9L7.5 3.5Z" fill="#52B788" fill-opacity=".24" stroke="currentColor" stroke-width="1.65" stroke-linejoin="round"/><path d="M8.9 12 10 20.5h4l1.1-8.5M16.5 5.5l3.5-1.8" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round"/>`,
  simmer: `<path d="M4.5 11.5h15v3a6.5 6.5 0 0 1-13 0v-3Z" fill="#D98A1C" fill-opacity=".22" stroke="currentColor" stroke-width="1.65" stroke-linejoin="round"/><path d="M2.5 11.5h19M8.5 7.5c0-1.4 1.8-1.4 1.8-2.8M13.5 7.5c0-1.4 1.8-1.4 1.8-2.8" stroke="currentColor" stroke-width="1.55" stroke-linecap="round"/>`,
  bake: `<rect x="4" y="5" width="16" height="14" rx="2.5" fill="#E27A53" fill-opacity=".22" stroke="currentColor" stroke-width="1.65"/><rect x="7" y="9" width="10" height="7" rx="1.2" fill="#FDE68A" fill-opacity=".32" stroke="currentColor" stroke-width="1.45"/>`,
  mix: `<path d="M4 12.5h16a8 8 0 0 1-16 0Z" fill="#E5A93B" fill-opacity=".22" stroke="currentColor" stroke-width="1.65" stroke-linejoin="round"/><path d="M13.5 10.5 19.5 3.5M16.8 6l2.7-.8-.8 2.7" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>`,
  pour: `<path d="M5.5 4.5h8.5v5.5a4.5 4.5 0 0 1-9 0V4.5Z" fill="#60A5FA" fill-opacity=".22" stroke="currentColor" stroke-width="1.65" stroke-linejoin="round"/><path d="M14 6.5h2.5a2.5 2.5 0 0 1 0 5H14M9.5 15v2c0 1.8 2.5 1.8 2.5 3.5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>`,
  serve: `<path d="M4 18h16M12 10a8 8 0 0 1 8 8H4a8 8 0 0 1 8-8Z" fill="#52B788" fill-opacity=".22" stroke="currentColor" stroke-width="1.65" stroke-linejoin="round"/><path d="M12 10V7.8M10.2 6.8h3.6" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>`,
  strainer: `<path d="M4 10h12a6 6 0 0 1-12 0Z" fill="#94A3B8" fill-opacity=".26" stroke="currentColor" stroke-width="1.65" stroke-linejoin="round"/><path d="M16 10h5M7.5 13h5M8.5 15.5h3M10 17.5v2" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>`,
  sifter: `<path d="M6 7h12v7a6 6 0 0 1-12 0V7Z" fill="#FDE68A" fill-opacity=".34" stroke="currentColor" stroke-width="1.65" stroke-linejoin="round"/><path d="M6 12h12M9 18.5v1M12 19v1.5M15 18.5v1" stroke="currentColor" stroke-width="1.55" stroke-linecap="round"/>`,
  whisk: `<path d="M17.5 4.5 12 10M12 10c-2.5.5-6.5 4-7 6.5-.4 2 1 3 2.8 2.5 2.5-.6 6-4.5 6.5-7M12 10c-1.5 2-4 5.5-5.5 7.5M12 10c.5 2.5-1.5 6-4.5 8" fill="#F59E0B" fill-opacity=".22" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round"/>`,
  chill: `<path d="M12 3v18M4.5 7.5l15 9M19.5 7.5l-15 9" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/><circle cx="12" cy="12" r="3" fill="#60A5FA" fill-opacity=".35" stroke="currentColor" stroke-width="1.4"/>`,
  pastryPrep: `<rect x="7" y="7" width="10" height="10" rx="2.5" transform="rotate(-45 12 12)" fill="#F4A261" fill-opacity=".28" stroke="currentColor" stroke-width="1.6"/><path d="M5 19l2-2M17 7l2-2" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>`,
  glaze: `<path d="M5 10c0-3 3.1-5.5 7-5.5s7 2.5 7 5.5v2.5c-1.8 0-2 2.5-3.5 2.5s-1.5-2.5-3.5-2.5-2 3.5-3.5 3.5S6.8 12.5 5 12.5V10Z" fill="#D97706" fill-opacity=".30" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><path d="M5 18.5h14" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>`,
  jigger: `<path d="M7.5 4.5h9l-3.5 7.5 3.5 7.5h-9l3.5-7.5-3.5-7.5Z" fill="#94A3B8" fill-opacity=".30" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/>`,
  muddler: `<path d="M16.5 4.5 9 15.5M6.5 18.5c1.5 1 3.8.5 4.8-1l-3.5-2.4c-1 1.5-.8 2.4-1.3 3.4Z" fill="#C08552" fill-opacity=".35" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"/><path d="M4.5 19.5h15" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>`,
  tadka: `<path d="M5 13a4.5 4.5 0 0 0 9 0H5Z" fill="#EAB308" fill-opacity=".34" stroke="currentColor" stroke-width="1.65" stroke-linejoin="round"/><path d="M14 13l5.5-6.5M9.5 6v2M7 7.5l1 1.5M12 7.5l-1 1.5" stroke="currentColor" stroke-width="1.55" stroke-linecap="round"/>`,
  rest: `<path d="M5 12.5h14v3.5a5 5 0 0 1-5 5h-4a5 5 0 0 1-5-5v-3.5Z" fill="#52B788" fill-opacity=".20" stroke="currentColor" stroke-width="1.65" stroke-linejoin="round"/><path d="M4 10.5h16M10 10.5V8.5h4v2" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>`,
  pressure: `<path d="M5 10.5h14v5a5 5 0 0 1-5 5h-4a5 5 0 0 1-5-5v-5Z" fill="#94A3B8" fill-opacity=".28" stroke="currentColor" stroke-width="1.65" stroke-linejoin="round"/><path d="M3.5 10.5h17M10 10.5V8h4v2.5M12 8V5.5M9.5 4.5l1.5 1.5M14.5 4.5 13 6" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>`,
  knead: `<path d="M4.5 15c0-4 3.4-7 7.5-7s7.5 3 7.5 7c0 2.2-1.8 3.5-4.2 3.5H8.7C6.3 18.5 4.5 17.2 4.5 15Z" fill="#E6B980" fill-opacity=".38" stroke="currentColor" stroke-width="1.65" stroke-linejoin="round"/><path d="M9 12.5c1.5 1.2 4.5 1.2 6 0" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>`,
  smoke: `<path d="M4.5 16.5h15M6.5 16.5l1.5 3M17.5 16.5l-1.5 3M8.5 13.5c0-2 2-2.5 2-4.5s-1.5-2.5-1.5-4M13.5 13.5c0-2 2-2.5 2-4.5s-1.5-2.5-1.5-4" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>`,
  lock: `<rect x="6" y="11" width="12" height="9" rx="2.5" fill="currentColor" fill-opacity=".1" stroke="currentColor" stroke-width="1.65"/><path d="M9 11V8a3 3 0 0 1 6 0v3" stroke="currentColor" stroke-width="1.65" stroke-linecap="round"/>`,
  bookmark: `<path d="M6.5 4.5h11v16l-5.5-3.8-5.5 3.8v-16Z" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" fill="none"/>`,
  bookmarkFill: `<path d="M6.5 4.5h11v16l-5.5-3.8-5.5 3.8v-16Z" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" fill="currentColor"/>`
};

export const COLLECTION_ICON: Record<string, string> = {
  All: 'all',
  'Cocktails & Drinks': 'cocktail',
  Desserts: 'cake',
  'Indian Breakfast & Snacks': 'dough',
  'South Indian': 'rice',
  'North Indian': 'flame',
  Paneer: 'paneer',
  'Work Meals': 'bowl',
  Asian: 'chili',
  'Italian & Mediterranean': 'tomato',
  Mexican: 'avocado',
  Brunch: 'egg',
  'Breads & Rice': 'dough',
  'Chutneys, Raitas & Sides': 'herbs',
  'Recipes to Try': 'spice'
};

export function classifyIngredient(text: string): string {
  const t = text.toLowerCase();
  if (/tequila|vodka|bourbon|whiskey|rum|gin|mezcal|liqueur|kahlua|cointreau|bitters|triple sec|aperol|campari|vermouth/.test(t)) return 'spirit';
  if (/espresso|coffee|chai|tea\b/.test(t)) return 'espresso';
  if (/ice\b|crushed ice|chilled/.test(t)) return 'ice';
  if (/chocolate|cocoa|brownie/.test(t)) return 'chocolate';
  if (/mango|berry|berries|strawberry|pineapple|apple|pear|fruit|pomegranate|syrup|agave/.test(t)) return 'berry';
  if (/cake|cookie|cheesecake|biscuit|cream cheese|vanilla|condensed milk|cardamom/.test(t)) return 'cake';
  if (/eggplant|brinjal|baingan/.test(t)) return 'eggplant';
  if (/onion|shallot|scallion|chive/.test(t)) return 'onion';
  if (/tomato|marinara|passata/.test(t)) return 'tomato';
  if (/garlic/.test(t)) return 'garlic';
  if (/ginger/.test(t)) return 'ginger';
  if (/chill?i|jalape|paprika|cayenne|tajin|pepper flake/.test(t)) return 'chili';
  if (/avocado/.test(t)) return 'avocado';
  if (/lemon|lime|orange|citrus/.test(t)) return 'lime';
  if (/egg\b|eggs\b/.test(t)) return 'egg';
  if (/mushroom/.test(t)) return 'mushroom';
  if (/potato|aloo/.test(t)) return 'potato';
  if (/cauliflower|gobi|broccoli/.test(t)) return 'cauliflower';
  if (/paneer|tofu|feta|cheese|parmesan|ricotta|gouda|mozzarella/.test(t)) return 'paneer';
  if (/rice|pulao|quinoa|noodle|pasta|gnocchi|soba|tortellini|vermicelli|poha|semolina|rawa/.test(t)) return 'rice';
  if (/flour|atta|dough|bread|sourdough|tortilla|naan|bagel|wonton|patti|pita|papdi|besan|breadcrumb/.test(t)) return 'dough';
  if (/chickpea|chana|bean|dal|lentil|rajma|moong|urad|toor|pea\b|peas\b/.test(t)) return 'beans';
  if (/curd|yogurt|dahi|cream|milk|buttermilk|mayo/.test(t)) return 'yogurt';
  if (/coconut|nut|peanut|almond|cashew|walnut|pine nut|pistachio|raisin|sesame|tahini/.test(t)) return 'nuts';
  if (/oil|ghee|butter/.test(t)) return 'oil';
  if (/water|broth|stock|vinegar|tamarind|soy sauce|tonic|soda/.test(t)) return 'water';
  if (/coriander|cilantro|mint|curry lea|basil|parsley|dill|spinach|palak|arugula|lettuce|cabbage|methi|leaf|leaves|herb|okra|bhindi|cucumber/.test(t)) return 'herbs';
  if (/salt|sugar|jaggery|honey|maple/.test(t)) return 'salt';
  if (/masala|turmeric|cumin|mustard|amchur|hing|cardamom|cinnamon|spice|clove|pepper|oregano|ajwain|powder|seed|seasoning|zhoug|pesto/.test(t)) return 'spice';
  return 'bowl';
}

export function classifyAction(label: string, kind: 'food' | 'dessert' | 'drink' = 'food'): string {
  const l = label.toLowerCase();

  // 1. COCKTAILS & DRINKS — strictly barware icons only
  if (kind === 'drink') {
    if (/muddle|crush/.test(l)) return 'muddler';
    if (/shake|dry shake/.test(l)) return 'shaker';
    if (/chill|ice|cube|freeze/.test(l)) return 'ice';
    if (/measure|jigger|zest|rim/.test(l)) return 'jigger';
    if (/pour|float|top with|build|stir|steep|brew/.test(l)) return 'pour';
    if (/strain|garnish|express|serve|finish/.test(l)) return 'cocktail';
    return 'shaker';
  }

  // 2. DESSERTS & BAKING — strictly patisserie / baking icons only
  if (kind === 'dessert') {
    if (/sieve|sift|strain|dust/.test(l)) return 'sifter';
    if (/chill|freeze|refrigerate|set|cool|rest/.test(l)) return 'chill';
    if (/bake|oven|preheat|broil|steam/.test(l)) return 'bake';
    if (/drizzle|glaze|caramel|melt|syrup|pour|top/.test(l)) return 'glaze';
    if (/roll|shape|press|cut|slice|line|grease|mold/.test(l)) return 'pastryPrep';
    if (/whisk|whip|beat|fold|mix|cream|blend|puree|stir/.test(l)) return 'whisk';
    if (/serve|plate|garnish|finish/.test(l)) return 'cake';
    if (/roast|simmer|boil|cook|reduce/.test(l)) return 'simmer';
    return 'whisk';
  }

  // 3. SAVORY FOOD / DINNERS — strictly savory kitchen icons only (never cocktail or dessert)
  if (/pressure/.test(l)) return 'pressure';
  if (/smoke|dhungar|char|grill/.test(l)) return 'smoke';
  if (/strain|drain|sieve|rinse|wash/.test(l)) return 'strainer';
  if (/tadka|temper|crackle|splutter|bloom/.test(l)) return 'tadka';
  if (/blend|grind|blitz|puree|mash|crush|pound/.test(l)) return 'blend';
  if (/cut|slice|chop|dice|peel|grate|slit|trim|mince|prep/.test(l)) return 'knife';
  if (/knead|dough|roll|shape|stuff|fill/.test(l)) return 'knead';
  if (/whisk|whip|beat/.test(l)) return 'whisk';
  if (/bake|oven|preheat|broil|roast|air fry|toast/.test(l)) return 'bake';
  if (/soak|rest|cool|marinate|chill|next day/.test(l)) return 'rest';
  if (/simmer|boil|steam|poach|blanch|stew|reduce/.test(l)) return 'simmer';
  if (/pour|drizzle|water|deglaze/.test(l)) return 'pour';
  if (/serve|plate|garnish|finish|assemble|fold & serve/.test(l)) return 'serve';
  if (/mix|fold|toss|coat|spread|layer|dip|stir|combine/.test(l)) return 'mix';
  return 'flame';
}

export const FoodIcon: React.FC<{ name: string; className?: string }> = ({ name, className = 'w-6 h-6 shrink-0' }) => (
  <svg
    className={className}
    viewBox="0 0 24 24"
    aria-hidden="true"
    dangerouslySetInnerHTML={{ __html: ICON_PATHS[name] || ICON_PATHS.bowl }}
  />
);
