export function validateProfile({ displayName, bio }) {
  const errors = {}

  if (displayName.length > 30) {
    errors.displayName = 'Display name must be 30 characters or less'
  }
  if (bio.length > 200) {
    errors.bio = 'Bio must be 200 characters or less'
  }

  return errors
}
