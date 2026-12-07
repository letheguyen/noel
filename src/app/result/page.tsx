'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import Cookies from 'js-cookie';
import { gameAPI, membersAPI } from '@/lib/api-client';
import { MyState } from '@/lib/types';
import { CARD_INFO, apiError, usePolling } from '@/lib/game';
import PhaseBanner from '@/components/PhaseBanner';
import PowerPanel from '@/components/PowerPanel';
import styles from './page.module.css';

export default function ResultPage() {
  const [state, setState] = useState<MyState | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const router = useRouter();

  useEffect(() => {
    if (!Cookies.get('token')) {
      router.push('/');
      return;
    }
    // Admins and players who have not received a gift belong elsewhere.
    membersAPI
      .getMemberInfo()
      .then((m) => {
        if (m.IsAdmin) router.push('/members');
        else if (!m.ResultId && (m.Status === 'PENDING' || m.Status === 'CHOSEN'))
          router.push('/program-selection');
        else if (!m.ResultId && m.TaskId) router.push('/task-detail');
      })
      .catch(() => undefined);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const load = useCallback(async () => {
    try {
      setState(await gameAPI.getMyState());
      setError('');
    } catch (err: any) {
      setError(apiError(err, 'Lỗi khi tải dữ liệu'));
    } finally {
      setLoading(false);
    }
  }, []);

  usePolling(load, 3000, !!Cookies.get('token'));

  if (loading) {
    return (
      <div className={styles.container}>
        <div className={styles.loading}>Đang tải...</div>
      </div>
    );
  }

  const card = state?.member.CardType ? CARD_INFO[state.member.CardType] : null;

  return (
    <div className={styles.container}>
      <div className={styles.card}>
        <h1 className={styles.title}>Quà & Quyền Năng</h1>

        {error && <div className={styles.error}>{error}</div>}

        {state && (
          <>
            <PhaseBanner timeline={state} />

            <div className={styles.resultCard}>
              <div className={styles.resultNumber}>
                <h2>Mã Quà Của Bạn</h2>
                <div className={styles.code}>{state.gift ? state.gift.ResultNumber : '—'}</div>
                {state.gift && (
                  <p className={styles.giftState}>
                    {state.gift.Opened ? '🎁 Quà đã được mở' : '🎀 Quà chưa mở'}
                  </p>
                )}
                {!state.gift && <p className={styles.giftState}>Bạn chưa có quà.</p>}
              </div>
            </div>

            {card && state.member.CardType && (
              <div className={styles.cardInfo}>
                <h3 className={styles.cardTitle}>
                  Thẻ {card.emoji} {card.name} — {card.title}
                </h3>
                <ul className={styles.cardAbility}>
                  {card.powers.map((p) => (
                    <li key={p}>{p}</li>
                  ))}
                </ul>
                {!state.member.cardGranted && (
                  <p className={styles.giftState}>⏳ Thẻ chưa được BTC xác nhận.</p>
                )}
              </div>
            )}

            <PowerPanel state={state} onChanged={load} />

            <div className={styles.memberInfo}>
              <p>
                <strong>Tên:</strong> {state.member.Name}
              </p>
              <p>
                <strong>Lựa chọn:</strong>{' '}
                {state.member.CardType ? 'Random thẻ quyền năng' : 'Nhận quà ngay'}
              </p>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
