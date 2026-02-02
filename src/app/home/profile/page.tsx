"use client"

import { useState, useEffect, useRef, useCallback, Suspense } from "react"
import { useSearchParams, useRouter } from "next/navigation"
import { useAuth } from "@/context/AuthContext"
import { createClient } from "@/lib/supabase/client"
import { 
  BookOpen, 
  Bookmark, 
  Upload, 
  Plus, 
  Loader2, 
  Trash2, 
  MessageCircle,
  ArrowLeft,
  User,
  MapPin,
  Phone,
  Mail,
  Globe,
  X,
  Heart,
  Share2,
  Send,
  Eye,
  ChevronLeft,
  ChevronRight,
  Users,
  Bell,
  MoreVertical,
  Info,
  Pause,
  Play,
  Pin,
  Search,
  Settings,
  Ban,
  UserMinus,
  Calendar,
  AtSign,
  Cake,
  Menu
} from "lucide-react"
import { motion, AnimatePresence } from "framer-motion"
import { FaFacebook, FaInstagram, FaTwitter, FaLinkedin, FaGithub, FaTiktok, FaYoutube } from "react-icons/fa"
import { toast } from "sonner"
import { useMenu } from "@/context/MenuContext"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"

const COUNTRIES = [
  { name: "Bangladesh", code: "+880", flag: "🇧🇩" },
  { name: "India", code: "+91", flag: "🇮🇳" },
  { name: "United States", code: "+1", flag: "🇺🇸" },
  { name: "United Kingdom", code: "+44", flag: "🇬🇧" },
  { name: "Canada", code: "+1", flag: "🇨🇦" },
  { name: "Australia", code: "+61", flag: "🇦🇺" },
  { name: "Germany", code: "+49", flag: "🇩🇪" },
  { name: "France", code: "+33", flag: "🇫🇷" },
  { name: "Japan", code: "+81", flag: "🇯🇵" },
  { name: "China", code: "+86", flag: "🇨🇳" },
  { name: "Brazil", code: "+55", flag: "🇧🇷" },
  { name: "Pakistan", code: "+92", flag: "🇵🇰" },
  { name: "Indonesia", code: "+62", flag: "🇮🇩" },
  { name: "Nigeria", code: "+234", flag: "🇳🇬" },
  { name: "Russia", code: "+7", flag: "🇷🇺" },
  { name: "Mexico", code: "+52", flag: "🇲🇽" },
  { name: "Philippines", code: "+63", flag: "🇵🇭" },
  { name: "Egypt", code: "+20", flag: "🇪🇬" },
  { name: "Vietnam", code: "+84", flag: "🇻🇳" },
  { name: "Turkey", code: "+90", flag: "🇹🇷" },
  { name: "Iran", code: "+98", flag: "🇮🇷" },
  { name: "Thailand", code: "+66", flag: "🇹🇭" },
  { name: "South Korea", code: "+82", flag: "🇰🇷" },
  { name: "Italy", code: "+39", flag: "🇮🇹" },
  { name: "Spain", code: "+34", flag: "🇪🇸" },
  { name: "Saudi Arabia", code: "+966", flag: "🇸🇦" },
  { name: "UAE", code: "+971", flag: "🇦🇪" },
  { name: "Malaysia", code: "+60", flag: "🇲🇾" },
  { name: "Singapore", code: "+65", flag: "🇸🇬" },
  { name: "Nepal", code: "+977", flag: "🇳🇵" },
  { name: "Sri Lanka", code: "+94", flag: "🇱🇰" },
  { name: "South Africa", code: "+27", flag: "🇿🇦" },
  { name: "Netherlands", code: "+31", flag: "🇳🇱" },
  { name: "Poland", code: "+48", flag: "🇵🇱" },
  { name: "Argentina", code: "+54", flag: "🇦🇷" },
]
import Link from "next/link"
import { 
  AlertDialog, 
  AlertDialogAction, 
  AlertDialogCancel, 
  AlertDialogContent, 
  AlertDialogDescription, 
  AlertDialogFooter, 
  AlertDialogHeader, 
  AlertDialogTitle, 
  AlertDialogTrigger 
} from "@/components/ui/alert-dialog"

interface Stats {
  friends: number
  followers: number
  following: number
}

interface Story {
  id: string
  image_url: string | null
  content: string | null
  media_type: string
  created_at: string
  background_color?: string | null
    media_position?: {
      media?: { x: number, y: number },
      text?: { x: number, y: number },
      textScale?: number,
      textWidth?: number,
      textHeight?: number,
      x?: number, // Legacy support
      y?: number  // Legacy support
    }

}

interface Comment {
  id: string
  story_id: string
  user_id: string
  comment_text: string
  parent_id: string | null
  created_at: string
  is_pinned?: boolean
  user: {
    full_name: string
    username: string
    profile_picture: string
  }
}

interface SocialLinks {
  facebook?: string
  instagram?: string
  twitter?: string
  linkedin?: string
  github?: string
  tiktok?: string
  youtube?: string
  website?: string
}

interface UserData {
  id: string
  full_name: string
  username: string
  profile_picture: string | null
  bio: string | null
  address?: string | null
  phone?: string | null
  email?: string | null
  gender?: string | null
  date_of_birth?: string | null
  social_links?: SocialLinks | null
}

const renderTextWithMentions = (text: string, userMap: Record<string, string> = {}) => {
  const mentionRegex = /@(\w+)/g
  const parts: React.ReactNode[] = []
  let lastIndex = 0
  let match

  while ((match = mentionRegex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      parts.push(text.slice(lastIndex, match.index))
    }
    const username = match[1]
    const userId = userMap[username.toLowerCase()]
    parts.push(
      <Link 
        key={`${match.index}-${username}`}
        href={userId ? `/home/profile?id=${userId}` : `/home/search?q=${username}`}
        className="text-green-600 font-semibold hover:underline"
        onClick={(e) => e.stopPropagation()}
      >
        @{username}
      </Link>
    )
    lastIndex = match.index + match[0].length
  }

  if (lastIndex < text.length) {
    parts.push(text.slice(lastIndex))
  }

  return parts.length > 0 ? parts : text
}

export default function ProfilePage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="animate-pulse">
          <Loader2 className="w-8 h-8 animate-spin text-green-500" />
        </div>
      </div>
    }>
      <ProfileContent />
    </Suspense>
  )
}

