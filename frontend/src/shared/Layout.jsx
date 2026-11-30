import { useState } from 'react'
import { Outlet } from 'react-router-dom'
import Navbar from './Navbar'
import LeftSidebar from './LeftSidebar'
import RightSidebar from './RightSidebar'
import TrophyToast from '../features/trophies/TrophyToast'

function Layout() {
  const [sidebarOpen, setSidebarOpen] = useState(true)

  return (
    <div className="min-h-screen bg-page">
      <Navbar />
      <div className="flex pt-14">
        <LeftSidebar open={sidebarOpen} onToggle={() => setSidebarOpen(!sidebarOpen)} />
        <div className="mx-auto flex w-full min-w-0 max-w-5xl gap-6 px-4 py-4">
          <main className="min-w-0 flex-1">
            <Outlet />
          </main>
          <RightSidebar />
        </div>
      </div>
      <TrophyToast />
    </div>
  )
}

export default Layout
