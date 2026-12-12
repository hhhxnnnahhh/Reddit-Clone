import { useState } from 'react'
import { Outlet } from 'react-router-dom'
import Navbar from './Navbar'
import LeftSidebar from './LeftSidebar'
import RightSidebar from './RightSidebar'
import TrophyToast from '../features/trophies/TrophyToast'
import { LoginPromptProvider } from '../features/auth/LoginPrompt'
import ChatbotWidget from '../components/ChatbotWidget'
import PostPreferenceNotice from '../features/posts/PostPreferenceNotice'

function Layout() {
  const [sidebarOpen, setSidebarOpen] = useState(true)

  return (
    <LoginPromptProvider>
      <PostPreferenceNotice>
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
          <ChatbotWidget />
        </div>
      </PostPreferenceNotice>
    </LoginPromptProvider>
  )
}

export default Layout
