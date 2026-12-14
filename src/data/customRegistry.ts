import { Character, Enterprise, EnterpriseBlueprint, GovPost, TechNode } from '../types/game';
import { ENTERPRISE_BLUEPRINTS } from './initialData';

export interface CustomDataOverrides {
  savedAt?: string;
  characters?: Character[];
  techNodes?: TechNode[];
  govPosts?: GovPost[];
  enterprises?: Enterprise[];
  blueprints?: EnterpriseBlueprint[];
}

let activeOverrides: CustomDataOverrides | null = null;

export function setCustomDataOverrides(overrides: CustomDataOverrides | null): void {
  activeOverrides = overrides;
}

export function getCustomDataOverrides(): CustomDataOverrides | null {
  return activeOverrides;
}

export function getActiveBlueprints(): EnterpriseBlueprint[] {
  if (activeOverrides?.blueprints && activeOverrides.blueprints.length > 0) {
    return activeOverrides.blueprints;
  }
  return ENTERPRISE_BLUEPRINTS;
}
