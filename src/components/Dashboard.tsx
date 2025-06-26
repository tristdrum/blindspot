import React, { useEffect, useState } from 'react'
import { Layout } from './Layout'
import { getFeedback, getFeedbackStats, markAsRead } from '../lib/feedback'
import { FeedbackStats } from '../types'
import { Feedback } from '../types/database'
import { Share2, Calendar, Sparkles, Copy, Check, MessageSquare, MoreVertical, ExternalLink, Link, Smartphone, Eye } from 'lucide-react'
import toast from 'react-hot-toast'
import { SHARE_MESSAGE, copyToClipboard, canUseWebShare, webShare } from '../lib/sharing'
import { SocialShareChecklist } from './SocialShareChecklist'

interface DashboardProps {
  userId: string
}

export const Dashboard: React.FC<DashboardProps> = ({ userId }) => {
  const [feedback, setFeedback] = useState<Feedback[]>([])
  const [stats, setStats] = useState<FeedbackStats | null>(null)
  const [loading, setLoading] = useState(true)
  const [copied, setCopied] = useState(false)
  const [showCopyMenu, setShowCopyMenu] = useState(false)
  const [copiedType, setCopiedType] = useState<'link' | 'message' | null>(null)

  const shareUrl = `${window.location.origin}/love/${userId}`
  
  // Detect if user is on mobile
  const isMobile = /iPhone|iPad|iPod|Android/i.test(navigator.userAgent)

  // Close menu when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (showCopyMenu && !(event.target as Element).closest('.copy-menu-container')) {
        setShowCopyMenu(false)
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [showCopyMenu])

  useEffect(() => {
    const loadData = async () => {
      try {
        const [feedbackResult, statsResult] = await Promise.all([
          getFeedback(userId),
          getFeedbackStats(userId)
        ])

        if (feedbackResult.error) throw feedbackResult.error
        if (statsResult.error) throw statsResult.error

        setFeedback(feedbackResult.data || [])
        setStats(statsResult.stats)
      } catch (error) {
        console.error('Error loading data:', error)
        toast.error('Failed to load data')
      } finally {
        setLoading(false)
      }
    }
    
    loadData()
  }, [userId])

  const handleMarkAsRead = async (feedbackId: string) => {
    const { error } = await markAsRead(feedbackId)
    if (error) {
      toast.error('Failed to mark as read')
    } else {
      setFeedback(prev => prev.map(f => 
        f.id === feedbackId ? { ...f, is_read: true } : f
      ))
      setStats(prev => prev ? { ...prev, unread: prev.unread - 1 } : null)
    }
  }

  const copyShareUrl = async (includeMessage: boolean = false) => {
    const textToCopy = includeMessage ? `${SHARE_MESSAGE}\n\n${shareUrl}` : shareUrl;
    const success = await copyToClipboard(textToCopy);
    
    if (success) {
      setCopied(true);
      setCopiedType(includeMessage ? 'message' : 'link');
      toast.success(includeMessage ? 'Message & link copied!' : 'Link copied!');
      setTimeout(() => {
        setCopied(false);
        setCopiedType(null);
      }, 2000);
    } else {
      toast.error('Failed to copy');
    }
    setShowCopyMenu(false);
  }

  const handleWebShare = async () => {
    const success = await webShare(shareUrl);
    if (!success && !canUseWebShare()) {
      // Fallback to opening in new tab
      window.open(shareUrl, '_blank');
    }
    setShowCopyMenu(false);
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  if (loading) {
    return (
      <Layout>
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
        </div>
      </Layout>
    )
  }

  return (
    <Layout>
      <div className="space-y-8">
        {/* Header */}
        <div className="text-center">
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">Your Blindspot Dashboard</h1>
          <p className="text-gray-600 dark:text-gray-400">Share your link to discover your blindspots through anonymous thoughts</p>
        </div>

        {/* Share URL */}
        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-6">
          <div className="flex items-center space-x-3 mb-4">
            <Share2 className="h-5 w-5 text-blue-600 dark:text-blue-400" />
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Your Blindspot Link</h2>
          </div>
          <div className="flex flex-col sm:flex-row sm:items-center sm:space-x-3 space-y-3 sm:space-y-0">
            <input
              type="text"
              value={shareUrl}
              readOnly
              className="flex-1 px-4 py-3 bg-gray-50 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-lg text-sm text-gray-700 dark:text-gray-300"
            />
            <div className="flex items-center space-x-2">
              <div className="relative copy-menu-container sm:hidden">
                <button
                  onClick={() => setShowCopyMenu(!showCopyMenu)}
                  className="p-3 text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
                  title="More options"
                >
                  <MoreVertical className="h-4 w-4" />
                </button>
              
                {showCopyMenu && (
                  <div className="absolute left-0 mt-2 w-44 bg-white dark:bg-gray-800 rounded-lg shadow-lg border border-gray-200 dark:border-gray-700 py-1 z-50">
                    {isMobile && canUseWebShare() && (
                      <button
                        onClick={handleWebShare}
                        className="flex items-center space-x-2 w-full px-4 py-2 text-left text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
                      >
                        <Smartphone className="h-4 w-4" />
                        <span>Share</span>
                      </button>
                    )}
                    <button
                      onClick={() => copyShareUrl(false)}
                      className="flex items-center space-x-2 w-full px-4 py-2 text-left text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
                    >
                      <Link className="h-4 w-4" />
                      <span>Link only</span>
                    </button>
                    <button
                      onClick={() => {
                        window.open(shareUrl, '_blank');
                        setShowCopyMenu(false);
                      }}
                      className="flex items-center space-x-2 w-full px-4 py-2 text-left text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
                    >
                      <ExternalLink className="h-4 w-4" />
                      <span>Open link</span>
                    </button>
                  </div>
                )}
              </div>
              <button
                onClick={() => copyShareUrl(true)}
                className="flex-1 sm:flex-none flex items-center justify-center space-x-2 px-4 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                title="Copy message & link"
              >
                {copied && copiedType === 'message' ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                <span>{copied && copiedType === 'message' ? 'Copied!' : 'Copy'}</span>
              </button>
              <div className="relative copy-menu-container hidden sm:block">
                <button
                  onClick={() => setShowCopyMenu(!showCopyMenu)}
                  className="p-3 text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
                  title="More options"
                >
                  <MoreVertical className="h-4 w-4" />
                </button>
                
                {showCopyMenu && (
                  <div className="absolute right-0 mt-2 w-44 bg-white dark:bg-gray-800 rounded-lg shadow-lg border border-gray-200 dark:border-gray-700 py-1 z-50">
                    {isMobile && canUseWebShare() && (
                      <button
                        onClick={handleWebShare}
                        className="flex items-center space-x-2 w-full px-4 py-2 text-left text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
                      >
                        <Smartphone className="h-4 w-4" />
                        <span>Share</span>
                      </button>
                    )}
                    <button
                      onClick={() => copyShareUrl(false)}
                      className="flex items-center space-x-2 w-full px-4 py-2 text-left text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
                    >
                      <Link className="h-4 w-4" />
                      <span>Link only</span>
                    </button>
                    <button
                      onClick={() => {
                        window.open(shareUrl, '_blank');
                        setShowCopyMenu(false);
                      }}
                      className="flex items-center space-x-2 w-full px-4 py-2 text-left text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
                    >
                      <ExternalLink className="h-4 w-4" />
                      <span>Open link</span>
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Social Share Checklist */}
        <SocialShareChecklist shareUrl={shareUrl} />

        {/* Stats */}
        {stats && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-6">
              <div className="flex items-center space-x-3">
                <MessageSquare className="h-8 w-8 text-blue-600 dark:text-blue-400" />
                <div>
                  <p className="text-2xl font-bold text-gray-900 dark:text-white">{stats.total}</p>
                  <p className="text-sm text-gray-600 dark:text-gray-400">Total Thoughts</p>
                </div>
              </div>
            </div>
            <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-6">
              <div className="flex items-center space-x-3">
                <Eye className="h-8 w-8 text-orange-600 dark:text-orange-400" />
                <div>
                  <p className="text-2xl font-bold text-gray-900 dark:text-white">{stats.unread}</p>
                  <p className="text-sm text-gray-600 dark:text-gray-400">Unread</p>
                </div>
              </div>
            </div>
            <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-6">
              <div className="flex items-center space-x-3">
                <Calendar className="h-8 w-8 text-green-600 dark:text-green-400" />
                <div>
                  <p className="text-2xl font-bold text-gray-900 dark:text-white">{stats.thisWeek}</p>
                  <p className="text-sm text-gray-600 dark:text-gray-400">This Week</p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Feedback List */}
        <div className="space-y-4">
          <h2 className="text-xl font-semibold text-gray-900 dark:text-white">Thoughts People Shared</h2>
          {feedback.length === 0 ? (
            <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-12 text-center">
              <MessageSquare className="h-12 w-12 text-gray-400 dark:text-gray-500 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">No thoughts yet</h3>
              <p className="text-gray-600 dark:text-gray-400">Share your Blindspot link to start receiving anonymous thoughts</p>
            </div>
          ) : (
            <div className="space-y-4">
              {feedback.map((item) => (
                <div
                  key={item.id}
                  className={`bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-6 transition-all hover:shadow-md ${
                    !item.is_read ? 'ring-2 ring-blue-100 dark:ring-blue-900' : ''
                  }`}
                >
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex items-center space-x-2">
                      {item.is_ai_rewritten && (
                        <div className="flex items-center space-x-1 bg-purple-100 dark:bg-purple-900 text-purple-700 dark:text-purple-300 px-2 py-1 rounded-full text-xs">
                          <Sparkles className="h-3 w-3" />
                          <span>AI Anonymized</span>
                        </div>
                      )}
                      {!item.is_read && (
                        <div className="bg-blue-100 dark:bg-blue-900 text-blue-700 dark:text-blue-300 px-2 py-1 rounded-full text-xs">
                          New
                        </div>
                      )}
                    </div>
                    <span className="text-sm text-gray-500 dark:text-gray-400">
                      {formatDate(item.created_at)}
                    </span>
                  </div>
                  <p className="text-gray-800 dark:text-gray-200 mb-4 leading-relaxed">{item.content}</p>
                  {!item.is_read && (
                    <button
                      onClick={() => handleMarkAsRead(item.id)}
                      className="text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300 text-sm font-medium"
                    >
                      Mark as read
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </Layout>
  )
}