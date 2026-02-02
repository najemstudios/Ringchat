"use client"

import { useEffect, Suspense, useRef, useState } from "react"
import { useRouter, usePathname, useSearchParams } from "next/navigation"
import { useAuth } from "@/context/AuthContext"
import { MessageCircle, Users, BookOpen, Bell, User, Search, Settings } from "lucide-react"
import Link from "next/link"
import { RingchatLogoSmall } from "@/components/RingchatLogo"
import NotificationManager from "@/components/NotificationManager"
import { TopBar } from "@/components/TopBar"
import { BottomNav } from "@/components/BottomNav"
import { SideMenu } from "@/components/SideMenu"

function HomeLayoutContent({ children }: { children: React.ReactNode }) {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const { user, loading } = useAuth()
  const previousPathRef = useRef<string | null>(null)
  
    const isStoryView = pathname === "/home" && searchParams.get("view") !== "preview"
    const isChatPage = pathname.startsWith("/home/chat/")
    const isPostPage = pathname.includes("/post/")
    const isChatsPage = pathname === "/home/chats"

    const isStoryCreatePage = pathname.startsWith("/home/stories/create")

    useEffect(() => {

    if (!loading && !user) {
      router.push("/login")
    }
  }, [user, loading, router])

  useEffect(() => {
    if (pathname !== "/home" && !pathname.startsWith("/home?")) {
      previousPathRef.current = pathname
    }
  }, [pathname])

  useEffect(() => {
    const handlePopState = () => {
      const currentPath = window.location.pathname
      const currentSearch = window.location.search
      
      if (currentPath === "/home" && !currentSearch.includes("view=preview")) {
        if (previousPathRef.current && previousPathRef.current !== "/home") {
          router.replace(previousPathRef.current)
        } else {
          router.replace("/home/chats")
        }
      }
    }

    window.addEventListener("popstate", handlePopState)
    return () => window.removeEventListener("popstate", handlePopState)
  }, [router])

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="animate-pulse">
          <RingchatLogoSmall size={64} />
        </div>
      </div>
    )
  }

  if (!user) return null

    const showTopBar = isChatsPage || pathname === "/home/friends" || (pathname === "/home" && !isStoryView) || pathname === "/home/notifications" || pathname === "/home/stories"
    const isSimplifiedTopBar = pathname === "/home/friends" || (pathname === "/home" && !isStoryView) || pathname === "/home/notifications" || pathname === "/home/stories"
    const showBottomNav = !isChatPage && !isPostPage && !isStoryView && !isStoryCreatePage

      return (
        <div className="min-h-screen bg-background flex flex-col w-full relative">
          <NotificationManager />
          <SideMenu />
          
          {showTopBar && <TopBar />}


        <main className={`flex-1 ${showTopBar ? (isSimplifiedTopBar ? 'pt-14' : 'pt-16') : 'pt-0'} ${showBottomNav ? 'pb-14' : 'pb-0'} min-h-screen`}>
          {children}
        </main>

        {showBottomNav && <BottomNav />}
      </div>
    )

}

export default function HomeLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="animate-pulse">
          <RingchatLogoSmall size={64} />
        </div>
      </div>
    }>
      <HomeLayoutContent>{children}</HomeLayoutContent>
    </Suspense>
  )
}
