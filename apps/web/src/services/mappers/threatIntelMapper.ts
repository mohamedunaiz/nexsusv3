import type { ThreatActor, Campaign, IOCRelationship, ThreatIntelResult } from '../../types';

/** Backend ThreatActor -> existing UI ThreatActor. */
export function mapThreatActorToThreatActor(a: {
  id: string;
  name: string;
  aliases?: string[];
  description?: string;
  attribution_level?: string;
  techniques?: string[];
  infrastructure?: string[];
  campaigns?: string[];
  sources?: string[];
  confidence?: number;
  first_seen?: string;
  last_seen?: string;
}): ThreatActor {
  return {
    id: a.id,
    name: a.name,
    aliases: a.aliases || [],
    description: a.description,
    attributionLevel: (a.attribution_level as 'possible' | 'likely' | 'confirmed') || 'possible',
    techniques: a.techniques || [],
    infrastructure: a.infrastructure || [],
    campaigns: a.campaigns || [],
    sources: a.sources || [],
    confidence: a.confidence || 0,
    firstSeen: a.first_seen,
    lastSeen: a.last_seen,
  };
}

/** Backend Campaign -> existing UI Campaign. */
export function mapCampaignToCampaign(c: {
  id: string;
  name: string;
  description?: string;
  threat_actors?: string[];
  malware?: string[];
  infrastructure?: string[];
  iocs?: string[];
  techniques?: string[];
  first_seen?: string;
  last_seen?: string;
  sources?: string[];
  confidence?: number;
  supporting_cases_count?: number;
}): Campaign {
  return {
    id: c.id,
    name: c.name,
    description: c.description,
    threatActors: c.threat_actors || [],
    malware: c.malware || [],
    infrastructure: c.infrastructure || [],
    iocs: c.iocs || [],
    techniques: c.techniques || [],
    firstSeen: c.first_seen,
    lastSeen: c.last_seen,
    sources: c.sources || [],
    confidence: c.confidence || 0,
    supportingCasesCount: c.supporting_cases_count || 0,
  };
}

/** Backend IOCRelationship -> existing UI IOCRelationship. */
export function mapIOCRelationshipToIOCRelationship(r: {
  id: string;
  case_id: string;
  source_entity: string;
  target_entity: string;
  relationship_type: string;
  confidence?: number;
  source?: string;
  first_seen?: string;
  last_seen?: string;
  metadata_?: Record<string, unknown>;
}): IOCRelationship {
  return {
    id: r.id,
    caseId: r.case_id,
    sourceEntity: r.source_entity,
    targetEntity: r.target_entity,
    relationshipType: r.relationship_type,
    confidence: r.confidence || 0,
    source: r.source,
    firstSeen: r.first_seen,
    lastSeen: r.last_seen,
    metadata: r.metadata_ || {},
  };
}