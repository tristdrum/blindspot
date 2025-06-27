import React, { useState, useEffect, useRef } from 'react';
import { 
  Check, 
  ChevronDown, 
  ChevronUp,
  Twitter,
  Facebook,
  MessageCircle,
  Instagram,
  Linkedin,
  ExternalLink,
  Copy,
  Mail
} from 'lucide-react';
import { 
  SHARE_PLATFORMS, 
  SHARE_MESSAGE,
  generateShareUrl, 
  getSharedPlatforms, 
  saveSharedPlatform,
  clearSharedPlatforms,
  copyToClipboard
} from '../lib/sharing';
import toast from 'react-hot-toast';

interface SocialShareChecklistProps {
  shareUrl: string;
}

const platformIcons: Record<string, React.ReactNode | ((isShared?: boolean) => React.ReactNode)> = {
  linkedin: <Linkedin className="h-4 w-4" />,
  email: <Mail className="h-4 w-4" />,
  whatsapp: <MessageCircle className="h-4 w-4" />,
  slack: (isShared?: boolean) => (
    <img 
      src={
        isShared 
          ? "/SLA-Slack-from-Salesforce-logo-inverse.png"
          : "/SLA-Slack-From-Salesforce-Logo-BLACK.png"
      }
      className={`h-4 w-4 ${!isShared ? "dark:hidden" : ""}`}
      alt="Slack" 
    />
  ),
  'slack-dark': (isShared?: boolean) => (
    <img 
      src={
        isShared 
          ? "/SLA-Slack-from-Salesforce-logo-inverse.png"
          : "/SLA-Slack-From-Salesforce-Logo-WHITE.png"
      }
      className={`h-4 w-4 ${!isShared ? "hidden dark:block" : "hidden"}`}
      alt="Slack" 
    />
  ),
  teams: (isShared?: boolean) => (
    <svg className="h-4 w-4" viewBox="0 0 16 16" fill={isShared ? '#6264A7' : 'currentColor'}>
      <path d="M9.186 4.797a2.42 2.42 0 1 0-2.86-2.448h1.178c.929 0 1.682.753 1.682 1.682zm-4.295 7.738h2.613c.929 0 1.682-.753 1.682-1.682V5.58h2.783a.7.7 0 0 1 .682.716v4.294a4.197 4.197 0 0 1-4.093 4.293c-1.618-.04-3-.99-3.667-2.35Zm10.737-9.372a1.674 1.674 0 1 1-3.349 0 1.674 1.674 0 0 1 3.349 0m-2.238 9.488-.12-.002a5.2 5.2 0 0 0 .381-2.07V6.306a1.7 1.7 0 0 0-.15-.725h1.792c.39 0 .707.317.707.707v3.765a2.6 2.6 0 0 1-2.598 2.598z"/>
      <path d="M.682 3.349h6.822c.377 0 .682.305.682.682v6.822a.68.68 0 0 1-.682.682H.682A.68.68 0 0 1 0 10.853V4.03c0-.377.305-.682.682-.682Zm5.206 2.596v-.72h-3.59v.72h1.357V9.66h.87V5.945z"/>
    </svg>
  ),
  tiktok: (
    <svg className="h-4 w-4" viewBox="0 0 24 24" fill="currentColor">
      <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.34 6.34 0 0 0-1-.05A6.33 6.33 0 0 0 5 20.1a6.34 6.34 0 0 0 10.86-4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1-.1z"/>
    </svg>
  ),
  instagram: <Instagram className="h-4 w-4" />,
  facebook: <Facebook className="h-4 w-4" />,
  twitter: <Twitter className="h-4 w-4" />,
};

