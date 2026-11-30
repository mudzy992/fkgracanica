export type ContactMessage = {
  id: string;
  name: string;
  email: string;
  subject?: string | null;
  message: string;
  isRead: boolean;
  createdAt: string;
};

export type Subscriber = {
  id: string;
  email: string;
  isActive: boolean;
  createdAt: string;
};

export type CampaignStatus = 'DRAFT' | 'SENDING' | 'SENT' | 'FAILED';

export type NewsletterCampaign = {
  id: string;
  subject: string;
  htmlBody: string;
  textBody: string;
  ctaLabel?: string | null;
  ctaUrl?: string | null;
  status: CampaignStatus;
  sentAt?: string | null;
  sentCount: number;
  failCount: number;
  targetCount: number;
  createdAt: string;
};

export type CommunicationsTab = 'contact' | 'newsletter' | 'email-log';

export function visibleCommunicationsTabs(
  permissions: readonly string[] | undefined,
): CommunicationsTab[] {
  if (!permissions) return [];
  const tabs: CommunicationsTab[] = [];
  if (permissions.includes('contact.read')) tabs.push('contact');
  if (permissions.includes('newsletter.read')) tabs.push('newsletter');
  if (permissions.includes('settings.read')) tabs.push('email-log');
  return tabs;
}

/**
 * Resolves whether the "Pošalji" campaign button should be interactive (F-RBAC-003):
 * - Requires newsletter.manage (canManage).
 * - If the caller ALSO holds settings.read, honor the known newsletter.blastEnabled flag.
 * - If the caller does NOT hold settings.read (e.g. Moderator), do NOT block sending client-side
 *   and do NOT call /settings/private (which would 403); backend enforces blastEnabled authoritatively.
 */
export function canSendNewsletterCampaign(input: {
  canManage: boolean;
  canReadSettings: boolean;
  blastEnabledSetting: string | undefined;
  settingsLoading: boolean;
  isPending: boolean;
}): boolean {
  if (!input.canManage || input.isPending) return false;
  if (!input.canReadSettings) return true;
  if (input.settingsLoading) return false;
  return input.blastEnabledSetting === 'true';
}

export function campaignLabel(status: CampaignStatus) {
  return (
    {
      DRAFT: 'Nacrt',
      SENDING: 'Šalje se',
      SENT: 'Poslano',
      FAILED: 'Neuspjelo',
    } as const
  )[status];
}

export function campaignProgress(campaign: NewsletterCampaign) {
  return campaign.status === 'DRAFT'
    ? '—'
    : `poslano ${campaign.sentCount}/${campaign.targetCount} · čeka ${Math.max(0, campaign.targetCount - campaign.sentCount - campaign.failCount)} · neuspjelo ${campaign.failCount}`;
}

export function campaignPercent(campaign: NewsletterCampaign) {
  return campaign.targetCount > 0
    ? Math.min(100, Math.round(((campaign.sentCount + campaign.failCount) / campaign.targetCount) * 100))
    : 0;
}

export function validCampaign(
  subject: string,
  textBody: string,
  ctaEnabled: boolean,
  ctaLabel: string,
  ctaUrl: string,
) {
  if (!subject.trim() || !textBody.trim()) return false;
  if (!ctaEnabled) return true;
  try {
    const url = new URL(ctaUrl);
    return ['http:', 'https:'].includes(url.protocol) && !!ctaLabel.trim();
  } catch {
    return false;
  }
}
