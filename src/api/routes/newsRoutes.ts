import { Router, type Request, type Response } from 'express';

const DEFAULT_CYBER_AFFAIRS = [
  {
    id: 'news-cisa-01',
    title: 'CISA Adds Known Exploited Vulnerability to Catalog: CVE-2024-38077 Windows RDLCS RCE',
    source: 'CISA Alert',
    category: 'Vulnerability Advisory',
    severity: 'CRITICAL',
    publishedAt: new Date(Date.now() - 3600000 * 2).toISOString(),
    url: 'https://www.cisa.gov/known-exploited-vulnerabilities-catalog',
    summary: 'Adversaries observed actively exploiting critical remote code execution flaw in Windows Remote Desktop Licensing Service. Immediate patching and network isolation mandated for federal agencies.',
    cves: ['CVE-2024-38077'],
    tags: ['RCE', 'Windows', 'Active Exploitation', 'CISA KEV'],
  },
  {
    id: 'news-apt-02',
    title: 'APT29 Cozy Bear Spearphishing Campaign Leveraging Obfuscated PowerShell Cradles',
    source: 'Threatpost Cyber Intel',
    category: 'APT Campaign',
    severity: 'HIGH',
    publishedAt: new Date(Date.now() - 3600000 * 6).toISOString(),
    url: 'https://threatpost.com/apt29-phishing-campaign-analysis',
    summary: 'Campaign targets diplomatic entities using multi-stage reflective DLL loaders and C2 traffic disguised as legitimate cloud service API synchronization.',
    actors: ['APT29', 'Cozy Bear'],
    tags: ['APT29', 'Spearphishing', 'Cobalt Strike', 'Reflective Injection'],
  },
  {
    id: 'news-ransom-03',
    title: 'LockBit 3.0 Ransomware Variants Utilizing VSSAdmin and BCDEdit Evasion Scripts',
    source: 'BleepingComputer Alert',
    category: 'Ransomware Brief',
    severity: 'HIGH',
    publishedAt: new Date(Date.now() - 3600000 * 14).toISOString(),
    url: 'https://bleepingcomputer.com/news/security/lockbit-3-variants-evasion',
    summary: 'LockBit affiliates deploy automated batch scripts that systematically delete Volume Shadow Copies and disable Windows recovery before initiating high-entropy AES encryption.',
    tags: ['LockBit', 'Ransomware', 'VSSAdmin', 'Shadow Copies'],
  },
  {
    id: 'news-nist-04',
    title: 'NIST NVD Update: CVSS 9.8 Flaw Identified in OpenSSH Server RegreSSHion (CVE-2024-6387)',
    source: 'NIST National Vulnerability Database',
    category: 'Vulnerability Advisory',
    severity: 'CRITICAL',
    publishedAt: new Date(Date.now() - 3600000 * 22).toISOString(),
    url: 'https://nvd.nist.gov/vuln/detail/CVE-2024-6387',
    summary: 'Signal handler race condition in OpenSSH sshd allows unauthenticated remote code execution as root on glibc-based Linux systems.',
    cves: ['CVE-2024-6387'],
    tags: ['OpenSSH', 'RCE', 'RegreSSHion', 'Linux Root'],
  },
  {
    id: 'news-cloud-05',
    title: 'Threat Actor Abuse of Discord CDN and Cloudflare Workers for C2 Relays and Data Exfiltration',
    source: 'Mandiant Threat Intelligence',
    category: 'Threat Landscape',
    severity: 'MEDIUM',
    publishedAt: new Date(Date.now() - 3600000 * 30).toISOString(),
    url: 'https://mandiant.com/resources/blog/cloud-relay-abuse-c2',
    summary: 'Stealer malware developers increasingly utilize consumer cloud APIs to bypass perimeter inspection and exfiltrate browser credentials and crypto wallet tokens.',
    tags: ['Cloud Relay', 'C2', 'Data Exfiltration', 'Infostealer'],
  },
];

const handleDailyNews = (_req: Request, res: Response) => {
  res.json({
    success: true,
    total: DEFAULT_CYBER_AFFAIRS.length,
    timestamp: new Date().toISOString(),
    feed: 'NEXSUS Daily Cyber Threat Current Affairs',
    articles: DEFAULT_CYBER_AFFAIRS,
    news: DEFAULT_CYBER_AFFAIRS,
  });
};

const handleFetchFeed = async (req: Request, res: Response) => {
  const feedUrl = (req.query?.url as string) || (req.body?.url as string) || 'https://www.cisa.gov/rss/all.xml';
  try {
    let items = DEFAULT_CYBER_AFFAIRS;
    if (feedUrl && !feedUrl.includes('localhost') && feedUrl.startsWith('http')) {
      try {
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 4000);
        const resp = await fetch(feedUrl, { signal: controller.signal });
        clearTimeout(timeout);
        if (resp.ok) {
          const text = await resp.text();
          const titles = Array.from(text.matchAll(/<title>(?:<!\[CDATA\[)?(.*?)(?:\]\]>)?<\/title>/gi)).map((m) => m[1]);
          const links = Array.from(text.matchAll(/<link>(?:<!\[CDATA\[)?(.*?)(?:\]\]>)?<\/link>/gi)).map((m) => m[1]);
          const descriptions = Array.from(text.matchAll(/<description>(?:<!\[CDATA\[)?(.*?)(?:\]\]>)?<\/description>/gi)).map((m) => m[1]);
          if (titles.length > 1) {
            items = titles.slice(1, 10).map((title, i) => ({
              id: `feed-item-${i}`,
              title: title.replace(/<[^>]+>/g, ''),
              source: feedUrl,
              category: 'RSS Feed',
              severity: /critical|zero-day|rce/i.test(title) ? 'CRITICAL' : /exploit|ransomware|cve/i.test(title) ? 'HIGH' : 'MEDIUM',
              publishedAt: new Date().toISOString(),
              url: links[i + 1] || feedUrl,
              summary: (descriptions[i + 1] || title).replace(/<[^>]+>/g, '').slice(0, 300),
              tags: ['Cyber Threat', 'RSS Ingested'],
            }));
          }
        }
      } catch (e) {
        // Fallback gracefully to default cyber affairs
      }
    }

    res.json({
      success: true,
      feedUrl,
      fetchedAt: new Date().toISOString(),
      count: items.length,
      items,
      news: items,
    });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err?.message || 'Failed to fetch feed' });
  }
};

export function createNewsRouter() {
  const router = Router();
  router.get('/api/news/daily-current-affairs', handleDailyNews);
  router.post('/api/news/daily-current-affairs', handleDailyNews);
  router.get('/api/news/fetch-feed', handleFetchFeed);
  router.post('/api/news/fetch-feed', handleFetchFeed);
  return router;
}
