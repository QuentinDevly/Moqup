/**
 * Email Translations Helper
 *
 * Server-side utility for generating translated email content
 */

import { Locale, defaultLocale } from './config';
import { getMessages } from './request';
import { interpolate } from './utils';

type EmailParams = Record<string, string | number>;

interface EmailContent {
  subject: string;
  greeting: string;
  body: string;
  cta?: string;
  footer: string;
  signature: string;
}

/**
 * Get translated email content
 */
export async function getEmailContent(
  locale: Locale,
  emailKey: string,
  params: EmailParams = {}
): Promise<EmailContent> {
  const messages = await getMessages(locale);
  const emails = messages.emails || {};

  // Get common email strings
  const greeting = interpolate(emails.greeting || 'Hello {name},', params);
  const signature = emails.signature || 'The Moqup Team';
  const footer = emails.footer || '';

  // Get specific email content
  const emailContent = emails[emailKey] || {};

  return {
    subject: interpolate(emailContent.subject || '', params),
    greeting,
    body: interpolate(emailContent.body || '', params),
    cta: emailContent.cta ? interpolate(emailContent.cta, params) : undefined,
    footer,
    signature,
  };
}

/**
 * Email template types for type safety
 */
export type EmailTemplateKey =
  | 'welcome'
  | 'projectInvite'
  | 'newAnnotation'
  | 'annotationReply'
  | 'passwordReset'
  | 'weeklyDigest';

/**
 * Get welcome email content
 */
export async function getWelcomeEmail(locale: Locale, params: { name: string }) {
  return getEmailContent(locale, 'welcome', params);
}

/**
 * Get project invite email content
 */
export async function getProjectInviteEmail(
  locale: Locale,
  params: { name: string; inviterName: string; projectName: string }
) {
  return getEmailContent(locale, 'projectInvite', params);
}

/**
 * Get new annotation email content
 */
export async function getNewAnnotationEmail(
  locale: Locale,
  params: { name: string; authorName: string; mockupName: string }
) {
  return getEmailContent(locale, 'newAnnotation', params);
}

/**
 * Get annotation reply email content
 */
export async function getAnnotationReplyEmail(
  locale: Locale,
  params: { name: string; authorName: string; mockupName: string }
) {
  return getEmailContent(locale, 'annotationReply', params);
}

/**
 * Get password reset email content
 */
export async function getPasswordResetEmail(locale: Locale, params: { name: string }) {
  return getEmailContent(locale, 'passwordReset', params);
}

/**
 * Get weekly digest email content
 */
export async function getWeeklyDigestEmail(
  locale: Locale,
  params: { name: string; projectsCreated: number; annotationsAdded: number; annotationsResolved: number }
) {
  const messages = await getMessages(locale);
  const emails = messages.emails || {};
  const digest = emails.weeklyDigest || {};

  const baseContent = await getEmailContent(locale, 'weeklyDigest', params);

  // Add digest-specific content
  const projectsText = interpolate(digest.projectsCreated || '{count} projects created', { count: params.projectsCreated });
  const annotationsAddedText = interpolate(digest.annotationsAdded || '{count} annotations added', { count: params.annotationsAdded });
  const annotationsResolvedText = interpolate(digest.annotationsResolved || '{count} annotations resolved', { count: params.annotationsResolved });

  return {
    ...baseContent,
    stats: {
      projectsCreated: projectsText,
      annotationsAdded: annotationsAddedText,
      annotationsResolved: annotationsResolvedText,
    },
  };
}

/**
 * Get user's preferred locale from their settings
 * Falls back to default locale
 */
export function getUserLocale(userLocale?: string | null): Locale {
  if (userLocale && ['fr', 'en', 'es', 'de'].includes(userLocale)) {
    return userLocale as Locale;
  }
  return defaultLocale;
}
