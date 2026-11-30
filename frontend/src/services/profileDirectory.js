import { mockUsers } from '../data/mockUsers'
import { listMockProfiles } from '../mocks/db'

export function getProfiles() {
  return [...listMockProfiles(), ...mockUsers]
}

export function findProfile(username) {
  const query = username.toLowerCase()
  return getProfiles().find((profile) => profile.username.toLowerCase() === query)
}
