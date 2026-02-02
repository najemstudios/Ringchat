"use client"

import { useState, useEffect, useRef, Suspense } from "react"
import { useSearchParams, useRouter } from "next/navigation"
import { useAuth } from "@/context/AuthContext"
import { createClient } from "@/lib/supabase/client"
import { motion, AnimatePresence } from "framer-motion"
import { 
  MoreVertical, 
  Heart, 
  MessageCircle, 
  Bookmark, 
  Share2, 
  Send,
  Loader2,
  BookOpen,
  Plus,
  X,
  Info,
  Trash2,
    Eye,
    Search,
    Settings,
    ArrowLeft,
    Menu
  } from "lucide-react"
  import { useMenu } from "@/context/MenuContext"



interface Story {
  id: string
  user_id: string
  image_url: string | null
  content: string | null
  media_type: 'image' | 'video' | 'text'
  background_color: string | null
  created_at: string
  media_position?: {
    media?: { x: number, y: number },
    text?: { x: number, y: number },
    textScale?: number,
    x?: number, // Legacy support
    y?: number  // Legacy support
  }
  user: {
    id: string
    full_name: string
    username: string
    profile_picture: string
  }
  views?: { count: number }[]
  saves?: { count: number }[]
}

interface Comment {
  id: string
  story_id: string
  user_id: string
  comment_text: string
  parent_id: string | null
  created_at: string
  user: {
    id: string
    full_name: string
    username: string
    profile_picture: string
  }
}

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
import { 
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator
} from "@/components/ui/dropdown-menu"
import { toast } from "sonner"
import { RingchatLogoSmall } from "@/components/RingchatLogo"
import Link from "next/link"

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

export default function StoriesHomePage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="animate-pulse">
          <RingchatLogoSmall size={64} />
        </div>
      </div>
    }>
      <StoriesContent />
    </Suspense>
  )
}

