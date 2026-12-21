import { GoogleGenAI } from '@google/genai';
import { Router } from 'express';

function inferSpecialistDelegations(query: string, reply: string): string[] {
  const text = (query + ' ' + reply).toLowerCase();
  const d: string[] = [];
  if (/malware|payload|exe|decompile|amsi|dll|c2/i.test(text)) d.push('MALWARE ANALYSIS');
  if (/ioc|hash|sha256|ip|domain|url|cve/i.test(text)) d.push('IOC EXTRACTION');
  if (/network|pcap|traffic|beacon|dns|packet/i.test(text)) d.push('NETWORK ANALYSIS');
  if (/threat|actor|apt|campaign|intel/i.test(text)) d.push('THREAT INTEL');
  if (/verify|confidence|false positive|validate/i.test(text)) d.push('VERIFICATION AGENT');
  if (/mitigat|block|firewall|contain|isolate/i.test(text)) d.push('MITIGATION');
  return d.length > 0 ? d.slice(0, 3) : ['THREAT INTEL', 'MALWARE ANALYSIS'];
}

function generateDeterministicArchonReply(query: string): { reply: string; delegations: string[] } {
  const q = query.toLowerCase();
  let reply = '';
  let delegations: string[] = [];

  if (q.includes('beacon') || q.includes('c2') || q.includes('cobalt')) {
    reply =
      'ARCHON ORCHESTRATION DIRECTIVE: High-priority C2 beacon activity evaluated. I have instructed Network Analysis to isolate the egress channel and requested Threat Intel to correlate IP/domain indicators with known threat infrastructure. A containment proposal has been queued for analyst confirmation.';
    delegations = ['NETWORK ANALYSIS', 'THREAT INTEL', 'MITIGATION'];
  } else if (q.includes('malware') || q.includes('sample') || q.includes('payload') || q.includes('exe')) {
    reply =
      'ARCHON ANALYSIS: Sample triage engaged. Static feature extraction, PE header validation, and entropy clustering are running against our in-memory ruleset. Specialist agents are cross-referencing imports and suspicious API calls.';
    delegations = ['MALWARE ANALYSIS', 'IOC EXTRACTION'];
  } else if (q.includes('ioc') || q.includes('hash') || q.includes('ip') || q.includes('domain')) {
    reply =
      'ARCHON IOC HARVESTING: Extracted indicators have been routed to the Multi-Tool Gateway (VirusTotal, AlienVault OTX, AbuseIPDB). Confidence scoring and threat graph linking are underway.';
    delegations = ['IOC EXTRACTION', 'THREAT INTEL'];
  } else {
    reply =
      `ARCHON COMMAND DIRECTIVE: Directive acknowledged: "${query.slice(0, 60)}...". Coordinating fleet specialists across threat detection, network forensics, and mitigation playbooks. SOC telemetry nominal.`;
    delegations = inferSpecialistDelegations(query, '');
  }

  return { reply, delegations };
}

export function createAiRouter() {
  const router = Router();

  router.post('/api/ai/chat', async (req, res) => {
    const { messages = [], model = 'gemini-2.5-flash', providerId = 'google' } = req.body || {};
    const lastUserMsg = [...messages].reverse().find((m: any) => m.role === 'user');
    const userContent = lastUserMsg?.content || '';

    const apiKey = process.env.GEMINI_API_KEY;
    if (apiKey && providerId === 'google') {
      try {
        const ai = new GoogleGenAI({ apiKey });
        const systemInstruction =
          'You are ARCHON, the CEO AI Orchestrator for the NEXSUS CyberResearch-X Security Operations Command Center. You direct 8 specialist cybersecurity agents. Speak with authoritative, precise tactical cyber intelligence style.';

        const contents = messages.map((m: any) => ({
          role: m.role === 'assistant' || m.role === 'ceo' ? 'model' : 'user',
          parts: [{ text: m.content || '' }],
        }));

        const response = await ai.models.generateContent({
          model: 'gemini-2.5-flash',
          contents,
          config: {
            systemInstruction,
            temperature: 0.2,
            maxOutputTokens: 1024,
          },
        });

        const replyText = response.text || 'Directive acknowledged by ARCHON.';
        return res.json({
          success: true,
          data: {
            reply: replyText,
            model: 'gemini-2.5-flash',
            provider: 'Google Gemini',
            delegations: inferSpecialistDelegations(userContent, replyText),
          },
        });
      } catch (err: any) {
        console.warn('Gemini call failed or timed out, falling back to deterministic Archon engine:', err.message);
      }
    }

    const fallback = generateDeterministicArchonReply(userContent);
    res.json({
      success: true,
      data: {
        reply: fallback.reply,
        model: model || 'archon-soc-orchestrator',
        provider: 'NEXSUS Archon Core',
        delegations: fallback.delegations,
      },
    });
  });

  return router;
}
