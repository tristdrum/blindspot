/**
 * Browser detection utilities for handling browser-specific behaviors
 */

/**
 * Detects if the current browser is Safari
 * Uses multiple detection methods for reliability
 */
export const isSafari = (): boolean => {
  if (typeof window === 'undefined') return false

  // Primary detection: Check for Safari in user agent without Chrome/Chromium
  const userAgent = window.navigator.userAgent
  const isSafariUA = /Safari/.test(userAgent) && !/Chrome/.test(userAgent) && !/Chromium/.test(userAgent)
  
  // Secondary detection: Check for WebKit-specific properties
  const hasWebKitAppearance = CSS.supports('-webkit-appearance', 'none')
  const hasWebKitTextStroke = CSS.supports('-webkit-text-stroke', '1px')
  
  // Tertiary detection: Check for Safari-specific vendor string
  const vendor = window.navigator.vendor
  const isAppleVendor = vendor && vendor.indexOf('Apple') > -1
  
  return isSafariUA && hasWebKitAppearance && hasWebKitTextStroke && isAppleVendor
}

/**
 * Detects if the current browser is based on WebKit engine
 * This includes Safari, older Edge, and some mobile browsers
 */
export const isWebKit = (): boolean => {
  if (typeof window === 'undefined') return false
  
  return CSS.supports('-webkit-appearance', 'none') || 
         /AppleWebKit/.test(window.navigator.userAgent)
}

/**
 * Gets CSS class modifier for Safari-specific styling
 */
export const getSafariBrowserClass = (): string => {
  return isSafari() ? 'safari-browser' : ''
}