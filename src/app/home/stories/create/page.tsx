"use client"

import { useState, useRef, useEffect, useMemo } from "react"
import { useRouter } from "next/navigation"
import { useAuth } from "@/context/AuthContext"
import { createClient } from "@/lib/supabase/client"
import { 
  Image as ImageIcon, 
  Globe, 
  Users, 
  Send,
  Loader2,
  X,
  Move
} from "lucide-react"
import { motion, AnimatePresence } from "framer-motion"
import { 
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger
} from "@/components/ui/dropdown-menu"

export default function CreateStoryPage() {
  const router = useRouter()
  const { user } = useAuth()
  const [content, setContent] = useState("")
  const [mediaFile, setMediaFile] = useState<File | null>(null)
  const [mediaPreview, setMediaPreview] = useState<string | null>(null)
  const [privacy, setPrivacy] = useState<"public" | "friends">("public")
  const [loading, setLoading] = useState(false)
  const [backgroundColor, setBackgroundColor] = useState<string>("bg-green-600")
  const [mediaPosition, setMediaPosition] = useState({ x: 0, y: 0 })
  const [mediaScale, setMediaScale] = useState(1)
  const [textPosition, setTextPosition] = useState({ x: 0, y: 0 })
  const [textScale, setTextScale] = useState(1)
  const [isTextHidden, setIsTextHidden] = useState(false)
  
  const fileInputRef = useRef<HTMLInputElement>(null)
  const textAreaRef = useRef<HTMLTextAreaElement>(null)
  const pinchStartDist = useRef<number | null>(null)
  const initialScale = useRef<number>(1)

  const colorOptions = [
    { name: "Green", class: "bg-green-600", border: "border-green-700" },
    { name: "Deep Green", class: "bg-[#006a4e]", border: "border-green-900" },
    { name: "Teal", class: "bg-teal-600", border: "border-teal-700" },
    { name: "Cyan", class: "bg-cyan-600", border: "border-cyan-700" },
    { name: "Blue", class: "bg-blue-700", border: "border-blue-800" },
    { name: "Indigo", class: "bg-indigo-700", border: "border-indigo-800" },
    { name: "Purple", class: "bg-purple-700", border: "border-purple-800" },
    { name: "Pink", class: "bg-rose-600", border: "border-rose-700" },
    { name: "Red", class: "bg-red-700", border: "border-red-800" },
    { name: "Orange", class: "bg-orange-600", border: "border-orange-700" },
    { name: "Black", class: "bg-neutral-900", border: "border-neutral-950" },
  ]

  useEffect(() => {
    if (textAreaRef.current) {
      textAreaRef.current.style.height = 'auto'
      textAreaRef.current.style.height = textAreaRef.current.scrollHeight + 'px'
    }
  }, [content])

  const handleMediaSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      setMediaFile(file)
      if (file.type.startsWith('video')) {
        const video = document.createElement('video')
        video.preload = 'metadata'
        video.onloadedmetadata = () => {
          window.URL.revokeObjectURL(video.src)
          if (video.duration > 100) {
            alert("Video must be 100 seconds or less")
            setMediaFile(null)
            return
          }
          setMediaPreview(URL.createObjectURL(file))
        }
        video.src = URL.createObjectURL(file)
      } else {
        const reader = new FileReader()
        reader.onloadend = () => {
          setMediaPreview(reader.result as string)
        }
        reader.readAsDataURL(file)
      }
      setIsTextHidden(false)
      setTextPosition({ x: 0, y: -180 })
    }
  }

  const handleUpload = async (postPrivacy: "public" | "friends" = privacy) => {
    if (!user || (!content.trim() && !mediaFile)) return
    setLoading(true)

    try {
      const supabase = createClient()
      let mediaUrl = ""

      if (mediaFile) {
        const fileExt = mediaFile.name.split('.').pop()
        const fileName = `${user.id}/${Date.now()}.${fileExt}`
        
        // Ensure bucket exists or handled by server
        const { error: uploadError } = await supabase.storage
          .from('stories')
          .upload(fileName, mediaFile, {
            cacheControl: '3600',
            upsert: false
          })

        if (uploadError) throw uploadError
        
        const { data: { publicUrl } } = supabase.storage
          .from('stories')
          .getPublicUrl(fileName)
        
        mediaUrl = publicUrl
      }

      const combinedPosition = {
        media: { ...mediaPosition, scale: mediaScale },
        text: textPosition,
        textScale: textScale
      }

      const { data: storyData, error } = await supabase.from('stories').insert({
        user_id: user.id,
        content: isTextHidden ? null : (content.trim() || null),
        image_url: mediaUrl || null,
        media_type: mediaFile ? (mediaFile.type.startsWith('video') ? 'video' : 'image') : 'text',
        privacy: postPrivacy,
        background_color: mediaFile ? null : backgroundColor,
        media_position: combinedPosition
      }).select('id').single()

      if (error) {
        // Fallback for older database schemas without media_position column
        if (error.message?.includes('column "media_position" of relation "stories" does not exist')) {
          const { data: retryData, error: retryError } = await supabase.from('stories').insert({
            user_id: user.id,
            content: isTextHidden ? null : (content.trim() || null),
            image_url: mediaUrl || null,
            media_type: mediaFile ? (mediaFile.type.startsWith('video') ? 'video' : 'image') : 'text',
            privacy: postPrivacy,
            background_color: mediaFile ? null : backgroundColor
          }).select('id').single()
          
          if (retryError) throw retryError
          router.push(`/home/profile?id=${user.id}&viewStory=true&storyId=${retryData.id}`)
          return
        }
        throw error
      }
      router.push(`/home/profile?id=${user.id}&viewStory=true&storyId=${storyData.id}`)
    } catch (error: any) {
      console.error("Error creating story:", error)
      alert("Failed to create story: " + (error.message || "Unknown error"))
    } finally {
      setLoading(false)
    }
  }

  const textStyles = useMemo(() => {
    const len = content.length
    if (mediaPreview) return "text-xl font-bold text-left leading-tight"
    if (len === 0) return "text-4xl font-black text-center"
    if (len <= 50) return "text-[2.75rem] font-black text-center leading-[1.1] tracking-tight"
    if (len <= 120) return "text-3xl font-extrabold text-center leading-tight tracking-tight"
    if (len <= 250) return "text-2xl font-bold text-center leading-snug"
    return "text-lg font-semibold text-left leading-relaxed"
  }, [content, mediaPreview])

  return (
    <div className={`fixed inset-0 ${backgroundColor} z-[150] flex flex-col transition-colors duration-500 overflow-hidden`}>
      <div className="flex-1 relative flex flex-col overflow-hidden">
        <div className="flex-1 flex justify-center items-center p-0">
          <div className="relative w-full h-full overflow-hidden flex flex-col items-center justify-center">
            
            {mediaPreview && (
              <div 
                className="absolute inset-0 cursor-move"
                onTouchStart={(e) => {
                  if (e.touches.length === 2) {
                    const dist = Math.hypot(
                      e.touches[0].pageX - e.touches[1].pageX,
                      e.touches[0].pageY - e.touches[1].pageY
                    )
                    pinchStartDist.current = dist
                    initialScale.current = mediaScale
                  }
                }}
                onTouchMove={(e) => {
                  if (e.touches.length === 2 && pinchStartDist.current !== null) {
                    const dist = Math.hypot(
                      e.touches[0].pageX - e.touches[1].pageX,
                      e.touches[0].pageY - e.touches[1].pageY
                    )
                    const scale = (dist / pinchStartDist.current) * initialScale.current
                    setMediaScale(Math.max(0.1, Math.min(scale, 10)))
                  }
                }}
                onTouchEnd={() => {
                  pinchStartDist.current = null
                }}
              >
                <motion.div 
                  className="w-full h-full"
                  drag
                  dragMomentum={false}
                  onDragEnd={(_, info) => {
                    setMediaPosition(prev => ({
                      x: prev.x + info.offset.x,
                      y: prev.y + info.offset.y
                    }))
                  }}
                  style={{ 
                    scale: mediaScale,
                    x: mediaPosition.x,
                    y: mediaPosition.y
                  }}
                >
                  {mediaFile?.type.startsWith('video') ? (
                    <video src={mediaPreview} className="w-full h-full object-contain pointer-events-none" autoPlay muted loop playsInline />
                  ) : (
                    <img src={mediaPreview} className="w-full h-full object-contain pointer-events-none" alt="" />
                  )}
                </motion.div>
                <button 
                  onClick={() => { setMediaFile(null); setMediaPreview(null); setMediaPosition({ x: 0, y: 0 }); setIsTextHidden(false); }}
                  className="absolute top-24 right-4 p-2.5 bg-black/50 hover:bg-black/70 rounded-full text-white backdrop-blur-xl transition-all z-[70] border border-white/10"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            )}

            {/* Header */}
            <div className="absolute top-0 left-0 right-0 p-4 pt-10 flex items-center justify-between z-[80]">
              <div className="flex items-center gap-3">
                <button onClick={() => router.back()} className="p-2 bg-white/10 backdrop-blur-md rounded-full text-white border border-white/20">
                  <X className="w-6 h-6" />
                </button>
                <div className="flex items-center gap-2">
                  <div className="w-10 h-10 rounded-full overflow-hidden border-2 border-white/60 shadow-xl" onClick={() => router.push(`/home/profile?id=${user?.id}`)}>
                    {user?.profile_picture ? <img src={user.profile_picture} alt="" className="w-full h-full object-cover" /> : <div className="w-full h-full bg-gradient-to-br from-green-400 to-green-600 flex items-center justify-center text-white font-bold text-base">{user?.full_name?.charAt(0)}</div>}
                  </div>
                  <span className="text-sm font-bold text-white drop-shadow-lg tracking-wide">{user?.username || user?.full_name}</span>
                </div>
              </div>

              <div className="flex items-center gap-2.5">
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <button className="w-11 h-11 flex items-center justify-center bg-white/10 backdrop-blur-md rounded-full border border-white/20 text-white shadow-lg transition-all active:scale-95">
                      {privacy === "public" ? <Globe className="w-5.5 h-5.5" /> : <Users className="w-5.5 h-5.5" />}
                    </button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-56 bg-neutral-900/95 backdrop-blur-2xl border-white/10 text-white rounded-3xl p-2.5 shadow-2xl">
                    <DropdownMenuItem onClick={() => setPrivacy("public")} className={`gap-3 py-3.5 px-4 cursor-pointer rounded-2xl focus:bg-white/10 transition-colors ${privacy === 'public' ? 'bg-white/10' : ''}`}>
                      <Globe className="w-4 h-4 text-white/70" />
                      <span className="font-bold text-[10px] uppercase tracking-[0.2em] flex-1">Public</span>
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => setPrivacy("friends")} className={`gap-3 py-3.5 px-4 cursor-pointer rounded-2xl focus:bg-white/10 transition-colors ${privacy === 'friends' ? 'bg-white/10' : ''}`}>
                      <Users className="w-4 h-4 text-white/70" />
                      <span className="font-bold text-[10px] uppercase tracking-[0.2em] flex-1">Friends</span>
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>

                <button onClick={() => fileInputRef.current?.click()} className="w-11 h-11 flex items-center justify-center bg-white/10 backdrop-blur-md rounded-full border border-white/20 text-white shadow-lg transition-all active:scale-95">
                  <ImageIcon className="w-5.5 h-5.5" />
                </button>
                <input type="file" ref={fileInputRef} onChange={handleMediaSelect} accept="image/*,video/*" className="hidden" />

                <button onClick={() => handleUpload()} disabled={loading || (!content.trim() && !mediaFile)} className="w-11 h-11 flex items-center justify-center bg-white text-black rounded-full shadow-2xl transition-all active:scale-95 disabled:opacity-50 disabled:bg-white/20">
                  {loading ? <Loader2 className="w-5.5 h-5.5 animate-spin" /> : <Send className="w-5.5 h-5.5 fill-black" />}
                </button>
              </div>
            </div>

            {/* Text Editor */}
            <motion.div 
              className={`relative z-20 flex flex-col items-center justify-center transition-opacity duration-500 ${isTextHidden ? 'opacity-0 scale-95 pointer-events-none' : 'opacity-100 scale-100'}`}
              drag
              dragMomentum={false}
              onDragEnd={(_, info) => {
                setTextPosition(prev => ({
                  x: prev.x + info.offset.x,
                  y: prev.y + info.offset.y
                }))
              }}
              style={{ 
                scale: textScale,
                width: "fit-content",
                maxWidth: "85vw",
                height: "auto",
                x: textPosition.x,
                y: textPosition.y
              }}
            >
              <textarea
                ref={textAreaRef}
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="Create your story..."
                className={`w-full bg-transparent border-none focus:ring-0 resize-none text-white placeholder:text-white/40 drop-shadow-[0_4px_12px_rgba(0,0,0,0.8)] z-10 text-center transition-all duration-300 overflow-hidden ${textStyles}`}
              />
            </motion.div>

            {/* Color Picker */}
            {!mediaFile && (
              <div className="absolute right-5 bottom-10 flex flex-col z-[80]">
                <div className="flex flex-col gap-3.5 p-2.5 bg-white/10 backdrop-blur-2xl rounded-full border border-white/20 shadow-2xl overflow-y-auto scrollbar-hide max-h-[50vh]">
                  {colorOptions.map((option) => (
                    <button
                      key={option.name}
                      onClick={() => setBackgroundColor(option.class)}
                      className={`w-9 h-9 rounded-full border-2 transition-all ${option.class} ${
                        backgroundColor === option.class ? "scale-125 border-white shadow-xl" : "border-transparent hover:scale-110"
                      }`}
                    />
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
      
      {loading && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-3xl z-[250] flex flex-col items-center justify-center text-white">
          <Loader2 className="w-12 h-12 animate-spin mb-4" />
          <p className="font-black uppercase tracking-[0.5em] text-[10px] animate-pulse">Publishing Story</p>
        </div>
      )}
    </div>
  )
}
