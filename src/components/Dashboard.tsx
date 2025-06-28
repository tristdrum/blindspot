import React, { useEffect, useState, useRef, useCallback } from 'react'
import { getFeedback, markAsRead } from '../lib/feedback'
import { Feedback } from '../types/database'
import { Share2, Sparkles, MessageSquare, ExternalLink } from 'lucide-react'
import { Header } from './Header'
import toast from 'react-hot-toast'
import { SHARE_MESSAGE } from '../lib/sharing'
import { SocialShareChecklist } from './SocialShareChecklist'
import { CopyButton } from './CopyButton'

interface DashboardProps {
  userId: string
}

export const Dashboard: React.FC<DashboardProps> = ({ userId }) => {
  const [feedback, setFeedback] = useState<Feedback[]>([])
  const [loading, setLoading] = useState(true)
  const [fullMessage, setFullMessage] = useState(`${SHARE_MESSAGE}\n\n`)
  const [isTextareaExpanded, setIsTextareaExpanded] = useState(false)
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  const shareUrl = `${window.location.origin}/love/${userId}`

  // Initialize fullMessage with shareUrl
  useEffect(() => {
    setFullMessage(`${SHARE_MESSAGE}\n\n${shareUrl}`)
  }, [shareUrl])

  // Helper function to extract and restore URLs
  const withUrlsPreserved = useCallback((text: string, processor: (text: string) => string): string => {
    const urlRegex = /https?:\/\/[^\s]+/gi;
    const urls = text.match(urlRegex) || [];
    const urlPlaceholders = urls.map((_, index) => `__URL_PLACEHOLDER_${index}__`);
    
    // Replace URLs with placeholders
    let modifiedText = text;
    urls.forEach((url, index) => {
      modifiedText = modifiedText.replace(url, urlPlaceholders[index]);
    });
    
    // Process the text
    modifiedText = processor(modifiedText);
    
    // Restore URLs (handle case where placeholders might have been lowercased)
    urls.forEach((url, index) => {
      const originalPlaceholder = urlPlaceholders[index];
      const lowercasePlaceholder = originalPlaceholder.toLowerCase();
      // Try both original and lowercase versions
      if (modifiedText.includes(originalPlaceholder)) {
        modifiedText = modifiedText.replace(originalPlaceholder, url);
      } else if (modifiedText.includes(lowercasePlaceholder)) {
        modifiedText = modifiedText.replace(lowercasePlaceholder, url);
      }
    });
    
    return modifiedText;
  }, []);

  // Capitalize text properly
  const capitalizeText = useCallback((text: string): string => {
    return withUrlsPreserved(text, (text) => {
      // Capitalize sentence beginnings
      text = text.replace(/(^|[.!?—]\s*)([a-z])/g, (_, prefix, letter) => {
        return prefix + letter.toUpperCase();
      });
      // Capitalize standalone "i" pronoun
      text = text.replace(/\bi\b/g, 'I');
      return text;
    });
  }, [withUrlsPreserved]);

  // Uncapitalize text (make lowercase but preserve URLs)
  const uncapitalizeText = useCallback((text: string): string => {
    return withUrlsPreserved(text, (text) => text.toLowerCase());
  }, [withUrlsPreserved]);

  // Detect if text is currently capitalized
  const isTextCapitalized = useCallback((text: string): boolean => {
    const firstLetter = text.trim().charAt(0);
    return firstLetter === firstLetter.toUpperCase() && firstLetter !== firstLetter.toLowerCase();
  }, []);

  // Auto-resize textarea
  const resizeTextarea = useCallback(() => {
    const textarea = textareaRef.current;
    if (textarea) {
      // Get computed styles once
      const computedStyle = window.getComputedStyle(textarea);
      const actualLineHeight = parseFloat(computedStyle.lineHeight) || 24;
      const paddingTop = parseFloat(computedStyle.paddingTop) || 12;
      const paddingBottom = parseFloat(computedStyle.paddingBottom) || 12;
      
      if (isTextareaExpanded) {
        // Count actual lines in the content
        const lineCount = (fullMessage.match(/\n/g) || []).length + 1;
        
        // Calculate height based on actual content
        const expandedHeight = (lineCount * actualLineHeight) + paddingTop + paddingBottom;
        
        // Set the height to show all content
        textarea.style.height = `${expandedHeight}px`;
      } else {
        // Collapsed state - show only 3 lines with shadow
        const collapsedHeight = (3 * actualLineHeight) + paddingTop + paddingBottom;
        textarea.style.height = `${collapsedHeight}px`;
      }
    }
  }, [fullMessage, isTextareaExpanded]);

  useEffect(() => {
    // Use requestAnimationFrame to ensure DOM is updated
    const timer = requestAnimationFrame(() => {
      requestAnimationFrame(resizeTextarea);
    });
    return () => cancelAnimationFrame(timer);
  }, [fullMessage, resizeTextarea]);

  useEffect(() => {
    // Initial resize after component mounts with better timing
    const timer = requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        requestAnimationFrame(resizeTextarea);
      });
    });
    return () => cancelAnimationFrame(timer);
  }, [resizeTextarea]);

  useEffect(() => {
    const loadData = async () => {
      try {
        const feedbackResult = await getFeedback(userId)

        if (feedbackResult.error) throw feedbackResult.error

        setFeedback(feedbackResult.data || [])
      } catch (error) {
        console.error('Error loading data:', error)
        toast.error('failed to load data')
      } finally {
        setLoading(false)
      }
    }
    
    loadData()
  }, [userId])

  const handleMarkAsRead = async (feedbackId: string) => {
    const { error } = await markAsRead(feedbackId)
    if (error) {
      toast.error('failed to mark as read')
    } else {
      setFeedback(prev => prev.map(f => 
        f.id === feedbackId ? { ...f, is_read: true } : f
      ))
    }
  }




  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit'
    })
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-800 via-gray-900 to-black dark:from-gray-900 dark:via-black dark:to-gray-950 transition-colors">
        <Header showExit={true} />

        <div className="flex items-center justify-center h-screen">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-800 via-gray-900 to-black dark:from-gray-900 dark:via-black dark:to-gray-950 transition-colors">
      <Header showExit={true} />

      <main className="max-w-4xl mx-auto px-4 py-8 pt-20">
      <div className="space-y-8">
        {/* Header */}
        <div className="text-center">
          <p className="text-gray-600 dark:text-gray-400">share your link <br /> know what others think</p>
        </div>

        {/* Share URL */}
        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-6">
          <div className="flex items-center space-x-3 mb-4">
            <Share2 className="h-5 w-5 text-blue-600 dark:text-blue-400" />
            <h2 className="text-lg text-gray-900 dark:text-white">your unique link</h2>
          </div>
          <div className="flex flex-col sm:flex-row sm:items-center sm:space-x-2 space-y-3 sm:space-y-0">
            <input
              type="text"
              value={shareUrl}
              readOnly
              className="flex-1 px-4 py-3 bg-gray-50 dark:bg-gray-700 rounded-lg text-sm text-gray-700 dark:text-gray-300"
            />
            <div className="flex items-center space-x-2">
              <CopyButton
                textToCopy={shareUrl}
                label="copy"
                toastMessage="link copied!"
                title="Copy link"
              />
              <button
                onClick={() => window.open(shareUrl, '_blank')}
                className="flex items-center justify-center px-3 h-12 text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
                title="Open link"
              >
                <ExternalLink className="h-4 w-4" />
              </button>
            </div>
          </div>
          {/* Message editor */}
          <div className="flex flex-col sm:flex-row sm:items-start sm:space-x-2 space-y-3 sm:space-y-0 mt-4">
            <textarea
              ref={textareaRef}
              value={fullMessage}
              onChange={(e) => {
                setFullMessage(e.target.value);
                requestAnimationFrame(resizeTextarea);
              }}
              onFocus={() => setIsTextareaExpanded(true)}
              onBlur={() => setIsTextareaExpanded(false)}
              onMouseEnter={() => setIsTextareaExpanded(true)}
              onMouseLeave={() => setIsTextareaExpanded(false)}
              className={`flex-1 px-4 py-3 bg-gray-50 dark:bg-gray-700 rounded-lg text-sm text-gray-700 dark:text-gray-300 resize-none outline-none overflow-hidden transition-all duration-300 ${
                !isTextareaExpanded ? 'shadow-[inset_0_-8px_16px_-8px_rgba(0,0,0,0.1)] dark:shadow-[inset_0_-8px_16px_-8px_rgba(0,0,0,0.3)]' : ''
              }`}
              placeholder="Edit your share message..."
            />
            <div className="flex items-center space-x-2">
              <CopyButton
                textToCopy={fullMessage}
                label="copy"
                toastMessage="message copied!"
                title="Copy message"
              />
              <button
                onClick={() => {
                  const isCapitalized = isTextCapitalized(fullMessage);
                  if (isCapitalized) {
                    const uncapitalizedMessage = uncapitalizeText(fullMessage);
                    setFullMessage(uncapitalizedMessage);
                    toast.success('text uncapitalised!', { duration: 1500 });
                  } else {
                    const capitalizedMessage = capitalizeText(fullMessage);
                    setFullMessage(capitalizedMessage);
                    toast.success('text capitalised!', { duration: 1500 });
                  }
                }}
                className="flex items-center justify-center px-3 h-12 text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors text-sm font-mono"
                title={isTextCapitalized(fullMessage) ? 'make lowercase' : 'properly capitalise'}
              >
                aA
              </button>
            </div>
          </div>
        </div>

        {/* Social Share Checklist */}
        <SocialShareChecklist shareUrl={shareUrl} fullMessage={fullMessage} />

        {/* Feedback List */}
        <div className="space-y-4">
          <h2 className="text-xl text-gray-900 dark:text-white">thoughts people shared</h2>
          {feedback.length === 0 ? (
            <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-12 text-center">
              <MessageSquare className="h-12 w-12 text-gray-400 dark:text-gray-500 mx-auto mb-4" />
              <h3 className="text-lg text-gray-900 dark:text-white mb-2">no thoughts yet</h3>
              <p className="text-gray-600 dark:text-gray-400">share your blindspot link to start receiving anonymous thoughts</p>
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
                          <span>ai anonymized</span>
                        </div>
                      )}
                      {!item.is_read && (
                        <div className="bg-blue-100 dark:bg-blue-900 text-blue-700 dark:text-blue-300 px-2 py-1 rounded-full text-xs">
                          new
                        </div>
                      )}
                    </div>
                    <span className="text-sm text-gray-500 dark:text-gray-400">
                      {formatDate(item.delay_until || item.created_at)}
                    </span>
                  </div>
                  <p className="text-gray-800 dark:text-gray-200 mb-4 leading-relaxed">{item.content}</p>
                  {!item.is_read && (
                    <button
                      onClick={() => handleMarkAsRead(item.id)}
                      className="text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300 text-sm"
                    >
                      mark as read
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
      </main>
    </div>
  )
}