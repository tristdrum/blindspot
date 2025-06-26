import React, { useState, useEffect } from 'react';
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
  Link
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

const platformIcons: Record<string, React.ReactNode> = {
  twitter: <Twitter className="h-4 w-4" />,
  facebook: <Facebook className="h-4 w-4" />,
  whatsapp: <MessageCircle className="h-4 w-4" />,
  instagram: <Instagram className="h-4 w-4" />,
  linkedin: <Linkedin className="h-4 w-4" />,
};

export const SocialShareChecklist: React.FC<SocialShareChecklistProps> = ({ shareUrl }) => {
  const [sharedPlatforms, setSharedPlatforms] = useState<string[]>([]);
  const [isExpanded, setIsExpanded] = useState(true);
  const [copyingPlatform, setCopyingPlatform] = useState<string | null>(null);

  useEffect(() => {
    setSharedPlatforms(getSharedPlatforms());
  }, []);

  const handleShare = (platform: string, linkOnly: boolean = false) => {
    const platformLower = platform.toLowerCase();
    
    // Special handling for Facebook and Instagram - copy first, then open
    if ((platformLower === 'facebook' || platformLower === 'instagram') && !linkOnly) {
      // Show copying state
      setCopyingPlatform(platform);
      
      // Copy the message
      const textToCopy = `${SHARE_MESSAGE}\n\n${shareUrl}`;
      copyToClipboard(textToCopy).then(success => {
        if (success) {
          // Show toast immediately
          if (platformLower === 'facebook') {
            toast.success('Now paste it in your Facebook post!', {
              duration: 4000,
            });
          } else {
            toast.success('Now paste in your Instagram story or bio!', {
              duration: 4000,
            });
          }
          
          // After 2 seconds, open the share dialog
          setTimeout(() => {
            setCopyingPlatform(null);
            if (platformLower === 'facebook') {
              const shareLink = generateShareUrl(platform, shareUrl);
              window.open(shareLink, '_blank', 'width=600,height=400');
            } else {
              // Instagram - open instagram.com
              window.open('https://instagram.com', '_blank');
            }
            markAsShared(platform);
          }, 2000);
        } else {
          setCopyingPlatform(null);
          toast.error('Failed to copy');
        }
      });
    } else if (platformLower === 'instagram' && linkOnly) {
      // Instagram link-only
      copyToClipboard(shareUrl).then(success => {
        if (success) {
          toast.success('Link copied!', { duration: 2000 });
        }
      });
    } else {
      // Twitter, WhatsApp, LinkedIn - direct share
      const shareLink = linkOnly 
        ? generateShareUrl(platform, shareUrl, '') // Empty message for link-only
        : generateShareUrl(platform, shareUrl);
      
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
    toast.success('Checklist reset!');
  };

  const completionPercentage = Math.round((sharedPlatforms.length / SHARE_PLATFORMS.length) * 100);

  return (
    <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 overflow-hidden">
      <button
        onClick={() => setIsExpanded(!isExpanded)}
        className="w-full px-6 py-4 flex items-center justify-between hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
      >
        <div className="flex items-center space-x-3">
          <ExternalLink className="h-5 w-5 text-blue-600 dark:text-blue-400" />
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Be Brave</h3>
          <span className="text-sm text-gray-600 dark:text-gray-400">
            ({sharedPlatforms.length}/{SHARE_PLATFORMS.length} shared)
          </span>
        </div>
        {isExpanded ? (
          <ChevronUp className="h-5 w-5 text-gray-400" />
        ) : (
          <ChevronDown className="h-5 w-5 text-gray-400" />
        )}
      </button>

      {isExpanded && (
        <div className="px-6 pb-6">
          {/* Progress bar */}
          <div className="mb-4">
            <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
              <div
                className="bg-blue-600 dark:bg-blue-400 h-2 rounded-full transition-all duration-300"
                style={{ width: `${completionPercentage}%` }}
              />
            </div>
          </div>

          {/* Platform list */}
          <div className="space-y-2">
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
                      {platformIcons[platform.name.toLowerCase()]}
                    </span>
                    <span className={`${isShared ? 'line-through text-gray-400' : 'text-gray-700 dark:text-gray-300'}`}>
                      {platform.name}
                    </span>
                  </div>
                  <div className="flex items-center space-x-1">
                    <button
                      onClick={() => handleShare(platform.name)}
                      disabled={copyingPlatform === platform.name}
                      className="text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300 text-sm font-medium px-2 py-1 disabled:opacity-50 disabled:cursor-not-allowed relative"
                      title="Share with message"
                    >
                      {copyingPlatform === platform.name ? (
                        <span className="flex items-center space-x-1">
                          <span>Copied!</span>
                          <span className="animate-spin h-3 w-3 border-2 border-blue-600 dark:border-blue-400 border-t-transparent rounded-full"></span>
                        </span>
                      ) : (
                        'Share'
                      )}
                    </button>
                    <button
                      onClick={() => handleShare(platform.name, true)}
                      className="text-gray-400 hover:text-gray-600 dark:text-gray-500 dark:hover:text-gray-300 p-1"
                      title="Share link only"
                    >
                      <Link className="h-3 w-3" />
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
              Reset checklist
            </button>
          )}
        </div>
      )}
    </div>
  );
};