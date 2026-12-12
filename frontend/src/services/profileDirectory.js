import { mockUsers } from '../data/mockUsers'

export function getProfiles() {
  return mockUsers
}

export function findProfile(username) {
  const query = username.toLowerCase()
  return getProfiles().find((profile) => profile.username.toLowerCase() === query)
}
