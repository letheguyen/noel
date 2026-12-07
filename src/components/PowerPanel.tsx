'use client';

import { useState } from 'react';
import { gameAPI } from '@/lib/api-client';
import { Ability, GameAction, MyState } from '@/lib/types';
import {
  ACTION_LABEL,
  STATUS_LABEL,
  apiError,
  describeAction,
  formatDuration,
  useRemaining,
} from '@/lib/game';
import styles from './PowerPanel.module.css';

const keyOf = (a: Ability) => `${a.source}:${a.type}:${a.surpriseId ?? ''}`;

function SecondsLeft({ until, serverNow }: { until?: number; serverNow: number }) {
  const ms = useRemaining(until, serverNow);
  if (!until || ms <= 0) return null;
  return <span className={styles.timer}>⏱ {formatDuration(ms)}</span>;
}

function ActionLine({ a, serverNow }: { a: GameAction; serverNow: number }) {
  return (
    <li className={styles.actionLine}>
      <span>{describeAction(a)}</span>
      <span className={`${styles.status} ${styles[a.status.toLowerCase()]}`}>
        {STATUS_LABEL[a.status]}
        {a.status === 'BLOCKED' && a.blockedByName ? ` bởi ${a.blockedByName}` : ''}
      </span>
      {a.status === 'PENDING' && <SecondsLeft until={a.executesAt} serverNow={serverNow} />}
      {a.note && a.status !== 'PENDING' && <span className={styles.note}>{a.note}</span>}
    </li>
  );
}

/** Lets a player use their card powers / surprise privileges. */
export default function PowerPanel({
  state,
  onChanged,
}: {
  state: MyState;
  onChanged: () => void;
}) {
  const [targets, setTargets] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const blockAbility = state.abilities.find((a) => a.type === 'BLOCK' && a.usable);

  const run = async (key: string, body: Parameters<typeof gameAPI.useAbility>[0], confirmText: string) => {
    if (!window.confirm(confirmText)) return;
    setError('');
    setSuccess('');
    setBusy(key);
    try {
      const action = await gameAPI.useAbility(body);
      setSuccess(
        action.status === 'PENDING'
          ? `Đã gửi! Chờ ${state.actionGraceSeconds}s để người giữ thẻ WHITE có thể chặn.`
          : action.status === 'EXECUTED'
            ? `Thành công: ${action.note ?? ACTION_LABEL[action.type]}`
            : `${STATUS_LABEL[action.status]}${action.note ? `: ${action.note}` : ''}`,
      );
      onChanged();
    } catch (err: any) {
      setError(apiError(err, 'Không dùng được quyền năng'));
    } finally {
      setBusy(null);
    }
  };

  const handleUse = (a: Ability) => {
    const key = keyOf(a);
    const base = { source: a.source, type: a.type, surpriseId: a.surpriseId };
    if (a.type === 'REVEAL_SELF') {
      return run(key, base, 'Mở quà của bạn ngay bây giờ?');
    }
    const targetId = a.fixedTargetId ?? targets[key];
    const target = state.targets.find((t) => t.id === targetId);
    if (!target) {
      setError('Hãy chọn 1 người.');
      return;
    }
    return run(key, { ...base, targetId }, `${ACTION_LABEL[a.type]}: ${target.Name}?`);
  };

  const block = (attack: GameAction) =>
    blockAbility &&
    run(
      `block:${attack.id}`,
      {
        source: blockAbility.source,
        type: 'BLOCK',
        surpriseId: blockAbility.surpriseId,
        targetActionId: attack.id,
      },
      `Chặn "${describeAction(attack)}"? Bạn chỉ chặn được 1 lần.`,
    );

  const giftTargets = state.targets.filter((t) => t.hasGift);

  return (
    <div className={styles.panel}>
      <h3 className={styles.heading}>⚡ Quyền năng của bạn</h3>
      {error && <div className={styles.error}>{error}</div>}
      {success && <div className={styles.success}>{success}</div>}

      {state.abilities.length === 0 && (
        <p className={styles.muted}>Bạn không có thẻ quyền năng hay đặc quyền nào.</p>
      )}

      <ul className={styles.abilities}>
        {state.abilities.map((a) => {
          const key = keyOf(a);
          const needsTarget = a.type !== 'REVEAL_SELF' && a.type !== 'BLOCK';
          return (
            <li key={key} className={`${styles.ability} ${a.usable ? styles.usable : ''}`}>
              <div className={styles.abilityHead}>
                <span className={styles.abilityName}>
                  {a.source === 'SURPRISE' ? '🎉 ' : ''}
                  {ACTION_LABEL[a.type]}
                </span>
                <span className={styles.abilityState}>
                  {a.used ? 'Đã dùng' : a.usable ? 'Sẵn sàng' : a.reason}
                </span>
              </div>
              {a.label && <div className={styles.muted}>{a.label}</div>}

              {a.usable && needsTarget && (
                <div className={styles.useRow}>
                  {a.fixedTargetId ? (
                    <span>
                      Với: <strong>{state.targets.find((t) => t.id === a.fixedTargetId)?.Name}</strong>
                    </span>
                  ) : (
                    <select
                      className={styles.select}
                      value={targets[key] ?? ''}
                      onChange={(e) => setTargets({ ...targets, [key]: e.target.value })}
                    >
                      <option value="">-- Chọn người --</option>
                      {giftTargets.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.Name}
                          {t.giftOpened ? ' (đã mở quà)' : ''}
                        </option>
                      ))}
                    </select>
                  )}
                  <button
                    className={styles.useButton}
                    disabled={busy !== null}
                    onClick={() => handleUse(a)}
                  >
                    {busy === key ? '...' : 'Dùng'}
                  </button>
                </div>
              )}
              {a.usable && a.type === 'REVEAL_SELF' && (
                <div className={styles.useRow}>
                  <button
                    className={styles.useButton}
                    disabled={busy !== null}
                    onClick={() => handleUse(a)}
                  >
                    {busy === key ? '...' : 'Mở quà'}
                  </button>
                </div>
              )}
              {a.usable && a.type === 'BLOCK' && (
                <div className={styles.muted}>
                  Khi có người tấn công, nút &quot;Chặn&quot; sẽ hiện ở danh sách bên dưới.
                </div>
              )}
            </li>
          );
        })}
      </ul>

      {blockAbility && (
        <div className={styles.section}>
          <h4>🛡️ Tấn công đang chờ — bạn có thể chặn</h4>
          {state.blockable.length === 0 ? (
            <p className={styles.muted}>Chưa có cuộc tấn công nào.</p>
          ) : (
            <ul className={styles.list}>
              {state.blockable.map((a) => (
                <li key={a.id} className={styles.actionLine}>
                  <span>{describeAction(a)}</span>
                  <SecondsLeft until={a.executesAt} serverNow={state.now} />
                  <button
                    className={styles.blockButton}
                    disabled={busy !== null}
                    onClick={() => block(a)}
                  >
                    Chặn
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {state.incoming.length > 0 && (
        <div className={styles.section}>
          <h4>📩 Tác động lên bạn</h4>
          <ul className={styles.list}>
            {state.incoming.map((a) => (
              <ActionLine key={a.id} a={a} serverNow={state.now} />
            ))}
          </ul>
        </div>
      )}

      {state.myActions.length > 0 && (
        <div className={styles.section}>
          <h4>📜 Bạn đã dùng</h4>
          <ul className={styles.list}>
            {state.myActions.map((a) => (
              <ActionLine key={a.id} a={a} serverNow={state.now} />
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
