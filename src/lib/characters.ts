// Living-influencer character library (43 characters).
// Single source of truth — used by InfluencerStudio (Create), Discover and
// the episode views. Cards show the cool name; region stays for prompt
// context only. Portraits live in public/characters/{girls,boys,daily,trained}/.
export interface Character {
  id: string;
  name: string;
  region: string;
  gender: 'girls' | 'boys';
  file: string;
}

export const CHARACTERS: Character[] = [
  // Girls (preset looks)
  { id: 'indian', name: 'Aanya', region: 'India', gender: 'girls', file: '/characters/girls/indian.jpg' },
  { id: 'chinese', name: 'Lina', region: 'China', gender: 'girls', file: '/characters/girls/chinese.jpg' },
  { id: 'japanese', name: 'Sakura', region: 'Japan', gender: 'girls', file: '/characters/girls/japanese.jpg' },
  { id: 'american', name: 'Aria', region: 'USA', gender: 'girls', file: '/characters/girls/american.jpg' },
  { id: 'french', name: 'Camille', region: 'France', gender: 'girls', file: '/characters/girls/french.jpg' },
  { id: 'german', name: 'Lena', region: 'Germany', gender: 'girls', file: '/characters/girls/german.jpg' },
  { id: 'british', name: 'Amelia', region: 'UK', gender: 'girls', file: '/characters/girls/british.jpg' },
  { id: 'spanish', name: 'Valentina', region: 'Spain', gender: 'girls', file: '/characters/girls/spanish.jpg' },
  { id: 'turkish', name: 'Selin', region: 'Turkey', gender: 'girls', file: '/characters/girls/turkish.jpg' },
  { id: 'egyptian', name: 'Nour', region: 'Egypt', gender: 'girls', file: '/characters/girls/egyptian.jpg' },
  { id: 'greek', name: 'Daphne', region: 'Greece', gender: 'girls', file: '/characters/girls/greek.jpg' },
  { id: 'mexican', name: 'Camila', region: 'Mexico', gender: 'girls', file: '/characters/girls/mexican.jpg' },
  { id: 'russian', name: 'Anastasia', region: 'Russia', gender: 'girls', file: '/characters/girls/russian.jpg' },
  { id: 'middleeastern', name: 'Yasmin', region: 'Middle East', gender: 'girls', file: '/characters/girls/middleeastern.jpg' },
  { id: 'african', name: 'Amara', region: 'Africa', gender: 'girls', file: '/characters/girls/african.jpg' },
  { id: 'asian', name: 'Hana', region: 'East Asia', gender: 'girls', file: '/characters/girls/asian.jpg' },
  { id: 'scandinavian', name: 'Freya', region: 'Scandinavia', gender: 'girls', file: '/characters/girls/scandinavian.jpg' },
  { id: 'latina', name: 'Isabella', region: 'Latin America', gender: 'girls', file: '/characters/girls/latina.jpg' },
  // Boys (preset looks)
  { id: 'indian', name: 'Arjun', region: 'India', gender: 'boys', file: '/characters/boys/indian.jpg' },
  { id: 'european', name: 'Luca', region: 'Italy', gender: 'boys', file: '/characters/boys/european.jpg' },
  { id: 'latin', name: 'Rafael', region: 'Brazil', gender: 'boys', file: '/characters/boys/latin.jpg' },
  { id: 'african', name: 'Chidi', region: 'Nigeria', gender: 'boys', file: '/characters/boys/african.jpg' },
  { id: 'asian', name: 'Junho', region: 'South Korea', gender: 'boys', file: '/characters/boys/asian.jpg' },
  { id: 'middleeastern', name: 'Khalid', region: 'UAE', gender: 'boys', file: '/characters/boys/middleeastern.jpg' },
  { id: 'chinese', name: 'Wei', region: 'China', gender: 'boys', file: '/characters/boys/chinese.jpg' },
  { id: 'japanese', name: 'Kenji', region: 'Japan', gender: 'boys', file: '/characters/boys/japanese.jpg' },
  { id: 'american', name: 'Ethan', region: 'USA', gender: 'boys', file: '/characters/boys/american.jpg' },
  { id: 'russian', name: 'Dmitri', region: 'Russia', gender: 'boys', file: '/characters/boys/russian.jpg' },
  // Daily forge characters (girls) — portraits from the daily AI forge
  { id: 'veera', name: 'Veera', region: 'India', gender: 'girls', file: '/characters/trained/veera.jpg' },
  { id: 'yuki', name: 'Yuki', region: 'Japan', gender: 'girls', file: '/characters/trained/yuki.jpg' },
  { id: 'elena', name: 'Elena', region: 'Europe', gender: 'girls', file: '/characters/daily/elena.jpg' },
  { id: 'anaya', name: 'Anaya', region: 'India', gender: 'girls', file: '/characters/daily/anaya.jpg' },
  { id: 'mina', name: 'Mina', region: 'South Korea', gender: 'girls', file: '/characters/daily/mina.jpg' },
  { id: 'sofia', name: 'Sofia', region: 'Europe', gender: 'girls', file: '/characters/trained/sofia.jpg' },
  { id: 'zara', name: 'Zara', region: 'Brazil', gender: 'girls', file: '/characters/daily/zara.jpg' },
  { id: 'ava', name: 'Ava', region: 'USA', gender: 'girls', file: '/characters/daily/ava.jpg' },
  { id: 'nia', name: 'Nia', region: 'East Africa', gender: 'girls', file: '/characters/daily/nia.jpg' },
  { id: 'layla', name: 'Layla', region: 'Middle East', gender: 'girls', file: '/characters/daily/layla.jpg' },
  { id: 'mali', name: 'Mali', region: 'Thailand', gender: 'girls', file: '/characters/daily/mali.jpg' },
  { id: 'elin', name: 'Elin', region: 'Sweden', gender: 'girls', file: '/characters/daily/elin.jpg' },
  // Daily forge characters (boys)
  { id: 'kofi', name: 'Kofi', region: 'Africa', gender: 'boys', file: '/characters/daily/kofi.jpg' },
  { id: 'omar', name: 'Omar', region: 'Middle East', gender: 'boys', file: '/characters/daily/omar.jpg' },
  { id: 'diego', name: 'Diego', region: 'Latin America', gender: 'boys', file: '/characters/daily/diego.jpg' },
];

export function findCharacter(characterId: string): Character | undefined {
  return CHARACTERS.find(c => `${c.gender}-${c.id}` === characterId || c.id === characterId);
}

/** Stable key for a character across the app (gender + id, since ids repeat across genders). */
export function characterKey(c: Pick<Character, 'gender' | 'id'>): string {
  return `${c.gender}-${c.id}`;
}
