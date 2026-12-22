import { describe, expect, it } from 'vitest';
import { isBot, sourceFrom, visitorFrom } from './visitor';

const IPHONE_SAFARI =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1';
const MAC_SAFARI =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Safari/605.1.15';
const WIN_CHROME =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';
const ANDROID_TABLET =
  'Mozilla/5.0 (Linux; Android 14; SM-X710) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';
const LINKEDIN_IOS = `${IPHONE_SAFARI} [LinkedInApp]/9.30.1`;

describe('visitorFrom', () => {
  it('reads device, browser and system', () => {
    expect(visitorFrom(IPHONE_SAFARI)).toEqual({ device: 'Mobile', browser: 'Safari', os: 'iOS' });
    expect(visitorFrom(MAC_SAFARI)).toEqual({ device: 'Desktop', browser: 'Safari', os: 'macOS' });
    expect(visitorFrom(WIN_CHROME)).toEqual({ device: 'Desktop', browser: 'Chrome', os: 'Windows' });
    expect(visitorFrom(ANDROID_TABLET)).toEqual({ device: 'Tablet', browser: 'Chrome', os: 'Android' });
  });

  it('tells an iPad from a Mac by touch', () => {
    expect(visitorFrom(MAC_SAFARI, 5)).toEqual({ device: 'Tablet', browser: 'Safari', os: 'iPadOS' });
  });

  it('names in-app browsers', () => {
    expect(visitorFrom(LINKEDIN_IOS).browser).toBe('LinkedIn app');
  });

  it('skips bots', () => {
    expect(isBot('LinkedInBot/1.0 (compatible; Mozilla/5.0)')).toBe(true);
    expect(isBot(WIN_CHROME)).toBe(false);
  });
});

describe('sourceFrom', () => {
  it('names the referring site', () => {
    expect(sourceFrom('', 'www.linkedin.com', 'Safari')).toBe('LinkedIn');
    expect(sourceFrom('', 'www.google.co.uk', 'Chrome')).toBe('Google');
    expect(sourceFrom('', 't.co', 'Chrome')).toBe('X');
    expect(sourceFrom('', 'example.dev', 'Chrome')).toBe('example.dev');
  });

  it('prefers a ?ref= tag, then the in-app browser', () => {
    expect(sourceFrom('resume', 'www.google.com', 'Chrome')).toBe('resume');
    expect(sourceFrom('', '', 'LinkedIn app')).toBe('LinkedIn');
    expect(sourceFrom('', '', 'Safari')).toBe('');
  });
});
