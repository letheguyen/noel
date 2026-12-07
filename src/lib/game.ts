import { useEffect, useRef, useState } from 'react';
import {
  ActionStatus,
  ActionType,
  CardType,
  ChosenTaskType,
  GameAction,
  GamePhase,
  Member,
} from './types';

export const CARD_INFO: Record<
  CardType,
  { emoji: string; name: string; title: string; powers: string[] }
> = {
  [CardType.RED]: {
    emoji: '🔴',
    name: 'RED',
    title: 'THE REVEALER — Kẻ tiên phong',
    powers: [
      'Được mở xem quà của mình.',
      'Được yêu cầu tối đa 1 người chỉ định mở quà.',
      'Được chủ động đề nghị đổi quà với bất kỳ ai.',
    ],
  },
  [CardType.BLUE]: {
    emoji: '🔵',
    name: 'BLUE',
    title: 'THE SPY — Gián điệp',
    powers: [
      'Được chỉ định 1 người mở quà.',
      'Sau khi xem quà, được đề nghị đổi quà với chính người đó.',
    ],
  },
  [CardType.WHITE]: {
    emoji: '⚪',
    name: 'WHITE',
    title: 'THE GUARDIAN — Người bảo vệ',
    powers: [
      'Từ chối 1 cuộc tấn công nhắm vào bạn hoặc bất kỳ ai bạn muốn, không cần giải thích.',
    ],
  },
};

export const ACTION_LABEL: Record<ActionType, string> = {
  REVEAL_SELF: 'Mở quà của mình',
  FORCE_OPEN: 'Yêu cầu 1 người mở quà',
  SWAP: 'Đổi quà với 1 người',
  SPY_OPEN: 'Chỉ định 1 người mở quà',
  SPY_SWAP: 'Đổi quà với người đã mở',
  BLOCK: 'Từ chối 1 cuộc tấn công',
};

/** Past-tense wording for feeds: "A <verb> B". */
export const ACTION_VERB: Record<ActionType, string> = {
  REVEAL_SELF: 'mở quà của mình',
  FORCE_OPEN: 'yêu cầu mở quà',
  SWAP: 'đổi quà với',
  SPY_OPEN: 'chỉ định mở quà',
  SPY_SWAP: 'đổi quà với',
  BLOCK: 'chặn tấn công vào',
};

export const STATUS_LABEL: Record<ActionStatus, string> = {
  PENDING: 'Đang chờ',
  EXECUTING: 'Đang thực hiện',
  EXECUTED: 'Thành công',
  BLOCKED: 'Bị chặn',
  CANCELLED: 'Đã huỷ',
  FAILED: 'Thất bại',
};

export const PHASE_LABEL: Record<GamePhase, string> = {
  SETUP: 'Chọn chương trình & thử thách',
  POWER: '8 phút quyền năng',
  SURPRISE: 'NOEL SURPRISE EVENT',
  ENDED: 'Chương trình đã kết thúc',
};

export function describeAction(a: GameAction): string {
  if (a.type === 'REVEAL_SELF') return `${a.actorName} ${ACTION_VERB[a.type]}`;
  return `${a.actorName} ${ACTION_VERB[a.type]} ${a.targetName ?? ''}`.trim();
}

export function formatDuration(ms: number): string {
  const total = Math.max(0, Math.ceil(ms / 1000));
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

/** Keeps the difference between server and browser clocks. */
export function useServerOffset(serverNow?: number) {
  const offset = useRef(0);
  useEffect(() => {
    if (serverNow) offset.current = serverNow - Date.now();
  }, [serverNow]);
  return offset;
}

/** Milliseconds left until `endsAt` (server time), updated 4× per second. */
export function useRemaining(endsAt: number | undefined, serverNow?: number) {
  const offset = useServerOffset(serverNow);
  const [remaining, setRemaining] = useState(0);
  useEffect(() => {
    if (!endsAt) {
      setRemaining(0);
      return;
    }
    const tick = () => setRemaining(endsAt - (Date.now() + offset.current));
    tick();
    const id = setInterval(tick, 250);
    return () => clearInterval(id);
  }, [endsAt, offset]);
  return remaining;
}

/** Calls `fn` now and every `ms` while the page is open. */
export function usePolling(fn: () => void | Promise<void>, ms: number, enabled = true) {
  const saved = useRef(fn);
  saved.current = fn;
  useEffect(() => {
    if (!enabled) return;
    saved.current();
    const id = setInterval(() => saved.current(), ms);
    return () => clearInterval(id);
  }, [ms, enabled]);
}

export function apiError(err: any, fallback: string): string {
  const msg = err?.response?.data?.message;
  if (Array.isArray(msg)) return msg.join(', ');
  return msg || fallback;
}

/**
 * Where a player belongs. A challenger already holds a gift from the moment the
 * card is drawn, but stays on the challenge screen until the admin confirms.
 */
export function memberHome(m: Member): string {
  if (m.IsAdmin) return '/members';
  const confirmed = m.ChosenTaskType === ChosenTaskType.CLAIM_REWARD || m.Status === 'DONE';
  if (m.ResultId && confirmed) return '/result';
  if (m.ChosenTaskType === ChosenTaskType.TAKE_CHALLENGE || m.CardType || m.TaskId) {
    return '/task-detail';
  }
  if (m.Status === 'TODO' || m.Status === 'DONE') return '/task-detail';
  return '/program-selection';
}
