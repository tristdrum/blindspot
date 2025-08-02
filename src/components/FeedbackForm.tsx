import React, { useState, useEffect, useRef } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { Send, Clock, CheckCircle, XCircle, Eye } from 'lucide-react'
import { submitFeedback } from '../lib/feedback'
import { getInstantReview, AIReviewResult } from '../lib/ai-review'
import { getUserNickname } from '../lib/auth'
import { FeedbackForm as FeedbackFormType } from '../types'
import { Header } from './Header'
import { useAuth } from '../contexts/AuthContext'
import { useToast } from '../hooks/useToast'

export const FeedbackForm: React.FC = () => {
  const { userId } = useParams<{ userId: string }>()
  const { user: currentUser } = useAuth()
  const navigate = useNavigate()
  const toast = useToast()
  const [form, setForm] = useState<FeedbackFormType>({
    content: '',
    useAI: false,
    delay: 'immediate'
  })
  const [loading, setLoading] = useState(false)
  const [aiReview, setAiReview] = useState<AIReviewResult | null>(null)
  const [aiSuggestedContent, setAiSuggestedContent] = useState('')
  const [userOriginalContent, setUserOriginalContent] = useState('')
  const [userOriginalReview, setUserOriginalReview] = useState<AIReviewResult | null>(null)
  const [usedAiRewrite, setUsedAiRewrite] = useState(false)
  const [reviewedContent, setReviewedContent] = useState('')
  const [approvedReviews, setApprovedReviews] = useState<Map<string, AIReviewResult>>(new Map())
  const [nickname, setNickname] = useState('someone')
  const [buttonWasShown, setButtonWasShown] = useState(false)
  const [currentLoadingMessage, setCurrentLoadingMessage] = useState(0)
  const [isValidatingUser, setIsValidatingUser] = useState(true)
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  // Fun loading messages for AI review process
  const loadingMessages = [
    'reading between the lines...',
    'checking for kindness levels...',
    'measuring truth-to-love ratio...',
    'consulting the wisdom council...',
    'scanning for growth potential...',
    'calibrating compassion meter...',
    'running through the care filter...',
    'detecting hidden insights...',
    'weighing words with heart...',
    'fine-tuning for maximum impact...'
  ]

  // Helper functions for approval cache
  const getCachedApproval = (content: string): AIReviewResult | null => {
    return approvedReviews.get(content.trim()) || null
  }

  const cacheApproval = (content: string, review: AIReviewResult) => {
    if (review.approved) {
      setApprovedReviews(prev => new Map(prev.set(content.trim(), review)))
    }
  }

  const clearCache = () => {
    setApprovedReviews(new Map())
  }

  // Check user existence and fetch nickname on component mount
  useEffect(() => {
    if (userId) {
      const validateUserAndGetNickname = async () => {
        try {
          const nickname = await getUserNickname(userId)
          if (nickname === null) {
            toast.error('account deleted')
            navigate('/')
            return
          }
          setNickname(nickname)
          
          // update meta tags for this specific feedback page
          const baseUrl = window.location.origin
          const ogImageUrl = `${baseUrl}/api/og?nickname=${encodeURIComponent(nickname)}`
          
          // update existing meta tags or create new ones
          const updateMetaTag = (property: string, content: string, isProperty = true) => {
            const attrName = isProperty ? 'property' : 'name'
            let metaTag = document.querySelector(`meta[${attrName}="${property}"]`) as HTMLMetaElement
            if (!metaTag) {
              metaTag = document.createElement('meta')
              metaTag.setAttribute(attrName, property)
              document.head.appendChild(metaTag)
            }
            metaTag.content = content
          }
          
          // update open graph tags
          updateMetaTag('og:title', `share anonymous feedback with ${nickname}`)
          updateMetaTag('og:description', `give ${nickname} honest, constructive feedback to help them grow. your identity remains completely anonymous.`)
          updateMetaTag('og:image', ogImageUrl)
          updateMetaTag('og:url', window.location.href)
          
          // update twitter card tags
          updateMetaTag('twitter:title', `share anonymous feedback with ${nickname}`, false)
          updateMetaTag('twitter:description', `give ${nickname} honest, constructive feedback to help them grow. your identity remains completely anonymous.`, false)
          updateMetaTag('twitter:image', ogImageUrl, false)
          
          // update page title
          document.title = `share feedback with ${nickname} - blindspot`
        } finally {
          setIsValidatingUser(false)
        }
      }
      validateUserAndGetNickname()
    } else {
      setIsValidatingUser(false)
    }
  }, [userId, navigate, toast])


  // 🎯 AUTO-RESIZE TEXTAREA MAGIC - CRITICAL FOR CONSTRAINED GROWTH!
  // This useEffect enables the beautiful bi-directional growth behavior
  // ⚠️ DO NOT MODIFY - this is what makes the form grow naturally!
  useEffect(() => {
    if (textareaRef.current) {
      // Capture current scroll position to prevent viewport jumping
      const currentScrollY = window.scrollY
      
      textareaRef.current.style.height = 'auto'
      textareaRef.current.style.height = textareaRef.current.scrollHeight + 'px'
      
      // Restore scroll position to prevent jumping when textarea grows
      window.scrollTo(0, currentScrollY)
    }
  }, [form.content])

  // Smooth scroll to bottom when AI review loads
  useEffect(() => {
    if (aiReview) {
      // Small delay to ensure DOM has updated
      setTimeout(() => {
        window.scrollTo({
          top: document.documentElement.scrollHeight,
          behavior: 'smooth'
        })
      }, 100)
    }
  }, [aiReview])

  // Track when submit button first appears (no scrolling)
  useEffect(() => {
    const shouldShowButton = form.content.trim().length >= 10
    
    if (shouldShowButton && !buttonWasShown) {
      setButtonWasShown(true)
      // No scrolling - just track button visibility
    } else if (!shouldShowButton && buttonWasShown) {
      // Reset when content goes below threshold
      setButtonWasShown(false)
    }
  }, [form.content, buttonWasShown])

  // Cycle through loading messages when AI is reviewing
  useEffect(() => {
    if (!loading) return

    const interval = setInterval(() => {
      setCurrentLoadingMessage(prev => (prev + 1) % loadingMessages.length)
    }, 1000) // Change message every second

    return () => clearInterval(interval)
  }, [loading, loadingMessages.length])

  // Reset loading message when loading stops
  useEffect(() => {
    if (!loading) {
      setCurrentLoadingMessage(0)
    }
  }, [loading])

  // Detect OS for keyboard shortcut
  const isMac = navigator.platform.toUpperCase().indexOf('MAC') >= 0
  const shortcutKey = isMac ? 'cmd' : 'ctrl'

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!userId) {
      toast.error('invalid feedback link')
      return
    }

    if (form.content.trim().length < 10) {
      toast.error('please write more detailed feedback (at least 10 characters)')
      return
    }

    setLoading(true)

    try {
      // If no AI review yet, get it
      if (!aiReview) {
        const review = await getInstantReview(form.content)
        setAiReview(review)
        setAiSuggestedContent(review.suggestedContent || form.content)
        setReviewedContent(form.content)
        // Cache approved reviews for future use
        cacheApproval(form.content, review)
        setLoading(false)
        return // Always stop here to show the review
      }

      // If AI review exists and is approved, submit
      if (aiReview.approved) {
        const { error } = await submitFeedback(userId, {
          ...form,
          content: form.content,
          useAI: false, // AI processing already done
          isAiRewritten: usedAiRewrite
        })
        if (error) throw error
        
        toast.shared()
        setForm({ content: '', useAI: false, delay: 'immediate' })
        setAiReview(null)
        setAiSuggestedContent('')
        setUserOriginalContent('')
        setUserOriginalReview(null)
        setUsedAiRewrite(false)
        setReviewedContent('')
        clearCache()
      } else {
        // If not approved, just show error
        toast.error('please improve your feedback based on the AI suggestions')
        setLoading(false)
      }
    } catch (error) {
      console.error('Error:', error)
      toast.error('an error occurred')
    } finally {
      setLoading(false)
    }
  }

  // Global keyboard shortcut for Cmd/Ctrl+Enter
  useEffect(() => {
    const handleGlobalKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
        e.preventDefault()
        // Only trigger if form has enough content and isn't loading
        if (form.content.trim().length >= 10 && !loading) {
          const syntheticEvent = { preventDefault: () => {} } as React.FormEvent
          handleSubmit(syntheticEvent)
        }
      }
    }

    document.addEventListener('keydown', handleGlobalKeyDown)
    return () => document.removeEventListener('keydown', handleGlobalKeyDown)
  }, [form.content, loading, handleSubmit])

  const delayOptions = [
    { value: 'immediate', label: 'immediate' },
    { value: '1week', label: '~ 1 week' },
    { value: '1month', label: '~ 1 month' }
  ]


  // Show loading state while validating user
  if (isValidatingUser) {
    return (
      <div className="min-h-screen bg-app-gradient transition-colors flex flex-col">
        <Header user={currentUser} showAbout={true} />
        <main className="flex-1 flex items-center justify-center px-4">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
            <p className="text-gray-600 dark:text-gray-400">loading...</p>
          </div>
        </main>
      </div>
    )
  }

  return (
    // 🎯 PERFECT LAYOUT SYSTEM - DO NOT BREAK THIS! 🎯
    // This layout achieves perfect constrained growth behavior:
    // 1. Form starts 10vh higher than center for better visual balance
    // 2. Form grows UP and DOWN simultaneously until hitting header "ceiling"
    // 3. Once ceiling hit, form continues growing only DOWN, pushing footer away
    // 4. Natural page scrolling reveals pushed-down footer
    <div className="min-h-screen bg-app-gradient transition-colors flex flex-col">
      <Header user={currentUser} showAbout={true} />

      {/* 🎯 MAIN CONTENT AREA - THE MAGIC HAPPENS HERE 🎯
          flex-1 = Takes all available space between header and footer
          justify-center = Centers content vertically (enables bi-directional growth)
          min-h-0 = Allows content to shrink below initial size if needed
          ⚠️ DO NOT CHANGE justify-center to justify-start - breaks bi-directional growth! */}
      <main className="flex-1 flex flex-col items-center justify-center px-4 py-8 min-h-0 pt-20">
        {/* 🎨 FORM POSITIONING SYSTEM 🎨 */}
        <div className="w-full max-w-2xl">
          {/* Personalized Header */}
          <div className="text-center mb-6">
            <h1 className="text-2xl text-gray-900 dark:text-white">
              show truth in love to <span className="text-blue-600 dark:text-blue-400">{nickname}</span>
            </h1>
          </div>
          
          {/* Form */}
          <div className="px-8 pb-4 pt-4 relative">
            
            <form onSubmit={handleSubmit} className="space-y-4">
            {/* Feedback Content */}
            <div>
              <div className="mb-4">
                <div className="flex justify-between items-center">
                  <label className="block text-sm text-gray-700 dark:text-gray-300">
                    your anonymous feedback
                  </label>
                  {userOriginalContent && (
                    <button
                      type="button"
                      onClick={() => {
                        // Set content back to original
                        setForm({ ...form, content: userOriginalContent })
                        // Restore the original review state with suggestion
                        if (userOriginalReview) {
                          setAiReview(userOriginalReview)
                          setReviewedContent(userOriginalContent)
                        }
                        setUserOriginalContent('')
                        setUserOriginalReview(null)
                        setUsedAiRewrite(false)
                        setAiSuggestedContent('')
                      }}
                      className="text-xs text-gray-600 dark:text-gray-400 text-link-subtle"
                    >
                      undo
                    </button>
                  )}
                </div>
              </div>
              {/* 📏 TEXTAREA AUTO-RESIZE MAGIC 📏
                  overflow: 'hidden' prevents scrollbars (whole page scrolls instead)
                  minHeight: '150px' sets comfortable starting size
                  resize-none prevents manual resizing (auto-resize only)
                  ⚠️ DO NOT add max-height - breaks constrained growth system! */}
              <textarea
                ref={textareaRef}
                required
                value={form.content}
                onChange={(e) => {
                  setForm({ ...form, content: e.target.value })
                  
                  // Check if new content has cached approval first
                  const cachedReview = getCachedApproval(e.target.value)
                  if (cachedReview) {
                    // Restore cached approval instantly
                    setAiReview(cachedReview)
                    setReviewedContent(e.target.value)
                    setUsedAiRewrite(false)
                    setUserOriginalContent('')
                    setAiSuggestedContent('')
                    return
                  }
                  
                  // Only clear AI review if user modifies the rewritten content
                  if (usedAiRewrite && e.target.value !== aiSuggestedContent) {
                    setAiReview(null)
                    setUsedAiRewrite(false)
                    setReviewedContent('')
                  } else if (!usedAiRewrite) {
                    setAiReview(null)
                    setReviewedContent('')
                  }
                  setAiSuggestedContent('')
                }}
                onKeyDown={(e) => {
                  if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
                    e.preventDefault()
                    handleSubmit(e as unknown as React.FormEvent)
                  }
                }}
                style={{ minHeight: '150px', overflow: 'hidden' }}
                className="w-full px-4 py-3 border border-gray-200 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all resize-none bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-300"
                placeholder={`if you were ${nickname}, what would you want to know about yourself?`}              />
            </div>

            {/* AI Review Results */}
            {aiReview && (
              <div className={`rounded-lg p-4 ${
                aiReview.category === 'approve'
                  ? 'bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800'
                  : aiReview.category === 'elaborate'
                  ? 'bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800'
                  : 'bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800'
              }`}>
                <div className="flex items-start space-x-3">
                  {aiReview.category === 'approve' ? (
                    <CheckCircle className="h-5 w-5 text-green-600 dark:text-green-400 mt-0.5" />
                  ) : aiReview.category === 'elaborate' ? (
                    <CheckCircle className="h-5 w-5 text-blue-600 dark:text-blue-400 mt-0.5" />
                  ) : (
                    <XCircle className="h-5 w-5 text-red-600 dark:text-red-400 mt-0.5" />
                  )}
                  <div className="flex-1">
                    <p className={`text-sm ${
                      aiReview.category === 'approve'
                        ? 'text-green-800 dark:text-green-200'
                        : aiReview.category === 'elaborate'
                        ? 'text-blue-800 dark:text-blue-200'
                        : 'text-red-800 dark:text-red-200'
                    }`}>
                      {aiReview.category === 'approve' 
                        ? 'approved for sharing' 
                        : aiReview.category === 'elaborate'
                        ? 'suggestion'
                        : aiReview.category === 'reject'
                        ? 'needs improvement'
                        : aiReview.category === 'insult'
                        ? 'inappropriate'
                        : 'irrelevant'}
                    </p>
                    <p className={`text-xs mt-1 ${
                      aiReview.category === 'approve'
                        ? 'text-green-700 dark:text-green-300'
                        : aiReview.category === 'elaborate'
                        ? 'text-blue-700 dark:text-blue-300'
                        : 'text-red-700 dark:text-red-300'
                    }`}>
                      {aiReview.feedback}
                    </p>
                    {aiReview.suggestedContent && (aiReview.category === 'elaborate' || aiReview.category === 'reject') && (
                      <div className="mt-3">
                        <p className="text-xs text-gray-700 dark:text-gray-300 mb-2">
                          rewrite:
                        </p>
                        <div className="bg-white dark:bg-gray-700 rounded p-3 text-sm text-gray-800 dark:text-gray-200">
                          {aiReview.suggestedContent}
                        </div>
                        <div className="mt-2">
                          <button
                            type="button"
                            onClick={() => {
                              // Store original content when clicking use enhanced version
                              setUserOriginalContent(form.content)
                              // Store the complete original review state including suggestion
                              setUserOriginalReview(aiReview)
                              // Cache the original content's approval before switching
                              cacheApproval(form.content, aiReview)
                              setForm({ ...form, content: aiReview.suggestedContent! })
                              setAiSuggestedContent(aiReview.suggestedContent!)
                              setUsedAiRewrite(true)
                              // Keep approved status but hide suggestion box by clearing suggestedContent
                              setAiReview({ ...aiReview, approved: true, suggestedContent: '' })
                            }}
                            className="text-xs text-blue-600 dark:text-blue-400 text-link-blue"
                          >
                            use rewrite
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}


            {/* Delivery Delay */}
            {aiReview?.approved && (
              <div className="mt-8">
                <label className="block text-sm text-gray-700 dark:text-gray-300 mb-4">
                  <Clock className="h-4 w-4 inline mr-2" />
                  delivery timing
                </label>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-6">
                  {delayOptions.map((option) => (
                    <label
                      key={option.value}
                      className={`relative flex flex-col p-4 border rounded-lg cursor-pointer transition-all ${
                        form.delay === option.value
                          ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20 ring-2 ring-blue-500'
                          : 'border-gray-200 dark:border-gray-600 border-interactive'
                      }`}
                      title={
                        option.value === 'immediate' 
                          ? `deliver to ${nickname} right now`
                          : option.value === '1week'
                          ? `deliver to ${nickname} in about a week` 
                          : `deliver to ${nickname} in about a month`
                      }
                    >
                      <input
                        type="radio"
                        name="delay"
                        value={option.value}
                        checked={form.delay === option.value}
                        onChange={(e) => setForm({ ...form, delay: e.target.value as 'immediate' | '1week' | '1month' })}
                        className="sr-only"
                      />
                      <span className="text-sm text-gray-900 dark:text-gray-300">
                        {option.label}
                      </span>
                    </label>
                  ))}
                </div>
              </div>
            )}

            {/* Submit Button - Always reserve space to prevent layout shift */}
            <div className="h-[52px]"> {/* Reserve exact height for button */}
              {form.content.trim().length >= 10 && 
                !(aiReview && !aiReview.approved && form.content === reviewedContent) && (
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full bg-gradient-to-r from-blue-600 to-purple-600 text-white py-3 rounded-lg focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed btn-gradient-hover flex items-center justify-center space-x-2"
                  title={`${shortcutKey}+enter to submit`}
                >
                  {loading ? (
                    <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-gray-100"></div>
                  ) : (
                    <>
                      {!aiReview ? (
                        <>
                          <Eye className="h-4 w-4" />
                          <span>review</span>
                        </>
                      ) : aiReview.approved ? (
                        <>
                          <Send className="h-4 w-4" />
                          <span>share feedback</span>
                        </>
                      ) : (
                        <>
                          <Eye className="h-4 w-4" />
                          <span>review</span>
                        </>
                      )}
                    </>
                  )}
                </button>
              )}
            </div>

            {/* Loading Messages */}
            {loading && (
              <div className="mt-3 text-center h-6 relative overflow-hidden">
                <div
                  key={currentLoadingMessage}
                  className="loading-message loading-message-visible absolute inset-0 flex items-center justify-center"
                >
                  {loadingMessages[currentLoadingMessage]}
                </div>
              </div>
            )}
            </form>
          </div>
        </div>
      </main>

    </div>
  )
}