function ProfileContent() {
  const searchParams = useSearchParams()
  const router = useRouter()
  const { user: currentUser, setUser: setCurrentUser, loading: authLoading } = useAuth()
  const { openMenu } = useMenu()
  const profileId = searchParams.get("id") || currentUser?.id
  const isOwnProfile = profileId === currentUser?.id

  const [profileUser, setProfileUser] = useState<UserData | null>(null)
  const [stats, setStats] = useState<Stats>({ friends: 0, followers: 0, following: 0 })
  const [isEditing, setIsEditing] = useState(false)
  const [bio, setBio] = useState("")
  const [saving, setSaving] = useState(false)
  const [activeTab, setActiveTab] = useState<"stories" | "saved" | "about">("stories")
  const [stories, setStories] = useState<Story[]>([])
  const [savedStories, setSavedStories] = useState<Story[]>([])
  const [loading, setLoading] = useState(true)
  const [isFriend, setIsFriend] = useState(false)
  const [isFollowing, setIsFollowing] = useState(false)
  const [isFollower, setIsFollower] = useState(false)
  const [isBlocked, setIsBlocked] = useState(false)
  const [blockType, setBlockType] = useState<'full' | 'partial' | null>(null)
  const [showBlockDialog, setShowBlockDialog] = useState(false)
  const [showEditModal, setShowEditModal] = useState(false)
  const [viewingStoryIndex, setViewingStoryIndex] = useState<number | null>(null)
  const [storyProgress, setStoryProgress] = useState(0)
  const progressIntervalRef = useRef<NodeJS.Timeout | null>(null)
  const autoSwipeTimerRef = useRef<NodeJS.Timeout | null>(null)
  const [isPaused, setIsPaused] = useState(false)
  const [isReacted, setIsReacted] = useState(false)
  const [isSaved, setIsSaved] = useState(false)
  const [reactionCount, setReactionCount] = useState(0)
  const [commentCount, setCommentCount] = useState(0)
  const [viewCount, setViewCount] = useState(0)
  const [isCommentsOpen, setIsCommentsOpen] = useState(false)
  const [comments, setComments] = useState<Comment[]>([])
  const [loadingComments, setLoadingComments] = useState(false)
  const [comment, setComment] = useState("")
  const [replyingTo, setReplyingTo] = useState<Comment | null>(null)
  const [showHeartAnimation, setShowHeartAnimation] = useState(false)
  const [longPressedComment, setLongPressedComment] = useState<Comment | null>(null)
  const [isContentExpanded, setIsContentExpanded] = useState(false)
  const [isTextVisible, setIsTextVisible] = useState(true)
  const [userMap, setUserMap] = useState<Record<string, string>>({})
  const lastTapTimeRef = useRef(0)
  const commentInputRef = useRef<HTMLInputElement>(null)
  const viewTimerRef = useRef<NodeJS.Timeout | null>(null)
  const hasCountedViewRef = useRef(false)
  const longPressTimerRef = useRef<NodeJS.Timeout | null>(null)

    const [commentBoxHeight, setCommentBoxHeight] = useState("max-h-[65vh]")
    const storiesForViewer = activeTab === "stories" ? stories : savedStories


  useEffect(() => {
    if (viewingStoryIndex === null || isPaused) {
      if (progressIntervalRef.current) clearInterval(progressIntervalRef.current)
      if (autoSwipeTimerRef.current) clearTimeout(autoSwipeTimerRef.current)
      if (viewTimerRef.current) clearTimeout(viewTimerRef.current)
      return
    }

    setStoryProgress(0)
    const duration = 5000
    const interval = 50
    let elapsed = 0

    progressIntervalRef.current = setInterval(() => {
      elapsed += interval
      setStoryProgress((elapsed / duration) * 100)
    }, interval)

    autoSwipeTimerRef.current = setTimeout(() => {
      if (viewingStoryIndex < storiesForViewer.length - 1) {
        setViewingStoryIndex(viewingStoryIndex + 1)
      } else {
        setViewingStoryIndex(null)
        setStoryProgress(0)
      }
    }, duration)

    return () => {
      if (progressIntervalRef.current) clearInterval(progressIntervalRef.current)
      if (autoSwipeTimerRef.current) clearTimeout(autoSwipeTimerRef.current)
    }
  }, [viewingStoryIndex, isPaused, storiesForViewer.length])

  const currentViewingStory = viewingStoryIndex !== null ? storiesForViewer[viewingStoryIndex] : null

  useEffect(() => {
    if (!currentViewingStory || !currentUser) return
    setIsCommentsOpen(false)
    hasCountedViewRef.current = false

    const checkInteractions = async () => {
      const supabase = createClient()
      
      const [reactionRes, saveRes, countsRes, commentCountsRes, viewCountRes] = await Promise.all([
        supabase.from('story_reactions').select('id').eq('story_id', currentViewingStory.id).eq('user_id', currentUser.id).maybeSingle(),
        supabase.from('story_saves').select('id').eq('story_id', currentViewingStory.id).eq('user_id', currentUser.id).maybeSingle(),
        supabase.from('story_reactions').select('id', { count: 'exact', head: true }).eq('story_id', currentViewingStory.id),
        supabase.from('story_comments').select('id', { count: 'exact', head: true }).eq('story_id', currentViewingStory.id),
        supabase.from('story_views').select('id', { count: 'exact', head: true }).eq('story_id', currentViewingStory.id)
      ])
      
      setIsReacted(!!reactionRes.data)
      setIsSaved(!!saveRes.data)
      setReactionCount(countsRes.count || 0)
      setCommentCount(commentCountsRes.count || 0)
      setViewCount(viewCountRes.count || 0)
    }

    checkInteractions()

    if (viewTimerRef.current) clearTimeout(viewTimerRef.current)
    
    if (currentViewingStory && currentUser && !isPaused && !isCommentsOpen) {
      viewTimerRef.current = setTimeout(async () => {
        if (hasCountedViewRef.current) return
        hasCountedViewRef.current = true
        
        const supabase = createClient()
        const { data: existingView, error: checkError } = await supabase
          .from('story_views')
          .select('id')
          .eq('story_id', currentViewingStory.id)
          .eq('user_id', currentUser.id)
          .maybeSingle()
        
        if (!existingView && !checkError) {
          const { error } = await supabase
            .from('story_views')
            .insert({ story_id: currentViewingStory.id, user_id: currentUser.id })
          
          if (!error) {
            setViewCount(prev => prev + 1)
          }
        }
      }, 3000)
    }

    return () => {
      if (viewTimerRef.current) clearTimeout(viewTimerRef.current)
    }
  }, [currentViewingStory?.id, currentUser, isPaused, isCommentsOpen])

  const fetchComments = async () => {
    if (!currentViewingStory) return
    setLoadingComments(true)
    const supabase = createClient()
    const { data } = await supabase
      .from('story_comments')
      .select(`
        id,
        story_id,
        user_id,
        comment_text,
        parent_id,
        created_at,
        is_pinned,
        user:users(full_name, username, profile_picture)
      `)
      .eq('story_id', currentViewingStory.id)
      .order('is_pinned', { ascending: false })
      .order('created_at', { ascending: true })
    
    if (data) {
      setComments(data as any)
      const newUserMap: Record<string, string> = {}
      data.forEach((c: any) => {
        if (c.user?.username) {
          newUserMap[c.user.username.toLowerCase()] = c.user_id
        }
      })
      setUserMap(prev => ({ ...prev, ...newUserMap }))
    }
    setLoadingComments(false)
  }

  const togglePinComment = async (commentToPin: Comment) => {
    if (!currentUser || !currentViewingStory) return
    const supabase = createClient()
    
    const { data: storyData } = await supabase
      .from('stories')
      .select('user_id')
      .eq('id', currentViewingStory.id)
      .single()
    
    if (storyData?.user_id !== currentUser.id) {
      toast.error("Only the story author can pin comments")
      return
    }

    const newPinnedState = !commentToPin.is_pinned
    
    if (newPinnedState) {
      await supabase
        .from('story_comments')
        .update({ is_pinned: false })
        .eq('story_id', currentViewingStory.id)
        .eq('is_pinned', true)
    }
    
    const { error } = await supabase
      .from('story_comments')
      .update({ is_pinned: newPinnedState })
      .eq('id', commentToPin.id)
    
    if (!error) {
      setComments(prev => prev.map(c => ({
        ...c,
        is_pinned: c.id === commentToPin.id ? newPinnedState : (newPinnedState ? false : c.is_pinned)
      })).sort((a, b) => {
        if (a.is_pinned && !b.is_pinned) return -1
        if (!a.is_pinned && b.is_pinned) return 1
        return new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
      }))
      toast.success(newPinnedState ? "Comment pinned" : "Comment unpinned")
    }
    setLongPressedComment(null)
  }

  const handleCommentLongPress = (c: Comment) => {
    longPressTimerRef.current = setTimeout(() => {
      setLongPressedComment(c)
      setIsPaused(true)
    }, 500)
  }

  const handleCommentTouchEnd = () => {
    if (longPressTimerRef.current) {
      clearTimeout(longPressTimerRef.current)
    }
  }

  useEffect(() => {
    if (isCommentsOpen) {
      fetchComments()
    }
  }, [isCommentsOpen, currentViewingStory?.id])

  const toggleReact = async () => {
    if (!currentUser || !currentViewingStory) return
    const supabase = createClient()
    if (isReacted) {
      await supabase.from('story_reactions').delete().eq('story_id', currentViewingStory.id).eq('user_id', currentUser.id)
      setIsReacted(false)
      setReactionCount(prev => Math.max(0, prev - 1))
    } else {
      await supabase.from('story_reactions').insert({ story_id: currentViewingStory.id, user_id: currentUser.id, reaction_type: 'heart' })
      setIsReacted(true)
      setReactionCount(prev => prev + 1)
    }
  }

  const toggleSave = async () => {
    if (!currentUser || !currentViewingStory) return
    const supabase = createClient()
    if (isSaved) {
      await supabase.from('story_saves').delete().eq('story_id', currentViewingStory.id).eq('user_id', currentUser.id)
      setIsSaved(false)
    } else {
      await supabase.from('story_saves').insert({ story_id: currentViewingStory.id, user_id: currentUser.id })
      setIsSaved(true)
    }
  }

  const handleDoubleTap = async () => {
    if (!currentUser || !currentViewingStory) return
    if (!isReacted) {
      setShowHeartAnimation(true)
      setTimeout(() => setShowHeartAnimation(false), 1000)
      const supabase = createClient()
      await supabase.from('story_reactions').insert({ story_id: currentViewingStory.id, user_id: currentUser.id, reaction_type: 'heart' })
      setIsReacted(true)
      setReactionCount(prev => prev + 1)
    } else {
      setShowHeartAnimation(true)
      setTimeout(() => setShowHeartAnimation(false), 1000)
    }
  }

  const handleStoryTap = (zone: 'left' | 'right') => {
    const now = Date.now()
    const timeSinceLastTap = now - lastTapTimeRef.current
    
    if (timeSinceLastTap < 300) {
      handleDoubleTap()
      lastTapTimeRef.current = 0
    } else {
      lastTapTimeRef.current = now
      if (zone === 'left' && viewingStoryIndex !== null && viewingStoryIndex > 0) {
        setViewingStoryIndex(viewingStoryIndex - 1)
        setStoryProgress(0)
      } else if (zone === 'right' && viewingStoryIndex !== null) {
        if (viewingStoryIndex < storiesForViewer.length - 1) {
          setViewingStoryIndex(viewingStoryIndex + 1)
          setStoryProgress(0)
        } else {
          closeStoryViewer()
        }
      }
    }
  }

  const handleComment = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!currentUser || !currentViewingStory || !comment.trim()) return
    const supabase = createClient()
    const { data } = await supabase.from('story_comments').insert({ 
      story_id: currentViewingStory.id, 
      user_id: currentUser.id, 
      comment_text: comment,
      parent_id: replyingTo?.id || null
    }).select(`
      id,
      story_id,
      user_id,
      comment_text,
      parent_id,
      created_at,
      user:users(full_name, username, profile_picture)
    `).single()
    
    if (data) {
      setComments(prev => [...prev, data as any])
      setCommentCount(prev => prev + 1)
    }
    setComment("")
    setReplyingTo(null)
  }

  const closeStoryViewer = () => {
    if (progressIntervalRef.current) clearInterval(progressIntervalRef.current)
    if (autoSwipeTimerRef.current) clearTimeout(autoSwipeTimerRef.current)
    setViewingStoryIndex(null)
    setStoryProgress(0)
    setIsCommentsOpen(false)
  }
  
const [editForm, setEditForm] = useState({
      full_name: "",
      bio: "",
      country: "",
      phone: "",
      email: "",
      gender: "",
      date_of_birth: "",
      social_links: {
        facebook: "",
        instagram: "",
        twitter: "",
        linkedin: "",
        github: "",
        tiktok: "",
        youtube: "",
        website: ""
      } as SocialLinks
    })
  
  const fileInputRef = useRef<HTMLInputElement>(null)

  const fetchData = async () => {
    if (!profileId) return
    setLoading(true)
    const supabase = createClient()
    
    try {
      const { data: userData, error } = await supabase
        .from('users')
        .select('*')
        .eq('id', profileId)
        .single()
      
      if (error) {
        console.error("Error fetching user:", error)
        setLoading(false)
        return
      }
      
      if (userData) {
        setProfileUser({
          id: userData.id,
          full_name: userData.full_name,
          username: userData.username,
          profile_picture: userData.profile_picture,
          bio: userData.bio,
          address: userData.address || null,
          phone: userData.phone || null,
          email: userData.email || null,
          gender: userData.gender || null,
          date_of_birth: userData.date_of_birth || null,
          social_links: userData.social_links || null
        })
        setBio(userData.bio || "")
        
if (isOwnProfile) {
            setEditForm({
              full_name: userData.full_name || "",
              bio: userData.bio || "",
              country: userData.address || "",
              phone: userData.phone || "",
              email: userData.email || "",
              gender: userData.gender || "",
              date_of_birth: userData.date_of_birth || "",
              social_links: userData.social_links || {}
            })
          }
      }

      const [{ count: friendsCount }, { count: followersCount }, { count: followingCount }] = await Promise.all([
        supabase.from('friends').select('*', { count: 'exact', head: true }).eq('user_id', profileId),
        supabase.from('followers').select('*', { count: 'exact', head: true }).eq('following_id', profileId),
        supabase.from('followers').select('*', { count: 'exact', head: true }).eq('follower_id', profileId)
      ])
      
      setStats({
        friends: friendsCount || 0,
        followers: followersCount || 0,
        following: followingCount || 0
      })

        if (!isOwnProfile && currentUser) {
          const [friendRes, followingRes, followerRes, blockedRes] = await Promise.all([
            supabase.from('friends').select('id').eq('user_id', currentUser.id).eq('friend_id', profileId).maybeSingle(),
            supabase.from('followers').select('id').eq('follower_id', currentUser.id).eq('following_id', profileId).maybeSingle(),
            supabase.from('followers').select('id').eq('follower_id', profileId).eq('following_id', currentUser.id).maybeSingle(),
            supabase.from('blocked_users').select('id, block_type').eq('blocker_id', currentUser.id).eq('blocked_id', profileId).maybeSingle()
          ])
          setIsFriend(!!friendRes.data)
          setIsFollowing(!!followingRes.data)
          setIsFollower(!!followerRes.data)
          setIsBlocked(!!blockedRes.data)
          setBlockType(blockedRes.data?.block_type || null)
        }

      const { data: userStories } = await supabase
        .from('stories')
        .select('*')
        .eq('user_id', profileId)
        .order('created_at', { ascending: false })
      
      setStories(userStories || [])

      const allMentions = new Set<string>()
      userStories?.forEach((story: any) => {
        if (story.content) {
          const mentions = story.content.match(/@(\w+)/g)
          if (mentions) {
            mentions.forEach((m: string) => allMentions.add(m.slice(1).toLowerCase()))
          }
        }
      })
      
      if (allMentions.size > 0) {
        const { data: users } = await supabase
          .from('users')
          .select('id, username')
          .in('username', Array.from(allMentions))
        
        if (users) {
          const newMap: Record<string, string> = {}
          users.forEach((u: any) => {
            newMap[u.username.toLowerCase()] = u.id
          })
          setUserMap(prev => ({ ...prev, ...newMap }))
        }
      }

      if (isOwnProfile) {
        const { data: saved } = await supabase
          .from('story_saves')
          .select('stories (*)')
          .eq('user_id', profileId)
        
        setSavedStories(saved?.map(s => s.stories).filter(Boolean) as Story[] || [])
      }
    } catch (error) {
      console.error("Error fetching profile data:", error)
    } finally {
      setLoading(false)
    }
  }

