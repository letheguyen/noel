'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Cookies from 'js-cookie';
import { membersAPI, tasksAPI, resultsAPI } from '@/lib/api-client';
import { Member, Task, ChosenTaskType } from '@/lib/types';
import { CARD_INFO, apiError, usePolling } from '@/lib/game';
import styles from './page.module.css';

export default function TaskDetail() {
  const [member, setMember] = useState<Member | null>(null);
  const [task, setTask] = useState<Task | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const router = useRouter();

  useEffect(() => {
    if (!Cookies.get('token')) router.push('/');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Refresh until the admin confirms; the gift is then handed out automatically.
  usePolling(async () => {
    try {
      const memberInfo = await membersAPI.getMemberInfo();
      setMember(memberInfo);

      if (memberInfo.IsAdmin) {
        router.push('/members');
        return;
      }
      if (memberInfo.ResultId) {
        Cookies.set('member', JSON.stringify(memberInfo), { expires: 1 });
        router.push('/result');
        return;
      }
      if (!memberInfo.CardType && (memberInfo.Status === 'PENDING' || memberInfo.Status === 'CHOSEN')) {
        router.push('/program-selection');
        return;
      }
      if (memberInfo.TaskId && !task) {
        setTask(await tasksAPI.getTaskDetails(memberInfo.TaskId));
      }
    } catch (err: any) {
      setError(apiError(err, 'Lỗi khi tải dữ liệu'));
    } finally {
      setLoading(false);
    }
  }, 4000, !!Cookies.get('token'));

  // Fallback: admin confirmed but the automatic gift failed.
  const handleClaimGift = async () => {
    setError('');
    try {
      setSubmitting(true);
      await resultsAPI.randomResult(ChosenTaskType.TAKE_CHALLENGE);
      const updatedMember = await membersAPI.getMemberInfo();
      Cookies.set('member', JSON.stringify(updatedMember), { expires: 1 });
      router.push('/result');
    } catch (err: any) {
      setError(apiError(err, 'Lỗi khi nhận quà'));
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className={styles.container}>
        <div className={styles.loading}>Đang tải...</div>
      </div>
    );
  }

  const card = member?.CardType ? CARD_INFO[member.CardType] : null;
  const confirmed = member?.Status === 'DONE';

  return (
    <div className={styles.container}>
      <div className={styles.card}>
        <h1 className={styles.title}>Thẻ & Thử Thách</h1>

        {error && <div className={styles.error}>{error}</div>}

        {card && member?.CardType && (
          <div className={`${styles.drawnCard} ${styles[member.CardType.toLowerCase()]}`}>
            <div className={styles.drawnEmoji}>{card.emoji}</div>
            <div>
              <div className={styles.drawnName}>Thẻ {card.name}</div>
              <div className={styles.drawnTitle}>{card.title}</div>
              <ul className={styles.drawnPowers}>
                {card.powers.map((p) => (
                  <li key={p}>{p}</li>
                ))}
              </ul>
            </div>
          </div>
        )}

        {task ? (
          <div className={styles.taskCard}>
            <div className={styles.taskDescription}>
              <h3>Thử thách của bạn:</h3>
              <p>{task.descriptions}</p>
            </div>
          </div>
        ) : (
          <div className={styles.taskCard}>
            <div className={styles.taskDescription}>
              <h3>Thử thách của bạn:</h3>
              <p>BTC sẽ giao thử thách trực tiếp cho bạn.</p>
            </div>
          </div>
        )}

        {confirmed ? (
          <button
            onClick={handleClaimGift}
            disabled={submitting}
            className={styles.completeButton}
          >
            {submitting ? 'Đang xử lý...' : '🎁 Nhận quà'}
          </button>
        ) : (
          <p className={styles.waitMessage}>
            ⏳ Hoàn thành thử thách rồi báo BTC xác nhận. Khi được xác nhận, bạn nhận quà + thẻ và
            trang sẽ tự chuyển.
          </p>
        )}
      </div>
    </div>
  );
}
