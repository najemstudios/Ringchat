"use client"

import { RingchatLogoSmall } from "@/components/RingchatLogo"
import { usePathname } from "next/navigation"
import { Search, Settings, Plus, Menu } from "lucide-react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useMenu } from "@/context/MenuContext"

export function TopBar() {
  const pathname = usePathname()
  const router = useRouter()
  const { openMenu } = useMenu()
  
    const getTitle = () => {
      if (pathname === "/home/friends") return "Friends"
      if (pathname === "/home" || pathname === "/home/stories") return "Stories"
      if (pathname === "/home/notifications") return "Alerts"
      if (pathname === "/home/chats") return "Chats"
      return null
    }


  const title = getTitle()

  return (
    <header className={`fixed top-0 left-0 right-0 ${title ? 'h-14' : 'h-16'} bg-background/95 backdrop-blur-md border-b border-border z-[110] flex items-center justify-between px-4`}>
      <div className="flex items-center gap-3">
        {title ? (
          <h1 className="text-xl font-bold font-syne">{title}</h1>
        ) : (
          <div className="flex items-center gap-2">
            <RingchatLogoSmall size={32} />
            <span className="text-xl font-bold font-syne text-green-600">Ringchat</span>
          </div>
        )}
      </div>

        <div className="flex items-center gap-2">
          {(pathname === "/home" || pathname === "/home/chats" || pathname === "/home/friends" || pathname === "/home/notifications") && (
            <div className="flex items-center gap-2">
              {pathname === "/home" && (
                <button 
                  onClick={() => router.push('/home/stories/create')}
                  className="flex items-center gap-2 px-3 py-1.5 hover:bg-muted rounded-full transition-all active:scale-95 group border border-border/50"
                >
                  <Plus className="w-6 h-6 text-foreground" strokeWidth={2.5} />
                  <span className="text-xs font-black uppercase tracking-widest text-foreground hidden xs:inline">Create story</span>
                </button>
              )}
              <Link href="/home/search" className="p-2 rounded-xl hover:bg-green-100 dark:hover:bg-green-900/30 transition-all active:scale-95 group">
                <Search className="w-6 h-6 text-foreground group-hover:text-green-600 transition-colors" strokeWidth={2} />
              </Link>
              <Link href="/home/settings" className="p-2 rounded-xl hover:bg-green-100 dark:hover:bg-green-900/30 transition-all active:scale-95 group">
                <Settings className="w-6 h-6 text-foreground group-hover:text-green-600 transition-colors" strokeWidth={2} />
              </Link>
            </div>
          )}

          <button 
            onClick={openMenu}
            className="p-2 -mr-2 rounded-xl hover:bg-muted transition-colors active:scale-95"
          >
            <Menu className="w-6 h-6 text-foreground" />
          </button>
        </div>
    </header>
  )
}
