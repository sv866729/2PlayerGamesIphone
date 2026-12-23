// The game list. To add a game: create games/<id>.js and add an entry here.
// players: 2 = head to head on one phone, 1 = single player.
// art: the inside of a 320x172 SVG. Keep the bottom-left clear for the name.
export const games = [
  {
    id: 'air-hockey',
    name: 'Air Hockey',
    players: 2,
    art: `<rect width="320" height="172" fill="#2b8be6"/>
      <path d="M190 0H320V172H140Z" fill="#f4503f"/>
      <path d="M190 0L140 172" stroke="#fff" stroke-width="5"/>
      <circle cx="88" cy="58" r="33" fill="#14599c"/><circle cx="88" cy="58" r="14" fill="#7fc0ff"/>
      <circle cx="254" cy="106" r="33" fill="#a92a1d"/><circle cx="254" cy="106" r="14" fill="#ffa79d"/>
      <circle cx="174" cy="66" r="18" fill="#12201d"/>`,
  },
  {
    id: 'snake',
    name: 'Snake',
    players: 1,
    art: `<rect width="320" height="172" fill="#7a4fc9"/>
      <path d="M-10 48H106V96H190V40H242" fill="none" stroke="#c6f04d" stroke-width="28" stroke-linecap="round" stroke-linejoin="round"/>
      <circle cx="240" cy="34" r="3.5" fill="#26123f"/><circle cx="240" cy="46" r="3.5" fill="#26123f"/>
      <circle cx="286" cy="40" r="13" fill="#ff6b5b"/>`,
  },
];

export const gameFile = (id) => `games/${id}.js`;
