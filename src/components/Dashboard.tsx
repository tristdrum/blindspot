import React, { useEffect, useState, useRef, useCallback } from 'react'
import { getFeedback, getArchivedFeedback, markAsRead, archiveFeedback, unarchiveFeedback, softDeleteFeedback, toggleFavorite } from '../lib/feedback'
import { Feedback } from '../types/database'
import { Share2, Sparkles, MessageSquare, ExternalLink, Trash2, Archive, RotateCcw, Eye, Package, Undo2, X, Heart } from 'lucide-react'
import { Header } from './Header'
import toast from 'react-hot-toast'
import { SHARE_MESSAGE } from '../lib/sharing'
import { SocialShareChecklist } from './SocialShareChecklist'
import { CopyButton } from './CopyButton'
import { DeleteConfirmationModal } from './DeleteConfirmationModal'

interface DashboardProps {
  userId: string
}

export const Dashboard: React.FC<DashboardProps> = ({ userId }) => {
  const [feedback, setFeedback] = useState<Feedback[]>([])
  const [archivedFeedback, setArchivedFeedback] = useState<Feedback[]>([])
  const [showArchived, setShowArchived] = useState(false)
  const [showFavsOnly, setShowFavsOnly] = useState(false)
  const [loading, setLoading] = useState(true)
  const [fullMessage, setFullMessage] = useState(`${SHARE_MESSAGE}\n\n`)
  const [originalMessage, setOriginalMessage] = useState('')
  const [isMessageModified, setIsMessageModified] = useState(false)
  const [isTextareaHovered, setIsTextareaHovered] = useState(false)
  const [isTextareaFocused, setIsTextareaFocused] = useState(false)
  const [showDeleteModal, setShowDeleteModal] = useState(false)
  const [feedbackToDelete, setFeedbackToDelete] = useState<string | null>(null)
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const blurTimeoutRef = useRef<NodeJS.Timeout | null>(null)
  const hoverTimeoutRef = useRef<NodeJS.Timeout | null>(null)
  const stillnessTimeoutRef = useRef<NodeJS.Timeout | null>(null)
  const lastMousePosRef = useRef<{ x: number; y: number } | null>(null)
  
  // Textarea is expanded if either focused or hovered
  const isTextareaExpanded = isTextareaFocused || isTextareaHovered

  const shareUrl = `${window.location.origin}/love/${userId}`

  // Initialize fullMessage with shareUrl
  useEffect(() => {
    const initialMessage = `${SHARE_MESSAGE}\n\n${shareUrl}`;
    setFullMessage(initialMessage);
    setOriginalMessage(initialMessage);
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
      // Capitalize sentence beginnings and line beginnings
      text = text.replace(/(^|[.!?—]\s*|\n\s*)([a-z])/g, (_, prefix, letter) => {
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

  // Helper function to refocus textarea and position cursor at end
  const refocusTextarea = useCallback(() => {
    requestAnimationFrame(() => {
      const textarea = textareaRef.current;
      if (textarea) {
        textarea.focus();
        // Position cursor at end of text
        const textLength = textarea.value.length;
        textarea.setSelectionRange(textLength, textLength);
      }
    });
  }, []);

  // Reset message to original
  const resetMessage = useCallback(() => {
    setFullMessage(originalMessage);
    setIsMessageModified(false);
    refocusTextarea();
  }, [originalMessage, refocusTextarea]);

  // Calculate textarea dimensions
  const getTextareaDimensions = useCallback((textarea: HTMLTextAreaElement) => {
    const computedStyle = window.getComputedStyle(textarea);
    const paddingTop = parseFloat(computedStyle.paddingTop) || 12;
    const paddingBottom = parseFloat(computedStyle.paddingBottom) || 12;
    
    // Better line height calculation
    let actualLineHeight = parseFloat(computedStyle.lineHeight);
    if (isNaN(actualLineHeight)) {
      const fontSize = parseFloat(computedStyle.fontSize) || 14;
      actualLineHeight = fontSize * 1.5;
    }
    
    return { paddingTop, paddingBottom, actualLineHeight };
  }, []);

  // Set initial height without transition
  const setInitialHeight = useCallback((textarea: HTMLTextAreaElement) => {
    const { paddingTop, paddingBottom, actualLineHeight } = getTextareaDimensions(textarea);
    const collapsedHeight = (3 * actualLineHeight) + paddingTop + paddingBottom;
    
    // Temporarily disable transitions
    const originalTransition = textarea.style.transition;
    textarea.style.transition = 'none';
    textarea.style.height = `${collapsedHeight}px`;
    
    // Force reflow to apply the height without transition
    void textarea.offsetHeight;
    
    // Re-enable transitions
    textarea.style.transition = originalTransition;
  }, [getTextareaDimensions]);

  // Auto-resize textarea with smooth transitions
  const resizeTextarea = useCallback(() => {
    const textarea = textareaRef.current;
    if (textarea) {
      const { paddingTop, paddingBottom, actualLineHeight } = getTextareaDimensions(textarea);
      
      if (isTextareaExpanded) {
        // Use scrollHeight for accurate content measurement
        const expandedHeight = Math.max(textarea.scrollHeight, paddingTop + paddingBottom + actualLineHeight);
        textarea.style.height = `${expandedHeight}px`;
      } else {
        // Collapsed state - show only 3 lines with shadow, add small buffer
        const collapsedHeight = (3 * actualLineHeight) + paddingTop + paddingBottom + 2;
        textarea.style.height = `${collapsedHeight}px`;
      }
    }
  }, [isTextareaExpanded, getTextareaDimensions]);

  // Ref callback to set initial height immediately
  const textareaRefCallback = useCallback((textarea: HTMLTextAreaElement | null) => {
    if (textarea) {
      textareaRef.current = textarea;
      // Set initial height immediately when textarea is available
      setInitialHeight(textarea);
    }
  }, [setInitialHeight]);

  // Update height when content or expansion state changes
  useEffect(() => {
    if (textareaRef.current) {
      resizeTextarea();
    }
  }, [fullMessage, isTextareaExpanded, resizeTextarea]);

  // Cleanup timeouts on unmount
  useEffect(() => {
    return () => {
      if (blurTimeoutRef.current) {
        clearTimeout(blurTimeoutRef.current);
      }
      if (hoverTimeoutRef.current) {
        clearTimeout(hoverTimeoutRef.current);
      }
      if (stillnessTimeoutRef.current) {
        clearTimeout(stillnessTimeoutRef.current);
      }
    };
  }, []);

  useEffect(() => {
    const loadData = async () => {
      try {
        console.log('Loading data for userId:', userId)
        const [feedbackResult, archivedResult] = await Promise.all([
          getFeedback(userId),
          getArchivedFeedback(userId)
        ])

        if (feedbackResult.error) {
          console.error('Feedback error:', feedbackResult.error)
          throw feedbackResult.error
        }
        if (archivedResult.error) {
          console.error('Archived feedback error:', archivedResult.error)
          throw archivedResult.error
        }

        setFeedback(feedbackResult.data || [])
        setArchivedFeedback(archivedResult.data || [])
        console.log('Loaded feedback:', feedbackResult.data?.length || 0)
        console.log('Loaded archived feedback:', archivedResult.data?.length || 0)
        console.log('Archived data:', archivedResult.data)
      } catch (error) {
        console.error('Error loading data:', error)
        toast('failed', { icon: <X size={16} />, style: { background: '#991b1b', color: 'white' }})
      } finally {
        setLoading(false)
      }
    }
    
    loadData()
  }, [userId])


  const handleMarkAsRead = async (feedbackId: string) => {
    const { error } = await markAsRead(feedbackId)
    if (error) {
      toast('failed', { icon: <X size={16} />, style: { background: '#991b1b', color: 'white' }})
    } else {
      setFeedback(prev => prev.map(f => 
        f.id === feedbackId ? { ...f, is_read: true } : f
      ))
    }
  }

  const handleMarkAllAsRead = async () => {
    const unreadFeedback = feedback.filter(f => !f.is_read)
    if (unreadFeedback.length === 0) return

    const markPromises = unreadFeedback.map(f => markAsRead(f.id))
    const results = await Promise.all(markPromises)
    
    const hasErrors = results.some(result => result.error)
    if (hasErrors) {
      toast('failed', { icon: <X size={16} />, style: { background: '#991b1b', color: 'white' }})
    } else {
      setFeedback(prev => prev.map(f => ({ ...f, is_read: true })))
      // Removed toast for read all
    }
  }

  const handleArchiveFeedback = async (feedbackId: string) => {
    const { error } = await archiveFeedback(feedbackId)
    
    if (error) {
      toast('failed', { icon: <X size={16} />, style: { background: '#991b1b', color: 'white' }})
      return
    }
    
    // Reload data from backend after successful archive
    try {
      const [feedbackResult, archivedResult] = await Promise.all([
        getFeedback(userId),
        getArchivedFeedback(userId)
      ])
      
      if (feedbackResult.error) throw feedbackResult.error
      if (archivedResult.error) throw archivedResult.error
      
      setFeedback(feedbackResult.data || [])
      setArchivedFeedback(archivedResult.data || [])
      toast('archived', { icon: <Package size={16} />, style: { background: '#92400e', color: 'white' }})
    } catch (reloadError) {
      console.error('Error reloading data after archive:', reloadError)
      toast('failed', { icon: <X size={16} />, style: { background: '#991b1b', color: 'white' }})
    }
  }

  const handleUnarchiveFeedback = async (feedbackId: string) => {
    const { error } = await unarchiveFeedback(feedbackId)
    
    if (error) {
      toast('failed', { icon: <X size={16} />, style: { background: '#991b1b', color: 'white' }})
      return
    }
    
    // Reload data from backend after successful unarchive
    try {
      const [feedbackResult, archivedResult] = await Promise.all([
        getFeedback(userId),
        getArchivedFeedback(userId)
      ])
      
      if (feedbackResult.error) throw feedbackResult.error
      if (archivedResult.error) throw archivedResult.error
      
      setFeedback(feedbackResult.data || [])
      setArchivedFeedback(archivedResult.data || [])
      toast('unarchived', { icon: <Undo2 size={16} />, style: { background: '#ea580c', color: 'white' }})
    } catch (reloadError) {
      console.error('Error reloading data after unarchive:', reloadError)
      toast('failed', { icon: <X size={16} />, style: { background: '#991b1b', color: 'white' }})
    }
  }

  const handleDeleteFeedback = (feedbackId: string) => {
    setFeedbackToDelete(feedbackId)
    setShowDeleteModal(true)
  }

  const confirmDeleteFeedback = async () => {
    if (!feedbackToDelete) return

    const { error } = await softDeleteFeedback(feedbackToDelete)
    
    if (error) {
      toast('failed', { icon: <X size={16} />, style: { background: '#991b1b', color: 'white' }})
    } else {
      // Reload archived data from backend after successful delete
      try {
        const archivedResult = await getArchivedFeedback(userId)
        if (archivedResult.error) throw archivedResult.error
        
        setArchivedFeedback(archivedResult.data || [])
        toast('deleted', { icon: <Trash2 size={16} />, style: { background: '#dc2626', color: 'white' }})
      } catch (reloadError) {
        console.error('Error reloading archived data after delete:', reloadError)
        toast('failed', { icon: <X size={16} />, style: { background: '#991b1b', color: 'white' }})
      }
    }

    setShowDeleteModal(false)
    setFeedbackToDelete(null)
  }

  const cancelDeleteFeedback = () => {
    setShowDeleteModal(false)
    setFeedbackToDelete(null)
  }

  const handleToggleFavorite = async (feedbackId: string) => {
    // Optimistic update
    const updateFeedbackState = (prev: Feedback[]) => 
      prev.map(f => f.id === feedbackId ? { ...f, is_favorite: !f.is_favorite } : f)
    
    setFeedback(updateFeedbackState)
    setArchivedFeedback(updateFeedbackState)

    const { error } = await toggleFavorite(feedbackId)
    
    if (error) {
      // Revert optimistic update on error
      setFeedback(updateFeedbackState)
      setArchivedFeedback(updateFeedbackState)
      toast('failed', { icon: <X size={16} />, style: { background: '#991b1b', color: 'white' }})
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

  // Filter feedback based on favorites
  const filteredFeedback = showFavsOnly ? feedback.filter(f => f.is_favorite) : feedback
  const filteredArchivedFeedback = showFavsOnly ? archivedFeedback.filter(f => f.is_favorite) : archivedFeedback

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
          <p className="text-gray-600 dark:text-gray-400">share your link to know  what others think</p>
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
              ref={textareaRefCallback}
              value={fullMessage}
              onChange={(e) => {
                setFullMessage(e.target.value);
                if (e.target.value !== originalMessage) {
                  setIsMessageModified(true);
                } else {
                  setIsMessageModified(false);
                }
                requestAnimationFrame(resizeTextarea);
              }}
              onFocus={() => {
                // Clear any pending blur timeout
                if (blurTimeoutRef.current) {
                  clearTimeout(blurTimeoutRef.current);
                  blurTimeoutRef.current = null;
                }
                setIsTextareaFocused(true);
              }}
              onBlur={() => {
                // Delay setting focused to false to allow quick refocus
                blurTimeoutRef.current = setTimeout(() => {
                  setIsTextareaFocused(false);
                  blurTimeoutRef.current = null;
                }, 50);
              }}
              onMouseMove={(e) => {
                const textarea = textareaRef.current;
                if (!textarea) return;

                const rect = textarea.getBoundingClientRect();
                const relativeY = e.clientY - rect.top;
                const mouseX = e.clientX - rect.left;
                const mouseY = relativeY;

                // Clear any pending stillness timeout
                if (stillnessTimeoutRef.current) {
                  clearTimeout(stillnessTimeoutRef.current);
                  stillnessTimeoutRef.current = null;
                }

                // Calculate shadow area (bottom ~20px based on CSS shadow)
                const shadowAreaHeight = 20;
                const isInShadowArea = relativeY > (rect.height - shadowAreaHeight);

                // Check movement direction if we have a previous position
                const lastPos = lastMousePosRef.current;
                if (lastPos && isInShadowArea) {
                  const deltaY = mouseY - (lastPos.y - rect.top);
                  
                  // Expand if moving down or horizontal (not upward)
                  if (deltaY >= 0) {
                    // Clear any pending hover timeout
                    if (hoverTimeoutRef.current) {
                      clearTimeout(hoverTimeoutRef.current);
                      hoverTimeoutRef.current = null;
                    }
                    setIsTextareaHovered(true);
                  }
                }

                // Update last mouse position
                lastMousePosRef.current = { x: e.clientX, y: e.clientY };

                // Start stillness timer (500ms)
                stillnessTimeoutRef.current = setTimeout(() => {
                  setIsTextareaHovered(true);
                  stillnessTimeoutRef.current = null;
                }, 500);
              }}
              onMouseLeave={() => {
                // Clear all timeouts
                if (hoverTimeoutRef.current) {
                  clearTimeout(hoverTimeoutRef.current);
                  hoverTimeoutRef.current = null;
                }
                if (stillnessTimeoutRef.current) {
                  clearTimeout(stillnessTimeoutRef.current);
                  stillnessTimeoutRef.current = null;
                }
                
                // Reset mouse position
                lastMousePosRef.current = null;
                
                // Set collapse delay
                hoverTimeoutRef.current = setTimeout(() => {
                  setIsTextareaHovered(false);
                  hoverTimeoutRef.current = null;
                }, 750);
              }}
              className={`flex-1 px-4 py-3 bg-gray-50 dark:bg-gray-700 rounded-lg text-sm text-gray-700 dark:text-gray-300 resize-none outline-none overflow-hidden transition-all duration-300 ${
                !isTextareaExpanded ? 'shadow-[inset_0_-16px_24px_-8px_rgba(0,0,0,0.1)] dark:shadow-[inset_0_-16px_24px_-8px_rgba(0,0,0,0.3)]' : ''
              }`}
              placeholder="Edit your share message..."
            />
            <div className="flex items-start space-x-2">
              <div className="flex flex-col space-y-2 items-center">
                <CopyButton
                  textToCopy={fullMessage}
                  label="copy"
                  toastMessage="message copied!"
                  title="Copy message"
                />
                {isMessageModified && (
                  <button
                    onClick={resetMessage}
                    className="text-xs text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 transition-colors"
                  >
                    reset
                  </button>
                )}
              </div>
              <button
                onClick={() => {
                  const isCapitalized = isTextCapitalized(fullMessage);
                  if (isCapitalized) {
                    const uncapitalizedMessage = uncapitalizeText(fullMessage);
                    setFullMessage(uncapitalizedMessage);
                    toast.success('no caps', { duration: 1500 });
                  } else {
                    const capitalizedMessage = capitalizeText(fullMessage);
                    setFullMessage(capitalizedMessage);
                    toast.success('Grown Ups', { duration: 1500 });
                  }
                  refocusTextarea();
                }}
                className="flex items-center justify-center px-3 h-12 text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors text-sm font-mono"
                title={isTextCapitalized(fullMessage) ? 'make lowercase' : 'Properly Capitalise'}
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
          <div className="flex items-center justify-between">
            <h2 className="text-xl text-gray-900 dark:text-white">people think...</h2>
            <div className="flex items-center space-x-3 mr-6">
              {feedback.filter(f => !f.is_read).length > 1 && (
                <button
                  onClick={handleMarkAllAsRead}
                  className="text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300 text-sm"
                >
                  read all
                </button>
              )}
              <button
                onClick={() => setShowFavsOnly(!showFavsOnly)}
                className={`p-1 rounded transition-colors ${
                  showFavsOnly 
                    ? 'text-red-500 hover:text-red-600 bg-red-50 dark:bg-red-900/20' 
                    : 'text-gray-400 hover:text-red-500 dark:text-gray-500 dark:hover:text-red-400'
                }`}
                title="favs only"
              >
                <Heart className={`h-4 w-4 ${showFavsOnly ? 'fill-current' : ''}`} />
              </button>
            </div>
          </div>
          {filteredFeedback.length === 0 ? (
            <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-12 text-center">
              <MessageSquare className="h-12 w-12 text-gray-400 dark:text-gray-500 mx-auto mb-4" />
              <h3 className="text-lg text-gray-900 dark:text-white mb-2">
                {showFavsOnly ? 'no favorite thoughts yet' : 'no thoughts yet'}
              </h3>
              <p className="text-gray-600 dark:text-gray-400">
                {showFavsOnly 
                  ? 'favorite some feedback to see it here'
                  : 'share your blindspot link to start receiving anonymous thoughts'
                }
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {filteredFeedback.map((item) => (
                <div
                  key={item.id}
                  className={`bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-6 transition-all duration-200 hover:shadow-md ${
                    !item.is_read ? 'ring-2 ring-blue-100 dark:ring-blue-900' : ''
                  }`}
                >
                  {/* Top row: timestamp (left) and icons (right) */}
                  <div className="flex items-start justify-between mb-4">
                    <span className="text-sm text-gray-500 dark:text-gray-400">
                      {formatDate(item.deliver_at)}
                    </span>
                    <div className="flex items-center space-x-2">
                      <button
                        onClick={() => handleArchiveFeedback(item.id)}
                        className="text-gray-400 hover:text-blue-500 dark:text-gray-500 dark:hover:text-blue-400 transition-colors p-1 rounded"
                        title="Archive feedback"
                      >
                        <Archive className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => handleToggleFavorite(item.id)}
                        className={`transition-colors p-1 rounded ${
                          item.is_favorite 
                            ? 'text-red-500 hover:text-red-600' 
                            : 'text-gray-400 hover:text-red-500 dark:text-gray-500 dark:hover:text-red-400'
                        }`}
                        title={item.is_favorite ? "Remove from favorites" : "Add to favorites"}
                      >
                        <Heart className={`h-4 w-4 ${item.is_favorite ? 'fill-current' : ''}`} />
                      </button>
                    </div>
                  </div>
                  
                  {/* Content */}
                  <p className="text-gray-800 dark:text-gray-200 mb-4 leading-relaxed">{item.content}</p>
                  
                  {/* Bottom row: badges (left) and mark as read (right) */}
                  <div className="flex items-center justify-between">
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
                    {!item.is_read && (
                      <button
                        onClick={() => handleMarkAsRead(item.id)}
                        className="text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300 text-sm"
                      >
                        mark as read
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
          
          {/* Archive Button - Below feedback list, right aligned */}
          {filteredArchivedFeedback.length > 0 && (
            <div className="text-right mt-4">
              <button
                onClick={() => setShowArchived(!showArchived)}
                className="text-sm text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300 transition-colors"
              >
{showArchived ? 'hide archive' : `show archive (${filteredArchivedFeedback.length})`}
              </button>
            </div>
          )}
        </div>

        {/* Archive Section */}
        {filteredArchivedFeedback.length > 0 && (
          <div 
            className={`overflow-hidden transition-all duration-500 ease-in-out ${
              showArchived ? 'max-h-[2000px] opacity-100' : 'max-h-0 opacity-0'
            }`}
          >
            <div className="space-y-4 pt-4">
            {filteredArchivedFeedback.map((item) => (
                  <div
                    key={item.id}
                    className="bg-gray-50 dark:bg-gray-800/50 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-6 transition-all hover:shadow-md opacity-75"
                  >
                    {/* Top row: timestamp (left) and icons (right) */}
                    <div className="flex items-start justify-between mb-4">
                      <span className="text-sm text-gray-500 dark:text-gray-400">
                        {formatDate(item.archived_at || item.deliver_at)}
                      </span>
                      <div className="flex items-center space-x-2">
                        <button
                          onClick={() => handleToggleFavorite(item.id)}
                          className={`transition-colors p-1 rounded ${
                            item.is_favorite 
                              ? 'text-red-500 hover:text-red-600' 
                              : 'text-gray-400 hover:text-red-500 dark:text-gray-500 dark:hover:text-red-400'
                          }`}
                          title={item.is_favorite ? "Remove from favorites" : "Add to favorites"}
                        >
                          <Heart className={`h-4 w-4 ${item.is_favorite ? 'fill-current' : ''}`} />
                        </button>
                        <button
                          onClick={() => handleUnarchiveFeedback(item.id)}
                          className="text-gray-400 hover:text-blue-500 dark:text-gray-500 dark:hover:text-blue-400 transition-colors p-1 rounded"
                          title="Unarchive feedback"
                        >
                          <RotateCcw className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => handleDeleteFeedback(item.id)}
                          className="text-gray-400 hover:text-red-500 dark:text-gray-500 dark:hover:text-red-400 transition-colors p-1 rounded"
                          title="Delete feedback permanently"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                    
                    {/* Content */}
                    <p className="text-gray-700 dark:text-gray-300 mb-4 leading-relaxed">{item.content}</p>
                    
                    {/* Bottom row: badges (left) */}
                    <div className="flex items-center space-x-2">
                      {item.is_ai_rewritten && (
                        <div className="flex items-center space-x-1 bg-purple-100 dark:bg-purple-900 text-purple-700 dark:text-purple-300 px-2 py-1 rounded-full text-xs">
                          <Sparkles className="h-3 w-3" />
                          <span>ai anonymized</span>
                        </div>
                      )}
                      <div className="bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-400 px-2 py-1 rounded-full text-xs">
                        archived
                      </div>
                    </div>
                  </div>
                ))}
            </div>
          </div>
        )}
      </div>
      </main>

      {/* Delete Confirmation Modal */}
      <DeleteConfirmationModal
        isOpen={showDeleteModal}
        onConfirm={confirmDeleteFeedback}
        onCancel={cancelDeleteFeedback}
      />
    </div>
  )
}