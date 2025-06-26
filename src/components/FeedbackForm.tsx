import React, { useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { Send, Clock, Home, Sparkles, CheckCircle, XCircle, RefreshCw } from 'lucide-react'
import { submitFeedback } from '../lib/feedback'
import { getInstantReview, AIReviewResult } from '../lib/ai-review'
import { FeedbackForm as FeedbackFormType } from '../types'
import { ModeToggle } from './mode-toggle'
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
  const [reviewLoading, setReviewLoading] = useState(false)
  const [aiReview, setAiReview] = useState<AIReviewResult | null>(null)
  const [finalContent, setFinalContent] = useState('')

  const handleGetReview = async () => {
    if (form.content.trim().length < 10) {
      toast.error('Please write more detailed thoughts (at least 10 characters)')
      return
    }

    setReviewLoading(true)
    try {
      const review = await getInstantReview(form.content)
      setAiReview(review)
      setFinalContent(review.suggestedContent || form.content)
    } catch (error) {
      console.error('Error getting AI review:', error)
      toast.error('Failed to get AI review')
    } finally {
      setReviewLoading(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!userId) {
      toast.error('Invalid feedback link')
      return
    }

    if (!aiReview?.approved) {
      toast.error('Please get AI approval before submitting')
      return
    }

    setLoading(true)

    try {
      const { error } = await submitFeedback(userId, {
        ...form,
        content: finalContent,
        useAI: false // AI processing already done
      })
      if (error) throw error
      
      toast.success('Your thought was shared successfully!')
      setForm({ content: '', useAI: false, delay: 'immediate' })
      setAiReview(null)
      setFinalContent('')
    } catch (error) {
      console.error('Error sharing thought:', error)
      toast.error('Failed to share your thought')
    } finally {
      setLoading(false)
    }
  }

  const delayOptions = [
    { value: 'immediate', label: 'Immediate', description: 'Deliver right away' },
    { value: '1week', label: '1 Week', description: 'Deliver in 1 week' },
    { value: '1month', label: '1 Month', description: 'Deliver in 1 month' }
  ]

  const resetReview = () => {
    setAiReview(null)
    setFinalContent('')
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900 transition-colors">
      <div className="absolute top-4 right-4">
        <ModeToggle />
      </div>
      <div className="max-w-2xl mx-auto px-4 py-8">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="flex justify-center mb-4">
            <div className="bg-gradient-to-r from-blue-600 to-purple-600 p-3 rounded-full">
              <Logo className="h-8 w-8" />
            </div>
          </div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
            Share a Thought
          </h1>
          <p className="text-gray-600 dark:text-gray-400">
            Help someone discover their blindspots through honest, constructive thoughts
          </p>
        </div>

        {/* Form */}
        <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl border border-gray-100 dark:border-gray-700 p-8">
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Feedback Content */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Your Thought
              </label>
              <textarea
                required
                value={form.content}
                onChange={(e) => {
                  setForm({ ...form, content: e.target.value })
                  resetReview()
                }}
                rows={6}
                className="w-full px-4 py-3 border border-gray-200 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all resize-none bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                placeholder="Share your honest thoughts, observations, or suggestions. What blindspots do you notice? Be constructive and specific..."
              />
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                {form.content.length}/500 characters
              </p>
            </div>

            {/* AI Review Section */}
            {!aiReview ? (
              <div className="bg-blue-50 dark:bg-blue-900/20 rounded-lg p-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <Sparkles className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                    <span className="text-sm font-medium text-gray-900 dark:text-white">
                      Get AI Review
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={handleGetReview}
                    disabled={reviewLoading || form.content.trim().length < 10}
                    className="flex items-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                  >
                    {reviewLoading ? (
                      <RefreshCw className="h-4 w-4 animate-spin" />
                    ) : (
                      <Sparkles className="h-4 w-4" />
                    )}
                    <span>{reviewLoading ? 'Reviewing...' : 'Instant Review'}</span>
                  </button>
                </div>
                <p className="text-xs text-gray-600 dark:text-gray-400 mt-2">
                  AI will review your thought for constructiveness and suggest improvements if needed
                </p>
              </div>
            ) : (
              <div className={`rounded-lg p-4 ${
                aiReview.approved 
                  ? 'bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800' 
                  : 'bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800'
              }`}>
                <div className="flex items-start space-x-3">
                  {aiReview.approved ? (
                    <CheckCircle className="h-5 w-5 text-green-600 dark:text-green-400 mt-0.5" />
                  ) : (
                    <XCircle className="h-5 w-5 text-red-600 dark:text-red-400 mt-0.5" />
                  )}
                  <div className="flex-1">
                    <p className={`text-sm font-medium ${
                      aiReview.approved 
                        ? 'text-green-800 dark:text-green-200' 
                        : 'text-red-800 dark:text-red-200'
                    }`}>
                      {aiReview.approved ? 'Approved for sharing' : 'Needs improvement'}
                    </p>
                    <p className={`text-xs mt-1 ${
                      aiReview.approved 
                        ? 'text-green-700 dark:text-green-300' 
                        : 'text-red-700 dark:text-red-300'
                    }`}>
                      {aiReview.feedback}
                    </p>
                    {aiReview.suggestedContent && (
                      <div className="mt-3">
                        <p className="text-xs font-medium text-gray-700 dark:text-gray-300 mb-2">
                          Suggested version:
                        </p>
                        <div className="bg-white dark:bg-gray-700 rounded p-3 text-sm text-gray-800 dark:text-gray-200">
                          {aiReview.suggestedContent}
                        </div>
                        <div className="flex space-x-2 mt-2">
                          <button
                            type="button"
                            onClick={() => setFinalContent(aiReview.suggestedContent!)}
                            className="text-xs text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300"
                          >
                            Use suggested version
                          </button>
                          <button
                            type="button"
                            onClick={() => setFinalContent(form.content)}
                            className="text-xs text-gray-600 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-300"
                          >
                            Keep original
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={resetReview}
                    className="text-xs text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
                  >
                    Edit
                  </button>
                </div>
              </div>
            )}

            {/* Final Content Preview */}
            {aiReview?.approved && finalContent && (
              <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-4">
                <p className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Final thought to be shared:
                </p>
                <p className="text-sm text-gray-800 dark:text-gray-200 italic">
                  "{finalContent}"
                </p>
              </div>
            )}

            {/* Delivery Delay */}
            {aiReview?.approved && (
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-3">
                  <Clock className="h-4 w-4 inline mr-2" />
                  Delivery Timing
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
                        onChange={(e) => setForm({ ...form, delay: e.target.value as any })}
                        className="sr-only"
                      />
                      <span className="text-sm font-medium text-gray-900 dark:text-white">
                        {option.label}
                      </span>
                      <span className="text-xs text-gray-600 dark:text-gray-400 mt-1">
                        {option.description}
                      </span>
                    </label>
                  ))}
                </div>
              </div>
            )}

            {/* Submit Button */}
            <button
              type="submit"
              disabled={loading || !aiReview?.approved}
              className="w-full bg-gradient-to-r from-blue-600 to-purple-600 text-white py-3 rounded-lg font-medium hover:from-blue-700 hover:to-purple-700 focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed transition-all flex items-center justify-center space-x-2"
            >
              {loading ? (
                <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
              ) : (
                <>
                  <Send className="h-4 w-4" />
                  <span>Share Thought</span>
                </>
              )}
            </button>
          </form>
        </div>

        {/* Footer */}
        <div className="text-center mt-8">
          <button
            onClick={() => navigate('/')}
            className="flex items-center space-x-2 text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-gray-100 transition-colors mx-auto"
          >
            <Home className="h-4 w-4" />
            <span>Create your own Blindspot link</span>
          </button>
        </div>
      </div>
    </div>
  )
}