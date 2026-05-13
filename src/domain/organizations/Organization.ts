export type OrganizationType =
  | 'FARM'
  | 'COOPERATIVE'
  | 'RESTAURANT'
  | 'LOGISTICS_PARTNER'
  | 'GOVERNMENT_DEPARTMENT'
  | 'PLATFORM';

export type ComplianceStatus = 'PENDING' | 'APPROVED' | 'REJECTED' | 'SUSPENDED';

export interface Organization {
  id: string;
  name: string;
  type: OrganizationType;
  complianceStatus: ComplianceStatus;
  bbbeeLevel?: string;
  popiaConsentAt?: Date;
  reliabilityScore?: number;
}
