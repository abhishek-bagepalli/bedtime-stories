// Recordings live in public/audio. Paths use BASE_URL so they work locally and on GitHub Pages.
const audio = (path) => `${import.meta.env.BASE_URL}audio/${path}`

export const stories = [
  {
    id: 'krishna-birth',
    title: "Krishna's Birth",
    genre: 'Mythology',
    description: 'The story of how Krishna came into the world, told in three voice notes.',
    duration: '12 min',
    art: 'moon',
    recordings: [
      { label: 'Part 1', src: audio('krishna-birth/krishna-birth-1.mp4') },
      { label: 'Part 2', src: audio('krishna-birth/krishna-birth-2.mp4') },
      { label: 'Part 3', src: audio('krishna-birth/krishna-birth-3.mp4') },
    ],
  },
  {
    id: 'tigers-tale',
    title: "The Tiger's Tale",
    genre: 'Adventure',
    description: 'A tiger’s story, told in four voice notes that play one after another.',
    duration: '6 min',
    art: 'forest',
    recordings: [
      { label: 'Part 1', src: audio('tigers-tale/tigers-tale-1.mp4') },
      { label: 'Part 2', src: audio('tigers-tale/tigers-tale-2.mp4') },
      { label: 'Part 3', src: audio('tigers-tale/tigers-tale-3.mp4') },
      { label: 'Part 4', src: audio('tigers-tale/tigers-tale-4.mp4') },
    ],
  },
]

export const thoughts = [
  {
    id: 'small-things',
    title: 'The little things',
    date: 'A note for a quiet evening',
    description: 'A space for the passing thoughts, tiny observations, and things worth telling you.',
    recordings: [],
  },
  {
    id: 'today',
    title: 'Something from today',
    date: 'Whenever you feel like listening',
    description: 'A little voice note from the author, saved here for later.',
    recordings: [],
  },
]
