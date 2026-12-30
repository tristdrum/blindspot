import { supabase } from './supabase';

export const SHARE_MESSAGE = `hey everyone,

i have a favour to ask...

please, if you're willing, would you anonymously share some 'tough to hear' feedback with me via the link below?

i want to grow
i want to be the best human i can be

but i can't do this alone
i need your eyes to see myself clearly

it can be a few words or an essay

an ai will anonymise your words if you so wish
and i'm sharing this link publicly so i can never know who gives feedback

completely safe 
completely free

no sign up required

"truth shared in love yields maturity"

thanks in advance
<username>`;

export interface SharePlatform {
  name: string;
  icon: string;
  color: string;
}

export const SHARE_PLATFORMS: SharePlatform[] = [
  { name: 'linkedin', icon: 'linkedin', color: '#0A66C2' },
  { name: 'email', icon: 'email', color: '#FF7043' },
  { name: 'whatsapp', icon: 'whatsapp', color: '#25D366' },
  { name: 'slack', icon: 'slack', color: '#4A154B' },
  { name: 'teams', icon: 'teams', color: '#6264A7' },
  { name: 'instagram', icon: 'instagram', color: '#E1306C' },
  { name: 'facebook', icon: 'facebook', color: '#1877F2' },
  { name: 'tiktok', icon: 'tiktok', color: '#FE2C55' },
  { name: 'twitter', icon: 'twitter', color: '#1DA1F2' },
  { name: 'threads', icon: 'threads', color: '#8B5CF6' },
];

export const generateShareUrl = (platform: string, url: string, message: string = SHARE_MESSAGE): string => {
  const fullMessage = message ? `${message}\n\n${url}` : url;
  const encodedUrl = encodeURIComponent(url);
  const encodedFullMessage = encodeURIComponent(fullMessage);

  switch (platform.toLowerCase()) {
    case 'twitter':
      return message 
        ? `https://twitter.com/intent/tweet?text=${encodedFullMessage}`
        : `https://twitter.com/intent/tweet?url=${encodedUrl}`;
    
    case 'facebook':
      // Facebook sharer - just share the URL, message will be copied separately
      return `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`;
    
    case 'whatsapp':
      return `https://wa.me/?text=${encodedFullMessage}`;
    
    case 'instagram':
      // Instagram doesn't support direct URL sharing, return instructions
      return '#instagram-share';
    
    case 'linkedin':
      // LinkedIn prefers title and summary separately
      return message
        ? `https://www.linkedin.com/feed/?shareActive=true&text=${encodedFullMessage}`
        : `https://www.linkedin.com/sharing/share-offsite/?url=${encodedUrl}`;
    
    case 'tiktok':
      // TikTok doesn't support direct URL sharing, return instructions
      return '#tiktok-share';
    
    case 'email': {
      const subject = encodeURIComponent('blindspot - anonymous feedback');
      const body = encodeURIComponent(fullMessage);
      return `mailto:?subject=${subject}&body=${body}`;
    }
    
    case 'slack':
      return `slack://channel?team=&id=&message=${encodedFullMessage}`;
    
    case 'teams':
      // Teams doesn't support direct URL sharing, return instructions
      return '#teams-share';
    
    case 'threads':
      // Threads doesn't support direct URL sharing, return instructions
      return '#threads-share';
    
    default:
      return url;
  }
};

export const copyToClipboard = async (text: string): Promise<boolean> => {
  try {
    // Check if clipboard API is available
    if (!navigator.clipboard) {
      // Fallback for older browsers or non-HTTPS contexts
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      try {
        document.execCommand('copy');
        document.body.removeChild(textarea);
        return true;
      } catch (err) {
        document.body.removeChild(textarea);
        console.error('Fallback copy failed:', err);
        return false;
      }
    }
    
    await navigator.clipboard.writeText(text);
    return true;
  } catch (error) {
    console.error('Failed to copy to clipboard:', error);
    // Try fallback method
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    try {
      document.execCommand('copy');
      document.body.removeChild(textarea);
      return true;
    } catch (err) {
      document.body.removeChild(textarea);
      console.error('All copy methods failed:', err);
      return false;
    }
  }
};

export const canUseWebShare = (): boolean => {
  return typeof navigator !== 'undefined' && 'share' in navigator;
};

export const webShare = async (url: string, message: string = SHARE_MESSAGE): Promise<boolean> => {
  if (!canUseWebShare()) return false;

  try {
    await navigator.share({
      title: 'blindspot - anonymous feedback',
      text: message,
      url: url,
    });
    return true;
  } catch (error) {
    // User cancelled or share failed
    console.error('Web share failed:', error);
    return false;
  }
};

export const getSharedPlatforms = (): string[] => {
  try {
    const stored = localStorage.getItem('blindspot-shared-platforms');
    const platforms: unknown = stored ? JSON.parse(stored) : [];
    return Array.isArray(platforms) && platforms.every(item => typeof item === 'string') ? platforms : [];
  } catch {
    return [];
  }
};

export const saveSharedPlatform = (platform: string): void => {
  try {
    const current = getSharedPlatforms();
    if (!current.includes(platform)) {
      current.push(platform);
      localStorage.setItem('blindspot-shared-platforms', JSON.stringify(current));
    }
  } catch (error) {
    console.error('Failed to save shared platform:', error);
  }
};

export const clearSharedPlatforms = (): void => {
  try {
    localStorage.removeItem('blindspot-shared-platforms');
  } catch (error) {
    console.error('Failed to clear shared platforms:', error);
  }
};

// Database share history functions for analytics

export const saveShareToDatabase = async (userId: string, platform: string) => {
  try {
    const { error } = await supabase
      .from('user_share_history')
      .insert({
        user_id: userId,
        platform: platform.toLowerCase(),
        shared_at: new Date().toISOString()
      });

    if (error) {
      console.error('Failed to save share event to database:', error);
    }
  } catch (error) {
    console.error('Error saving share event:', error);
  }
};

export const hasUserEverShared = async (userId: string): Promise<boolean> => {
  try {
    // Check localStorage first for immediate feedback
    const localShares = getSharedPlatforms();
    if (localShares.length > 0) {
      return true;
    }

    // Check database for historical data
    const { data, error } = await supabase
      .from('user_share_history')
      .select('id')
      .eq('user_id', userId)
      .limit(1);

    if (error) {
      console.error('Error checking user share history:', error);
      return false;
    }

    return data.length > 0;
  } catch (error) {
    console.error('Error checking if user has ever shared:', error);
    return false;
  }
};