export const SocialShareChecklist: React.FC<SocialShareChecklistProps> = ({ shareUrl }) => {
  const [sharedPlatforms, setSharedPlatforms] = useState<string[]>([]);
  const [isExpanded, setIsExpanded] = useState(false);
  const [copyingPlatform, setCopyingPlatform] = useState<string | null>(null);
  const [fullMessage, setFullMessage] = useState(`${SHARE_MESSAGE}\n\n${shareUrl}`);
  const [copied, setCopied] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    setSharedPlatforms(getSharedPlatforms());
  }, []);

  // Helper function to extract and restore URLs
  const withUrlsPreserved = (text: string, processor: (text: string) => string): string => {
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
  };

  // Capitalize text properly
  const capitalizeText = (text: string): string => {
    return withUrlsPreserved(text, (text) => {
      // Capitalize sentence beginnings
      text = text.replace(/(^|[.!?—]\s*)([a-z])/g, (_, prefix, letter) => {
        return prefix + letter.toUpperCase();
      });
      // Capitalize standalone "i" pronoun
      text = text.replace(/\bi\b/g, 'I');
      return text;
    });
  };

  // Uncapitalize text (make lowercase but preserve URLs)
  const uncapitalizeText = (text: string): string => {
    return withUrlsPreserved(text, (text) => text.toLowerCase());
  };

  // Detect if text is currently capitalized
  const isTextCapitalized = (text: string): boolean => {
    const firstLetter = text.trim().charAt(0);
    return firstLetter === firstLetter.toUpperCase() && firstLetter !== firstLetter.toLowerCase();
  };

  // Update fullMessage when shareUrl changes
  useEffect(() => {
    setFullMessage(`${SHARE_MESSAGE}\n\n${shareUrl}`);
  }, [shareUrl]);

  // Auto-resize textarea
  const resizeTextarea = () => {
    const textarea = textareaRef.current;
    if (textarea) {
      // Reset height to auto first
      textarea.style.height = 'auto';
      
      // Count actual lines in the content
      const lineCount = (fullMessage.match(/\n/g) || []).length + 1;
      
      // Get actual computed line height from the element
      const computedStyle = window.getComputedStyle(textarea);
      const actualLineHeight = parseFloat(computedStyle.lineHeight) || 24;
      const paddingTop = parseFloat(computedStyle.paddingTop) || 12;
      const paddingBottom = parseFloat(computedStyle.paddingBottom) || 12;
      
      // Calculate height based on actual content
      const calculatedHeight = (lineCount * actualLineHeight) + paddingTop + paddingBottom;
      
      // Set the height to show all content
      textarea.style.height = `${Math.max(calculatedHeight, textarea.scrollHeight)}px`;
    }
  };

  useEffect(() => {
    // Use requestAnimationFrame to ensure DOM is updated
    const timer = requestAnimationFrame(() => {
      requestAnimationFrame(resizeTextarea);
    });
    return () => cancelAnimationFrame(timer);
  }, [fullMessage]);

  useEffect(() => {
    // Initial resize after component mounts with better timing
    const timer = requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        requestAnimationFrame(resizeTextarea);
      });
    });
    return () => cancelAnimationFrame(timer);
  }, []);

  // Resize when the section expands/collapses
  useEffect(() => {
    if (isExpanded) {
      // Resize immediately when expanded - no delay
      requestAnimationFrame(resizeTextarea);
    }
  }, [isExpanded]);

  // Helper function to extract message from fullMessage (removing the URL)
  const extractMessageFromFullMessage = (fullMsg: string): string => {
    // Find the last occurrence of the shareUrl and remove it
    const lastUrlIndex = fullMsg.lastIndexOf(shareUrl);
    if (lastUrlIndex !== -1) {
      // Remove the URL and any trailing newlines
      return fullMsg.substring(0, lastUrlIndex).trim();
    }
    return fullMsg;
  };

  const handleShare = (platform: string, linkOnly: boolean = false) => {
    const platformLower = platform.toLowerCase();
    
    // Special handling for Facebook, Instagram, TikTok, and Teams - copy first, then open
    if ((platformLower === 'facebook' || platformLower === 'instagram' || platformLower === 'tiktok' || platformLower === 'teams') && !linkOnly) {
      // Show copying state
      setCopyingPlatform(platform);
      
      // Copy the message
      const textToCopy = fullMessage;
      copyToClipboard(textToCopy).then(success => {
        if (success) {
          // Show toast immediately
          if (platformLower === 'facebook') {
            toast.success('now paste it in your facebook post!', {
              duration: 4000,
            });
          } else if (platformLower === 'instagram') {
            toast.success('now paste in your instagram story or bio!', {
              duration: 4000,
            });
          } else if (platformLower === 'teams') {
            toast.success('now paste in your teams chat!', {
              duration: 4000,
            });
          } else {
            toast.success('now paste in your tiktok caption or bio!', {
              duration: 4000,
            });
          }
          
          // After 2 seconds, open the share dialog
          setTimeout(() => {
            setCopyingPlatform(null);
            if (platformLower === 'facebook') {
              const shareLink = generateShareUrl(platform, shareUrl);
              window.open(shareLink, '_blank', 'width=600,height=400');
            } else if (platformLower === 'instagram') {
              // Instagram - open instagram.com
              window.open('https://instagram.com', '_blank');
            } else if (platformLower === 'teams') {
              // Teams - open teams.microsoft.com
              window.open('https://teams.microsoft.com', '_blank');
            } else {
              // TikTok - open tiktok.com
              window.open('https://tiktok.com', '_blank');
            }
            markAsShared(platform);
          }, 2000);
        } else {
          setCopyingPlatform(null);
          toast.error('failed to copy');
        }
      });
    } else if ((platformLower === 'instagram' || platformLower === 'tiktok' || platformLower === 'teams') && linkOnly) {
      // Instagram/TikTok/Teams link-only
      copyToClipboard(shareUrl).then(success => {
        if (success) {
          toast.success('link copied!', { duration: 2000 });
        }
      });
    } else {
      // Email, Slack, Twitter, WhatsApp, LinkedIn - direct share
      const shareLink = linkOnly 
        ? generateShareUrl(platform, shareUrl, '') // Empty message for link-only
        : generateShareUrl(platform, shareUrl, extractMessageFromFullMessage(fullMessage));
      
      window.open(shareLink, '_blank', 'width=600,height=400');
      if (!linkOnly) {
        setTimeout(() => markAsShared(platform), 1000);
      }
    }
  };

  const markAsShared = (platform: string) => {
    if (!sharedPlatforms.includes(platform)) {
      saveSharedPlatform(platform);
      setSharedPlatforms(prev => [...prev, platform]);
    }
  };

  const togglePlatform = (platform: string) => {
    if (sharedPlatforms.includes(platform)) {
      // Uncheck
      const updated = sharedPlatforms.filter(p => p !== platform);
      setSharedPlatforms(updated);
      localStorage.setItem('blindspot-shared-platforms', JSON.stringify(updated));
    } else {
      // Check
      markAsShared(platform);
    }
  };

  const resetChecklist = () => {
    clearSharedPlatforms();
    setSharedPlatforms([]);
    toast.success('checklist reset!');
  };

  return (
    <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 overflow-hidden">
      <button
        onClick={() => setIsExpanded(!isExpanded)}
        className="w-full px-6 py-4 flex items-center justify-between hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
      >
        <div className="flex items-center space-x-3">
          <ExternalLink className="h-5 w-5 text-blue-600 dark:text-blue-400" />
          <h3 className="text-lg text-gray-900 dark:text-white">share with your peeps</h3>
        </div>
        {isExpanded ? (
          <ChevronUp className="h-5 w-5 text-gray-400" />
        ) : (
          <ChevronDown className="h-5 w-5 text-gray-400" />
        )}
      </button>

      {isExpanded && (
        <div className="px-6 pb-6">
          {/* Message editor */}
          <div className="mb-6 mt-4">
            <div className="flex flex-col sm:flex-row sm:items-start sm:space-x-3 space-y-3 sm:space-y-0">
              <textarea
                ref={textareaRef}
                value={fullMessage}
                onChange={(e) => {
                  setFullMessage(e.target.value);
                  requestAnimationFrame(resizeTextarea);
                }}
                className="flex-1 px-4 py-3 bg-transparent border border-gray-200 dark:border-gray-600 rounded-lg text-sm text-gray-700 dark:text-gray-300 resize-none outline-none overflow-hidden transition-all duration-200"
                placeholder="Edit your share message..."
              />
              <div className="flex flex-col space-y-2">
                <button
                  onClick={async () => {
                    const success = await copyToClipboard(fullMessage);
                    if (success) {
                      setCopied(true);
                      toast.success('message copied!', { duration: 2000 });
                      setTimeout(() => setCopied(false), 2000);
                    } else {
                      toast.error('failed to copy');
                    }
                  }}
                  className="flex-1 sm:flex-none flex items-center justify-center space-x-2 px-4 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                >
                  {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                  <span>{copied ? 'copied!' : 'copy'}</span>
                </button>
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
                  className="flex items-center justify-center px-3 py-2 bg-gray-100 hover:bg-gray-200 dark:bg-gray-700 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-300 rounded-lg transition-colors text-sm font-mono"
                  title={isTextCapitalized(fullMessage) ? 'make lowercase' : 'properly capitalise'}
                >
                  aA
                </button>
              </div>
            </div>
          </div>

          {/* Platform list */}
          <div className="space-y-2">
            {/* Social Platforms */}
            {SHARE_PLATFORMS.map((platform) => {
              const isShared = sharedPlatforms.includes(platform.name);
              return (
                <div
                  key={platform.name}
                  className="flex items-center justify-between p-3 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
                >
                  <div className="flex items-center space-x-3">
                    <button
                      onClick={() => togglePlatform(platform.name)}
                      className={`h-5 w-5 rounded border-2 flex items-center justify-center transition-colors ${
                        isShared
                          ? 'bg-blue-600 border-blue-600 text-white'
                          : 'border-gray-300 dark:border-gray-600'
                      }`}
                    >
                      {isShared && <Check className="h-3 w-3" />}
                    </button>
                    <span
                      className="text-gray-700 dark:text-gray-300"
                      style={{ color: isShared ? platform.color : undefined }}
                    >
                      {(() => {
                        const iconKey = platform.name.toLowerCase();
                        if (iconKey === 'slack') {
                          const slackIcon = platformIcons.slack;
                          const slackDarkIcon = platformIcons['slack-dark'];
                          return (
                            <>
                              {typeof slackIcon === 'function' ? slackIcon(isShared) : slackIcon}
                              {typeof slackDarkIcon === 'function' ? slackDarkIcon(isShared) : slackDarkIcon}
                            </>
                          );
                        } else if (iconKey === 'teams') {
                          const teamsIcon = platformIcons.teams;
                          return typeof teamsIcon === 'function' ? teamsIcon(isShared) : teamsIcon;
                        } else {
                          const icon = platformIcons[iconKey];
                          return typeof icon === 'function' ? icon(isShared) : icon;
                        }
                      })()}
                    </span>
                    <span className={`${isShared ? 'line-through text-gray-400' : 'text-gray-700 dark:text-gray-300'}`}>
                      {platform.name}
                    </span>
                  </div>
                  <div className="flex items-center space-x-1">
                    <button
                      onClick={() => handleShare(platform.name)}
                      disabled={copyingPlatform === platform.name}
                      className="text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300 text-sm px-2 py-1 disabled:opacity-50 disabled:cursor-not-allowed relative"
                      title="share with message"
                    >
                      {copyingPlatform === platform.name ? (
                        <span className="flex items-center space-x-1">
                          <span>copied!</span>
                          <span className="animate-spin h-3 w-3 border-2 border-blue-600 dark:border-blue-400 border-t-transparent rounded-full"></span>
                        </span>
                      ) : (
                        'share'
                      )}
                    </button>
                    <button
                      onClick={() => handleShare(platform.name, true)}
                      className="text-gray-400 hover:text-gray-600 dark:text-gray-500 dark:hover:text-gray-300 p-1"
                      title="share link only"
                    >
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Reset button */}
          {sharedPlatforms.length > 0 && (
            <button
              onClick={resetChecklist}
              className="mt-4 text-sm text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
            >
              reset checklist
            </button>
          )}
        </div>
      )}
    </div>
  );
};