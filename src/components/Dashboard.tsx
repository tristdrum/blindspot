import React, { useEffect, useState, useRef, useCallback, useMemo } from 'react'
import { getFeedback, getArchivedFeedback, markAsRead, archiveFeedback, unarchiveFeedback, softDeleteFeedback, toggleFavorite } from '../lib/feedback'
import { Feedback } from '../types/database'
import { Share2, Sparkles, MessageSquare, ExternalLink, Trash2, Archive, RotateCcw, Heart, ChevronDown, ChevronUp, Search, X, Users, Star } from 'lucide-react'
import { Header } from './Header'
import { useToast } from '../hooks/useToast'
import { useAuth } from '../contexts/AuthContext'
import { SHARE_MESSAGE } from '../lib/sharing'
import { getUserNickname } from '../lib/auth'
import { SocialShareChecklist } from './SocialShareChecklist'
import { CopyButton } from './CopyButton'
import { DeleteConfirmationModal } from './DeleteConfirmationModal'
import { HelpTooltip } from './HelpTooltip'
import { useNotificationPreferences } from '../contexts/NotificationPreferencesContext'

interface DashboardProps {
  userId: string
}

export const Dashboard: React.FC<DashboardProps> = ({ userId }) => {
  const { user } = useAuth()
  const toast = useToast()
  const { emailNotificationsEnabled, updatePreferences } = useNotificationPreferences()
  const [feedback, setFeedback] = useState<Feedback[]>([])
  const [archivedFeedback, setArchivedFeedback] = useState<Feedback[]>([])
  const [showArchived, setShowArchived] = useState(false)
  const [showFavsOnly, setShowFavsOnly] = useState(false)
  const [loading, setLoading] = useState(true)
  const [fullMessage, setFullMessage] = useState(`${SHARE_MESSAGE}\n\n`)
  const [originalMessage, setOriginalMessage] = useState('')
  const [isMessageModified, setIsMessageModified] = useState(false)
  const [isTextareaExpanded, setIsTextareaExpanded] = useState(false)
  const [showDeleteModal, setShowDeleteModal] = useState(false)
  const [feedbackToDelete, setFeedbackToDelete] = useState<string | null>(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [isSearchExpanded, setIsSearchExpanded] = useState(false)
  const [nickname, setNickname] = useState('someone')
  const [showEncouragement, setShowEncouragement] = useState(false)
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const searchInputRef = useRef<HTMLInputElement>(null)
  const searchButtonRef = useRef<HTMLButtonElement>(null)
  

  const shareUrl = `${window.location.origin}/love/${userId}`

  // Initialize fullMessage with shareUrl and nickname
  useEffect(() => {
    const messageWithNickname = SHARE_MESSAGE.replace('<username>', nickname || 'blindspot user');
    const initialMessage = `${messageWithNickname}\n\n${shareUrl}`;
    setFullMessage(initialMessage);
    setOriginalMessage(initialMessage);
  }, [shareUrl, nickname])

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
      // Capitalize "ai" to "AI"
      text = text.replace(/\bai\b/gi, 'AI');
      return text;
    });
  }, [withUrlsPreserved]);

  // Uncapitalize text (make lowercase but preserve URLs)
  const uncapitalizeText = useCallback((text: string): string => {
    return withUrlsPreserved(text, (text) => {
      // Convert to lowercase (handles "AI" → "ai" and "I" → "i")
      return text.toLowerCase();
    });
  }, [withUrlsPreserved]);

  // Detect if text is currently capitalized
  const isTextCapitalized = useCallback((text: string): boolean => {
    const firstLetter = text.trim().charAt(0);
    return firstLetter === firstLetter.toUpperCase() && firstLetter !== firstLetter.toLowerCase();
  }, []);

  // Fuzzy search function for feedback content and dates
  const performFuzzySearch = useCallback((feedback: Feedback[], query: string): Feedback[] => {
    if (!query.trim()) return feedback;
    
    const searchTerm = query.toLowerCase().trim();
    
    return feedback.filter(item => {
      // Search in content (primary)
      const contentMatch = item.content.toLowerCase().includes(searchTerm);
      
      // Search in formatted date (secondary)
      const formattedDate = formatDate(item.deliver_at).toLowerCase();
      const dateMatch = formattedDate.includes(searchTerm);
      
      // Also search in archived date if available
      const archivedDateMatch = item.archived_at ? 
        formatDate(item.archived_at).toLowerCase().includes(searchTerm) : false;
      
      return contentMatch || dateMatch || archivedDateMatch;
    });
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

  // Search input handlers
  const handleSearchExpand = useCallback(() => {
    // Use "fake input" technique for iOS Safari
    // Create a temporary input to unlock keyboard permission
    const fakeInput = document.createElement('input');
    fakeInput.setAttribute('type', 'text');
    fakeInput.style.position = 'fixed';
    fakeInput.style.top = '-100px';
    fakeInput.style.left = '-100px';
    fakeInput.style.opacity = '0';
    fakeInput.style.pointerEvents = 'none';
    
    document.body.appendChild(fakeInput);
    fakeInput.focus();
    
    // Immediately expand and focus the real input
    setIsSearchExpanded(true);
    
    // Transfer focus to the real input
    const realInput = searchInputRef.current?.querySelector('input');
    if (realInput) {
      realInput.focus();
    }
    
    // Clean up the fake input
    document.body.removeChild(fakeInput);
  }, []);

  const handleSearchClear = useCallback(() => {
    setSearchQuery('');
    const input = searchInputRef.current?.querySelector('input');
    if (input) {
      input.focus();
    }
  }, []);

  const handleSearchCollapse = useCallback(() => {
    if (!searchQuery.trim()) {
      setIsSearchExpanded(false);
    }
  }, [searchQuery]);

  // Click outside handler for search
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        isSearchExpanded &&
        searchInputRef.current &&
        !searchInputRef.current.contains(event.target as Node) &&
        !searchQuery.trim()
      ) {
        setIsSearchExpanded(false);
      }
    };

    if (isSearchExpanded) {
      document.addEventListener('mousedown', handleClickOutside);
      return () => document.removeEventListener('mousedown', handleClickOutside);
    }
  }, [isSearchExpanded, searchQuery]);

  // ESC key handler for search
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && isSearchExpanded) {
        event.preventDefault();
        if (searchQuery.trim()) {
          // If there's text, clear it
          setSearchQuery('');
          const input = searchInputRef.current?.querySelector('input');
          if (input) {
            input.focus();
          }
        } else {
          // If no text, close the search
          setIsSearchExpanded(false);
        }
      }
    };

    if (isSearchExpanded) {
      document.addEventListener('keydown', handleKeyDown);
      return () => document.removeEventListener('keydown', handleKeyDown);
    }
  }, [isSearchExpanded, searchQuery]);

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


  // Simple resize textarea
  const resizeTextarea = useCallback(() => {
    const textarea = textareaRef.current;
    if (textarea) {
      const { paddingTop, paddingBottom, actualLineHeight } = getTextareaDimensions(textarea);
      
      if (isTextareaExpanded) {
        // Use scrollHeight for accurate content measurement
        const expandedHeight = Math.max(textarea.scrollHeight, paddingTop + paddingBottom + actualLineHeight);
        textarea.style.height = `${expandedHeight}px`;
      } else {
        // Collapsed state - show only 3 lines
        const collapsedHeight = (3 * actualLineHeight) + paddingTop + paddingBottom;
        textarea.style.height = `${collapsedHeight}px`;
      }
    }
  }, [isTextareaExpanded, getTextareaDimensions]);


  // Update height when content or expansion state changes
  useEffect(() => {
    if (textareaRef.current) {
      resizeTextarea();
    }
  }, [fullMessage, isTextareaExpanded, resizeTextarea]);

  // Set initial height on mount
  useEffect(() => {
    if (textareaRef.current) {
      const textarea = textareaRef.current;
      const { paddingTop, paddingBottom, actualLineHeight } = getTextareaDimensions(textarea);
      const collapsedHeight = (3 * actualLineHeight) + paddingTop + paddingBottom;
      textarea.style.height = `${collapsedHeight}px`;
    }
  }, [getTextareaDimensions]);


  // Fetch nickname on component mount
  useEffect(() => {
    const fetchNickname = async () => {
      try {
        const fetchedNickname = await getUserNickname(userId)
        if (fetchedNickname) {
          setNickname(fetchedNickname)
        }
      } catch (error) {
        console.error('Error fetching nickname:', error)
      }
    }
    
    fetchNickname()
  }, [userId])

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
        toast.failed()
      } finally {
        setLoading(false)
      }
    }
    
    loadData()
  }, [userId, toast])


  const handleMarkAsRead = async (feedbackId: string) => {
    const { error } = await markAsRead(feedbackId)
    if (error) {
      toast.failed()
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
      toast.failed()
    } else {
      setFeedback(prev => prev.map(f => ({ ...f, is_read: true })))
      // Removed toast for read all
    }
  }

  const handleArchiveFeedback = async (feedbackId: string) => {
    const { error } = await archiveFeedback(feedbackId)
    
    if (error) {
      toast.failed()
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
      toast.archived()
    } catch (reloadError) {
      console.error('Error reloading data after archive:', reloadError)
      toast.failed()
    }
  }

  const handleUnarchiveFeedback = async (feedbackId: string) => {
    const { error } = await unarchiveFeedback(feedbackId)
    
    if (error) {
      toast.failed()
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
      toast.unarchived()
    } catch (reloadError) {
      console.error('Error reloading data after unarchive:', reloadError)
      toast.failed()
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
      toast.failed()
    } else {
      // Reload archived data from backend after successful delete
      try {
        const archivedResult = await getArchivedFeedback(userId)
        if (archivedResult.error) throw archivedResult.error
        
        setArchivedFeedback(archivedResult.data || [])
        toast.deleted()
      } catch (reloadError) {
        console.error('Error reloading archived data after delete:', reloadError)
        toast.failed()
      }
    }

    setShowDeleteModal(false)
    setFeedbackToDelete(null)
  }

  const cancelDeleteFeedback = () => {
    setShowDeleteModal(false)
    setFeedbackToDelete(null)
  }

  const handleShareOccurred = () => {
    setShowEncouragement(true)
  }

  const dismissEncouragement = () => {
    setShowEncouragement(false)
  }

  const handleEnableNotifications = async () => {
    try {
      await updatePreferences({ email_notifications_enabled: true })
      toast.success('email notifications enabled!')
    } catch (error) {
      console.error('failed to enable notifications:', error)
      toast.error('failed to enable notifications')
    }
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
      toast.failed()
    }
  }




  const formatDate = (dateString: string) => {
    const date = new Date(dateString)
    const formatted = date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit'
    })
    // Convert to lowercase to remove capitals from month and AM/PM
    return formatted.toLowerCase()
  }

  // Filter feedback based on favorites and search
  const filteredFeedback = useMemo(() => {
    let filtered = showFavsOnly ? feedback.filter(f => f.is_favorite) : feedback;
    filtered = performFuzzySearch(filtered, searchQuery);
    return filtered;
  }, [feedback, showFavsOnly, searchQuery, performFuzzySearch]);

  const filteredArchivedFeedback = useMemo(() => {
    let filtered = showFavsOnly ? archivedFeedback.filter(f => f.is_favorite) : archivedFeedback;
    filtered = performFuzzySearch(filtered, searchQuery);
    return filtered;
  }, [archivedFeedback, showFavsOnly, searchQuery, performFuzzySearch]);

  if (loading) {
    return (
      <div className="min-h-screen bg-app-gradient transition-colors">
        <Header showSignOut={true} user={user} showAbout={true} />

        <div className="flex items-center justify-center h-screen">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-app-gradient transition-colors">
      <Header showSignOut={true} user={user} showAbout={true} />

      <main className="max-w-4xl mx-auto px-4 py-8 pt-20">
      <div className="space-y-8">
        {/* Header */}
        <div className="text-center">
          <h1 className="text-2xl text-gray-900 dark:text-white">
            <span className="text-blue-600 dark:text-blue-400">{nickname}{nickname.endsWith('s') ? "'" : "'s"}</span> dashboard
          </h1>
        </div>

        {/* Share URL */}
        <div className="card-base p-6">
          <div className="flex items-center space-x-3 mb-4">
            <Share2 className="h-5 w-5 text-blue-600 dark:text-blue-400" />
            <h2 className="text-lg text-gray-900 dark:text-white">your feedback link</h2>
            <HelpTooltip 
              content={`this unique link lets people send you anonymous feedback, appearing on your dashboard${emailNotificationsEnabled ? ' and emailed to you' : ''}`}
              side="right"
            />
          </div>
          <div className="flex flex-col sm:flex-row sm:items-center sm:space-x-2 space-y-3 sm:space-y-0">
            <input
              type="text"
              value={shareUrl}
              readOnly
              className="input-base flex-1 px-4 py-3 text-sm"
            />
            <div className="flex items-center justify-end space-x-2">
              <button
                onClick={() => window.open(shareUrl, '_blank')}
                className="btn-icon-no-hover h-12 px-3 order-1 sm:order-2"
                title="open link"
              >
                <ExternalLink className="h-4 w-4" />
              </button>
              <div className="order-2 sm:order-1">
                <CopyButton
                  textToCopy={shareUrl}
                  label="copy"
                  toastMessage="link copied!"
                  title="copy link"
                />
              </div>
            </div>
          </div>
          {/* Message editor */}
          <div className="mt-4">
            <div className="flex items-center space-x-3 mb-4">
              <Users className="h-5 w-5 text-blue-600 dark:text-blue-400" />
              <h2 className="text-lg text-gray-900 dark:text-white">share message</h2>
              <HelpTooltip 
                content="this message is prefilled (or copied to your clipboard) when you click on the social media share buttons below"
                side="right"
              />
            </div>
            <div className="flex flex-col sm:flex-row sm:items-start sm:space-x-2 space-y-3 sm:space-y-0">
              <div className="relative flex-1">
                <textarea
                  ref={textareaRef}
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
                  className="textarea-base w-full px-4 py-3 text-sm overflow-hidden transition-all duration-300"
                  placeholder="Edit your share message..."
                />
                {/* Expand/Collapse Button */}
                <button
                  onClick={() => setIsTextareaExpanded(!isTextareaExpanded)}
                  className="absolute bottom-0 left-0 right-0 h-8 flex items-center justify-center bg-gradient-to-t from-white dark:from-gray-800 to-transparent cursor-pointer"
                  title={isTextareaExpanded ? "collapse" : "expand"}
                >
                  {isTextareaExpanded ? (
                    <ChevronUp className="h-4 w-4 text-gray-500 dark:text-gray-400" />
                  ) : (
                    <ChevronDown className="h-4 w-4 text-gray-500 dark:text-gray-400" />
                  )}
                </button>
              </div>
              <div className="flex items-start justify-end space-x-2">
                <button
                  onClick={() => {
                    // Expand the textarea
                    setIsTextareaExpanded(true);
                    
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
                  className="btn-icon-no-hover h-12 px-3 text-sm font-mono order-1 sm:order-2"
                  title={isTextCapitalized(fullMessage) ? 'make lowercase' : 'Properly Capitalise'}
                >
                  aA
                </button>
                <div className="flex flex-col space-y-2 items-center order-2 sm:order-1">
                  <CopyButton
                    textToCopy={fullMessage}
                    label="copy"
                    toastMessage="message copied!"
                    title="copy message"
                  />
                  {isMessageModified && (
                    <button
                      onClick={resetMessage}
                      className="btn-ghost text-xs"
                    >
                      reset
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Share section */}
        <div className="space-y-4">
          <div>
            <h2 className="text-xl text-gray-900 dark:text-white">ask for feedback from...</h2>
          </div>
          
          {/* Social Share Checklist */}
          <SocialShareChecklist 
            shareUrl={shareUrl} 
            fullMessage={fullMessage} 
            userId={userId} 
            hasFeedback={feedback.length > 0}
            onShare={handleShareOccurred}
          />
        </div>

        {/* Encouragement Message */}
        {showEncouragement && (
          <div className="relative">
            <div className="card-base p-6 bg-gradient-to-r from-blue-50/50 to-purple-50/50 dark:from-blue-900/20 dark:to-purple-900/20 animate-pulse-subtle">
              <button
                onClick={dismissEncouragement}
                className="absolute top-4 right-4 btn-icon p-1"
                title="dismiss"
              >
                <X className="h-4 w-4" />
              </button>
              
              <div className="flex items-start space-x-4">
                <div className="flex-shrink-0">
                  <div className="w-12 h-12 rounded-full bg-gradient-to-r from-blue-500 to-purple-500 flex items-center justify-center">
                    <Star className="h-6 w-6 text-white" />
                  </div>
                </div>
                
                <div className="flex-1">
                  <h3 className="text-lg text-gray-900 dark:text-white mb-2">
                    well done for being brave ✨
                  </h3>
                  <p className="text-gray-700 dark:text-gray-300">
                    asking for feedback takes courage, and you just did it. nice work!
                    {emailNotificationsEnabled && (
                      <span className="block mt-2">
                        you'll receive an email when someone shares feedback with you.
                      </span>
                    )}
                    {!emailNotificationsEnabled && (
                      <span className="block mt-2">
                        want email notifications when feedback arrives? 
                        <button 
                          onClick={handleEnableNotifications}
                          className="text-blue-600 dark:text-blue-400 hover:underline ml-1"
                        >
                          enable them
                        </button>
                      </span>
                    )}
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Feedback List */}
        <div className="space-y-4">
          <div className="flex items-baseline justify-between">
            <h2 className="text-xl text-gray-900 dark:text-white">people think...</h2>
            <div className="flex items-baseline space-x-3 mr-6">
              {feedback.filter(f => !f.is_read).length > 1 && (
                <button
                  onClick={handleMarkAllAsRead}
                  className="btn-ghost text-sm"
                >
                  read all
                </button>
              )}
              {/* Search input */}
              {(feedback.length + archivedFeedback.length >= 2) && (
                <div className="relative flex items-baseline justify-end">
                  <div 
                    ref={searchInputRef}
                    className={`flex items-center overflow-hidden ${
                      isSearchExpanded ? 'w-48' : 'w-0'
                    }`}
                  >
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      onBlur={handleSearchCollapse}
                      className="
                        w-48 px-3 py-2 text-base sm:text-sm
                        bg-transparent
                        border-none outline-none
                        placeholder-gray-400 dark:placeholder-gray-500
                        text-gray-900 dark:text-white
                      "
                      placeholder="search"
                      inputMode="search"
                      autoComplete="off"
                    />
                    {searchQuery && (
                      <button
                        onClick={handleSearchClear}
                        className="absolute right-10 top-1/2 -translate-y-1/2 w-5 h-5 flex items-center justify-center rounded-full icon-button-subtle"
                        title="clear search"
                      >
                        <X className="h-3 w-3 text-gray-400 dark:text-gray-500" />
                      </button>
                    )}
                  </div>
                  <button
                    ref={searchButtonRef}
                    onClick={handleSearchExpand}
                    className={`btn-icon flex items-center justify-center ml-2 ${
                      isSearchExpanded ? 'opacity-0 pointer-events-none absolute' : 'opacity-100 relative'
                    }`}
                    title="search"
                  >
                    <Search className="h-4 w-4" />
                  </button>
                </div>
              )}
              {(feedback.some(f => f.is_favorite) || archivedFeedback.some(f => f.is_favorite) || showFavsOnly) && (
                <button
                  onClick={() => setShowFavsOnly(!showFavsOnly)}
                  className={`btn-icon flex items-center justify-center ${
                    showFavsOnly 
                      ? 'text-red-500 bg-red-50 dark:bg-red-900/20 text-link-red' 
                      : ''
                  }`}
                  title="faves only"
                >
                  <Heart className={`h-4 w-4 ${showFavsOnly ? 'fill-current' : ''}`} />
                </button>
              )}
            </div>
          </div>
          {filteredFeedback.length === 0 ? (
            <div className="card-base p-12 text-center">
              {showFavsOnly ? (
                <Heart className="h-12 w-12 text-gray-400 dark:text-gray-500 mx-auto mb-4" />
              ) : (
                <MessageSquare className="h-12 w-12 text-gray-400 dark:text-gray-500 mx-auto mb-4" />
              )}
              <h3 className="text-lg text-gray-900 dark:text-white mb-2">
                {searchQuery.trim() 
                  ? 'no feedback'
                  : showFavsOnly 
                    ? 'no faves' 
                    : 'no feedback yet'
                }
              </h3>
              <p className="text-gray-700 dark:text-gray-400">
                {searchQuery.trim()
                  ? `matching '${searchQuery}'`
                  : showFavsOnly 
                    ? 'click the heart on a feedback card'
                    : 'maybe you\'re just perfect?'
                }
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {filteredFeedback.map((item) => (
                <div
                  key={item.id}
                  className={`card-hover p-6 ${
                    !item.is_read ? 'ring-2 ring-blue-100 dark:ring-blue-900' : ''
                  }`}
                >
                  {/* Top row: timestamp (left) and icons (right) */}
                  <div className="flex items-start justify-between mb-4">
                    <span className="text-sm text-gray-600 dark:text-gray-400">
                      {formatDate(item.deliver_at)}
                    </span>
                    <div className="flex items-center space-x-2">
                      <button
                        onClick={() => handleArchiveFeedback(item.id)}
                        className="btn-icon"
                        title="archive"
                      >
                        <Archive className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => handleToggleFavorite(item.id)}
                        className={`btn-icon ${
                          item.is_favorite 
                            ? 'text-red-500 text-link-red' 
                            : ''
                        }`}
                        title={item.is_favorite ? "remove from faves" : "add to faves"}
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
                        className="btn-ghost text-sm"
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
                className="btn-ghost text-sm"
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
                    className="card-hover p-6 opacity-75 bg-gray-50 dark:bg-gray-800/50"
                  >
                    {/* Top row: timestamp (left) and icons (right) */}
                    <div className="flex items-start justify-between mb-4">
                      <span className="text-sm text-gray-600 dark:text-gray-400">
                        {formatDate(item.archived_at || item.deliver_at)}
                      </span>
                      <div className="flex items-center space-x-2">
                        <button
                          onClick={() => handleToggleFavorite(item.id)}
                          className={`btn-icon ${
                            item.is_favorite 
                              ? 'text-red-500 text-link-red' 
                              : ''
                          }`}
                          title={item.is_favorite ? "remove from faves" : "add to faves"}
                        >
                          <Heart className={`h-4 w-4 ${item.is_favorite ? 'fill-current' : ''}`} />
                        </button>
                        <button
                          onClick={() => handleUnarchiveFeedback(item.id)}
                          className="btn-icon"
                          title="unarchive"
                        >
                          <RotateCcw className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => handleDeleteFeedback(item.id)}
                          className="btn-icon text-red-500 text-link-red"
                          title="delete"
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