'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Cookies from 'js-cookie';
import { membersAPI, tasksAPI, resultsAPI } from '@/lib/api-client';
import { Member, Task, Result, ChosenTaskType } from '@/lib/types';
import { CARD_INFO, apiError, memberHome, usePolling } from '@/lib/game';
import styles from './page.module.css';

/**
 * Challenge screen, shown right after a card is drawn:
 * 1. the challenge, 2. the card and its powers, 3. the gift drawn with it,
 * 4. what to do to actually receive the gift and the card.
 */
export default function TaskDetail() {
  const [member, setMember] = useState<Member | null>(null);
  const [task, setTask] = useState<Task | null>(null);
  const [gift, setGift] = useState<Result | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const router = useRouter();

  useEffect(() => {
    if (!Cookies.get('token')) router.push('/');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Refresh until the admin confirms; the page then moves to /result.
  usePolling(async () => {
    try {
      const memberInfo = await membersAPI.getMemberInfo();
      setMember(memberInfo);

      const home = memberHome(memberInfo);
      if (home !== '/task-detail') {
        Cookies.set('member', JSON.stringify(memberInfo), { expires: 1 });
        router.push(home);
        return;
      }
      if (memberInfo.TaskId && !task) {
        setTask(await tasksAPI.getTaskDetails(memberInfo.TaskId));
      }
      if (memberInfo.ResultId && gift?.id !== memberInfo.ResultId) {
        setGift(await resultsAPI.getResultDetails(memberInfo.ResultId));
      }
    } catch (err: any) {
      setError(apiError(err, 'Lỗi khi tải dữ liệu'));
    } finally {
      setLoading(false);
    }
  }, 4000, !!Cookies.get('token'));

  // Fallback for members who drew their card before gifts were drawn with it.
  const handleClaimGift = async () => {
    setError('');
    try {
      setSubmitting(true);
      await resultsAPI.randomResult(ChosenTaskType.TAKE_CHALLENGE);
      const updatedMember = await membersAPI.getMemberInfo();
      Cookies.set('member', JSON.stringify(updatedMember), { expires: 1 });
      router.push(memberHome(updatedMember));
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

        {/* 1. Challenge */}
        <section className={styles.taskCard}>
          <div className={styles.taskDescription}>
            <h3>
              <span className={styles.step}>1</span> Thử thách của bạn
            </h3>
            <p>{task ? task.descriptions : 'BTC sẽ giao thử thách trực tiếp cho bạn.'}</p>
          </div>
        </section>

        {/* 2. Card and powers */}
        {card && member?.CardType && (
          <section className={`${styles.drawnCard} ${styles[member.CardType.toLowerCase()]}`}>
            <div className={styles.drawnEmoji}>{card.emoji}</div>
            <div>
              <div className={styles.sectionLabel}>
                <span className={styles.step}>2</span> Thẻ quyền năng
              </div>
              <div className={styles.drawnName}>Thẻ {card.name}</div>
              <div className={styles.drawnTitle}>{card.title}</div>
              <ul className={styles.drawnPowers}>
                {card.powers.map((p) => (
                  <li key={p}>{p}</li>
                ))}
              </ul>
            </div>
          </section>
        )}

        {/* 3. Gift */}
        <section className={styles.giftBox}>
          <div className={styles.sectionLabel}>
            <span className={styles.step}>3</span> Phần quà nhận được
          </div>
          {gift ? (
            <>
              <div className={styles.giftCode}>{gift.ResultNumber}</div>
              <div className={styles.giftHint}>
                {confirmed ? '✅ Đã xác nhận' : '🔒 Đang giữ chỗ, chờ hoàn thành thử thách'}
              </div>
            </>
          ) : (
            <div className={styles.giftHint}>Chưa có quà.</div>
          )}
        </section>

        {/* 4. What to do */}
        <section className={styles.note}>
          <div className={styles.sectionLabel}>
            <span className={styles.step}>4</span> Lưu ý
          </div>
          <ul>
            <li>
              Hoàn thành thử thách ở mục 1, rồi báo BTC để được xác nhận.
            </li>
            <li>
              Chỉ khi BTC xác nhận, bạn mới chính thức nhận <b>phần quà</b> và <b>thẻ quyền năng</b>.
            </li>
            <li>
              Thẻ chỉ dùng được trong <b>8 phút quyền năng</b>; hết giờ thẻ không còn hiệu lực.
            </li>
          </ul>
        </section>

        {confirmed && !member?.ResultId ? (
          <button
            onClick={handleClaimGift}
            disabled={submitting}
            className={styles.completeButton}
          >
            {submitting ? 'Đang xử lý...' : '🎁 Nhận quà'}
          </button>
        ) : (
          <p className={styles.waitMessage}>
            ⏳ Đang chờ BTC xác nhận. Khi được xác nhận, trang sẽ tự chuyển.
          </p>
        )}
      </div>
    </div>
  );
}
