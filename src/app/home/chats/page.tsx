"use client"

import { useState, useEffect, useRef } from "react"
import { useRouter } from "next/navigation"
import { useAuth } from "@/context/AuthContext"
import { createClient } from "@/lib/supabase/client"
import { Plus, Search, Settings } from "lucide-react"
import { RingchatLogoSmall } from "@/components/RingchatLogo"

  interface StoryWithUser {
    id: string
    user_id: string
    full_name: string
    username: string
    profile_picture: string | null
    image_url: string | null
    content: string | null
    media_type: string
    created_at: string
    interaction_score: number
    is_friend: boolean
  }

  interface Chat {
    conversation_id: string
    updated_at: string
    other_user: {
      id: string
      full_name: string
      username: string
      profile_picture: string
      is_online: boolean
      last_seen: string
    }
    last_message: {
      content: string
      sender_id: string
      created_at: string
    } | null
  }

  export default function ChatsPage() {
    const router = useRouter()
    const { user } = useAuth()
    const [chats, setChats] = useState<Chat[]>([])
    const [stories, setStories] = useState<StoryWithUser[]>([])
    const [loading, setLoading] = useState(true)
    const storiesScrollRef = useRef<HTMLDivElement>(null)

    const fetchStories = async () => {
      if (!user) return
      const supabase = createClient()

      // Get all friends to prioritize
      const { data: friendsData } = await supabase
        .from('friends')
        .select('friend_id, user_id')
        .or(`user_id.eq.${user.id},friend_id.eq.${user.id}`)

      const friendIds = new Set(friendsData?.map(f => f.user_id === user.id ? f.friend_id : f.user_id) || [])

      // Get stories from last 24 hours
      const twentyFourHoursAgo = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString()
      
      const { data: storiesData } = await supabase
        .from('stories')
        .select(`
          id, 
          user_id, 
          image_url, 
          content, 
          media_type, 
          created_at,
          privacy,
          user:users!stories_user_id_fkey(id, full_name, username, profile_picture),
          views:story_views(count),
          reactions:story_reactions(count),
          comments:story_comments(count)
        `)
        .gte('created_at', twentyFourHoursAgo)
        .order('created_at', { ascending: false })

      if (!storiesData) return

      // Filter and score stories
      const processedStories: StoryWithUser[] = storiesData
        .filter(s => {
          // Show if public OR if it's from a friend
          return s.privacy === 'public' || friendIds.has(s.user_id) || s.user_id === user.id
        })
        .map(s => {
          const isFriend = friendIds.has(s.user_id)
          const views = (s.views as any)?.[0]?.count || 0
          const reactions = (s.reactions as any)?.[0]?.count || 0
          const comments = (s.comments as any)?.[0]?.count || 0
          
          return {
            id: s.id,
            user_id: s.user_id,
            full_name: s.user.full_name,
            username: s.user.username,
            profile_picture: s.user.profile_picture,
            image_url: s.image_url,
            content: s.content,
            media_type: s.media_type,
            created_at: s.created_at,
            is_friend: isFriend,
            interaction_score: views + (reactions * 2) + (comments * 3) // Weight interactions
          }
        })

      // Group by user to show only latest story per user in the preview
      const latestStoriesByUser = new Map<string, StoryWithUser>()
      processedStories.forEach(story => {
        if (!latestStoriesByUser.has(story.user_id)) {
          latestStoriesByUser.set(story.user_id, story)
        }
      })

      const finalStories = Array.from(latestStoriesByUser.values())

      // Sort: Friends first, then by interaction score
      finalStories.sort((a, b) => {
        if (a.is_friend && !b.is_friend) return -1
        if (!a.is_friend && b.is_friend) return 1
        
        if (a.is_friend && b.is_friend) {
          return new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
        }
        
        return b.interaction_score - a.interaction_score
      })

      setStories(finalStories.filter(s => s.user_id !== user.id)) // Don't show own story in the friends/everyone list
    }

    const fetchData = async (silent = false) => {
      if (!user) return
      if (!silent) setLoading(true)
      const supabase = createClient()

      // 1. Fetch all conversations where user is a participant
      const { data: myParticipants, error: partError } = await supabase
        .from('conversation_participants')
        .select('conversation_id')
        .eq('user_id', user.id)

      if (partError || !myParticipants || myParticipants.length === 0) {
        setChats([])
        setLoading(false)
        return
      }

      const convIds = myParticipants.map(p => p.conversation_id)

      // 2. Fetch conversations with participants and the absolute latest message for each
      const { data: conversationsData, error: convError } = await supabase
        .from('conversations')
        .select(`
          id,
          updated_at,
          participants:conversation_participants(
            user:users!conversation_participants_user_id_fkey(
              id, full_name, username, profile_picture, is_online, last_seen
            )
          )
        `)
        .in('id', convIds)
        .order('updated_at', { ascending: false })

      if (convError || !conversationsData) {
        setChats([])
        setLoading(false)
        return
      }

      // 3. Fetch the last message for each conversation separately to ensure we get the latest
      const { data: lastMessages, error: msgError } = await supabase
        .from('messages')
        .select('conversation_id, content, sender_id, created_at')
        .in('conversation_id', convIds)
        .order('created_at', { ascending: false })

      // Create a map of conversation_id -> latest message
      const latestMsgMap = new Map()
      lastMessages?.forEach(msg => {
        if (!latestMsgMap.has(msg.conversation_id)) {
          latestMsgMap.set(msg.conversation_id, msg)
        }
      })

      const chatList: Chat[] = conversationsData.map(conv => {
        const otherParticipant = conv.participants.find((p: any) => p.user.id !== user.id)
        const lastMessage = latestMsgMap.get(conv.id) || null

        return {
          conversation_id: conv.id,
          updated_at: conv.updated_at,
          other_user: otherParticipant?.user as Chat['other_user'],
          last_message: lastMessage
        }
      }).filter(chat => chat.other_user)

      setChats(chatList)
      setLoading(false)
    }

    useEffect(() => {
      if (!user) return
      fetchData()
      fetchStories()

      const supabase = createClient()
      
      // Global channel for all relevant tables
      const channel = supabase
        .channel('chats-realtime-v2')
        .on('postgres_changes', { event: '*', schema: 'public', table: 'messages' }, () => fetchData(true))
        .on('postgres_changes', { event: '*', schema: 'public', table: 'conversations' }, () => fetchData(true))
        .on('postgres_changes', { event: '*', schema: 'public', table: 'conversation_participants' }, () => fetchData(true))
        .on('postgres_changes', { event: '*', schema: 'public', table: 'stories' }, () => fetchStories())
        .subscribe((status) => {
          if (status === 'SUBSCRIBED') {
            console.log('Successfully subscribed to realtime')
          }
        })

      // Polling as a fallback for realtime (every 5 seconds)
      const pollingInterval = setInterval(() => {
        fetchData(true)
      }, 5000)

      return () => {
        supabase.removeChannel(channel)
        clearInterval(pollingInterval)
      }
    }, [user])

  const formatTime = (dateStr: string) => {
    const date = new Date(dateStr)
    const now = new Date()
    const diff = now.getTime() - date.getTime()
    const days = Math.floor(diff / (1000 * 60 * 60 * 24))
    
    if (days === 0) {
      return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: true })
    } else if (days === 1) {
      return 'Yesterday'
    } else if (days < 7) {
      return date.toLocaleDateString([], { weekday: 'short' })
    } else {
      return date.toLocaleDateString([], { month: 'short', day: 'numeric' })
    }
  }

  if (!user) return null

  return (
      <div className="flex flex-col">
          {/* Stories Row */}
          <div className="px-4 pt-5 pb-3">
            <div 
              ref={storiesScrollRef}
              className="flex gap-4 overflow-x-auto pb-2 scrollbar-hide"
              style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
            >
              {/* My Story - Create Story Button */}
              <button
                onClick={() => router.push('/home/stories/create')}
                className="flex flex-col items-center flex-shrink-0"
              >
                  <div className="relative w-18 h-18">
                    <div className="w-[72px] h-[72px] rounded-full bg-muted p-[2px]">
                      {user?.profile_picture ? (
                        <img
                          src={user.profile_picture}
                          alt="Your story"
                          className="w-full h-full rounded-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full rounded-full bg-gradient-to-br from-green-500 to-green-600 flex items-center justify-center text-white text-xl font-semibold">
                          {user?.full_name?.charAt(0)}
                        </div>
                      )}
                    </div>
                    <div className="absolute bottom-0 right-0">
                      <Plus className="w-6 h-6 text-green-500 drop-shadow-[0_2px_4px_rgba(0,0,0,0.3)]" strokeWidth={3} />
                    </div>
                  </div>
                <span className="text-xs mt-2 text-muted-foreground">
                  Your story
                </span>
              </button>

              {/* Friends Stories */}
              {stories.map((story) => (
                  <button
                    key={story.id}
                    onClick={() => router.push(`/home/profile?id=${story.user_id}&viewStory=true`)}
                    className="flex flex-col items-center flex-shrink-0"
                  >
                  <div className={`w-[72px] h-[72px] rounded-full p-[3px] ${story.is_friend ? 'bg-gradient-to-br from-green-400 via-green-500 to-green-600' : 'bg-gradient-to-br from-blue-400 via-blue-500 to-blue-600'}`}>
                    <div className="w-full h-full rounded-full bg-background p-[2px]">
                      {story.profile_picture ? (
                        <img
                          src={story.profile_picture}
                          alt={story.full_name}
                          className="w-full h-full rounded-full object-cover"
                        />
                      ) : (
                        <div className={`w-full h-full rounded-full bg-gradient-to-br ${story.is_friend ? 'from-green-500 to-green-600' : 'from-blue-500 to-blue-600'} flex items-center justify-center text-white text-xl font-semibold`}>
                          {story.full_name.charAt(0)}
                        </div>
                      )}
                    </div>
                  </div>
                  <span className="text-xs mt-2 text-muted-foreground truncate max-w-[72px]">
                    {story.full_name.split(' ')[0]}
                  </span>
                </button>
                ))}
            </div>
          </div>

        <div className="flex-1">
        {loading ? (
          <div className="p-4 space-y-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="flex items-center gap-4 animate-pulse">
                <div className="w-16 h-16 rounded-full bg-muted" />
                <div className="flex-1">
                  <div className="h-5 w-36 bg-muted rounded" />
                  <div className="h-4 w-52 bg-muted rounded mt-2" />
                </div>
              </div>
            ))}
          </div>
          ) : chats.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 px-4">
              <div className="w-20 h-20 rounded-full bg-muted flex items-center justify-center mb-5">
                <Plus className="w-8 h-8 text-muted-foreground" strokeWidth={1.5} />
              </div>
              <h3 className="text-lg font-semibold">No chats yet</h3>
              <p className="text-sm text-muted-foreground text-center mt-2">
                Add friends to start chatting
              </p>
            </div>
        ) : (
          <div className="divide-y divide-border">
            {chats.map((chat) => (
                <button
                  key={chat.conversation_id}
                  onClick={() => router.push(`/home/chat/${chat.conversation_id}`)}
                  className="w-full flex items-center gap-3 px-4 py-3 hover:bg-muted/50 transition-colors text-left"
                >
                  <div className="relative">
                      {chat.other_user.profile_picture ? (
                        <img 
                          src={chat.other_user.profile_picture} 
                          alt="" 
                          className="w-12 h-12 rounded-full object-cover"
                        />
                      ) : (
                        <div className="w-12 h-12 rounded-full bg-gradient-to-br from-green-500 to-green-500 flex items-center justify-center text-white text-lg font-semibold">
                          {chat.other_user.full_name.charAt(0)}
                        </div>
                      )}
                  </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-sm truncate">{chat.other_user.full_name}</span>
                        <span className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-muted text-muted-foreground flex-shrink-0 ml-2">
                          {chat.other_user.is_online ? "Online" : "Offline"}
                        </span>
                      </div>
                      <div className="flex items-center justify-between mt-0.5">
                        <p className="text-xs text-muted-foreground truncate">
                        {chat.last_message ? (
                          <>
                            {chat.last_message.sender_id === user.id && "You: "}
                            {chat.last_message.content}
                          </>
                        ) : (
                          "Start a conversation"
                        )}
                      </p>
                      {chat.last_message && (
                        <span className="text-[11px] text-muted-foreground flex-shrink-0 ml-2">
                          {formatTime(chat.last_message.created_at)}
                        </span>
                      )}
                    </div>
                  </div>

              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
