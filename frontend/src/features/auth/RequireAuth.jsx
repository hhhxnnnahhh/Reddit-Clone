import { Navigate, Outlet, useLocation } from 'react-router-dom'

function RequireAuth() {
  const { pathname, search } = useLocation()
  if (!localStorage.getItem('token')) {
    return <Navigate to="/login" state={{ from: pathname + search }} replace />
  }
  return <Outlet />
}

export default RequireAuth
