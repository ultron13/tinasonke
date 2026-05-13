import { Role } from '../common/Role';

export type WhatsAppBotState =
  | 'START'
  | 'IDENTIFY_CONTACT'
  | 'SELECT_ROLE'
  | 'INTENT_MENU'
  | 'FLOW_STATE'
  | 'CONFIRMATION'
  | 'HANDOFF_OR_DONE';

export interface WhatsAppSession {
  phoneNumber: string;
  currentState: WhatsAppBotState;
  roleContext?: Role;
  selectedOrganizationId?: string;
  temporaryPayload: Record<string, unknown>;
  lastInboundMessageId?: string;
  handoff: boolean;
  expiryTimestamp: number;
}
