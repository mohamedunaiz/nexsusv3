import { api } from './api';
import type { ThreatIntelResult, ThreatActor, Campaign, IOCRelationship } from '../types';

/** Mirrors app.schemas.threat_intel.EnrichResponse on the backend exactly. */
export interface EnrichResponse {
  ioc_id: string;
  enriched: boolean;
  aggregated_verdict: string;
  confidence: number;
  sources: string[];
  raw_results: Record<string, unknown>[];
  enrichment_data: Record<string, unknown>;
}

// Backend response types (snake_case from backend)
interface BackendThreatActor {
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
}

interface BackendCampaign {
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
}

interface BackendIOCRelationship {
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
}

interface BackendThreatIntelResult {
  id: string;
  ioc_id: string;
  case_id: string;
  aggregated_verdict: string;
  confidence: number;
  supporting_sources: number;
  raw_results: Record<string, unknown>[];
  enrichment_data: Record<string, unknown>;
  cached: boolean;
  created_at: string;
}

export const threatIntelService = {
  // Enrich an IOC by ID
  enrichByIoc: (caseId: string, iocId: string, signal?: AbortSignal) =>
    api.post<EnrichResponse>(`/threat-intel/enrich`, { ioc_id: iocId, case_id: caseId }, signal),
  
  // Enrich a raw indicator
  enrichByIndicator: (caseId: string, indicator: string, indicatorType: string, signal?: AbortSignal) =>
    api.post<EnrichResponse>(`/threat-intel/enrich`, { indicator, indicator_type: indicatorType, case_id: caseId }, signal),

  // Get IOC details
  getIoc: (iocId: string, signal?: AbortSignal) =>
    api.get<Record<string, unknown>>(`/threat-intel/ioc/${iocId}`, signal),
  
  // Get IOC history
  getIocHistory: (iocId: string, signal?: AbortSignal) =>
    api.get<Record<string, unknown>[]>(`/threat-intel/ioc/${iocId}/history`, signal),

  // Search threat intelligence
  search: (body: { query: string; entity_types?: string[]; case_id?: string }, signal?: AbortSignal) =>
    api.post<{ results: Record<string, unknown>[] }>(`/threat-intel/search`, body, signal),

  // Threat Actors
  listActors: async (signal?: AbortSignal) => {
    const response = await api.get<{ actors: BackendThreatActor[] }>(`/threat-intel/actors`, signal);
    return response;
  },
  
  getActor: async (actorId: string, signal?: AbortSignal) => {
    const response = await api.get<BackendThreatActor>(`/threat-intel/actors/${actorId}`, signal);
    return response;
  },
  
  createActor: (body: { name: string; aliases?: string[]; description?: string; attribution_level?: string; techniques?: string[]; infrastructure?: string[]; campaigns?: string[]; confidence?: number }, signal?: AbortSignal) =>
    api.post<BackendThreatActor>(`/threat-intel/actors`, body, signal),
  
  // Campaigns
  listCampaigns: async (signal?: AbortSignal) => {
    const response = await api.get<{ campaigns: BackendCampaign[] }>(`/threat-intel/campaigns`, signal);
    return response;
  },
  
  getCampaign: async (campaignId: string, signal?: AbortSignal) => {
    const response = await api.get<BackendCampaign>(`/threat-intel/campaigns/${campaignId}`, signal);
    return response;
  },
  
  createCampaign: (body: { name: string; description?: string; threat_actors?: string[]; malware?: string[]; infrastructure?: string[]; iocs?: string[]; techniques?: string[]; confidence?: number }, signal?: AbortSignal) =>
    api.post<BackendCampaign>(`/threat-intel/campaigns`, body, signal),

  // IOC Relationships
  listRelationships: async (caseId: string, signal?: AbortSignal) => {
    const response = await api.get<{ relationships: BackendIOCRelationship[] }>(`/threat-intel/cases/${caseId}/relationships`, signal);
    return response;
  },
  
  createRelationship: (caseId: string, body: { source_entity: string; target_entity: string; relationship_type: string; confidence?: number; source?: string; metadata?: Record<string, unknown> }, signal?: AbortSignal) =>
    api.post<BackendIOCRelationship>(`/threat-intel/cases/${caseId}/relationships`, body, signal),
  
  // Link IOC to Actor
  linkActor: (iocId: string, body: { actor_name: string; confidence?: number; attribution_level?: string }, signal?: AbortSignal) =>
    api.post<{ relationship: BackendIOCRelationship }>(`/threat-intel/ioc/${iocId}/link-actor`, body, signal),
  
  // Link IOC to Campaign
  linkCampaign: (iocId: string, body: { campaign_name: string; confidence?: number }, signal?: AbortSignal) =>
    api.post<{ relationship: BackendIOCRelationship }>(`/threat-intel/ioc/${iocId}/link-campaign`, body, signal),
  
  // Link IOC to MITRE
  linkMitre: (iocId: string, body: { technique_id: string }, signal?: AbortSignal) =>
    api.post<{ relationship: BackendIOCRelationship }>(`/threat-intel/ioc/${iocId}/link-mitre`, body, signal),

  // Enrichment results
  listEnrichments: async (caseId: string, signal?: AbortSignal) => {
    const response = await api.get<{ enrichments: BackendThreatIntelResult[] }>(`/threat-intel/cases/${caseId}/enrichments`, signal);
    return response;
  },
  
  getEnrichment: async (enrichmentId: string, signal?: AbortSignal) => {
    const response = await api.get<BackendThreatIntelResult>(`/threat-intel/enrichments/${enrichmentId}`, signal);
    return response;
  },
};