useEffect(() => {
      if (!authLoading && profileId) {
        fetchData()
      }
    }, [profileId, currentUser?.id, authLoading])

    useEffect(() => {
      const viewStory = searchParams.get("viewStory")
      const storyId = searchParams.get("storyId")
      if (viewStory === "true" && stories.length > 0 && !loading) {
        if (storyId) {
          const index = stories.findIndex(s => s.id === storyId)
          if (index !== -1) {
            setViewingStoryIndex(index)
            return
          }
        }
        setViewingStoryIndex(0)
      }
    }, [stories.length, loading, searchParams])

  const handleImageUpload = useCallback(async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!currentUser || !isOwnProfile) return
    const file = e.target.files?.[0]
    if (!file) return

    const reader = new FileReader()
    reader.onload = async (event) => {
      const img = new Image()
      img.onload = async () => {
        const canvas = document.createElement("canvas")
        const size = Math.min(img.width, img.height)
        canvas.width = 400
        canvas.height = 400
        
        const ctx = canvas.getContext("2d")
        if (!ctx) return
        
        const sx = (img.width - size) / 2
        const sy = (img.height - size) / 2
        
        ctx.drawImage(img, sx, sy, size, size, 0, 0, 400, 400)
        
        const dataUrl = canvas.toDataURL("image/jpeg", 0.8)
        
        const supabase = createClient()
        const { error } = await supabase
          .from('users')
          .update({ profile_picture: dataUrl })
          .eq('id', currentUser.id)

        if (!error) {
          setCurrentUser({ ...currentUser, profile_picture: dataUrl })
          setProfileUser({ ...profileUser!, profile_picture: dataUrl })
          toast.success("Profile picture updated!")
        }
      }
      img.src = event.target?.result as string
    }
    reader.readAsDataURL(file)
  }, [currentUser, isOwnProfile, profileUser, setCurrentUser])

  const saveBio = async () => {
    if (!currentUser || !isOwnProfile) return
    setSaving(true)
    
    const supabase = createClient()
    const { error } = await supabase
      .from('users')
      .update({ bio })
      .eq('id', currentUser.id)

    if (!error) {
      setCurrentUser({ ...currentUser, bio })
      setProfileUser({ ...profileUser!, bio })
      setIsEditing(false)
      toast.success("Bio updated!")
    }
    
    setSaving(false)
  }

  const saveProfile = async () => {
    if (!currentUser || !isOwnProfile) return
    setSaving(true)
    
    const supabase = createClient()
    
const updateData: Record<string, any> = {
        full_name: editForm.full_name,
        bio: editForm.bio,
        gender: editForm.gender,
        date_of_birth: editForm.date_of_birth
      }
      
      if (editForm.country) updateData.address = editForm.country
      if (editForm.phone) updateData.phone = editForm.phone
    if (editForm.email) updateData.email = editForm.email
    if (Object.values(editForm.social_links).some(v => v)) {
      updateData.social_links = editForm.social_links
    }
    
    const { error } = await supabase
      .from('users')
      .update(updateData)
      .eq('id', currentUser.id)

    if (error) {
      console.error("Profile update error:", error)
      toast.error(`Failed to update profile: ${error.message}`)
    } else {
      setCurrentUser({ ...currentUser, full_name: editForm.full_name, bio: editForm.bio })
      setProfileUser({ 
        ...profileUser!, 
        full_name: editForm.full_name,
        bio: editForm.bio,
        address: editForm.country,
        phone: editForm.phone,
        email: editForm.email,
        gender: editForm.gender,
        date_of_birth: editForm.date_of_birth,
        social_links: editForm.social_links
      })
      setBio(editForm.bio)
      setShowEditModal(false)
      toast.success("Profile updated!")
    }
    
    setSaving(false)
  }

  const handleAction = async () => {
    if (!currentUser || !profileId) return
    const supabase = createClient()

    if (isFollowing) {
      // Unfollow logic
      const { error } = await supabase
        .from('followers')
        .delete()
        .eq('follower_id', currentUser.id)
        .eq('following_id', profileId)

      if (!error) {
        // Also remove from friends if they were mutual
        await supabase
          .from('friends')
          .delete()
          .or(`and(user_id.eq.${currentUser.id},friend_id.eq.${profileId}),and(user_id.eq.${profileId},friend_id.eq.${currentUser.id})`)
        
        setIsFollowing(false)
        setIsFriend(false)
        setStats(prev => ({ ...prev, followers: Math.max(0, prev.followers - 1) }))
        toast.success("Unfollowed")
      }
      return
    }

    // Follow logic
    const { error } = await supabase
      .from('followers')
      .upsert({
        follower_id: currentUser.id,
        following_id: profileId
      })

    if (!error) {
      setIsFollowing(true)
      setStats(prev => ({ ...prev, followers: prev.followers + 1 }))
      
      // Check if it's a mutual follow
      if (isFollower) {
        await supabase.from('friends').upsert([
          { user_id: currentUser.id, friend_id: profileId },
          { user_id: profileId, friend_id: currentUser.id }
        ])
        setIsFriend(true)
        toast.success("Mutual follow! You are now friends.")
      } else {
        toast.success("Following")
      }
      
      // Send notification
      await supabase.from('notifications').insert({
        user_id: profileId,
        actor_id: currentUser.id,
        type: 'follow',
        content: 'started following you'
      })
    }
  }

  const startChat = async () => {
    if (!currentUser || !profileId) return
    const supabase = createClient()

    const { data: existing } = await supabase
      .from('conversation_participants')
      .select('conversation_id')
      .eq('user_id', currentUser.id)

    if (existing) {
      for (const conv of existing) {
        const { data: other } = await supabase
          .from('conversation_participants')
          .select('user_id')
          .eq('conversation_id', conv.conversation_id)
          .eq('user_id', profileId)
          .single()

        if (other) {
          router.push(`/home/chat/${conv.conversation_id}`)
          return
        }
      }
    }

    const { data: newConv } = await supabase
      .from('conversations')
      .insert({})
      .select()
      .single()

    if (newConv) {
      await supabase.from('conversation_participants').insert([
        { conversation_id: newConv.id, user_id: currentUser.id },
        { conversation_id: newConv.id, user_id: profileId }
      ])
      router.push(`/home/chat/${newConv.id}`)
    }
  }

  const deleteStory = async (storyId: string) => {
    const supabase = createClient()
    const { error } = await supabase.from('stories').delete().eq('id', storyId)
    if (!error) {
      setStories(stories.filter(s => s.id !== storyId))
      toast.success("Story deleted")
    }
  }

  const openSocialLink = (url: string) => {
    if (url) {
      const fullUrl = url.startsWith('http') ? url : `https://${url}`
      window.parent.postMessage({ type: "OPEN_EXTERNAL_URL", data: { url: fullUrl } }, "*")
    }
  }

  if (authLoading || (loading && !profileUser)) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="w-8 h-8 animate-spin text-green-600" />
      </div>
    )
  }

  if (!currentUser && !searchParams.get("id")) {
    router.push('/login')
    return null
  }

  if (!profileUser) return null

  const displayStories = activeTab === "stories" ? stories : savedStories
  const socialLinks = profileUser?.social_links || {}

