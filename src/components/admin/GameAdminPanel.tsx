'use client';

import { useCallback, useState } from 'react';
import { gameAdminAPI } from '@/lib/api-client';
import { AdminOverview, CardType } from '@/lib/types';
import {
  ACTION_LABEL,
  CARD_INFO,
  PHASE_LABEL,
  STATUS_LABEL,
  apiError,
  formatDuration,
  usePolling,
  useRemaining,
} from '@/lib/game';
import styles from './GameAdminPanel.module.css';

/** Phase controls, slots, surprise event and the live action log for the admin. */
export default function GameAdminPanel({ onChanged }: { onChanged?: () => void }) {
  const [data, setData] = useState<AdminOverview | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');

  const load = useCallback(async () => {
    try {
      setData(await gameAdminAPI.getOverview());
    } catch (err: any) {
      setError(apiError(err, 'Không tải được trạng thái game'));
    }
  }, []);
  usePolling(load, 3000);

  const powerLeft = useRemaining(
    data?.phase === 'POWER' ? data.powerEndsAt : undefined,
    data?.now,
  );
  const programLeft = useRemaining(data?.programEndsAt, data?.now);

  const act = async (fn: () => Promise<unknown>, done: string, confirmText?: string) => {
    if (confirmText && !window.confirm(confirmText)) return;
    setBusy(true);
    setError('');
    setInfo('');
    try {
      await fn();
      setInfo(done);
      await load();
      onChanged?.();
    } catch (err: any) {
      setError(apiError(err, 'Thao tác thất bại'));
    } finally {
      setBusy(false);
    }
  };

  if (!data) {
    return <div className={styles.panel}>{error || 'Đang tải trạng thái game...'}</div>;
  }

  const current = data.surprises.find((s) => s.status === 'ASSIGNED');
  const openCount = data.surprises.filter((s) => s.status === 'OPEN').length;

  return (
    <div className={styles.panel}>
      <div className={styles.topRow}>
        <div>
          <div className={styles.label}>Giai đoạn</div>
          <div className={styles.phase}>{PHASE_LABEL[data.phase]}</div>
        </div>
        {data.phase === 'POWER' && (
          <div>
            <div className={styles.label}>Còn lại (8 phút)</div>
            <div className={styles.big}>{formatDuration(powerLeft)}</div>
          </div>
        )}
        <div>
          <div className={styles.label}>Chương trình (tối đa 1h)</div>
          <div className={`${styles.big} ${data.programEndsAt && programLeft <= 0 ? styles.over : ''}`}>
            {data.programEndsAt
              ? programLeft > 0
                ? `còn ${formatDuration(programLeft)}`
                : 'HẾT GIỜ'
              : 'chưa bắt đầu'}
          </div>
        </div>
        <a className={styles.link} href="/home" target="_blank" rel="noreferrer">
          🖥️ Mở màn hình lớn
        </a>
      </div>

      {error && <div className={styles.error}>{error}</div>}
      {info && <div className={styles.info}>{info}</div>}

      <div className={styles.slots}>
        <div className={styles.slot}>
          🎁 Nhận quà ngay: <b>{data.slots.claimNow.used}/{data.slots.claimNow.limit}</b>
        </div>
        {(Object.keys(data.slots.cards) as CardType[]).map((t) => (
          <div key={t} className={styles.slot}>
            {CARD_INFO[t].emoji} {t}: <b>{data.slots.cards[t].used}/{data.slots.cards[t].limit}</b>
          </div>
        ))}
        <div className={styles.slot}>
          Đã có quà: <b>{data.stats.withGift}/{data.stats.members}</b>
        </div>
        <div className={styles.slot}>
          Đang làm thử thách: <b>{data.stats.doingChallenge}</b>
        </div>
      </div>

      <div className={styles.buttons}>
        {data.phase === 'SETUP' && (
          <>
            <button
              className={styles.primary}
              disabled={busy}
              onClick={() =>
                act(
                  () => gameAdminAPI.startPower(data.notReady.length > 0),
                  'Đã mở 8 phút quyền năng!',
                  data.notReady.length > 0
                    ? `Còn ${data.notReady.length} người chưa sẵn sàng: chưa có quà hoặc chưa được xác nhận thử thách (${data.notReady
                        .map((m) => m.Name)
                        .join(', ')}). Vẫn bắt đầu?`
                    : 'Bắt đầu 8 phút quyền năng?',
                )
              }
            >
              ▶ Bắt đầu 8 phút quyền năng
            </button>
            {data.notReady.length > 0 && (
              <span className={styles.warn}>
                Chưa sẵn sàng ({data.notReady.length}):{' '}
                {data.notReady.map((m) => m.Name).join(', ')}
              </span>
            )}
          </>
        )}
        {data.phase === 'POWER' && (
          <button
            className={styles.primary}
            disabled={busy}
            onClick={() =>
              act(
                gameAdminAPI.startSurprise,
                'Đã chuyển sang NOEL SURPRISE EVENT',
                'Kết thúc sớm 8 phút quyền năng và chuyển sang NOEL SURPRISE EVENT?',
              )
            }
          >
            ⏭ Kết thúc sớm → Surprise Event
          </button>
        )}
        {data.phase !== 'ENDED' && (
          <button
            className={styles.secondary}
            disabled={busy}
            onClick={() =>
              act(gameAdminAPI.endGame, 'Đã kết thúc chương trình', 'Kết thúc chương trình?')
            }
          >
            🏁 Kết thúc chương trình
          </button>
        )}
        <button
          className={styles.danger}
          disabled={busy}
          onClick={() =>
            act(
              gameAdminAPI.reset,
              'Đã reset game',
              'RESET toàn bộ game (lựa chọn, thẻ, quà, hành động, surprise) về ban đầu? Chỉ dùng khi tập dượt!',
            )
          }
        >
          ♻ Reset (tập dượt)
        </button>
      </div>

      {(data.phase === 'SURPRISE' || data.surprises.some((s) => s.status !== 'OPEN')) && (
        <div className={styles.section}>
          <h3>🎉 NOEL SURPRISE EVENT</h3>
          <div className={styles.buttons}>
            <button
              className={styles.primary}
              disabled={busy || data.phase !== 'SURPRISE' || !!current || openCount === 0}
              onClick={() => act(gameAdminAPI.spinSurprise, 'Đã quay thử thách!')}
            >
              🎲 Quay thử thách ({openCount} còn lại)
            </button>
          </div>
          <ul className={styles.list}>
            {data.surprises.map((s) => (
              <li key={s.id} className={s.status === 'ASSIGNED' ? styles.highlight : ''}>
                <div>
                  <b>#{s.order}</b> {s.description}
                  <div className={styles.muted}>Đặc quyền: {s.privilegeLabel}</div>
                </div>
                <div className={styles.rowActions}>
                  <span>
                    {s.status === 'OPEN' && 'Chưa quay'}
                    {s.status === 'ASSIGNED' && `👉 ${s.assigneeName} đang thực hiện`}
                    {s.status === 'DONE' && `✅ ${s.assigneeName} đã nhận đặc quyền`}
                  </span>
                  {s.status === 'ASSIGNED' && (
                    <>
                      <button
                        className={styles.small}
                        disabled={busy}
                        onClick={() =>
                          act(
                            () => gameAdminAPI.completeSurprise(s.id),
                            `${s.assigneeName} đã nhận đặc quyền`,
                          )
                        }
                      >
                        ✅ Hoàn thành
                      </button>
                      <button
                        className={styles.small}
                        disabled={busy}
                        onClick={() =>
                          act(() => gameAdminAPI.skipSurprise(s.id), 'Đã bỏ qua, có thể quay lại')
                        }
                      >
                        ↩ Bỏ qua
                      </button>
                    </>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className={styles.section}>
        <h3>📜 Nhật ký quyền năng ({data.actions.length})</h3>
        {data.actions.length === 0 ? (
          <p className={styles.muted}>Chưa có ai dùng quyền năng.</p>
        ) : (
          <ul className={styles.list}>
            {data.actions.map((a) => (
              <li key={a.id}>
                <div>
                  <b>{a.actorName}</b> {a.cardType ? `(${a.cardType})` : '(Surprise)'} —{' '}
                  {ACTION_LABEL[a.type]}
                  {a.targetName && a.type !== 'REVEAL_SELF' ? ` → ${a.targetName}` : ''}
                  {a.note && <div className={styles.muted}>{a.note}</div>}
                </div>
                <div className={styles.rowActions}>
                  <span>
                    {STATUS_LABEL[a.status]}
                    {a.blockedByName ? ` bởi ${a.blockedByName}` : ''}
                  </span>
                  {a.status === 'PENDING' && (
                    <button
                      className={styles.small}
                      disabled={busy}
                      onClick={() =>
                        act(
                          () => gameAdminAPI.cancelAction(a.id),
                          'Đã huỷ hành động (người dùng được hoàn lượt)',
                          'Huỷ hành động này?',
                        )
                      }
                    >
                      Huỷ
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
