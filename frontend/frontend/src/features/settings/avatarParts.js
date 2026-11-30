// Options for the avatar editor. The colors here are artwork colors, not theme colors.
export const backgrounds = [
  { id: 'sky', label: 'Sky', color: '#9ad0f5' },
  { id: 'mint', label: 'Mint', color: '#a8e6cf' },
  { id: 'sunset', label: 'Sunset', color: '#ffb48f' },
  { id: 'lavender', label: 'Lavender', color: '#cdb4f6' },
  { id: 'rose', label: 'Rose', color: '#f7a8b8' },
  { id: 'lemon', label: 'Lemon', color: '#f9e79f' },
  { id: 'slate', label: 'Slate', color: '#8795a1' },
  { id: 'night', label: 'Night', color: '#2d3a5a' },
]

export const skinColors = [
  { id: 'light', label: 'Light', color: '#f8d9c0' },
  { id: 'peach', label: 'Peach', color: '#f1c27d' },
  { id: 'tan', label: 'Tan', color: '#d9a066' },
  { id: 'brown', label: 'Brown', color: '#a56b3f' },
  { id: 'dark', label: 'Dark', color: '#6b4226' },
  { id: 'green', label: 'Green', color: '#8fd19e' },
]

export const hairColors = [
  { id: 'black', label: 'Black', color: '#1f1a17' },
  { id: 'brown', label: 'Brown', color: '#5a3a22' },
  { id: 'blonde', label: 'Blonde', color: '#e0b851' },
  { id: 'red', label: 'Red', color: '#b5481f' },
  { id: 'blue', label: 'Blue', color: '#3a6fd8' },
  { id: 'pink', label: 'Pink', color: '#e86aa6' },
]

export const topColors = [
  { id: 'red', label: 'Red', color: '#d9534f' },
  { id: 'blue', label: 'Blue', color: '#3b82c4' },
  { id: 'green', label: 'Green', color: '#4caf75' },
  { id: 'purple', label: 'Purple', color: '#8e63c9' },
  { id: 'yellow', label: 'Yellow', color: '#f0c24b' },
  { id: 'gray', label: 'Gray', color: '#7b8794' },
  { id: 'pink', label: 'Pink', color: '#e86aa6' },
]

export const tops = [
  { id: 'tee', label: 'T-shirt' },
  { id: 'hoodie', label: 'Hoodie' },
  { id: 'stripes', label: 'Stripes' },
  { id: 'suit', label: 'Suit' },
  { id: 'tank', label: 'Tank top' },
]

export const bottoms = [
  { id: 'shorts', label: 'Shorts' },
  { id: 'jeans', label: 'Jeans' },
  { id: 'skirt', label: 'Skirt' },
  { id: 'sweatpants', label: 'Sweatpants' },
]

export const hairStyles = [
  { id: 'none', label: 'Bald' },
  { id: 'short', label: 'Short' },
  { id: 'long', label: 'Long' },
  { id: 'spiky', label: 'Spiky' },
  { id: 'bun', label: 'Bun' },
  { id: 'afro', label: 'Afro' },
  { id: 'pigtails', label: 'Pigtails' },
]

export const mouths = [
  { id: 'smile', label: 'Smile' },
  { id: 'grin', label: 'Grin' },
  { id: 'neutral', label: 'Neutral' },
  { id: 'surprised', label: 'Surprised' },
  { id: 'mustache', label: 'Mustache' },
]

export const eyeStyles = [
  { id: 'round', label: 'Round' },
  { id: 'happy', label: 'Happy' },
  { id: 'sleepy', label: 'Sleepy' },
  { id: 'wink', label: 'Wink' },
  { id: 'glasses', label: 'Glasses' },
  { id: 'shades', label: 'Shades' },
]

export const hats = [
  { id: 'none', label: 'No hat' },
  { id: 'cap', label: 'Cap' },
  { id: 'beanie', label: 'Beanie' },
  { id: 'crown', label: 'Crown' },
  { id: 'tophat', label: 'Top hat' },
  { id: 'wizard', label: 'Wizard hat' },
]

export const rightHands = [
  { id: 'none', label: 'Empty' },
  { id: 'sword', label: 'Sword' },
  { id: 'wand', label: 'Wand' },
  { id: 'balloon', label: 'Balloon' },
  { id: 'flower', label: 'Flower' },
]

export const leftHands = [
  { id: 'none', label: 'Empty' },
  { id: 'shield', label: 'Shield' },
  { id: 'book', label: 'Book' },
  { id: 'cup', label: 'Coffee' },
  { id: 'phone', label: 'Phone' },
]

// An outfit changes several parts at once.
export const outfits = [
  {
    id: 'wizard',
    label: 'Wizard',
    set: { hat: 'wizard', top: 'hoodie', topColor: 'purple', bottom: 'jeans', rightHand: 'wand', leftHand: 'book' },
  },
  {
    id: 'knight',
    label: 'Knight',
    set: { hat: 'none', top: 'hoodie', topColor: 'gray', bottom: 'sweatpants', rightHand: 'sword', leftHand: 'shield' },
  },
  {
    id: 'king',
    label: 'King',
    set: { hat: 'crown', top: 'suit', bottom: 'jeans', rightHand: 'none', leftHand: 'none' },
  },
  {
    id: 'gardener',
    label: 'Gardener',
    set: { hat: 'beanie', top: 'tee', topColor: 'green', bottom: 'shorts', rightHand: 'flower', leftHand: 'none' },
  },
  {
    id: 'party',
    label: 'Party',
    set: { hat: 'cap', top: 'stripes', topColor: 'red', bottom: 'shorts', rightHand: 'balloon', leftHand: 'none', mouth: 'grin' },
  },
  {
    id: 'student',
    label: 'Student',
    set: { hat: 'none', top: 'hoodie', topColor: 'blue', bottom: 'jeans', rightHand: 'none', leftHand: 'book', eyes: 'glasses' },
  },
  {
    id: 'chill',
    label: 'Chill',
    set: { hat: 'none', top: 'hoodie', topColor: 'gray', bottom: 'sweatpants', rightHand: 'none', leftHand: 'cup', eyes: 'shades' },
  },
  {
    id: 'fancy',
    label: 'Fancy',
    set: { hat: 'tophat', top: 'suit', bottom: 'jeans', rightHand: 'none', leftHand: 'none', mouth: 'mustache' },
  },
  {
    id: 'princess',
    label: 'Princess',
    set: { hat: 'crown', top: 'tee', topColor: 'pink', bottom: 'skirt', rightHand: 'flower', leftHand: 'none', mouth: 'smile', eyes: 'happy' },
  },
  {
    id: 'fairy',
    label: 'Fairy',
    set: { hat: 'none', top: 'tank', topColor: 'pink', bottom: 'skirt', rightHand: 'wand', leftHand: 'none', mouth: 'smile', eyes: 'happy' },
  },
  {
    id: 'popstar',
    label: 'Pop Star',
    set: { hat: 'cap', top: 'stripes', topColor: 'pink', bottom: 'skirt', rightHand: 'balloon', leftHand: 'none', mouth: 'grin' },
  },
]

export const defaultAvatar = {
  background: 'sky',
  skin: 'tan',
  hairStyle: 'short',
  hairColor: 'brown',
  top: 'tee',
  topColor: 'blue',
  bottom: 'jeans',
  mouth: 'smile',
  eyes: 'round',
  hat: 'none',
  rightHand: 'none',
  leftHand: 'none',
}

export function findColor(list, id) {
  return list.find((item) => item.id === id).color
}
