"use client"

import { AuthProvider } from "@/context/AuthContext"
import { ThemeProvider } from "@/context/ThemeContext"
import { PushNotificationProvider } from "@/context/PushNotificationContext"
import { MenuProvider } from "@/context/MenuContext"
import { ReactNode } from "react"

export function Providers({ children }: { children: ReactNode }) {
  return (
    <ThemeProvider>
      <AuthProvider>
        <MenuProvider>
          <PushNotificationProvider>
            {children}
          </PushNotificationProvider>
        </MenuProvider>
      </AuthProvider>
    </ThemeProvider>
  )
}
