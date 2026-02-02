"use client"

import { usePathname, useRouter, useSearchParams } from "next/navigation"
import Link from "next/link"
import { MessageCircle, Users, BookOpen, Bell, User } from "lucide-react"

const navItems = [
  { href: "/home/chats", icon: MessageCircle, label: "Chats" },
  { href: "/home/friends", icon: Users, label: "Friends" },
  { href: "/home", icon: BookOpen, label: "Stories" },
  { href: "/home/notifications", icon: Bell, label: "Alerts" },
  { href: "/home/profile", icon: User, label: "Profile" },
]

export function BottomNav() {
  const pathname = usePathname()
  const router = useRouter()
  const searchParams = useSearchParams()
  
  const isStoryView = pathname === "/home" && searchParams.get("view") !== "preview"

  return (
    <nav className="fixed bottom-0 left-0 right-0 w-full bg-background/95 backdrop-blur-md border-t border-border z-[110] h-14 transition-all duration-200">
      <div className="flex items-center w-full h-full">
        {navItems.map(({ href, icon: Icon, label }) => {
          const isStoriesButton = label === "Stories"
          const isActive = isStoriesButton 
            ? (pathname === "/home") 
            : pathname.startsWith(href) && href !== "/home"
          
          const handleClick = (e: React.MouseEvent) => {
            if (isStoriesButton) {
              e.preventDefault()
              router.push('/home?view=preview')
            }
          }
          
          return (
            <Link
              key={href}
              href={href}
              onClick={handleClick}
              className={`flex-1 flex flex-col items-center justify-center gap-1 h-full transition-all duration-200 ${
                isActive 
                  ? "text-green-600 bg-green-500/10" 
                  : "text-muted-foreground hover:text-foreground hover:bg-muted/50 active:scale-95"
              }`}
            >
              <Icon className={`w-5 h-5 transition-transform duration-200 ${isActive ? "fill-current" : ""}`} strokeWidth={isActive ? 2.5 : 1.5} />
              <span className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider">{label}</span>
            </Link>
          )
        })}
      </div>
    </nav>
  )
}
