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
  Mail,
  Briefcase,
  Users,
  Globe
} from 'lucide-react';
import { 
  SHARE_PLATFORMS, 
  generateShareUrl, 
  getSharedPlatforms, 
  saveSharedPlatform,
  copyToClipboard,
  saveShareToDatabase
} from '../lib/sharing';
import toast from 'react-hot-toast';
import { useTouchDevice } from '../hooks/useTouchDevice';

interface SocialShareChecklistProps {
  shareUrl: string;
  fullMessage: string;
  userId: string;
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
  threads: (isShared?: boolean) => (
    <img 
      src={isShared ? "/Threads_(app)_logo_purple.svg" : "/Threads_(app)_logo.svg"}
      className={`h-4 w-4 ${isShared ? '' : 'invert-0 dark:invert'}`}
      alt="Threads"
    />
  ),
};

export const SocialShareChecklist: React.FC<SocialShareChecklistProps> = ({ shareUrl, fullMessage, userId }) => {
  const [sharedPlatforms, setSharedPlatforms] = useState<string[]>([]);
  const [copyingPlatform, setCopyingPlatform] = useState<string | null>(null);
  const [colleaguesExpanded, setColleaguesExpanded] = useState(false);
  const [peepsExpanded, setPeepsExpanded] = useState(false);
  const [worldExpanded, setWorldExpanded] = useState(false);
  const isTouchDevice = useTouchDevice();

  useEffect(() => {
    setSharedPlatforms(getSharedPlatforms());
  }, []);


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
    
    // Special handling for Facebook, Instagram, TikTok, Teams, and Threads - copy first, then open
    if ((platformLower === 'facebook' || platformLower === 'instagram' || platformLower === 'tiktok' || platformLower === 'teams' || platformLower === 'threads') && !linkOnly) {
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
          } else if (platformLower === 'threads') {
            toast.success('now paste in your threads post!', {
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
            } else if (platformLower === 'threads') {
              // Threads - open threads.net
              window.open('https://threads.net', '_blank');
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
    } else if ((platformLower === 'instagram' || platformLower === 'tiktok' || platformLower === 'teams' || platformLower === 'threads') && linkOnly) {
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
      // Save to localStorage for UI
      saveSharedPlatform(platform);
      setSharedPlatforms(prev => [...prev, platform]);
      
      // Also save to database for analytics (fire and forget)
      if (userId) {
        saveShareToDatabase(userId, platform);
      }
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

  const resetSection = (sectionPlatforms: typeof SHARE_PLATFORMS) => {
    const platformNames = sectionPlatforms.map(p => p.name);
    const currentShared = getSharedPlatforms();
    const filtered = currentShared.filter(p => !platformNames.includes(p));
    localStorage.setItem('blindspot-shared-platforms', JSON.stringify(filtered));
    setSharedPlatforms(filtered);
  };

  // Platform categories
  const colleaguesPlatforms = SHARE_PLATFORMS.filter(p => 
    ['linkedin', 'email', 'slack', 'teams'].includes(p.name)
  );
  
  const peepsPlatforms = SHARE_PLATFORMS.filter(p => 
    ['whatsapp', 'instagram', 'facebook'].includes(p.name)
  );
  
  const worldPlatforms = SHARE_PLATFORMS.filter(p => 
    ['twitter', 'tiktok', 'threads'].includes(p.name)
  );

  return (
    <div className="space-y-4">

      {/* Share with your colleagues */}
      <div className="card-base overflow-hidden">
        <button
          onClick={() => setColleaguesExpanded(!colleaguesExpanded)}
          className={`w-full px-6 py-4 flex items-center justify-between ${!isTouchDevice ? 'hover:bg-gray-50 dark:hover:bg-gray-700' : ''} transition-colors`}
        >
          <div className="flex items-center space-x-3">
            <Briefcase className="h-5 w-5 text-blue-600 dark:text-blue-400" />
            <h3 className="text-lg text-gray-900 dark:text-white">colleagues</h3>
          </div>
          {colleaguesExpanded ? (
            <ChevronUp className="h-5 w-5 text-gray-400" />
          ) : (
            <ChevronDown className="h-5 w-5 text-gray-400" />
          )}
        </button>

        {colleaguesExpanded && (
          <div className="px-6 pb-6">

            <div className="space-y-2">
              {colleaguesPlatforms.map((platform) => {
                const isShared = sharedPlatforms.includes(platform.name);
                return (
                  <div
                    key={platform.name}
                    className={`flex items-center justify-between p-3 rounded-lg ${!isTouchDevice ? 'hover:bg-gray-50 dark:hover:bg-gray-700' : ''} transition-colors`}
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
                          'copied!'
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
            {/* Section reset */}
            {colleaguesPlatforms.some(p => sharedPlatforms.includes(p.name)) && (
              <button
                onClick={() => resetSection(colleaguesPlatforms)}
                className="mt-4 text-sm text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
              >
                reset
              </button>
            )}
          </div>
        )}
      </div>

      {/* Share with your peeps */}
      <div className="card-base overflow-hidden">
        <button
          onClick={() => setPeepsExpanded(!peepsExpanded)}
          className={`w-full px-6 py-4 flex items-center justify-between ${!isTouchDevice ? 'hover:bg-gray-50 dark:hover:bg-gray-700' : ''} transition-colors`}
        >
          <div className="flex items-center space-x-3">
            <Users className="h-5 w-5 text-blue-600 dark:text-blue-400" />
            <h3 className="text-lg text-gray-900 dark:text-white">peeps</h3>
          </div>
          {peepsExpanded ? (
            <ChevronUp className="h-5 w-5 text-gray-400" />
          ) : (
            <ChevronDown className="h-5 w-5 text-gray-400" />
          )}
        </button>

        {peepsExpanded && (
          <div className="px-6 pb-6">
            <div className="space-y-2">
              {peepsPlatforms.map((platform) => {
                const isShared = sharedPlatforms.includes(platform.name);
                return (
                  <div
                    key={platform.name}
                    className={`flex items-center justify-between p-3 rounded-lg ${!isTouchDevice ? 'hover:bg-gray-50 dark:hover:bg-gray-700' : ''} transition-colors`}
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
                          'copied!'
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
            {/* Section reset */}
            {peepsPlatforms.some(p => sharedPlatforms.includes(p.name)) && (
              <button
                onClick={() => resetSection(peepsPlatforms)}
                className="mt-4 text-sm text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
              >
                reset
              </button>
            )}
          </div>
        )}
      </div>

      {/* Share with the world */}
      <div className="card-base overflow-hidden">
        <button
          onClick={() => setWorldExpanded(!worldExpanded)}
          className={`w-full px-6 py-4 flex items-center justify-between ${!isTouchDevice ? 'hover:bg-gray-50 dark:hover:bg-gray-700' : ''} transition-colors`}
        >
          <div className="flex items-center space-x-3">
            <Globe className="h-5 w-5 text-blue-600 dark:text-blue-400" />
            <h3 className="text-lg text-gray-900 dark:text-white">world</h3>
          </div>
          {worldExpanded ? (
            <ChevronUp className="h-5 w-5 text-gray-400" />
          ) : (
            <ChevronDown className="h-5 w-5 text-gray-400" />
          )}
        </button>

        {worldExpanded && (
          <div className="px-6 pb-6">
            <div className="space-y-2">
              {worldPlatforms.map((platform) => {
                const isShared = sharedPlatforms.includes(platform.name);
                return (
                  <div
                    key={platform.name}
                    className={`flex items-center justify-between p-3 rounded-lg ${!isTouchDevice ? 'hover:bg-gray-50 dark:hover:bg-gray-700' : ''} transition-colors`}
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
                          'copied!'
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
            {/* Section reset */}
            {worldPlatforms.some(p => sharedPlatforms.includes(p.name)) && (
              <button
                onClick={() => resetSection(worldPlatforms)}
                className="mt-4 text-sm text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
              >
                reset
              </button>
            )}
          </div>
        )}
      </div>

    </div>
  );
};