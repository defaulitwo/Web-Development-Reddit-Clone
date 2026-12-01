export function serializeUserPublic(user) {
  // strips fields we don't want to return in public api responses from the user object
  if (!user.isDeleted)
    return {
      id: user.id,
      username: user.username,
    }
  else
    return {
      id: user.id,
      username: '[deleted user]'
    }
}

export function serializeUserSelf(user) {
  return {
    id: user.id,
    username: user.username,
    email: user.email,
    createdAt: user.createdAt,
  }
}