function StoriesContent() {
  const searchParams = useSearchParams()
  const router = useRouter()
  const { user } = useAuth()
  const { openMenu } = useMenu()
  const [stories, setStories] = useState<Story[]>([])
  const [currentIndex, setCurrentIndex] = useState(0)
  const [loading, setLoading] = useState(true)
  const [comment, setComment] = useState("")
  const [isReacted, setIsReacted] = useState(false)
  const [isSaved, setIsSaved] = useState(false)
  const [isFollowing, setIsFollowing] = useState(false)
  const [isFriend, setIsFriend] = useState(false)
  const [showFullText, setShowFullText] = useState(false)
  
  const [reactionCount, setReactionCount] = useState(0)
  const [commentCount, setCommentCount] = useState(0)
  const [isCommentsOpen, setIsCommentsOpen] = useState(false)
  const [comments, setComments] = useState<Comment[]>([])

  const [loadingComments, setLoadingComments] = useState(false)
  const [replyingTo, setReplyingTo] = useState<Comment | null>(null)
  const [direction, setDirection] = useState(0)
  const [showMentionSuggestions, setShowMentionSuggestions] = useState(false)
  const [mentionQuery, setMentionQuery] = useState("")
  const [mentionUsers, setMentionUsers] = useState<{id: string, username: string, full_name: string, profile_picture: string}[]>([])
  const [mentionCursorPos, setMentionCursorPos] = useState(0)
  const [userMap, setUserMap] = useState<Record<string, string>>({})
  const lastWheelTime = useRef(0)
  const commentInputRef = useRef<HTMLInputElement>(null)
  const [viewCount, setViewCount] = useState(0)
  const viewTimerRef = useRef<NodeJS.Timeout | null>(null)
  const hasCountedViewRef = useRef(false)
  const [storyProgress, setStoryProgress] = useState(0)
  const autoSwipeTimerRef = useRef<NodeJS.Timeout | null>(null)
  const progressIntervalRef = useRef<NodeJS.Timeout | null>(null)
  const [isPaused, setIsPaused] = useState(false)
const [showHeartAnimation, setShowHeartAnimation] = useState(false)
    const lastTapTimeRef = useRef(0)
    const [isDragging, setIsDragging] = useState(false)
    const [isCommentsFullView, setIsCommentsFullView] = useState(false)

  useEffect(() => {
    window.dispatchEvent(new CustomEvent('commentsToggle', { detail: { isOpen: isCommentsOpen } }))
  }, [isCommentsOpen])

  const viewMode = searchParams.get("view")
  const storyIdParam = searchParams.get("storyId")
  const userIdParam = searchParams.get("userId")
  const savedIdsParam = searchParams.get("savedIds")
  const isPreviewMode = viewMode === "preview"

  useEffect(() => {
    const fetchStories = async () => {
      setLoading(true)
      const supabase = createClient()
      
      let query = supabase
        .from('stories')
        .select(`
          id,
          user_id,
          image_url,
          content,
          media_type,
          background_color,
          created_at,
          media_position,
          user:users!stories_user_id_fkey(id, full_name, username, profile_picture),
          views:story_views(count),
          reactions:story_reactions(count),
          comments:story_comments(count)
        `)
      
      // Default to last 24 hours for main feed
      if (!userIdParam && !savedIdsParam) {
        const twentyFourHoursAgo = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString()
        query = query.gte('created_at', twentyFourHoursAgo)
      }
      
      if (userIdParam) {
        query = query.eq('user_id', userIdParam)
      }
      
      if (savedIdsParam) {
        const savedIds = savedIdsParam.split(',')
        query = query.in('id', savedIds)
      }
      
      const { data } = await query.order('created_at', { ascending: false })


if (data) {
          setStories(data)
          if (storyIdParam) {
            const idx = data.findIndex(s => s.id === storyIdParam)
            if (idx !== -1) setCurrentIndex(idx)
          }
          
          const allMentions = new Set<string>()
          data.forEach((story: any) => {
            if (story.content) {
              const mentions = story.content.match(/@(\w+)/g)
              if (mentions) {
                mentions.forEach((m: string) => allMentions.add(m.slice(1).toLowerCase()))
              }
            }
            if (story.user?.username) {
              allMentions.add(story.user.username.toLowerCase())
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
        }
        setLoading(false)
    }

    fetchStories()
  }, [user, storyIdParam, userIdParam, savedIdsParam])

  const currentStory = stories[currentIndex]

  useEffect(() => {
    if (!currentStory || !user || isPreviewMode) return
    hasCountedViewRef.current = false

    const checkInteractions = async () => {
      const supabase = createClient()
      
        const [reactionRes, saveRes, followingRes, friendRes, countsRes, commentCountsRes, viewCountRes] = await Promise.all([
          supabase.from('story_reactions').select('id').eq('story_id', currentStory.id).eq('user_id', user.id).maybeSingle(),
          supabase.from('story_saves').select('id').eq('story_id', currentStory.id).eq('user_id', user.id).maybeSingle(),
          supabase.from('followers').select('id').eq('follower_id', user.id).eq('following_id', currentStory.user_id).maybeSingle(),
          supabase.from('friends').select('id').eq('user_id', user.id).eq('friend_id', currentStory.user_id).maybeSingle(),
          supabase.from('story_reactions').select('id', { count: 'exact', head: true }).eq('story_id', currentStory.id),
          supabase.from('story_comments').select('id', { count: 'exact', head: true }).eq('story_id', currentStory.id),
          supabase.from('story_views').select('id', { count: 'exact', head: true }).eq('story_id', currentStory.id)
        ])
        
        console.log('View count response:', viewCountRes)
        
        setIsReacted(!!reactionRes.data)
        setIsSaved(!!saveRes.data)
        setIsFollowing(!!followingRes.data)
        setIsFriend(!!friendRes.data)
        setReactionCount(countsRes.count || 0)
        setCommentCount(commentCountsRes.count || 0)
        setViewCount(viewCountRes.count ?? 0)
    }

    checkInteractions()

      if (viewTimerRef.current) clearTimeout(viewTimerRef.current)
      
      if (currentStory && user && !isPreviewMode && !isPaused && !isCommentsOpen) {
        viewTimerRef.current = setTimeout(async () => {
            if (hasCountedViewRef.current) return
            hasCountedViewRef.current = true
            
            const supabase = createClient()
            const { data: existingView, error: checkError } = await supabase
              .from('story_views')
              .select('id')
              .eq('story_id', currentStory.id)
              .eq('user_id', user.id)
              .maybeSingle()
            
            console.log('Checking existing view:', { existingView, checkError })
            
            if (!existingView && !checkError) {
              const { error } = await supabase
                .from('story_views')
                .insert({ story_id: currentStory.id, user_id: user.id })
              
              console.log('View insert result:', { error })
              
              if (!error) {
                setViewCount(prev => prev + 1)
              }
            }
          }, 3000)
      }

    return () => {
      if (viewTimerRef.current) clearTimeout(viewTimerRef.current)
    }
  }, [currentStory, user, isPreviewMode, isPaused, isCommentsOpen])

  useEffect(() => {
    setShowFullText(false)
    setIsCommentsOpen(false)
  }, [currentIndex])

  useEffect(() => {
    if (!currentStory || isPreviewMode) return
    
    setStoryProgress(0)
    
    if (autoSwipeTimerRef.current) clearTimeout(autoSwipeTimerRef.current)
    if (progressIntervalRef.current) clearInterval(progressIntervalRef.current)

    const STORY_DURATION = 5000
    const PROGRESS_INTERVAL = 50
    
    if (!isPaused && !isCommentsOpen) {
      progressIntervalRef.current = setInterval(() => {
        setStoryProgress(prev => {
          const newProgress = prev + (PROGRESS_INTERVAL / STORY_DURATION) * 100
          return Math.min(newProgress, 100)
        })
      }, PROGRESS_INTERVAL)
      
      autoSwipeTimerRef.current = setTimeout(() => {
        if (currentIndex < stories.length - 1) {
          handleNext()
        }
      }, STORY_DURATION)
    }

    return () => {
      if (autoSwipeTimerRef.current) clearTimeout(autoSwipeTimerRef.current)
      if (progressIntervalRef.current) clearInterval(progressIntervalRef.current)
    }
  }, [currentStory?.id, isPaused, isCommentsOpen, currentIndex, stories.length, isPreviewMode])

  const fetchComments = async () => {
    if (!currentStory) return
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
        user:users(id, full_name, username, profile_picture)
      `)
      .eq('story_id', currentStory.id)
      .order('created_at', { ascending: true })
    
    if (data) {
      setComments(data as any)
      const newUserMap: Record<string, string> = {}
      data.forEach((c: any) => {
        if (c.user?.username && c.user?.id) {
          newUserMap[c.user.username.toLowerCase()] = c.user.id
        }
      })
      if (currentStory.user?.username && currentStory.user?.id) {
        newUserMap[currentStory.user.username.toLowerCase()] = currentStory.user.id
      }
      setUserMap(prev => ({ ...prev, ...newUserMap }))
    }
    setLoadingComments(false)
  }

  useEffect(() => {
    if (isCommentsOpen) {
      fetchComments()
    }
  }, [isCommentsOpen, currentStory?.id])

  useEffect(() => {
    const searchMentionUsers = async () => {
      if (!mentionQuery || mentionQuery.length < 1) {
        setMentionUsers([])
        return
      }
      const supabase = createClient()
      const { data } = await supabase
        .from('users')
        .select('id, username, full_name, profile_picture')
        .ilike('username', `%${mentionQuery}%`)
        .limit(5)
      if (data) setMentionUsers(data)
    }
    searchMentionUsers()
  }, [mentionQuery])

  const handleCommentChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value
    const cursorPos = e.target.selectionStart || 0
    setComment(value)
    
    const textBeforeCursor = value.slice(0, cursorPos)
    const atIndex = textBeforeCursor.lastIndexOf('@')
    
    if (atIndex !== -1) {
      const textAfterAt = textBeforeCursor.slice(atIndex + 1)
      if (!textAfterAt.includes(' ') && textAfterAt.length >= 0) {
        setMentionQuery(textAfterAt)
        setMentionCursorPos(atIndex)
        setShowMentionSuggestions(true)
        return
      }
    }
    setShowMentionSuggestions(false)
    setMentionQuery("")
  }

  const insertMention = (username: string) => {
    const beforeMention = comment.slice(0, mentionCursorPos)
    const afterMention = comment.slice(mentionCursorPos + mentionQuery.length + 1)
    setComment(`${beforeMention}@${username} ${afterMention}`)
    setShowMentionSuggestions(false)
    setMentionQuery("")
    commentInputRef.current?.focus()
  }

    const handleNext = () => {
      if (currentIndex < stories.length - 1) {
        setDirection(1)
        setCurrentIndex(currentIndex + 1)
        setReplyingTo(null)
      }
    }

    const handlePrev = () => {
      if (currentIndex > 0) {
        setDirection(-1)
        setCurrentIndex(currentIndex - 1)
        setReplyingTo(null)
      }
    }

  const handleDoubleTap = async () => {
    if (!user || !currentStory) return
    if (!isReacted) {
      setShowHeartAnimation(true)
      setTimeout(() => setShowHeartAnimation(false), 1000)
      const supabase = createClient()
      await supabase.from('story_reactions').insert({ story_id: currentStory.id, user_id: user.id, reaction_type: 'heart' })
      setIsReacted(true)
      setReactionCount(prev => prev + 1)
      if (user.id !== currentStory.user_id) {
        await supabase.from('notifications').insert({
          user_id: currentStory.user_id,
          actor_id: user.id,
          type: 'like',
          story_id: currentStory.id,
          content: 'liked your story'
        })
      }
    } else {
      setShowHeartAnimation(true)
      setTimeout(() => setShowHeartAnimation(false), 1000)
    }
  }

  const handleStoryTap = (e: React.MouseEvent, zone: 'left' | 'center' | 'right') => {
    const now = Date.now()
    const timeSinceLastTap = now - lastTapTimeRef.current
    
    if (timeSinceLastTap < 300) {
      e.stopPropagation()
      handleDoubleTap()
      lastTapTimeRef.current = 0
    } else {
      lastTapTimeRef.current = now
      if (zone === 'left') {
        handlePrev()
      } else if (zone === 'right') {
        handleNext()
      }
    }
  }


  const toggleReact = async () => {
    if (!user || !currentStory) return
    const supabase = createClient()
    if (isReacted) {
      await supabase.from('story_reactions').delete().eq('story_id', currentStory.id).eq('user_id', user.id)
      setIsReacted(false)
      setReactionCount(prev => Math.max(0, prev - 1))
    } else {
      await supabase.from('story_reactions').insert({ story_id: currentStory.id, user_id: user.id, reaction_type: 'heart' })
      setIsReacted(true)
      setReactionCount(prev => prev + 1)
      
      if (user.id !== currentStory.user_id) {
        await supabase.from('notifications').insert({
          user_id: currentStory.user_id,
          actor_id: user.id,
          type: 'like',
          story_id: currentStory.id,
          content: 'liked your story'
        })
      }
    }
  }

  const toggleSave = async () => {
    if (!user || !currentStory) return
    const supabase = createClient()
    if (isSaved) {
      await supabase.from('story_saves').delete().eq('story_id', currentStory.id).eq('user_id', user.id)
      setIsSaved(false)
    } else {
      await supabase.from('story_saves').insert({ story_id: currentStory.id, user_id: user.id })
      setIsSaved(true)
      
      if (user.id !== currentStory.user_id) {
        await supabase.from('notifications').insert({
          user_id: currentStory.user_id,
          actor_id: user.id,
          type: 'save',
          story_id: currentStory.id,
          content: 'saved your story'
        })
      }
    }
  }

  const handleComment = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!user || !currentStory || !comment.trim()) return
    const supabase = createClient()
    const { data } = await supabase.from('story_comments').insert({ 
      story_id: currentStory.id, 
      user_id: user.id, 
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
      
      if (user.id !== currentStory.user_id) {
        await supabase.from('notifications').insert({
          user_id: currentStory.user_id,
          actor_id: user.id,
          type: 'comment',
          story_id: currentStory.id,
          content: `commented: ${comment.substring(0, 30)}${comment.length > 30 ? '...' : ''}`
        })
      }
    }
    setComment("")
    setReplyingTo(null)
  }

  const deleteStory = async () => {
    if (!user || !currentStory) return
    const supabase = createClient()
    const { error } = await supabase.from('stories').delete().eq('id', currentStory.id)
    if (!error) {
      const newStories = stories.filter(s => s.id !== currentStory.id)
      setStories(newStories)
      if (newStories.length === 0) router.push('/home?view=preview')
      else if (currentIndex >= newStories.length) setCurrentIndex(newStories.length - 1)
      toast.success("Story deleted")
    }
  }

  if (isPreviewMode) {
    return (
      <div className="flex flex-col min-h-screen bg-background pb-24">
        {loading ? (
          <div className="flex-1 flex items-center justify-center p-20">
            <Loader2 className="w-8 h-8 text-green-600 animate-spin" />
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-2 sm:gap-3 p-3 sm:p-4 max-w-7xl mx-auto w-full">
            {stories.length > 0 && stories.map((story, idx) => (
              <div 
                key={story.id} 
                className="aspect-[9/16] relative bg-muted rounded-xl sm:rounded-2xl overflow-hidden group cursor-pointer shadow-sm sm:shadow-md border border-border transition-all duration-200 hover:shadow-xl hover:-translate-y-0.5 sm:hover:-translate-y-1 active:scale-[0.98]"
                onClick={() => {
                  setCurrentIndex(idx)
                  router.push('/home')
                }}
              >
{story.image_url ? (
                    <>
                      <img src={story.image_url} alt="" className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105" />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-black/30" />
                    </>
                  ) : (
                    <div 
                      className={`w-full h-full flex items-center justify-center p-4 ${
                        story.background_color?.startsWith('linear-gradient') ? '' : story.background_color || "bg-gradient-to-br from-slate-800 to-slate-900"
                      }`}
                      style={story.background_color?.startsWith('linear-gradient') ? { background: story.background_color } : {}}
                    >
                      <p className="text-white text-center text-sm sm:text-base font-semibold leading-relaxed line-clamp-6 px-1">{story.content}</p>
                    </div>
                  )}
                  <div className="absolute bottom-0 left-0 right-0 p-2.5 sm:p-3 flex items-center justify-between">
                    <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-full overflow-hidden border-2 border-white/60 shadow-lg flex-shrink-0">
                      {story.user.profile_picture ? (
                        <img src={story.user.profile_picture} alt="" className="w-full h-full object-cover" />
                      ) : (
                        <div className="w-full h-full bg-green-600 flex items-center justify-center text-white text-xs font-bold">
                          {story.user.username.charAt(0)}
                        </div>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5 text-white bg-black/20 backdrop-blur-sm px-2.5 py-1.5 rounded-full border border-white/20 shadow-lg">
                      <Eye className="w-4 h-4 sm:w-5 h-5 drop-shadow-lg" />
                      <span className="text-xs sm:text-sm font-black drop-shadow-lg leading-none">{story.views?.[0]?.count || 0}</span>
                    </div>

                    <div className="w-8 h-8 sm:w-9 sm:h-9 flex items-center justify-center bg-black/20 backdrop-blur-sm rounded-full border border-white/20 text-white shadow-lg">
                      <Bookmark className="w-4 h-4 sm:w-5 h-5 drop-shadow-lg" />
                    </div>
                  </div>
              </div>
            ))}
          </div>
        )}
      </div>
    )
  }

  if (loading) {
    return (
      <div className="fixed inset-0 top-16 bottom-14 bg-background z-40 flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-green-600 animate-spin" />
      </div>
    )
  }

  if (!currentStory) {
    return (
      <div className="flex flex-col min-h-screen bg-background pb-24 items-center justify-center">
        <div className="w-20 h-20 rounded-full bg-muted flex items-center justify-center mb-6">
          <BookOpen className="w-10 h-10 text-muted-foreground" />
        </div>
        <p className="text-sm text-muted-foreground">No stories yet</p>
        <button 
          onClick={() => router.push('/home/stories/create')}
          className="mt-4 px-6 py-3 bg-green-600 text-white rounded-xl font-bold active:scale-95 transition-all"
        >
          Create Story
        </button>
      </div>
    )
  }

  const isShortText = currentStory.content && currentStory.content.length <= 200
  const isLongText = currentStory.content && currentStory.content.length > 200

  const variants = {
    initial: (dir: number) => ({
      y: dir > 0 ? 300 : dir < 0 ? -300 : 0,
      opacity: 0,
      scale: 0.95
    }),
    animate: {
      y: 0,
      opacity: 1,
      scale: 1
    },
    exit: (dir: number) => ({
      y: dir > 0 ? -300 : dir < 0 ? 300 : 0,
      opacity: 0,
      scale: 0.95
    })
  }

  return (
    <div className="fixed inset-0 bg-black z-[100] flex items-center justify-center">
      <div className="relative w-full h-full bg-black flex flex-col overflow-hidden">
        <div className="absolute top-0 left-0 right-0 z-[70] px-2 pt-2">
          <div className="h-0.5 w-full bg-white/20 rounded-full overflow-hidden">
            <div 
              className="h-full bg-white rounded-full transition-all duration-75 ease-linear"
              style={{ width: `${storyProgress}%` }}
            />
          </div>
        </div>

        <div className="absolute top-4 left-0 right-0 px-4 flex items-center justify-between z-[80]">
          <div className="flex items-center gap-3">
            <button 
              onClick={(e) => { e.stopPropagation(); router.push('/home?view=preview'); }}
              className="p-1 text-white active:scale-90 transition-transform hover:bg-white/10 rounded-full"
            >
              <ArrowLeft className="w-6 h-6 drop-shadow-lg" />
            </button>
            <div 
              className="w-10 h-10 rounded-full overflow-hidden border-2 border-white/80 shadow-2xl cursor-pointer active:scale-90 transition-transform"
              onClick={(e) => { e.stopPropagation(); router.push(`/home/profile?id=${currentStory.user_id}`); }}
            >
              {currentStory.user.profile_picture ? (
                <img src={currentStory.user.profile_picture} alt="" className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full bg-green-600 flex items-center justify-center text-white font-bold text-sm">
                  {currentStory.user.username.charAt(0)}
                </div>
              )}
            </div>
            <div className="flex flex-col">
              <span className="text-sm font-bold text-white leading-tight drop-shadow-md">
                {currentStory.user.username}
              </span>
            </div>
          </div>
      
          <div className="flex items-center gap-1">
            <DropdownMenu modal={false} onOpenChange={(open) => setIsPaused(open)}>
              <DropdownMenuTrigger asChild>
                <button 
                  onClick={(e) => e.stopPropagation()}
                  onPointerDown={(e) => e.stopPropagation()}
                  className="p-2 active:scale-90 transition-transform text-white hover:bg-white/10 rounded-full"
                >
                  <MoreVertical className="w-6 h-6 drop-shadow-lg" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56 bg-popover/80 backdrop-blur-xl border-border text-popover-foreground" onPointerDown={(e) => e.stopPropagation()} onTouchStart={(e) => e.stopPropagation()} onTouchMove={(e) => e.stopPropagation()} onTouchEnd={(e) => e.stopPropagation()}>
                <div className="px-2 py-1.5 text-[10px] text-muted-foreground font-black uppercase tracking-widest">Story Options</div>
                <DropdownMenuItem 
                  onSelect={(e) => { e.preventDefault(); e.stopPropagation(); }}
                  className="gap-2 focus:bg-accent focus:text-accent-foreground cursor-pointer py-3"
                >
                  <Info className="w-4 h-4" />
                  <div className="flex flex-col">
                    <span>Posted on</span>
                    <span className="text-[10px] text-muted-foreground">
                      {new Date(currentStory.created_at).toLocaleDateString()} at {new Date(currentStory.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                </DropdownMenuItem>
                {user?.id === currentStory.user_id && (
                  <>
                    <DropdownMenuSeparator className="bg-border" />
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <DropdownMenuItem 
                          onSelect={(e) => { e.preventDefault(); e.stopPropagation(); }}
                          className="gap-2 text-red-500 focus:bg-red-500/10 focus:text-red-500 cursor-pointer py-3"
                        >
                          <Trash2 className="w-4 h-4" />
                          <span>Delete Story</span>
                        </DropdownMenuItem>
                      </AlertDialogTrigger>
                      <AlertDialogContent className="bg-background border-border text-foreground" onPointerDown={(e) => e.stopPropagation()}>
                        <AlertDialogHeader>
                          <AlertDialogTitle>Delete this story?</AlertDialogTitle>
                          <AlertDialogDescription className="text-muted-foreground">
                            This action cannot be undone. This story will be permanently removed from Ringchat.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel className="bg-muted border-border text-foreground hover:bg-muted/80">Cancel</AlertDialogCancel>
                          <AlertDialogAction 
                            onClick={(e) => { e.stopPropagation(); deleteStory(); }}
                            className="bg-red-600 hover:bg-red-700 text-white"
                          >
                            Delete Permanently
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  </>
                )}
              </DropdownMenuContent>
            </DropdownMenu>

            <button 
              onClick={(e) => { e.stopPropagation(); openMenu(); }}
              className="p-2 active:scale-90 transition-transform text-white hover:bg-white/10 rounded-full"
            >
              <Menu className="w-6 h-6 drop-shadow-lg" />
            </button>
          </div>
        </div>

        <div 
          className="flex-1 w-full relative flex flex-col group/viewer overflow-hidden"
          onWheel={(e) => {
            const now = Date.now()
            if (now - lastWheelTime.current < 800) return
            
            if (Math.abs(e.deltaY) > 30) {
              if (e.deltaY > 0) handleNext()
              else handlePrev()
              lastWheelTime.current = now
            }
          }}
          onTouchStart={() => setIsPaused(true)}
          onTouchEnd={() => setIsPaused(false)}
          onMouseDown={() => setIsPaused(true)}
          onMouseUp={() => setIsPaused(false)}
          onMouseLeave={() => setIsPaused(false)}
        >
          <AnimatePresence initial={false} custom={direction}>
            <motion.div
              key={currentStory.id}
              custom={direction}
              variants={variants}
              initial="initial"
              animate="animate"
              exit="exit"
              transition={{ type: "tween", duration: 0.25, ease: "easeOut" }}
              className="absolute inset-0 flex flex-col touch-none"
              drag="y"
              dragConstraints={{ top: 0, bottom: 0 }}
              dragElastic={0.6}
              onDragStart={() => setIsDragging(true)}
              onDragEnd={(_, info) => {
                setIsDragging(false)
                const swipeThreshold = 50
                const swipeVelocity = 500
                
                if (info.offset.y < -swipeThreshold || info.velocity.y < -swipeVelocity) {
                  handleNext()
                } else if (info.offset.y > swipeThreshold || info.velocity.y > swipeVelocity) {
                  handlePrev()
                }
              }}
            >
              {currentStory.image_url ? (
                <div className="absolute inset-0 select-none pointer-events-none overflow-hidden">
                  <motion.div 
                    className="w-full h-full"
                    style={{
                      x: (currentStory.media_position?.media?.x ?? currentStory.media_position?.x) || 0,
                      y: (currentStory.media_position?.media?.y ?? currentStory.media_position?.y) || 0,
                      scale: currentStory.media_position?.media?.scale || 1
                    }}
                  >
                    {currentStory.media_type === 'video' ? (
                      <video src={currentStory.image_url} className="w-full h-full object-contain" autoPlay muted loop playsInline />
                    ) : (
                      <img src={currentStory.image_url} alt="" className="w-full h-full object-contain" />
                    )}
                  </motion.div>
                  <div className="absolute inset-0 bg-gradient-to-b from-black/40 via-transparent to-black/60" />
                </div>
              ) : (
                <div 
                  className={`absolute inset-0 ${currentStory.background_color?.startsWith('linear-gradient') ? '' : currentStory.background_color || "bg-gradient-to-br from-green-500/5 via-background to-green-500/5"}`}
                  style={currentStory.background_color?.startsWith('linear-gradient') ? { background: currentStory.background_color } : {}}
                />
              )}

                <div className={`relative z-10 flex-1 flex flex-col px-8 pb-32 select-none ${
                  isShortText && !currentStory.image_url ? "justify-center" : "justify-start pt-24"
                } ${showFullText ? "overflow-y-auto" : "overflow-hidden"}`}>
                  <div className={`w-full ${isShortText ? "text-center" : "text-left"}`}>
                    {currentStory.content && (
                      <motion.div
                        initial={{ opacity: 0, scale: currentStory.media_position?.textScale || 0.9 }}
                        animate={{ 
                          opacity: 1, 
                          scale: currentStory.media_position?.textScale || 1,
                          x: currentStory.media_position?.text?.x || 0,
                          y: currentStory.media_position?.text?.y || 0
                        }}
                        className="space-y-6 pointer-events-auto"
                      >
                        <p className={`leading-relaxed whitespace-pre-wrap transition-all duration-300 ${
                          currentStory.image_url || currentStory.background_color?.startsWith('linear-gradient') || (currentStory.background_color && ["bg-black", "bg-pink-500", "bg-green-600", "bg-teal-600", "bg-blue-700", "bg-purple-700", "bg-red-700"].includes(currentStory.background_color)) ? "text-white drop-shadow-md" : "text-foreground"
                        } ${
                          isShortText ? "text-4xl font-black tracking-tight" : "text-base font-medium opacity-90"
                        } ${!showFullText && isLongText ? "line-clamp-[10]" : ""}`}>
                          {renderTextWithMentions(currentStory.content, userMap)}
                        </p>

                      {isLongText && (
                        <button 
                          onClick={(e) => {
                            e.stopPropagation()
                            const newState = !showFullText
                            setShowFullText(newState)
                            setIsPaused(newState)
                          }}
                          className={`text-[9px] font-black uppercase tracking-widest px-4 py-2 rounded-full backdrop-blur-md border-none active:scale-95 transition-all shadow-sm pointer-events-auto ${
                            currentStory.image_url ? "text-white bg-white/20" : "text-foreground bg-muted"
                          }`}
                        >
                          {showFullText ? "See less" : "See more"}
                        </button>
                      )}
                    </motion.div>
                  )}
                </div>
              </div>

              <div className="absolute inset-0 z-0 flex pointer-events-auto">
                <div className="w-1/3 h-full cursor-pointer" onClick={(e) => handleStoryTap(e, 'left')} />
                <div className="w-1/3 h-full cursor-pointer" onClick={(e) => handleStoryTap(e, 'center')} />
                <div className="w-1/3 h-full cursor-pointer" onClick={(e) => handleStoryTap(e, 'right')} />
              </div>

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
            </motion.div>
          </AnimatePresence>

          <div className="absolute inset-0 z-50 pointer-events-none flex flex-col">
            <motion.div 
              className="absolute right-3 bottom-24 flex flex-col items-center"
              animate={{ 
                opacity: isDragging ? 0 : 1,
                y: isDragging ? 20 : 0,
                scale: isDragging ? 0.9 : 1
              }}
              transition={{ type: "spring", stiffness: 400, damping: 30 }}
            >
              <div className="flex flex-col items-center gap-4 pointer-events-auto">
                <InteractionButton 
                  key={`view-${currentStory.id}`}
                  icon={Eye} 
                  label={viewCount > 0 ? viewCount.toString() : "0"}
                  onClick={() => {}} 
                  useWhiteIcons={true}
                  index={0}
                />
                <InteractionButton 
                  key={`heart-${currentStory.id}`}
                  icon={Heart} 
                  label={reactionCount > 0 ? reactionCount.toString() : "Love"}
                  active={isReacted} 
                  activeColor="text-red-500" 
                  onClick={toggleReact} 
                  useWhiteIcons={true}
                  index={1}
                />
                <InteractionButton 
                  key={`comment-${currentStory.id}`}
                  icon={MessageCircle} 
                  label={commentCount > 0 ? commentCount.toString() : "Comment"} 
                  onClick={() => setIsCommentsOpen(true)}
                  useWhiteIcons={true}
                  index={2}
                />
                <InteractionButton 
                  key={`save-${currentStory.id}`}
                  icon={Bookmark} 
                  label="Save"
                  active={isSaved} 
                  activeColor="text-green-500" 
                  onClick={toggleSave} 
                  useWhiteIcons={true}
                  index={3}
                />
                <InteractionButton 
                  key={`share-${currentStory.id}`}
                  icon={Share2} 
                  label="Share"
                  onClick={() => {
                    if (navigator.share) {
                      navigator.share({
                        title: 'Ringchat Story',
                        text: `Check out ${currentStory.user.username}'s story on Ringchat!`,
                        url: window.location.href,
                      }).catch(console.error);
                    } else {
                      navigator.clipboard.writeText(window.location.href);
                      toast.success("Link copied to clipboard!");
                    }
                  }}
                  useWhiteIcons={true}
                  index={4}
                />
              </div>
            </motion.div>
          </div>

        </div>

        {/* Bottom Comment Bar Overlay */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: isCommentsOpen ? 0 : 1, y: isCommentsOpen ? 20 : 0 }}
          className="absolute bottom-6 left-0 right-0 px-4 z-[60] pointer-events-auto"
        >
          <div 
            onClick={() => setIsCommentsOpen(true)}
            className="flex items-center gap-3 bg-white/10 backdrop-blur-xl border border-white/20 rounded-full px-4 py-3 cursor-pointer active:scale-[0.98] transition-all shadow-2xl group"
          >
            <div className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center group-hover:bg-white/30 transition-colors">
              <MessageCircle className="w-4 h-4 text-white" />
            </div>
            <span className="text-white/90 text-sm font-medium">Add a comment...</span>
          </div>
        </motion.div>
      </div>

      <AnimatePresence>
        {isCommentsOpen && (
          <>
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => { setIsCommentsOpen(false); setIsCommentsFullView(false); }}
              className="fixed inset-0 bg-black/40 backdrop-blur-sm z-[105]"
            />
            <motion.div 
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ type: "spring", damping: 25, stiffness: 200 }}
              className={`fixed bottom-0 left-0 right-0 bg-background border-t border-border rounded-t-[2.5rem] z-[110] flex flex-col shadow-[0_-10px_40px_rgba(0,0,0,0.3)] overflow-hidden ${isCommentsFullView ? 'h-full' : 'h-[65vh]'}`}
            >
              {/* Swipe Handle & Header Area */}
              <motion.div 
                drag="y"
                dragConstraints={{ top: 0, bottom: 0 }}
                dragElastic={0.1}
                onDragEnd={(_, info) => {
                  if (info.offset.y > 80) {
                    if (isCommentsFullView) {
                      setIsCommentsFullView(false)
                    } else {
                      setIsCommentsOpen(false)
                    }
                  } else if (info.offset.y < -80) {
                    setIsCommentsFullView(true)
                  }
                }}
                className="w-full pt-4 pb-2 cursor-grab active:cursor-grabbing flex flex-col items-center select-none"
              >
                <div className="w-12 h-1.5 bg-muted rounded-full mb-4" />
                <div className="flex items-center justify-between w-full px-6">
                  <h3 className="text-foreground font-black uppercase tracking-widest text-xs">Comments ({commentCount})</h3>
                  <button 
                    onClick={() => { setIsCommentsOpen(false); setIsCommentsFullView(false); }} 
                    className="text-muted-foreground hover:text-foreground p-1 active:scale-95 transition-all bg-muted/50 rounded-full"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
              </motion.div>
            
              <div className="flex-1 overflow-y-auto px-6 py-4 space-y-6">
                {loadingComments ? (
                  <div className="flex flex-col items-center justify-center p-20 gap-4">
                    <Loader2 className="w-8 h-8 text-green-500 animate-spin" />
                    <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground animate-pulse">Loading comments...</p>
                  </div>
                ) : comments.length > 0 ? (
                  comments.map((c) => (
                    <div key={c.id} className={`flex gap-4 ${c.parent_id ? "ml-10 border-l-2 border-muted pl-4" : ""}`}>
                      <div 
                        className="w-9 h-9 rounded-full overflow-hidden border border-border flex-shrink-0 cursor-pointer active:scale-90 transition-transform shadow-sm"
                        onClick={() => router.push(`/home/profile?id=${c.user_id}`)}
                      >
                        {c.user.profile_picture ? (
                          <img src={c.user.profile_picture} alt="" className="w-full h-full object-cover" />
                        ) : (
                          <div className="w-full h-full bg-green-600 flex items-center justify-center text-white text-xs font-bold">
                            {c.user.full_name?.charAt(0) || c.user.username?.charAt(0) || '?'}
                          </div>
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1.5 flex-wrap">
                          <span className="text-foreground text-sm font-bold">@{c.user.username}</span>
                          <span className="text-muted-foreground text-[10px] font-medium">
                            {new Date(c.created_at).toLocaleDateString()}
                          </span>
                        </div>
                        <p className="text-foreground/90 text-sm leading-relaxed break-words bg-muted/30 p-3 rounded-2xl rounded-tl-none">
                          {c.parent_id && comments.find(parent => parent.id === c.parent_id) && (
                            <Link 
                              href={`/home/profile?id=${comments.find(parent => parent.id === c.parent_id)?.user_id}`}
                              className="text-green-600 font-bold hover:underline"
                              onClick={(e) => e.stopPropagation()}
                            >
                              @{comments.find(parent => parent.id === c.parent_id)?.user.username}{" "}
                            </Link>
                          )}
                          {renderTextWithMentions(c.comment_text, userMap)}
                        </p>
                        <div className="flex items-center gap-6 mt-2.5 px-1">
                          <button 
                            onClick={() => {
                              setReplyingTo(c)
                              commentInputRef.current?.focus()
                            }}
                            className="text-[10px] font-black uppercase tracking-widest text-green-600 hover:text-green-700 active:scale-95 transition-all"
                          >
                            Reply
                          </button>
                          {user && c.user_id === user.id && (
                            <button 
                              onClick={async () => {
                                const supabase = createClient()
                                await supabase.from('story_comments').delete().eq('id', c.id)
                                setComments(comments.filter(com => com.id !== c.id))
                                setCommentCount(prev => prev - 1)
                                toast.success("Comment deleted")
                              }}
                              className="text-[10px] font-black uppercase tracking-widest text-red-500 hover:text-red-600 active:scale-95 transition-all"
                            >
                              Delete
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="flex flex-col items-center justify-center py-20 opacity-30">
                    <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center mb-6">
                      <MessageCircle className="w-8 h-8" />
                    </div>
                    <p className="text-[10px] font-black uppercase tracking-widest">No comments yet</p>
                  </div>
                )}
              </div>

              {user && (
                <div className="p-6 pb-8 border-t border-border bg-background relative shadow-[0_-10px_30px_rgba(0,0,0,0.05)]">
                  {replyingTo && (
                    <motion.div 
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="mb-3 flex items-center justify-between bg-green-500/10 px-4 py-2.5 rounded-xl border border-green-500/20"
                    >
                      <p className="text-[10px] font-black uppercase tracking-widest text-green-600">
                        Replying to @{replyingTo.user.username}
                      </p>
                      <button onClick={() => setReplyingTo(null)} className="text-green-600 p-1 hover:bg-green-500/10 rounded-full transition-colors">
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </motion.div>
                  )}
                  <AnimatePresence>
                    {showMentionSuggestions && mentionUsers.length > 0 && (
                      <motion.div
                        initial={{ opacity: 0, y: 10, scale: 0.95 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 10, scale: 0.95 }}
                        className="absolute bottom-full left-6 right-6 mb-4 bg-background border border-border rounded-2xl overflow-hidden shadow-2xl z-20"
                      >
                        <div className="px-4 py-2 border-b border-border bg-muted/30">
                          <p className="text-[9px] font-black uppercase tracking-widest text-muted-foreground">Suggested Users</p>
                        </div>
                        {mentionUsers.map((u) => (
                          <button
                            key={u.id}
                            type="button"
                            onClick={() => insertMention(u.username)}
                            className="w-full flex items-center gap-3 p-3.5 hover:bg-muted transition-colors text-left group"
                          >
                            <div className="w-9 h-9 rounded-full overflow-hidden border border-border group-hover:scale-105 transition-transform">
                              {u.profile_picture ? (
                                <img src={u.profile_picture} alt="" className="w-full h-full object-cover" />
                              ) : (
                                <div className="w-full h-full bg-green-600 flex items-center justify-center text-white text-xs font-bold">
                                  {u.full_name?.charAt(0) || u.username?.charAt(0)}
                                </div>
                              )}
                            </div>
                            <div>
                              <p className="text-sm font-bold text-foreground">@{u.username}</p>
                              <p className="text-[10px] text-muted-foreground">{u.full_name}</p>
                            </div>
                          </button>
                        ))}
                      </motion.div>
                    )}
                  </AnimatePresence>
                  <form onSubmit={handleComment} className="flex items-center gap-3 bg-muted/50 rounded-2xl px-5 py-4 border border-border focus-within:border-green-500/50 transition-colors shadow-inner">
                    <input 
                      ref={commentInputRef}
                      type="text" 
                      value={comment}
                      onChange={handleCommentChange}
                      placeholder={replyingTo ? "Write a reply..." : "Add a comment... Use @ to mention"} 
                      className="flex-1 bg-transparent text-foreground text-sm outline-none placeholder:text-muted-foreground font-medium"
                    />
                    <button 
                      type="submit" 
                      disabled={!comment.trim()} 
                      className="text-white disabled:opacity-30 p-2.5 active:scale-90 transition-transform bg-green-600 rounded-full shadow-lg disabled:shadow-none"
                    >
                      <Send className="w-5 h-5" />
                    </button>
                  </form>
                </div>
              )}
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
    )
  }
  
  function InteractionButton({ icon: Icon, label, active, activeColor, onClick, useWhiteIcons, index = 0 }: any) {
  const textColor = useWhiteIcons ? "text-white" : "text-foreground"
  const finalActiveColor = activeColor || (useWhiteIcons ? "text-white" : "text-foreground")

  return (
    <motion.button 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ 
        type: "spring", 
        stiffness: 400, 
        damping: 25, 
        delay: index * 0.04 
      }}
      onClick={(e) => { e.stopPropagation(); onClick(e); }} 
      className="group flex flex-col items-center gap-1 transition-all duration-150 active:scale-90 pointer-events-auto w-14"
    >
      <motion.div 
        whileHover={{ scale: 1.15 }}
        whileTap={{ scale: 0.85 }}
        className={`w-10 h-10 flex items-center justify-center transition-all ${active ? finalActiveColor : textColor}`}
      >
        <Icon className={`w-6 h-6 ${active ? "fill-current" : ""}`} />
      </motion.div>
      {label && (
        <span className={`text-[9px] font-bold uppercase tracking-wider text-center ${useWhiteIcons ? "text-white" : "text-foreground"}`}>
          {label}
        </span>
      )}
    </motion.button>
  )
}
