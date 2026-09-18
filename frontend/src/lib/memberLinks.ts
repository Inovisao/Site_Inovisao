import type { MemberLink, MemberLinkKind } from '../types/content';

function hostnameMatches(hostname: string, domain: string): boolean {
  return hostname === domain || hostname.endsWith(`.${domain}`);
}

export function getLinkType(link: Pick<MemberLink, 'href' | 'kind'>): MemberLinkKind {
  if (!link.href) return link.kind;

  try {
    const url = new URL(link.href.startsWith('http') ? link.href : `https://${link.href}`);
    const hostname = url.hostname.replace(/^www\./i, '').toLowerCase();

    if (hostnameMatches(hostname, 'orcid.org')) return 'orcid';
    if (hostnameMatches(hostname, 'github.com')) return 'github';
    if (hostnameMatches(hostname, 'linkedin.com')) return 'linkedin';
    if (hostnameMatches(hostname, 'instagram.com')) return 'instagram';
    if (hostnameMatches(hostname, 'lattes.cnpq.br')) return 'lattes';
    if (hostnameMatches(hostname, 'youtube.com') || hostnameMatches(hostname, 'youtu.be')) return 'youtube';
  } catch {
    return 'other';
  }

  return 'other';
}