return (
      <div className="flex flex-col min-h-screen bg-background pb-24">
            <header className="flex items-center justify-between px-4 py-3 border-b border-border sticky top-0 bg-background/80 backdrop-blur-md z-50">
              <div className="flex items-center gap-3">
                <button
                  onClick={() => router.back()}
                  className="p-2 -ml-2 rounded-full hover:bg-muted transition-colors"
                >
                  <ArrowLeft className="w-6 h-6" strokeWidth={1.5} />
                </button>
                <h1 className="text-xl font-bold font-syne truncate max-w-[150px] xs:max-w-none">{profileUser.full_name}</h1>
              </div>
            
              <div className="flex items-center gap-2">
                {isOwnProfile && (
                  <Link href="/home/search" className="p-2 rounded-xl hover:bg-green-100 dark:hover:bg-green-900/30 transition-all active:scale-95 group">
                    <Search className="w-6 h-6 text-foreground group-hover:text-green-600 transition-colors" strokeWidth={2} />
                  </Link>
                )}
                
                {isOwnProfile ? (
                  <Link href="/home/settings" className="p-2 rounded-xl hover:bg-green-100 dark:hover:bg-green-900/30 transition-all active:scale-95 group">
                    <Settings className="w-6 h-6 text-foreground group-hover:text-green-600 transition-colors" strokeWidth={2} />
                  </Link>
                ) : (
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <button className="p-2 text-muted-foreground hover:text-foreground rounded-xl active:scale-95 transition-all duration-200">
                        <Settings className="w-6 h-6" strokeWidth={1.5} />
                      </button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-56">
                      {isBlocked ? (
                        <DropdownMenuItem 
                          onClick={async () => {
                            if (!currentUser || !profileId) return
                            const supabase = createClient()
                            await supabase.from('blocked_users').delete().eq('blocker_id', currentUser.id).eq('blocked_id', profileId)
                            setIsBlocked(false)
                            setBlockType(null)
                            toast.success("User unblocked")
                          }}
                          className="gap-2 cursor-pointer"
                        >
                          <Ban className="w-4 h-4" />
                          <span>Unblock User</span>
                        </DropdownMenuItem>
                      ) : (
                        <DropdownMenuItem 
                          onClick={() => setShowBlockDialog(true)}
                          className="gap-2 cursor-pointer"
                        >
                          <Ban className="w-4 h-4" />
                          <span>Block User</span>
                        </DropdownMenuItem>
                      )}
                      
                      {isFriend && (
                        <>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem 
                            onClick={async () => {
                              if (!currentUser || !profileId) return
                              const supabase = createClient()
                              
                                await Promise.all([
                                  supabase.from('friends').delete().eq('user_id', currentUser.id).eq('friend_id', profileId),
                                  supabase.from('friends').delete().eq('user_id', profileId).eq('friend_id', currentUser.id),
                                  supabase.from('followers').delete().eq('follower_id', currentUser.id).eq('following_id', profileId),
                                  supabase.from('followers').delete().eq('follower_id', profileId).eq('following_id', currentUser.id)
                                ])
                                
                                setIsFriend(false)
                                setIsFollowing(false)
                                setIsFollower(false)
                                setStats(prev => ({ ...prev, friends: Math.max(0, prev.friends - 1), followers: Math.max(0, prev.followers - 1), following: Math.max(0, prev.following - 1) }))
                                toast.success("Friend removed and unfollowed")
  
                            }}
                            className="gap-2 cursor-pointer text-red-500 focus:text-red-500"
                          >
                            <UserMinus className="w-4 h-4" />
                            <span>Unfriend</span>
                          </DropdownMenuItem>
                        </>
                      )}
                    </DropdownMenuContent>
                  </DropdownMenu>
                )}
  
                <button 
                  onClick={openMenu}
                  className="p-2 -mr-2 rounded-xl hover:bg-muted transition-all active:scale-95"
                >
                  <Menu className="w-6 h-6 text-foreground" strokeWidth={1.5} />
                </button>
              </div>
            </header>

          <div className="flex flex-col pt-6 pb-8 px-6 bg-background">
            <div className="flex items-start gap-6">
              <div className="relative group flex-shrink-0">
                <div 
                  className="w-24 h-24 rounded-full bg-muted flex items-center justify-center overflow-hidden border-2 border-green-600 shadow-xl"
                >
                  {profileUser.profile_picture ? (
                    <img src={profileUser.profile_picture} alt="" className="w-full h-full object-cover" />
                  ) : (
                    <span className="text-3xl font-black text-green-600/30">{profileUser.full_name.charAt(0)}</span>
                  )}
                </div>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleImageUpload}
                  className="hidden"
                />
              </div>

              <div className="flex-1 min-w-0 pt-1">
                <p className="text-muted-foreground font-bold text-sm font-sans">@{profileUser.username}</p>
                <h2 className="text-2xl font-black tracking-tight font-sans mt-0.5">{profileUser.full_name}</h2>
                
                <div className="mt-3 flex items-center gap-4 text-sm font-sans">
                  <div className="flex items-center gap-1.5">
                    <span className="font-bold">{stories.length}</span>
                    <span className="text-muted-foreground">Stories</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="font-bold">{stats.followers}</span>
                    <span className="text-muted-foreground">Followers</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="font-bold">{stats.following}</span>
                    <span className="text-muted-foreground">Following</span>
                  </div>
                </div>
              </div>
            </div>

          <div className="mt-6 w-full">
            {isEditing ? (
              <div className="w-full animate-in fade-in slide-in-from-top-2">
                <textarea
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  placeholder="Write something about yourself..."
                  className="w-full px-5 py-4 rounded-[24px] border border-border bg-muted/50 resize-none focus:ring-2 focus:ring-green-500 outline-none text-sm font-medium"
                  rows={3}
                  maxLength={150}
                />
                <div className="flex justify-end gap-2 mt-3">
                  <button
                    onClick={() => { setIsEditing(false); setBio(profileUser.bio || "") }}
                    className="px-6 py-2 rounded-full text-[10px] font-black uppercase tracking-widest bg-muted"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={saveBio}
                    disabled={saving}
                    className="px-6 py-2 rounded-full text-[10px] font-black uppercase tracking-widest bg-green-600 text-white shadow-lg shadow-green-500/20"
                  >
                    {saving ? "Saving..." : "Save"}
                  </button>
                </div>
              </div>
            ) : profileUser.bio ? (
              <p className="text-sm text-muted-foreground font-medium leading-relaxed">
                {profileUser.bio}
              </p>
            ) : null}
          </div>

          <div className="mt-8 flex gap-2 w-full">
            {isOwnProfile ? (
              <>
                <button 
                  onClick={() => setShowEditModal(true)}
                  className="flex-1 py-4 rounded-full border-2 border-green-600 text-green-600 font-black text-[9px] uppercase tracking-widest transition-all active:scale-95 hover:bg-green-50"
                >
                  Edit Profile
                </button>
                <button 
                  onClick={() => router.push('/home/stories/create')}
                  className="flex-1 py-4 rounded-full bg-green-600 text-white font-black text-[9px] uppercase tracking-widest transition-all active:scale-95 hover:bg-green-700 shadow-lg shadow-green-600/20 flex items-center justify-center gap-1"
                >
                  <Plus className="w-4 h-4" />
                  Create Story
                </button>
              </>
            ) : (
                <>
                  <button 
                    onClick={handleAction}
                    className={`flex-1 py-4 rounded-full font-black text-[10px] uppercase tracking-widest flex items-center justify-center gap-2 shadow-xl transition-all active:scale-95 ${
                      isFriend 
                        ? "bg-muted text-muted-foreground" 
                        : isFollowing 
                        ? "bg-green-100 text-green-600 shadow-none" 
                        : "bg-green-600 text-white shadow-green-600/20 hover:bg-green-700"
                    }`}
                  >
                    {isFriend ? "Friends" : isFollowing ? "Following" : isFollower ? "Follow Back" : "Follow"}
                  </button>
                  <button 
                    onClick={startChat}
                    className="flex-1 py-4 rounded-full border-2 border-green-600 text-green-600 font-black text-[10px] uppercase tracking-widest transition-all active:scale-95 hover:bg-green-50 flex items-center justify-center gap-2"
                  >
                    <MessageCircle className="w-4 h-4" />
                    Message
                  </button>
                </>
            )}
          </div>
        </div>

      <div className="flex px-4 border-b border-border bg-background sticky top-[57px] z-40">
        <TabButton 
          active={activeTab === "stories"} 
          onClick={() => setActiveTab("stories")}
          icon={BookOpen}
          label="Stories"
        />
        {isOwnProfile && (
          <TabButton 
            active={activeTab === "saved"} 
            onClick={() => setActiveTab("saved")}
            icon={Bookmark}
            label="Saved"
          />
        )}
        <TabButton 
          active={activeTab === "about"} 
          onClick={() => setActiveTab("about")}
          icon={User}
          label="About"
        />
      </div>

      <div className="flex-1">
        {activeTab === "stories" ? (
          <ContentTab stories={stories} profileUser={profileUser} />
          ) : activeTab === "about" ? (
            <div className="p-6 space-y-6">
              {/* Box 1: Bio */}
              {profileUser.bio && (
                <div className="bg-muted/30 rounded-3xl p-6 border border-border">
                  <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground mb-3">Bio</p>
                  <p className="text-sm font-medium leading-relaxed">
                    {profileUser.bio}
                  </p>
                </div>
              )}

              {/* Box 2: Personal Info */}
              <div className="bg-muted/30 rounded-3xl p-6 border border-border">
                <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground mb-4">Personal Info</p>
                <div className="space-y-4">
                  <div className="flex items-center gap-3">
                    <User className="w-5 h-5 text-green-600 flex-shrink-0" />
                    <p className="text-base font-bold font-sans">{profileUser.full_name}</p>
                  </div>
                  
                  <div className="flex items-center gap-3">
                    <AtSign className="w-5 h-5 text-green-600 flex-shrink-0" />
                    <p className="text-base font-bold font-sans">@{profileUser.username}</p>
                  </div>

                  {profileUser.date_of_birth && (
                    <div className="flex items-center gap-3">
                      <Cake className="w-5 h-5 text-green-600 flex-shrink-0" />
                      <p className="text-base font-bold font-sans">
                        {new Date(profileUser.date_of_birth).toLocaleDateString('en-US', {
                          month: 'long',
                          day: 'numeric',
                          year: 'numeric'
                        })}
                      </p>
                    </div>
                  )}

                  {profileUser.gender && (
                    <div className="flex items-center gap-3">
                      <span className="text-xl flex-shrink-0">
                        {profileUser.gender.toLowerCase() === 'male' ? '♂️' : '♀️'}
                      </span>
                      <p className="text-base font-bold font-sans capitalize">{profileUser.gender}</p>
                    </div>
                  )}
                </div>
              </div>

              {/* Box 3: Contact Info */}
              {(profileUser.address || profileUser.phone || profileUser.email) && (
                <div className="bg-muted/30 rounded-3xl p-6 border border-border">
                  <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground mb-4">Contact Details</p>
                  <div className="space-y-5">
                    {profileUser.address && (
                      <div className="flex items-start gap-4">
                        <div className="w-10 h-10 rounded-full bg-green-100 flex items-center justify-center flex-shrink-0">
                          <MapPin className="w-5 h-5 text-green-600" />
                        </div>
                        <div>
                          <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">Country</p>
                          <p className="text-sm font-medium mt-1">
                            {COUNTRIES.find(c => c.name === profileUser.address)?.flag || ""} {profileUser.address}
                          </p>
                        </div>
                      </div>
                    )}

                    {profileUser.phone && (
                      <div className="flex items-start gap-4">
                        <div className="w-10 h-10 rounded-full bg-green-100 flex items-center justify-center flex-shrink-0">
                          <Phone className="w-5 h-5 text-green-600" />
                        </div>
                        <div>
                          <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">Mobile</p>
                          <p className="text-sm font-medium mt-1">{profileUser.phone}</p>
                        </div>
                      </div>
                    )}

                    {profileUser.email && (
                      <div className="flex items-start gap-4">
                        <div className="w-10 h-10 rounded-full bg-green-100 flex items-center justify-center flex-shrink-0">
                          <Mail className="w-5 h-5 text-green-600" />
                        </div>
                        <div>
                          <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">Email</p>
                          <p className="text-sm font-medium mt-1">{profileUser.email}</p>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Box 4: Social Links */}
              {Object.values(socialLinks).some(v => v) && (
                <div className="bg-muted/30 rounded-3xl p-6 border border-border">
                  <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground mb-4">Social Presence</p>
                  <div className="flex flex-wrap gap-3">
                    {socialLinks.facebook && (
                      <button 
                        onClick={() => openSocialLink(socialLinks.facebook!)}
                        className="w-12 h-12 rounded-full bg-blue-600 flex items-center justify-center text-white hover:scale-110 transition-transform"
                      >
                        <FaFacebook className="w-6 h-6" />
                      </button>
                    )}
                    {socialLinks.instagram && (
                      <button 
                        onClick={() => openSocialLink(socialLinks.instagram!)}
                        className="w-12 h-12 rounded-full bg-gradient-to-br from-purple-600 via-pink-500 to-orange-400 flex items-center justify-center text-white hover:scale-110 transition-transform"
                      >
                        <FaInstagram className="w-6 h-6" />
                      </button>
                    )}
                    {socialLinks.twitter && (
                      <button 
                        onClick={() => openSocialLink(socialLinks.twitter!)}
                        className="w-12 h-12 rounded-full bg-black flex items-center justify-center text-white hover:scale-110 transition-transform"
                      >
                        <FaTwitter className="w-6 h-6" />
                      </button>
                    )}
                    {socialLinks.linkedin && (
                      <button 
                        onClick={() => openSocialLink(socialLinks.linkedin!)}
                        className="w-12 h-12 rounded-full bg-blue-700 flex items-center justify-center text-white hover:scale-110 transition-transform"
                      >
                        <FaLinkedin className="w-6 h-6" />
                      </button>
                    )}
                    {socialLinks.github && (
                      <button 
                        onClick={() => openSocialLink(socialLinks.github!)}
                        className="w-12 h-12 rounded-full bg-gray-800 flex items-center justify-center text-white hover:scale-110 transition-transform"
                      >
                        <FaGithub className="w-6 h-6" />
                      </button>
                    )}
                    {socialLinks.tiktok && (
                      <button 
                        onClick={() => openSocialLink(socialLinks.tiktok!)}
                        className="w-12 h-12 rounded-full bg-black flex items-center justify-center text-white hover:scale-110 transition-transform"
                      >
                        <FaTiktok className="w-6 h-6" />
                      </button>
                    )}
                    {socialLinks.youtube && (
                      <button 
                        onClick={() => openSocialLink(socialLinks.youtube!)}
                        className="w-12 h-12 rounded-full bg-red-600 flex items-center justify-center text-white hover:scale-110 transition-transform"
                      >
                        <FaYoutube className="w-6 h-6" />
                      </button>
                    )}
                    {socialLinks.website && (
                      <button 
                        onClick={() => openSocialLink(socialLinks.website!)}
                        className="w-12 h-12 rounded-full bg-green-600 flex items-center justify-center text-white hover:scale-110 transition-transform"
                      >
                        <Globe className="w-6 h-6" />
                      </button>
                    )}
                  </div>
                </div>
              )}

              {!profileUser.address && !profileUser.phone && !profileUser.email && !Object.values(socialLinks).some(v => v) && (
                <div className="flex flex-col items-center justify-center py-12 text-center opacity-30 gap-2">
                  <User className="w-4 h-4" />
                  <p className="text-[10px] font-black uppercase tracking-widest">
                    No information added yet
                  </p>
                </div>
              )}
            </div>
          ) : activeTab === "saved" ? (
          <SavedTab savedStories={savedStories} profileUser={profileUser} loading={loading} />
        ) : null}
      </div>

              {viewingStoryIndex !== null && storiesForViewer[viewingStoryIndex] && (
                    <div className="fixed inset-0 bg-black z-[60] flex items-center justify-center" style={{ top: 0, bottom: 0 }}>
                    <div className="relative w-full h-full bg-black flex flex-col overflow-hidden">


                  <div className="absolute top-0 left-0 right-0 z-[70] px-2 pt-1">
                <div className="h-0.5 w-full bg-white/20 rounded-full overflow-hidden">
                  <div 
                    className="h-full bg-white rounded-full transition-all duration-75 ease-linear"
                    style={{ width: `${storyProgress}%` }}
                  />
                </div>
              </div>

              <div className="absolute top-3 left-0 right-0 px-4 flex items-center justify-between z-[60]">
                <div className="flex items-center gap-2">
                  <div 
                    className="w-9 h-9 rounded-full overflow-hidden border-2 border-white/50 shadow-xl cursor-pointer active:scale-90 transition-transform"
                    onClick={(e) => { e.stopPropagation(); router.push(`/home/profile?id=${profileUser.id}`); }}
                  >
                    {profileUser.profile_picture ? (
                      <img src={profileUser.profile_picture} alt="" className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full bg-green-600 flex items-center justify-center text-white font-bold text-xs">
                        {profileUser.full_name.charAt(0)}
                      </div>
                    )}
                  </div>
                  <span className="text-base font-bold text-white leading-tight">
                    {profileUser.full_name}
                  </span>
                </div>
                
<DropdownMenu modal={false} onOpenChange={(open) => { if (open) setIsPaused(true); }}>
                      <DropdownMenuTrigger asChild>
                        <button 
                          onClick={(e) => e.stopPropagation()}
                          className="p-2.5 active:scale-90 transition-transform text-white"
                        >
                          <MoreVertical className="w-5 h-5" />
                        </button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" className="w-56 bg-popover/80 backdrop-blur-xl border-border text-popover-foreground">
                        <div className="px-2 py-1.5 text-[10px] text-muted-foreground font-black uppercase tracking-widest">Story Options</div>
                        <DropdownMenuItem className="gap-2 py-3">
                          <Info className="w-4 h-4" />
                          <div className="flex flex-col">
                            <span>Posted on</span>
                            <span className="text-[10px] text-muted-foreground">
                              {new Date(storiesForViewer[viewingStoryIndex].created_at).toLocaleDateString()} at {new Date(storiesForViewer[viewingStoryIndex].created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                            </span>
                          </div>
                        </DropdownMenuItem>
                      {currentUser?.id === profileUser.id && (
                        <>
                          <DropdownMenuSeparator className="bg-border" />
                          <DropdownMenuItem 
                            onClick={async () => {
                              const supabase = createClient()
                              const storyToDelete = storiesForViewer[viewingStoryIndex]
                              const { error } = await supabase.from('stories').delete().eq('id', storyToDelete.id)
                              if (!error) {
                                const newStories = storiesForViewer.filter(s => s.id !== storyToDelete.id)
                                setStories(stories.filter(s => s.id !== storyToDelete.id))
                                if (newStories.length === 0) {
                                  closeStoryViewer()
                                } else if (viewingStoryIndex >= newStories.length) {
                                  setViewingStoryIndex(newStories.length - 1)
                                }
                                toast.success("Story deleted")
                              }
                            }}
                            className="gap-2 text-red-500 focus:bg-red-500/10 focus:text-red-500 cursor-pointer py-3"
                          >
                            <Trash2 className="w-4 h-4" />
                            <span>Delete Story</span>
                          </DropdownMenuItem>
                        </>
                      )}
                    </DropdownMenuContent>
                  </DropdownMenu>
              </div>

              <div 
                className="flex-1 w-full relative flex flex-col group/viewer overflow-hidden"
                onTouchStart={() => setIsPaused(true)}
                onTouchEnd={() => setIsPaused(false)}
                onMouseDown={() => setIsPaused(true)}
                onMouseUp={() => setIsPaused(false)}
                onMouseLeave={() => setIsPaused(false)}
              >
                <div className="absolute inset-0 flex flex-col">
                  {storiesForViewer[viewingStoryIndex].image_url ? (
                    <div className="absolute inset-0 select-none pointer-events-none overflow-hidden">
                      <div className="w-full h-full">
                        {storiesForViewer[viewingStoryIndex].media_type === 'video' ? (
                          <video src={storiesForViewer[viewingStoryIndex].image_url!} className="w-full h-full object-cover" autoPlay muted loop playsInline />
                        ) : (
                          <img src={storiesForViewer[viewingStoryIndex].image_url!} alt="" className="w-full h-full object-cover" />
                        )}
                      </div>
                      <div className="absolute inset-0 bg-gradient-to-b from-black/40 via-transparent to-black/60" />
                    </div>
                  ) : (
                    <div 
                      className={`absolute inset-0 ${storiesForViewer[viewingStoryIndex].background_color?.startsWith('linear-gradient') ? '' : storiesForViewer[viewingStoryIndex].background_color || "bg-gradient-to-br from-green-500/5 via-background to-green-500/5"}`}
                      style={storiesForViewer[viewingStoryIndex].background_color?.startsWith('linear-gradient') ? { background: storiesForViewer[viewingStoryIndex].background_color! } : {}}
                    />
                  )}

<div className={`relative z-10 flex-1 flex flex-col px-8 pb-32 select-none ${
                      !storiesForViewer[viewingStoryIndex].image_url && storiesForViewer[viewingStoryIndex].content && storiesForViewer[viewingStoryIndex].content!.length <= 200 ? "justify-center" : "justify-start pt-24"
                    }`}>
                      <div className={`w-full ${!storiesForViewer[viewingStoryIndex].image_url && storiesForViewer[viewingStoryIndex].content && storiesForViewer[viewingStoryIndex].content!.length <= 200 ? "text-center" : "text-left"}`}>
                            <AnimatePresence>
                              {isTextVisible && storiesForViewer[viewingStoryIndex].content && (
                                <motion.div
                                  initial={{ opacity: 0, scale: storiesForViewer[viewingStoryIndex].media_position?.textScale || 0.9 }}
                                  animate={{ 
                                    opacity: 1, 
                                    scale: storiesForViewer[viewingStoryIndex].media_position?.textScale || 1,
                                    x: storiesForViewer[viewingStoryIndex].media_position?.text?.x || 0,
                                    y: storiesForViewer[viewingStoryIndex].media_position?.text?.y || 0,
                                  }}
                                  exit={{ opacity: 0, scale: 0.9 }}
                                    style={{
                                      width: storiesForViewer[viewingStoryIndex].media_position?.textWidth || 'fit-content',
                                      height: storiesForViewer[viewingStoryIndex].media_position?.textHeight || 'auto',
                                      maxWidth: "85vw"
                                    }}
                                    className={`space-y-2 pointer-events-auto flex flex-col items-center justify-center`}
                                >
                                  <p className={`leading-relaxed whitespace-pre-wrap transition-all duration-300 ${
                                    storiesForViewer[viewingStoryIndex].image_url || storiesForViewer[viewingStoryIndex].background_color?.startsWith('linear-gradient') || (storiesForViewer[viewingStoryIndex].background_color && ["bg-black", "bg-pink-500", "bg-green-600", "bg-teal-600", "bg-blue-700", "bg-purple-700", "bg-red-700"].includes(storiesForViewer[viewingStoryIndex].background_color!)) ? "text-white drop-shadow-md" : "text-foreground"
                                  } ${
                                    !storiesForViewer[viewingStoryIndex].image_url && storiesForViewer[viewingStoryIndex].content && storiesForViewer[viewingStoryIndex].content!.length <= 200 ? "text-4xl font-black tracking-tight" : "text-base font-medium opacity-90"
                                  } ${
                                    !isContentExpanded && storiesForViewer[viewingStoryIndex].content!.length > 150 ? "line-clamp-3" : ""
                                  }`}>
                                    {renderTextWithMentions(storiesForViewer[viewingStoryIndex].content || "", userMap)}
                                  </p>

                                  {storiesForViewer[viewingStoryIndex].content!.length > 150 && (
                                    <button 
                                      onClick={(e) => { 
                                        e.stopPropagation(); 
                                        setIsContentExpanded(!isContentExpanded);
                                        setIsPaused(true);
                                      }}
                                      className="text-sm font-semibold text-white/80 hover:text-white transition-colors pointer-events-auto"
                                    >
                                      {isContentExpanded ? "See less" : "See more"}
                                    </button>
                                  )}
                                </motion.div>
                              )}
                            </AnimatePresence>
                      </div>
                    </div>

                  <div className="absolute inset-0 z-0 flex pointer-events-auto">
                      <div className="w-1/3 h-full cursor-pointer" onClick={() => handleStoryTap('left')} />
                      <div className="w-1/3 h-full cursor-pointer" />
                      <div className="w-1/3 h-full cursor-pointer" onClick={() => handleStoryTap('right')} />
                    </div>

                    {viewingStoryIndex > 0 && (
                      <button
                        onClick={(e) => { e.stopPropagation(); handleStoryTap('left'); }}
                        className="absolute left-2 top-1/2 -translate-y-1/2 z-[60] w-10 h-10 rounded-full bg-black/30 backdrop-blur-sm flex items-center justify-center text-white opacity-0 group-hover/viewer:opacity-100 transition-opacity hover:bg-black/50 active:scale-90"
                      >
                        <ChevronLeft className="w-6 h-6" />
                      </button>
                    )}
                    
                    {viewingStoryIndex < storiesForViewer.length - 1 && (
                      <button
                        onClick={(e) => { e.stopPropagation(); handleStoryTap('right'); }}
                        className="absolute right-16 top-1/2 -translate-y-1/2 z-[60] w-10 h-10 rounded-full bg-black/30 backdrop-blur-sm flex items-center justify-center text-white opacity-0 group-hover/viewer:opacity-100 transition-opacity hover:bg-black/50 active:scale-90"
                      >
                        <ChevronRight className="w-6 h-6" />
                      </button>
                    )}

                  <AnimatePresence>
                    {showHeartAnimation && (
                      <motion.div
                        initial={{ scale: 0, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        exit={{ scale: 0, opacity: 0 }}
                        transition={{ type: "spring", stiffness: 400, damping: 15 }}
                        className="absolute inset-0 z-[100] flex items-center justify-center pointer-events-none"
                      >
                        <Heart className="w-24 h-24 text-red-500 fill-red-500 drop-shadow-2xl" />
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                  <div className="absolute inset-0 z-50 pointer-events-none flex flex-col">
                      <div className="absolute right-3 bottom-6 flex flex-col items-center">
                        <div className="flex flex-col items-center gap-3 pointer-events-auto">
                            <button 
                              onClick={(e) => { 
                                e.stopPropagation(); 
                                setIsTextVisible(!isTextVisible);
                              }}
                              className="group flex flex-col items-center gap-1 w-12"
                            >
                            <div className={`w-9 h-9 flex items-center justify-center ${isTextVisible ? 'text-white' : 'text-white/40'}`}>
                              <Eye className="w-5 h-5" />
                            </div>
                            <span className="text-[9px] font-bold uppercase tracking-wider text-center text-white">{viewCount > 0 ? viewCount : '0'}</span>
                          </button>

                        <button 
                          onClick={(e) => { e.stopPropagation(); toggleReact(); }}
                          className="group flex flex-col items-center gap-1 w-12 active:scale-90 transition-transform duration-100"
                        >
                          <div className={`w-9 h-9 flex items-center justify-center ${isReacted ? 'text-red-500' : 'text-white'}`}>
                            <Heart className={`w-5 h-5 ${isReacted ? 'fill-current' : ''}`} />
                          </div>
                          <span className="text-[9px] font-bold uppercase tracking-wider text-center text-white">{reactionCount > 0 ? reactionCount : 'Love'}</span>
                        </button>

                        <button 
                          onClick={(e) => { e.stopPropagation(); setIsCommentsOpen(true); setIsPaused(true); }}
                          className="group flex flex-col items-center gap-1 w-12 active:scale-90 transition-transform duration-100"
                        >
                          <div className="w-9 h-9 flex items-center justify-center text-white">
                            <MessageCircle className="w-5 h-5" />
                          </div>
                          <span className="text-[9px] font-bold uppercase tracking-wider text-center text-white">{commentCount > 0 ? commentCount : 'Comment'}</span>
                        </button>

                        <button 
                          onClick={(e) => { e.stopPropagation(); toggleSave(); }}
                          className="group flex flex-col items-center gap-1 w-12 active:scale-90 transition-transform duration-100"
                        >
                          <div className={`w-9 h-9 flex items-center justify-center ${isSaved ? 'text-green-500' : 'text-white'}`}>
                            <Bookmark className={`w-5 h-5 ${isSaved ? 'fill-current' : ''}`} />
                          </div>
                          <span className="text-[9px] font-bold uppercase tracking-wider text-center text-white">Save</span>
                        </button>

                          <button 
                            onClick={(e) => { 
                              e.stopPropagation(); 
                              if (navigator.share) {
                                navigator.share({
                                  title: 'Ringchat Story',
                                  text: `Check out ${profileUser.full_name}'s story on Ringchat!`,
                                  url: window.location.href,
                                }).catch(console.error);
                              } else {
                                navigator.clipboard.writeText(window.location.href);
                                toast.success("Link copied to clipboard!");
                              }
                            }}
                            className="group flex flex-col items-center gap-1 w-12 active:scale-90 transition-transform duration-100"
                          >
                            <div className="w-9 h-9 flex items-center justify-center text-white">
                              <Share2 className="w-5 h-5" />
                            </div>
                            <span className="text-[9px] font-bold uppercase tracking-wider text-center text-white">Share</span>
                          </button>
                        </div>
                      </div>

                      <div className="absolute bottom-6 left-4 right-16 z-[70] pointer-events-auto">
                        <div 
                          onClick={(e) => { e.stopPropagation(); setIsCommentsOpen(true); setIsPaused(true); }}
                          className="w-full bg-black/20 border border-white/10 rounded-full px-5 py-3 flex items-center gap-3 cursor-pointer active:scale-[0.98] transition-all group/comment"
                        >
                          <div className="w-7 h-7 rounded-full bg-white/10 flex items-center justify-center group-hover/comment:bg-white/20 transition-colors">
                            <MessageCircle className="w-4 h-4 text-white" />
                          </div>
                          <span className="text-white/70 text-sm font-medium">Add a comment...</span>
                        </div>
                      </div>
                    </div>

                      </div>


              <AnimatePresence>
                {isCommentsOpen && (
                  <>
                    <motion.div 
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      onClick={() => setIsCommentsOpen(false)}
                      className="absolute inset-0 z-[70]"
                    />
                      <motion.div 
                        drag="y"
                        dragConstraints={{ top: 0, bottom: 0 }}
                        dragElastic={0.1}
                        onDragEnd={(e, info) => {
                          if (info.offset.y > 100) {
                            setIsCommentsOpen(false);
                            setCommentBoxHeight("max-h-[65vh]");
                          } else if (info.offset.y < -100) {
                            setCommentBoxHeight("h-screen max-h-screen");
                          }
                        }}
                        initial={{ y: "100%" }}
                        animate={{ y: 0 }}
                        exit={{ y: "100%" }}
                        transition={{ type: "spring", damping: 25, stiffness: 200 }}
                        className={`absolute bottom-0 left-0 right-0 bg-background border-t border-border rounded-t-3xl z-[80] flex flex-col transition-all duration-300 ${commentBoxHeight}`}
                      >
                        <div className="w-12 h-1.5 bg-muted rounded-full mx-auto my-3 cursor-grab active:cursor-grabbing shrink-0" />
                        <div className="px-6 py-4 border-b border-border flex items-center justify-between shrink-0">
                          <h3 className="text-foreground font-black uppercase tracking-[0.2em] text-xs">Comments ({commentCount})</h3>
                          <button onClick={() => { setIsCommentsOpen(false); setCommentBoxHeight("max-h-[65vh]"); }} className="text-muted-foreground hover:text-foreground p-1 active:scale-95 transition-all">
                            <X className="w-6 h-6" />
                          </button>
                        </div>

                      
                      <div className="flex-1 overflow-y-auto p-4 space-y-4">
                        {loadingComments ? (
                          <div className="flex justify-center p-10">
                            <Loader2 className="w-6 h-6 text-green-500 animate-spin" />
                          </div>
                        ) : comments.length > 0 ? (
comments.map((c) => (
                              <div 
                                key={c.id} 
                                className={`flex gap-3 ${c.parent_id ? "ml-8" : ""} ${c.is_pinned ? "bg-green-500/10 -mx-2 px-2 py-2 rounded-xl border border-green-500/20" : ""}`}
                                onTouchStart={() => handleCommentLongPress(c)}
                                onTouchEnd={handleCommentTouchEnd}
                                onMouseDown={() => handleCommentLongPress(c)}
                                onMouseUp={handleCommentTouchEnd}
                                onMouseLeave={handleCommentTouchEnd}
                              >
                                {c.is_pinned && (
                                  <div className="absolute -top-2 left-2 flex items-center gap-1 text-green-600 text-[9px] font-black uppercase tracking-widest">
                                    <Pin className="w-3 h-3" />
                                    Pinned
                                  </div>
                                )}
                                {c.user.profile_picture ? (
                                  <img src={c.user.profile_picture} alt="" className="w-8 h-8 rounded-full object-cover border border-border flex-shrink-0" />
                                ) : (
                                  <div className="w-8 h-8 rounded-full bg-green-600 flex items-center justify-center text-white text-xs font-bold border border-border flex-shrink-0">
                                    {c.user.full_name?.charAt(0) || c.user.username?.charAt(0) || '?'}
                                  </div>
                                )}
                                <div className="flex-1 min-w-0">
                                  <div className="flex items-center gap-2 mb-1 flex-wrap">
                                    <span className="text-foreground text-sm font-bold">@{c.user.username}</span>
                                    <span className="text-muted-foreground text-xs font-medium">
                                      {new Date(c.created_at).toLocaleDateString()}
                                    </span>
                                  </div>
                                  <p className="text-foreground/90 text-sm leading-relaxed break-words">{renderTextWithMentions(c.comment_text, userMap)}</p>
                                  <div className="flex items-center gap-4 mt-2">
                                    <button 
                                      onClick={() => {
                                        setReplyingTo(c)
                                        commentInputRef.current?.focus()
                                      }}
                                      className="text-xs font-bold text-green-600 hover:text-green-700 active:scale-95 transition-all"
                                    >
                                      Reply
                                    </button>
                                    {currentUser && c.user_id === currentUser.id && (
                                      <button 
                                        onClick={async () => {
                                          const supabase = createClient()
                                          await supabase.from('story_comments').delete().eq('id', c.id)
                                          setComments(comments.filter(com => com.id !== c.id))
                                          setCommentCount(prev => prev - 1)
                                          toast.success("Comment deleted")
                                        }}
                                        className="text-xs font-bold text-red-500 hover:text-red-600 active:scale-95 transition-all"
                                      >
                                        Delete
                                      </button>
                                    )}
                                  </div>
                                </div>
                              </div>
                            ))
                        ) : (
                          <div className="flex flex-col items-center justify-center py-10 opacity-30">
                            <MessageCircle className="w-10 h-10 mb-4" />
                            <p className="text-[10px] font-black uppercase tracking-widest">No comments yet</p>
                          </div>
                        )}
                      </div>

                      {currentUser && (
                        <div className="p-4 border-t border-border bg-muted/20">
                          {replyingTo && (
                            <div className="mb-2 flex items-center justify-between bg-green-500/10 px-3 py-2 rounded-lg">
                              <p className="text-[10px] font-black uppercase tracking-widest text-green-600">
                                Replying to @{replyingTo.user.username}
                              </p>
                              <button onClick={() => setReplyingTo(null)} className="text-green-600 p-0.5">
                                <X className="w-3 h-3" />
                              </button>
                            </div>
                          )}
                          <form onSubmit={handleComment} className="flex items-center gap-3 bg-muted rounded-xl px-4 py-3 border border-border">
                            <input 
                              ref={commentInputRef}
                              type="text" 
                              value={comment}
                              onChange={(e) => setComment(e.target.value)}
                              placeholder={replyingTo ? "Write a reply..." : "Add a comment..."} 
                              className="flex-1 bg-transparent text-foreground text-sm outline-none placeholder:text-muted-foreground"
                            />
                            <button type="submit" disabled={!comment.trim()} className="text-green-500 disabled:opacity-30 p-1 active:scale-95 transition-transform">
                              <Send className="w-4 h-4" />
                            </button>
                          </form>
                        </div>
                      )}
                    </motion.div>
                  </>
                )}
              </AnimatePresence>

              <AnimatePresence>
                {longPressedComment && (
                  <>
                    <motion.div 
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      onClick={() => { setLongPressedComment(null); }}
                      className="absolute inset-0 bg-black/50 z-[90]"
                    />
                    <motion.div 
                      initial={{ scale: 0.9, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      exit={{ scale: 0.9, opacity: 0 }}
                      className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-background rounded-2xl p-4 z-[100] w-64 shadow-2xl border border-border"
                    >
                      <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground mb-3 text-center">Comment Options</p>
                      <button
                        onClick={() => togglePinComment(longPressedComment)}
                        className="w-full py-3 px-4 rounded-xl bg-green-500/10 text-green-600 font-bold text-sm flex items-center justify-center gap-2 active:scale-95 transition-all"
                      >
                        <Pin className="w-4 h-4" />
                        {longPressedComment.is_pinned ? "Unpin Comment" : "Pin Comment"}
                      </button>
                      <button
                        onClick={() => { setLongPressedComment(null); }}
                        className="w-full py-3 mt-2 text-muted-foreground font-medium text-sm active:scale-95 transition-all"
                      >
                        Cancel
                      </button>
                    </motion.div>
                  </>
                )}
              </AnimatePresence>
            </div>
          </div>
        )}

          {showEditModal && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[100] flex items-end sm:items-center justify-center">
            <div className="bg-background w-full max-w-lg max-h-[90vh] flex flex-col rounded-t-3xl sm:rounded-3xl animate-in slide-in-from-bottom-4 shadow-2xl">
              <div className="px-6 py-4 border-b border-border flex items-center justify-between bg-background/80 backdrop-blur-md sticky top-0 z-10">
                <h2 className="text-lg font-black">Edit Profile</h2>
                <button 
                  onClick={() => setShowEditModal(false)}
                  className="p-2 rounded-full hover:bg-muted transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              
              <div className="flex-1 overflow-y-auto p-6 space-y-6 scrollbar-hide">
                <div className="flex flex-col items-center">
                  <div className="relative group">
                    <div 
                      className="w-24 h-24 rounded-full bg-muted flex items-center justify-center overflow-hidden border-4 border-green-600 cursor-pointer shadow-xl transition-transform active:scale-95"
                      onClick={() => fileInputRef.current?.click()}
                    >
                      {profileUser.profile_picture ? (
                        <img src={profileUser.profile_picture} alt="" className="w-full h-full object-cover" />
                      ) : (
                        <span className="text-3xl font-black text-green-600/30">{profileUser.full_name.charAt(0)}</span>
                      )}
                      <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity rounded-full">
                        <Upload className="w-6 h-6 text-white" />
                      </div>
                    </div>
                    <button
                      onClick={() => fileInputRef.current?.click()}
                      className="absolute bottom-0 right-0 w-8 h-8 bg-green-600 rounded-full flex items-center justify-center text-white border-4 border-background shadow-lg active:scale-90 transition-transform"
                    >
                      <Upload className="w-3 h-3" />
                    </button>
                  </div>
                  <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground mt-3">Tap to change photo</p>
                </div>

                <div>
                  <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">Full Name</label>
                  <input
                    type="text"
                    value={editForm.full_name}
                    onChange={(e) => setEditForm({ ...editForm, full_name: e.target.value })}
                    className="w-full mt-2 px-4 py-3 rounded-xl border border-border bg-muted/50 focus:ring-2 focus:ring-green-500 outline-none text-sm font-medium"
                  />
                </div>

                <div>
                  <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">Bio</label>
                  <textarea
                    value={editForm.bio}
                    onChange={(e) => setEditForm({ ...editForm, bio: e.target.value })}
                    placeholder="Write something about yourself..."
                    className="w-full mt-2 px-4 py-3 rounded-xl border border-border bg-muted/50 resize-none focus:ring-2 focus:ring-green-500 outline-none text-sm font-medium"
                    rows={3}
                    maxLength={150}
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">Gender</label>
                    <select
                      value={editForm.gender}
                      onChange={(e) => setEditForm({ ...editForm, gender: e.target.value })}
                      className="w-full mt-2 px-4 py-3 rounded-xl border border-border bg-muted/50 focus:ring-2 focus:ring-green-500 outline-none text-sm font-medium appearance-none cursor-pointer"
                    >
                      <option value="">Select Gender</option>
                      <option value="male">Male</option>
                      <option value="female">Female</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">Date of Birth</label>
                    <input
                      type="date"
                      value={editForm.date_of_birth}
                      onChange={(e) => setEditForm({ ...editForm, date_of_birth: e.target.value })}
                      className="w-full mt-2 px-4 py-3 rounded-xl border border-border bg-muted/50 focus:ring-2 focus:ring-green-500 outline-none text-sm font-medium"
                    />
                  </div>
                </div>

                <div className="pt-4 border-t border-border">
                  <p className="text-xs font-black uppercase tracking-widest text-green-600 mb-4">Contact Information</p>
                  
                  <div className="space-y-4">
                    <div>
                      <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">Country</label>
                      <select
                        value={editForm.country}
                        onChange={(e) => setEditForm({ ...editForm, country: e.target.value })}
                        className="w-full mt-2 px-4 py-3 rounded-xl border border-border bg-muted/50 focus:ring-2 focus:ring-green-500 outline-none text-sm font-medium appearance-none cursor-pointer"
                      >
                        <option value="">Select Country</option>
                        {COUNTRIES.map((country) => (
                          <option key={country.name} value={country.name}>
                            {country.flag} {country.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">Phone</label>
                      <div className="flex gap-2 mt-2">
                        <div className="px-4 py-3 rounded-xl border border-border bg-muted/30 text-sm font-bold text-muted-foreground min-w-[80px] text-center">
                          {editForm.country ? COUNTRIES.find(c => c.name === editForm.country)?.code || "+00" : "+00"}
                        </div>
                        <input
                          type="tel"
                          value={editForm.phone}
                          onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })}
                          placeholder="Phone number"
                          className="flex-1 px-4 py-3 rounded-xl border border-border bg-muted/50 focus:ring-2 focus:ring-green-500 outline-none text-sm font-medium"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">Email</label>
                      <input
                        type="email"
                        value={editForm.email}
                        onChange={(e) => setEditForm({ ...editForm, email: e.target.value })}
                        placeholder="Your email address"
                        className="w-full mt-2 px-4 py-3 rounded-xl border border-border bg-muted/50 focus:ring-2 focus:ring-green-500 outline-none text-sm font-medium"
                      />
                    </div>
                  </div>
                </div>

                <div className="pt-4 border-t border-border">
                  <p className="text-xs font-black uppercase tracking-widest text-green-600 mb-4">Social Media Links</p>
                  
                  <div className="space-y-4">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-blue-600 flex items-center justify-center text-white flex-shrink-0">
                        <FaFacebook className="w-5 h-5" />
                      </div>
                      <input
                        type="url"
                        value={editForm.social_links?.facebook || ""}
                        onChange={(e) => setEditForm({ ...editForm, social_links: { ...editForm.social_links, facebook: e.target.value } })}
                        placeholder="Facebook URL"
                        className="flex-1 px-4 py-3 rounded-xl border border-border bg-muted/50 focus:ring-2 focus:ring-green-500 outline-none text-sm font-medium"
                      />
                    </div>

                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-gradient-to-br from-purple-600 via-pink-500 to-orange-400 flex items-center justify-center text-white flex-shrink-0">
                        <FaInstagram className="w-5 h-5" />
                      </div>
                      <input
                        type="url"
                        value={editForm.social_links?.instagram || ""}
                        onChange={(e) => setEditForm({ ...editForm, social_links: { ...editForm.social_links, instagram: e.target.value } })}
                        placeholder="Instagram URL"
                        className="flex-1 px-4 py-3 rounded-xl border border-border bg-muted/50 focus:ring-2 focus:ring-green-500 outline-none text-sm font-medium"
                      />
                    </div>

                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-black flex items-center justify-center text-white flex-shrink-0">
                        <FaTwitter className="w-5 h-5" />
                      </div>
                      <input
                        type="url"
                        value={editForm.social_links?.twitter || ""}
                        onChange={(e) => setEditForm({ ...editForm, social_links: { ...editForm.social_links, twitter: e.target.value } })}
                        placeholder="Twitter/X URL"
                        className="flex-1 px-4 py-3 rounded-xl border border-border bg-muted/50 focus:ring-2 focus:ring-green-500 outline-none text-sm font-medium"
                      />
                    </div>

                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-blue-700 flex items-center justify-center text-white flex-shrink-0">
                        <FaLinkedin className="w-5 h-5" />
                      </div>
                      <input
                        type="url"
                        value={editForm.social_links?.linkedin || ""}
                        onChange={(e) => setEditForm({ ...editForm, social_links: { ...editForm.social_links, linkedin: e.target.value } })}
                        placeholder="LinkedIn URL"
                        className="flex-1 px-4 py-3 rounded-xl border border-border bg-muted/50 focus:ring-2 focus:ring-green-500 outline-none text-sm font-medium"
                      />
                    </div>

                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-gray-800 flex items-center justify-center text-white flex-shrink-0">
                        <FaGithub className="w-5 h-5" />
                      </div>
                      <input
                        type="url"
                        value={editForm.social_links?.github || ""}
                        onChange={(e) => setEditForm({ ...editForm, social_links: { ...editForm.social_links, github: e.target.value } })}
                        placeholder="GitHub URL"
                        className="flex-1 px-4 py-3 rounded-xl border border-border bg-muted/50 focus:ring-2 focus:ring-green-500 outline-none text-sm font-medium"
                      />
                    </div>

                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-black flex items-center justify-center text-white flex-shrink-0">
                        <FaTiktok className="w-5 h-5" />
                      </div>
                      <input
                        type="url"
                        value={editForm.social_links?.tiktok || ""}
                        onChange={(e) => setEditForm({ ...editForm, social_links: { ...editForm.social_links, tiktok: e.target.value } })}
                        placeholder="TikTok URL"
                        className="flex-1 px-4 py-3 rounded-xl border border-border bg-muted/50 focus:ring-2 focus:ring-green-500 outline-none text-sm font-medium"
                      />
                    </div>

                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-red-600 flex items-center justify-center text-white flex-shrink-0">
                        <FaYoutube className="w-5 h-5" />
                      </div>
                      <input
                        type="url"
                        value={editForm.social_links?.youtube || ""}
                        onChange={(e) => setEditForm({ ...editForm, social_links: { ...editForm.social_links, youtube: e.target.value } })}
                        placeholder="YouTube URL"
                        className="flex-1 px-4 py-3 rounded-xl border border-border bg-muted/50 focus:ring-2 focus:ring-green-500 outline-none text-sm font-medium"
                      />
                    </div>

                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-green-600 flex items-center justify-center text-white flex-shrink-0">
                        <Globe className="w-5 h-5" />
                      </div>
                      <input
                        type="url"
                        value={editForm.social_links?.website || ""}
                        onChange={(e) => setEditForm({ ...editForm, social_links: { ...editForm.social_links, website: e.target.value } })}
                        placeholder="Website URL"
                        className="flex-1 px-4 py-3 rounded-xl border border-border bg-muted/50 focus:ring-2 focus:ring-green-500 outline-none text-sm font-medium"
                      />
                    </div>
                  </div>
                </div>
              </div>

              <div className="p-6 border-t border-border bg-muted/10 flex gap-3">
                <button
                  onClick={() => setShowEditModal(false)}
                  className="flex-1 py-4 rounded-full border-2 border-border text-muted-foreground font-black text-[10px] uppercase tracking-widest transition-all active:scale-95"
                >
                  Cancel
                </button>
                <button
                  onClick={saveProfile}
                  disabled={saving}
                  className="flex-1 py-4 rounded-full bg-green-600 text-white font-black text-[10px] uppercase tracking-widest transition-all active:scale-95 hover:bg-green-700 shadow-lg shadow-green-600/20 disabled:opacity-50"
                >
                  {saving ? "Saving..." : "Save Changes"}
                </button>
              </div>
            </div>
          </div>
        )}

      {/* Block User Dialog */}
      <AlertDialog open={showBlockDialog} onOpenChange={setShowBlockDialog}>
        <AlertDialogContent className="max-w-sm mx-auto rounded-3xl">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-lg font-black">Block {profileUser?.full_name}?</AlertDialogTitle>
            <AlertDialogDescription className="text-sm text-muted-foreground">
              Choose how you want to block this user
            </AlertDialogDescription>
          </AlertDialogHeader>
          
          <div className="space-y-3 py-4">
            <button
                onClick={async () => {
                  if (!currentUser || !profileId) return
                  const supabase = createClient()
                  await supabase.from('blocked_users').insert({ 
                    blocker_id: currentUser.id, 
                    blocked_id: profileId,
                    block_type: 'full'
                  })
                  
                  // Also unfollow and remove as friend
                  await Promise.all([
                    supabase.from('followers').delete().or(`and(follower_id.eq.${currentUser.id},following_id.eq.${profileId}),and(follower_id.eq.${profileId},following_id.eq.${currentUser.id})`),
                    supabase.from('friends').delete().or(`and(user_id.eq.${currentUser.id},friend_id.eq.${profileId}),and(user_id.eq.${profileId},friend_id.eq.${currentUser.id})`)
                  ])

                  setIsBlocked(true)
                  setBlockType('full')
                  setIsFollowing(false)
                  setIsFriend(false)
                  setShowBlockDialog(false)
                  toast.success("User completely blocked")
                }}

              className="w-full p-4 rounded-2xl border-2 border-red-200 bg-red-50 dark:bg-red-950/20 dark:border-red-900 text-left hover:border-red-500 transition-all group"
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-red-500 flex items-center justify-center text-white">
                  <Ban className="w-5 h-5" />
                </div>
                <div className="flex-1">
                  <p className="font-bold text-red-600 dark:text-red-400">Complete Block</p>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Block everything - messages, interactions, profile view, stories
                  </p>
                </div>
              </div>
            </button>

            <button
                onClick={async () => {
                  if (!currentUser || !profileId) return
                  const supabase = createClient()
                  await supabase.from('blocked_users').insert({ 
                    blocker_id: currentUser.id, 
                    blocked_id: profileId,
                    block_type: 'partial'
                  })

                  // Partial block: remove from friends but keep followers if you want, 
                  // but usually a block should break the mutual connection.
                  await supabase.from('friends').delete().or(`and(user_id.eq.${currentUser.id},friend_id.eq.${profileId}),and(user_id.eq.${profileId},friend_id.eq.${currentUser.id})`)

                  setIsBlocked(true)
                  setBlockType('partial')
                  setIsFriend(false)
                  setShowBlockDialog(false)
                  toast.success("User interaction blocked")
                }}

              className="w-full p-4 rounded-2xl border-2 border-orange-200 bg-orange-50 dark:bg-orange-950/20 dark:border-orange-900 text-left hover:border-orange-500 transition-all group"
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-orange-500 flex items-center justify-center text-white">
                  <MessageCircle className="w-5 h-5" />
                </div>
                <div className="flex-1">
                  <p className="font-bold text-orange-600 dark:text-orange-400">Interaction Block</p>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Block messages, reactions, comments, shares - but can view profile & stories
                  </p>
                </div>
              </div>
            </button>
          </div>
          
          <AlertDialogFooter>
            <AlertDialogCancel className="rounded-full font-bold">Cancel</AlertDialogCancel>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}


function TabButton({ active, onClick, icon: Icon, label }: any) {
  return (
    <button 
      onClick={onClick}
      className={`flex-1 py-4 flex items-center justify-center gap-2 border-b-2 transition-all ${
        active ? "border-green-600 text-green-600" : "border-transparent text-muted-foreground hover:text-foreground"
      }`}
    >
      <Icon className="w-4 h-4" />
      <span className="text-[10px] font-black uppercase tracking-widest">{label}</span>
    </button>
  )
}

interface ContentStory {
  id: string
  image_url: string | null
  content: string | null
  media_type: string
  created_at: string
  background_color?: string | null
}

function ContentTab({ stories, profileUser }: { stories: ContentStory[], profileUser: UserData }) {
  const router = useRouter()
  const [storyStats, setStoryStats] = useState<Record<string, { views: number; reactions: number; comments: number }>>({})

  useEffect(() => {
    const fetchStats = async () => {
      if (stories.length === 0) return
      const supabase = createClient()
      
      const statsMap: Record<string, { views: number; reactions: number; comments: number }> = {}
      
      await Promise.all(stories.map(async (story) => {
        const [viewsRes, reactionsRes, commentsRes] = await Promise.all([
          supabase.from('story_views').select('id', { count: 'exact', head: true }).eq('story_id', story.id),
          supabase.from('story_reactions').select('id', { count: 'exact', head: true }).eq('story_id', story.id),
          supabase.from('story_comments').select('id', { count: 'exact', head: true }).eq('story_id', story.id)
        ])
        
        statsMap[story.id] = {
          views: viewsRes.count || 0,
          reactions: reactionsRes.count || 0,
          comments: commentsRes.count || 0
        }
      }))
      
      setStoryStats(statsMap)
    }
    
    fetchStats()
  }, [stories])

  if (stories.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center opacity-30 gap-2">
        <BookOpen className="w-4 h-4" />
          <p className="text-[10px] font-black uppercase tracking-widest">
            No stories yet
          </p>
      </div>
    )
  }

  return (
    <div className="grid grid-cols-3 gap-2 p-3">
      {stories.map((story, index) => (
        <div 
          key={story.id} 
          className="flex flex-col cursor-pointer" 
          onClick={() => router.push(`/home?userId=${profileUser.id}&storyId=${story.id}`)}
        >
          <div className="aspect-[9/16] rounded-xl overflow-hidden bg-muted relative">
            {story.image_url ? (
              story.media_type === 'video' ? (
                <video src={story.image_url} className="w-full h-full object-cover" muted />
              ) : (
                <img src={story.image_url} alt="" className="w-full h-full object-cover" />
              )
            ) : (
              <div 
                className="w-full h-full p-2 flex items-center justify-center"
                style={story.background_color?.startsWith('linear-gradient') ? { background: story.background_color } : { background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)' }}
              >
                <p className="line-clamp-5 text-[8px] text-center font-bold text-white leading-tight">{story.content}</p>
              </div>
            )}
            <div className="absolute bottom-0 left-0 right-0 p-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1 text-white">
                  <Eye className="w-4 h-4" />
                  <span className="text-[10px] font-bold">{storyStats[story.id]?.views || 0}</span>
                </div>
                <div className="flex items-center gap-1 text-white">
                  <Heart className="w-4 h-4" />
                  <span className="text-[10px] font-bold">{storyStats[story.id]?.reactions || 0}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      ))}
    </div>
  )
}

function SavedTab({ savedStories, profileUser, loading }: { savedStories: Story[], profileUser: UserData, loading: boolean }) {
  const router = useRouter()
  const [storyStats, setStoryStats] = useState<Record<string, { views: number; reactions: number; comments: number }>>({})

  useEffect(() => {
    const fetchStats = async () => {
      if (savedStories.length === 0) return
      const supabase = createClient()
      
      const statsMap: Record<string, { views: number; reactions: number; comments: number }> = {}
      
      await Promise.all(savedStories.map(async (story) => {
        const [viewsRes, reactionsRes, commentsRes] = await Promise.all([
          supabase.from('story_views').select('id', { count: 'exact', head: true }).eq('story_id', story.id),
          supabase.from('story_reactions').select('id', { count: 'exact', head: true }).eq('story_id', story.id),
          supabase.from('story_comments').select('id', { count: 'exact', head: true }).eq('story_id', story.id)
        ])
        
        statsMap[story.id] = {
          views: viewsRes.count || 0,
          reactions: reactionsRes.count || 0,
          comments: commentsRes.count || 0
        }
      }))
      
      setStoryStats(statsMap)
    }
    
    fetchStats()
  }, [savedStories])

  if (savedStories.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center opacity-30 gap-2">
        <Bookmark className="w-4 h-4" />
        <p className="text-[10px] font-black uppercase tracking-widest">
          No saved stories
        </p>
      </div>
    )
  }

  return (
    <div className="grid grid-cols-3 gap-2 p-3">
      {savedStories.map((story) => (
        <div 
          key={story.id} 
          className="flex flex-col cursor-pointer" 
          onClick={() => {
            const allSavedIds = savedStories.map(s => s.id).join(',')
            router.push(`/home?savedIds=${allSavedIds}&storyId=${story.id}`)
          }}
        >
          <div className="aspect-[9/16] rounded-xl overflow-hidden bg-muted relative">
            {story.image_url ? (
              story.media_type === 'video' ? (
                <video src={story.image_url} className="w-full h-full object-cover" muted />
              ) : (
                <img src={story.image_url} alt="" className="w-full h-full object-cover" />
              )
            ) : (
              <div 
                className="w-full h-full p-2 flex items-center justify-center"
                style={story.background_color?.startsWith('linear-gradient') ? { background: story.background_color } : { background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)' }}
              >
                <p className="line-clamp-5 text-[8px] text-center font-bold text-white leading-tight">{story.content}</p>
              </div>
            )}
            <div className="absolute bottom-0 left-0 right-0 p-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1 text-white">
                  <Eye className="w-4 h-4" />
                  <span className="text-[10px] font-bold">{storyStats[story.id]?.views || 0}</span>
                </div>
                <div className="flex items-center gap-1 text-white">
                  <Heart className="w-4 h-4" />
                  <span className="text-[10px] font-bold">{storyStats[story.id]?.reactions || 0}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      ))}
    </div>
  )
}
