// Image files live in public/avatars/ and are served at /avatars/<file name>.
// Add or rename entries here to match the files you put in that folder.
const FOLDER = '/avatars/'

export const presetGroups = [
  {
    title: 'Default',
    urls: ['avatar_default_0.svg', 'avatar_default_1.svg', 'avatar_default_2.svg', 'avatar_default_3.svg'].map(
      (file) => FOLDER + file
    ),
  },
  {
    title: 'Fun & Wacky',
    urls: ['avatar_fun_1.svg', 'avatar_fun_2.svg', 'avatar_fun_3.svg'].map((file) => FOLDER + file),
  },
  {
    title: 'Seasonal',
    urls: ['avatar_seasonal_1.svg', 'avatar_seasonal_2.svg'].map((file) => FOLDER + file),
  },
]
