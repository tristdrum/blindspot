import React, { useState, useEffect, useRef } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { Send, Clock, CheckCircle, XCircle, HelpCircle } from 'lucide-react'
import { submitFeedback } from '../lib/feedback'
import { getInstantReview, AIReviewResult } from '../lib/ai-review'
import { FeedbackForm as FeedbackFormType } from '../types'
import { SimpleThemeToggle } from './SimpleThemeToggle'
import { Logo } from './Logo'
import toast from 'react-hot-toast'

export const FeedbackForm: React.FC = () => {
  const { userId } = useParams<{ userId: string }>()
  const navigate = useNavigate()
  const [form, setForm] = useState<FeedbackFormType>({
    content: '',
    useAI: false,
    delay: 'immediate'
  })
  const [loading, setLoading] = useState(false)
  const [aiReview, setAiReview] = useState<AIReviewResult | null>(null)
  const [finalContent, setFinalContent] = useState('')
  const [showTooltip, setShowTooltip] = useState(false)
  const [originalContent, setOriginalContent] = useState('')
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  // 🎯 AUTO-RESIZE TEXTAREA MAGIC - CRITICAL FOR CONSTRAINED GROWTH!
  // This useEffect enables the beautiful bi-directional growth behavior
  // ⚠️ DO NOT MODIFY - this is what makes the form grow naturally!
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto'
      textareaRef.current.style.height = textareaRef.current.scrollHeight + 'px'
    }
  }, [form.content])

  // Detect OS for keyboard shortcut
  const isMac = navigator.platform.toUpperCase().indexOf('MAC') >= 0
  const shortcutKey = isMac ? 'Cmd' : 'Ctrl'

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!userId) {
      toast.error('invalid feedback link')
      return
    }

    if (form.content.trim().length < 10) {
      toast.error('please write more detailed thoughts (at least 10 characters)')
      return
    }

    setLoading(true)

    try {
      // If no AI review yet, get it
      if (!aiReview) {
        const review = await getInstantReview(form.content)
        setAiReview(review)
        setFinalContent(review.suggestedContent || form.content)
        setLoading(false)
        return // Always stop here to show the review
      }

      // If AI review exists and is approved, submit
      if (aiReview.approved) {
        const { error } = await submitFeedback(userId, {
          ...form,
          content: finalContent || form.content,
          useAI: false // AI processing already done
        })
        if (error) throw error
        
        toast.success('your thought was shared successfully!')
        setForm({ content: '', useAI: false, delay: 'immediate' })
        setAiReview(null)
        setFinalContent('')
        setOriginalContent('')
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

  const delayOptions = [
    { value: 'immediate', label: 'immediate', description: 'deliver right away' },
    { value: '1week', label: '1 week', description: 'deliver in 1 week' },
    { value: '1month', label: '1 month', description: 'deliver in 1 month' }
  ]


  return (
    // 🎯 PERFECT LAYOUT SYSTEM - DO NOT BREAK THIS! 🎯
    // This layout achieves perfect constrained growth behavior:
    // 1. Form starts 10vh higher than center for better visual balance
    // 2. Form grows UP and DOWN simultaneously until hitting header "ceiling"
    // 3. Once ceiling hit, form continues growing only DOWN, pushing footer away
    // 4. Natural page scrolling reveals pushed-down footer
    <div className="min-h-screen bg-gradient-to-br from-gray-800 via-gray-900 to-black dark:from-gray-900 dark:via-black dark:to-gray-950 transition-colors flex flex-col">
      {/* 🏠 HEADER CEILING SYSTEM 🏠
          CRITICAL: mb-[10vh] creates "ceiling" boundary that prevents form overlap
          This margin MUST match the -translate-y-[10vh] offset on form below!
          flex-shrink-0 = Never shrinks, always maintains height
          ⚠️ DO NOT REMOVE mb-[10vh] - prevents form from growing into header! */}
      <header className="flex-shrink-0 mb-[10vh]">
        <div className="flex justify-end p-4">
          <SimpleThemeToggle />
        </div>
        <div className="max-w-2xl mx-auto px-4 pb-8">
          <div className="text-center">
            <div className="flex justify-center mb-4">
              <Logo className="h-8 w-8" />
            </div>
            <h1 className="text-3xl text-gray-900 dark:text-gray-300 mb-2">
              share a thought
            </h1>
            <p className="text-gray-600 dark:text-gray-400">
              help someone discover their blindspots through honest, constructive thoughts
            </p>
          </div>
        </div>
      </header>

      {/* 🎯 MAIN CONTENT AREA - THE MAGIC HAPPENS HERE 🎯
          flex-1 = Takes all available space between header and footer
          justify-center = Centers content vertically (enables bi-directional growth)
          min-h-0 = Allows content to shrink below initial size if needed
          ⚠️ DO NOT CHANGE justify-center to justify-start - breaks bi-directional growth! */}
      <main className="flex-1 flex flex-col items-center justify-center px-4 py-8 min-h-0">
        {/* 🎨 FORM POSITIONING SYSTEM 🎨
            transform -translate-y-[10vh] shifts form UP by 10vh from center
            CRITICAL BALANCE: Form UP 10vh + Header ceiling DOWN 10vh = Perfect!
            ⚠️ These two values MUST stay synchronized! */}
        <div className="w-full max-w-2xl transform -translate-y-[10vh]">
          {/* Form */}
          <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl border border-gray-100 dark:border-gray-700 px-8 pb-4 pt-4 relative">
            {/* Help Icon with Tooltip */}
            <div 
              className="absolute top-4 right-4"
              onMouseEnter={() => setShowTooltip(true)}
              onMouseLeave={() => setShowTooltip(false)}
            >
              <button
                type="button"
                className="text-gray-400 hover:text-gray-600 dark:text-gray-500 dark:hover:text-gray-300 transition-colors"
                aria-label="Learn about the FBI feedback method"
              >
                <HelpCircle className="h-4 w-4" />
              </button>
              
              {/* Tooltip */}
              {showTooltip && (
                <div className="absolute top-6 right-0 w-80 bg-white dark:bg-gray-800 rounded-lg shadow-lg border border-gray-200 dark:border-gray-700 p-4 z-10 transition-all duration-200 ease-in-out select-text">
                  <div className="text-sm text-gray-700 dark:text-gray-300">
                    <p className="mb-2">Try the FBI feedback method:</p>
                    <ul className="space-y-2 mb-3">
                      <li><span>Feelings:</span> Start with how you felt.</li>
                      <li><span>Behaviour:</span> Clearly state the specific behaviour that caused it.</li>
                      <li><span>Impact:</span> Share the impact it had on you personally.</li>
                    </ul>
                    <div className="border-t border-gray-200 dark:border-gray-700 pt-3">
                      <p className="mb-1">Example:</p>
                      <p className="text-xs italic text-gray-600 dark:text-gray-400 mb-2">
                        "I felt hurt (Feeling) when you joked about my mistake in front of others (Behaviour) because it made it harder for me to trust you (Impact)."
                      </p>
                      <p className="text-xs text-gray-600 dark:text-gray-400">
                        Using FBI helps your feedback be clear, gentle, and constructive.
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </div>
            
            <form onSubmit={handleSubmit} className="space-y-4">
            {/* Feedback Content */}
            <div>
              <div className="mb-4">
                <div className="flex justify-between items-center">
                  <label className="block text-sm text-gray-700 dark:text-gray-300">
                    your thought
                  </label>
                  {originalContent && (
                    <button
                      type="button"
                      onClick={() => {
                        setForm({ ...form, content: originalContent })
                        setAiReview(null)
                        setFinalContent('')
                        setOriginalContent('')
                      }}
                      className="text-xs text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-300 hover:underline mr-8"
                    >
                      restore your original words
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
                  setAiReview(null)
                  setFinalContent('')
                }}
                onKeyDown={(e) => {
                  if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
                    e.preventDefault()
                    handleSubmit(e as unknown as React.FormEvent)
                  }
                }}
                style={{ minHeight: '150px', overflow: 'hidden' }}
                className="w-full px-4 py-3 border border-gray-200 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all resize-none bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-300"
                placeholder="share one honest, specific thought to help reveal a blindspot..."              />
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
                        ? 'accepted with suggestion'
                        : 'needs improvement'}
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
                    {aiReview.suggestedContent && aiReview.category !== 'approve' && (
                      <div className="mt-3">
                        <p className="text-xs text-gray-700 dark:text-gray-300 mb-2">
                          {aiReview.category === 'elaborate' ? 'suggested enhancement:' : 'suggested version:'}
                        </p>
                        <div className="bg-white dark:bg-gray-700 rounded p-3 text-sm text-gray-800 dark:text-gray-200">
                          {aiReview.suggestedContent}
                        </div>
                        <div className="mt-2">
                          <button
                            type="button"
                            onClick={() => {
                              // Store original content when clicking use enhanced version
                              setOriginalContent(form.content)
                              setForm({ ...form, content: aiReview.suggestedContent! })
                              setAiReview(null)
                              setFinalContent('')
                            }}
                            className={`text-xs hover:underline ${
                              aiReview.category === 'elaborate'
                                ? 'text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300'
                                : 'text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300'
                            }`}
                          >
                            {aiReview.category === 'elaborate' ? 'use enhanced version' : 'use suggested version'}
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
              <div>
                <label className="block text-sm text-gray-700 dark:text-gray-300 mb-3">
                  <Clock className="h-4 w-4 inline mr-2" />
                  delivery timing
                </label>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  {delayOptions.map((option) => (
                    <label
                      key={option.value}
                      className={`relative flex flex-col p-4 border rounded-lg cursor-pointer transition-all ${
                        form.delay === option.value
                          ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20 ring-2 ring-blue-500'
                          : 'border-gray-200 dark:border-gray-600 hover:border-gray-300 dark:hover:border-gray-500'
                      }`}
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
                      <span className="text-xs text-gray-600 dark:text-gray-300 mt-1">
                        {option.description}
                      </span>
                    </label>
                  ))}
                </div>
              </div>
            )}

            {/* Submit Button */}
            {form.content.trim().length >= 10 && (
              <button
                type="submit"
                disabled={loading}
                className="w-full bg-gradient-to-r from-blue-600 to-purple-600 text-gray-300 py-3 rounded-lg hover:from-blue-700 hover:to-purple-700 focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed transition-all flex items-center justify-center space-x-2"
                title={`${shortcutKey}+Enter to submit`}
              >
                {loading ? (
                  <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-gray-100"></div>
                ) : (
                  <>
                    <Send className="h-4 w-4" />
                    <span>{!aiReview ? 'send for review' : (aiReview.approved ? 'share thought' : 'send for review')}</span>
                  </>
                )}
              </button>
            )}
            </form>
          </div>
        </div>
      </main>

      {/* 🦶 FOOTER PUSH-DOWN SYSTEM 🦶
          flex-shrink-0 = Never shrinks, maintains height
          Natural positioning = Gets pushed down by growing form content
          When form grows beyond viewport, footer gets pushed off-screen
          ⚠️ DO NOT use fixed positioning - breaks push-down behavior! */}
      <footer className="flex-shrink-0 p-4">
        <button
          onClick={() => navigate('/')}
          className="flex items-center space-x-2 text-gray-600 hover:text-gray-900 dark:text-gray-300 dark:hover:text-gray-300 transition-colors mx-auto"
        >
          <span>blindspot.ltd</span>
        </button>
      </footer>
    </div>
  )
}