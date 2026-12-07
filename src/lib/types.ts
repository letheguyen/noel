export enum CardType {
  RED = 'RED',
  BLUE = 'BLUE',
  WHITE = 'WHITE',
}

export enum MemberStatus {
  PENDING = 'PENDING',
  CHOSEN = 'CHOSEN',
  TODO = 'TODO',
  DONE = 'DONE',
}

export enum ChosenTaskType {
  TAKE_CHALLENGE = 1,
  CLAIM_REWARD = 2,
}

export interface Member {
  id: string;
  UUID: string;
  Name: string;
  ChosenTaskType?: ChosenTaskType;
  CardType?: CardType;
  Status: MemberStatus;
  NumberItem?: string;
  IsAdmin: boolean;
  TaskId?: string;
  ResultId?: string;
  CardStatus?: boolean;
}

export interface Task {
  id: string;
  descriptions: string;
  TaskType: CardType;
  Status: string;
}

export interface Result {
  id: string;
  ResultNumber: string;
  Status: string;
  OwnerId?: string;
  Opened?: boolean;
}


// ------------------------------------------------------------ 2026 game

export type GamePhase = 'SETUP' | 'POWER' | 'SURPRISE' | 'ENDED';

export type ActionType =
  | 'REVEAL_SELF'
  | 'FORCE_OPEN'
  | 'SWAP'
  | 'SPY_OPEN'
  | 'SPY_SWAP'
  | 'BLOCK';

export type ActionSource = 'CARD' | 'SURPRISE';

export type ActionStatus =
  | 'PENDING'
  | 'EXECUTING'
  | 'EXECUTED'
  | 'BLOCKED'
  | 'CANCELLED'
  | 'FAILED';

export type SelectOption = 'CLAIM_NOW' | 'RANDOM_CARD';

export interface SlotInfo {
  limit: number;
  used: number;
  remaining: number;
}

export interface Slots {
  claimNow: SlotInfo;
  cards: Record<CardType, SlotInfo & { weight: number }>;
  cardsRemaining: number;
}

export interface GameAction {
  id: string;
  actorId: string;
  actorName: string;
  source: ActionSource;
  cardType?: CardType;
  type: ActionType;
  targetId?: string;
  targetName?: string;
  targetActionId?: string;
  status: ActionStatus;
  executesAt?: number;
  resolvedAt?: number;
  createdAt?: number;
  blockedByName?: string;
  note?: string;
}

export interface SurpriseChallenge {
  id: string;
  order: number;
  description: string;
  privilegeType: ActionType;
  privilegeLabel: string;
  status: 'OPEN' | 'ASSIGNED' | 'DONE';
  assigneeId?: string;
  assigneeName?: string;
}

export interface Timeline {
  now: number;
  phase: GamePhase;
  programStartedAt?: number;
  programEndsAt?: number;
  powerStartedAt?: number;
  powerEndsAt?: number;
  powerPhaseMinutes: number;
  actionGraceSeconds: number;
}

export interface PublicState extends Timeline {
  systemStatus: 'on' | 'off';
  slots: Slots;
  stats: {
    members: number;
    withGift: number;
    doingChallenge: number;
    cardsGranted: number;
  };
  feed: GameAction[];
  surprises: SurpriseChallenge[];
  players: string[];
}

export interface AdminOverview extends PublicState {
  actions: GameAction[];
  notReady: { id: string; Name: string; Status: MemberStatus }[];
}

export interface Ability {
  source: ActionSource;
  type: ActionType;
  surpriseId?: string;
  label?: string;
  used: boolean;
  usable: boolean;
  reason?: string;
  fixedTargetId?: string;
}

export interface TargetMember {
  id: string;
  Name: string;
  hasGift: boolean;
  giftOpened: boolean;
}

export interface MyState extends Timeline {
  member: {
    id: string;
    Name: string;
    Status: MemberStatus;
    CardType?: CardType;
    ChosenTaskType?: ChosenTaskType;
    cardGranted: boolean;
  };
  gift: { id: string; ResultNumber: string; Opened: boolean } | null;
  abilities: Ability[];
  targets: TargetMember[];
  incoming: GameAction[];
  myActions: GameAction[];
  blockable: GameAction[];
}
