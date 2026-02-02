"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { useAuth } from "@/context/AuthContext"
import { createClient } from "@/lib/supabase/client"
import { Plus, Search, Settings } from "lucide-react"
import { RingchatLogoSmall } from "@/components/RingchatLogo"

interface StoryWithUser {
  id: string
  user_id: string
  content: string | null
  image_url: string | null
  media_type: string
  created_at: string
  user: {
    id: string
    full_name: string
    username: string
    profile_picture: string | null
  }
}

export default function StoriesPage() {
  const router = useRouter()
  const { user } = useAuth()
  const [stories, setStories] = useState<StoryWithUser[]>([])
  const [myStories, setMyStories] = useState<StoryWithUser[]>([])
  const [loading, setLoading] = useState(true)

    const fetchStories = async () => {
      if (!user) return
      const supabase = createClient()

      const twentyFourHoursAgo = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString()

      // Get friends to filter/prioritize
      const { data: friendsData } = await supabase
        .from('friends')
        .select('friend_id, user_id')
        .or(`user_id.eq.${user.id},friend_id.eq.${user.id}`)

      const friendIds = new Set(friendsData?.map(f => 
        f.user_id === user.id ? f.friend_id : f.user_id
      ) || [])

      // Fetch ALL stories from last 24 hours
      const { data: storiesData, error } = await supabase
        .from('stories')
        .select(`
          id, 
          user_id, 
          content, 
          image_url, 
          media_type, 
          created_at,
          privacy,
          user:users!stories_user_id_fkey(id, full_name, username, profile_picture)
        `)
        .gte('created_at', twentyFourHoursAgo)
        .order('created_at', { ascending: false })

      if (error) {
        console.error('Error fetching stories:', error)
        setLoading(false)
        return
      }

      if (!storiesData) {
        setLoading(false)
        return
      }

      // Filter and separate stories
      const allStories = storiesData as unknown as StoryWithUser[]
      
      const filteredFriendStories = allStories.filter(s => 
        s.user_id !== user.id && (friendIds.has(s.user_id) || (s as any).privacy === 'public')
      )
      
      const filteredUserStories = allStories.filter(s => 
        s.user_id === user.id
      )

      setStories(filteredFriendStories)
      setMyStories(filteredUserStories)
      setLoading(false)
    }

  useEffect(() => {
    fetchStories()
  }, [user])

  const groupedStories = stories.reduce((acc, story) => {
    const userId = story.user_id
    if (!acc[userId]) {
      acc[userId] = {
        user: story.user,
        stories: []
      }
    }
    acc[userId].stories.push(story)
    return acc
  }, {} as Record<string, { user: StoryWithUser['user'], stories: StoryWithUser[] }>)

  if (!user) return null
  
  return (
    <div className="flex flex-col min-h-screen">
      <div className="flex-1 p-4">

        {myStories.length > 0 && (
          <div className="mb-6">
            <h2 className="text-lg font-semibold mb-3">Your stories</h2>
            <div className="flex gap-3 overflow-x-auto pb-2">
              {myStories.map((story) => (
                <button
                  key={story.id}
                  onClick={() => router.push(`/home/profile?id=${user.id}&viewStory=true`)}
                  className="flex-shrink-0 w-28 h-44 rounded-2xl overflow-hidden relative"
                >
                  {story.image_url ? (
                    <img src={story.image_url} alt="" className="w-full h-full object-cover" />
                  ) : (
                    <div className={`w-full h-full ${story.media_type === 'text' ? 'bg-green-600' : 'bg-muted'} flex items-center justify-center p-2`}>
                      <p className="text-white text-xs text-center line-clamp-4">{story.content}</p>
                    </div>
                  )}
                </button>
              ))}
            </div>
          </div>
        )}

        {loading ? (
          <div className="space-y-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="flex items-center gap-4 animate-pulse">
                <div className="w-16 h-16 rounded-full bg-muted" />
                <div className="flex-1">
                  <div className="h-5 w-36 bg-muted rounded" />
                  <div className="h-4 w-24 bg-muted rounded mt-2" />
                </div>
              </div>
            ))}
          </div>
        ) : Object.keys(groupedStories).length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16">
            <div className="w-20 h-20 rounded-full bg-muted flex items-center justify-center mb-4">
              <Plus className="w-8 h-8 text-muted-foreground" />
            </div>
            <h3 className="text-lg font-semibold">No stories yet</h3>
            <p className="text-sm text-muted-foreground text-center mt-1">
              When your friends share stories, they'll appear here
            </p>
          </div>
        ) : (
          <div>
            <h2 className="text-lg font-semibold mb-3">Recent stories</h2>
            <div className="space-y-3">
              {Object.values(groupedStories).map(({ user: storyUser, stories: userStories }) => (
                <button
                  key={storyUser.id}
                  onClick={() => router.push(`/home/profile?id=${storyUser.id}&viewStory=true`)}
                  className="w-full flex items-center gap-4 p-3 rounded-2xl hover:bg-muted/50 transition-colors"
                >
                  <div className="w-16 h-16 rounded-full p-[3px] bg-gradient-to-br from-green-400 via-green-500 to-green-600">
                    <div className="w-full h-full rounded-full bg-background p-[2px]">
                      {storyUser.profile_picture ? (
                        <img
                          src={storyUser.profile_picture}
                          alt={storyUser.full_name}
                          className="w-full h-full rounded-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full rounded-full bg-gradient-to-br from-green-500 to-green-600 flex items-center justify-center text-white text-xl font-semibold">
                          {storyUser.full_name.charAt(0)}
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="text-left">
                    <p className="font-semibold">{storyUser.full_name}</p>
                    <p className="text-sm text-muted-foreground">
                      {userStories.length} {userStories.length === 1 ? 'story' : 'stories'}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
