function Avatar({ user, size = 40 }) {
  const style = { width: size, height: size, fontSize: size / 2 }

  if (user.avatarUrl) {
    return (
      <img
        src={user.avatarUrl}
        alt={user.username}
        style={style}
        className="rounded-full object-cover"
      />
    )
  }

  return (
    <div
      style={style}
      className="flex items-center justify-center rounded-full bg-primary font-bold uppercase text-white"
    >
      {user.username.charAt(0)}
    </div>
  )
}

export default Avatar
