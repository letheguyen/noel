'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Cookies from 'js-cookie';
import { membersAPI, gameAPI } from '@/lib/api-client';
import { Member, CardType, Slots, SelectOption } from '@/lib/types';
import { CARD_INFO, apiError } from '@/lib/game';
import styles from './page.module.css';

const CARD_ORDER = [CardType.RED, CardType.BLUE, CardType.WHITE];

export default function ProgramSelection() {
  const [member, setMember] = useState<Member | null>(null);
  const [slots, setSlots] = useState<Slots | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState<SelectOption | null>(null);
  const [error, setError] = useState('');
  const router = useRouter();

  useEffect(() => {
    const token = Cookies.get('token');
    if (!token) {
      router.push('/');
      return;
    }

    loadData();
    const id = setInterval(refreshSlots, 5000);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const refreshSlots = async () => {
    try {
      setSlots(await gameAPI.getSlots());
    } catch {
      // keep the last numbers
    }
  };

  const loadData = async () => {
    try {
      const [memberInfo, slotData] = await Promise.all([
        membersAPI.getMemberInfo(),
        gameAPI.getSlots(),
      ]);

      setMember(memberInfo);
      setSlots(slotData);

      if (memberInfo.IsAdmin) {
        router.push('/members');
        return;
      }
      if (memberInfo.ResultId) {
        router.push('/result');
        return;
      }
      if (memberInfo.TaskId || memberInfo.Status === 'TODO' || memberInfo.Status === 'DONE') {
        router.push('/task-detail');
        return;
      }
    } catch (err: any) {
      setError(apiError(err, 'Lỗi khi tải dữ liệu'));
    } finally {
      setLoading(false);
    }
  };

  const handleSelect = async (option: SelectOption) => {
    setError('');
    try {
      setSubmitting(option);
      await gameAPI.select(option);

      const updatedMember = await membersAPI.getMemberInfo();
      Cookies.set('member', JSON.stringify(updatedMember), { expires: 1 });

      router.push(option === 'CLAIM_NOW' ? '/result' : '/task-detail');
    } catch (err: any) {
      // Sold out (409): show the message and reload the remaining slots so the
      // player can choose an option that still has tickets.
      setError(apiError(err, 'Có lỗi xảy ra, vui lòng thử lại'));
      setSubmitting(null);
      refreshSlots();
    }
  };

  if (loading && !member) {
    return (
      <div className={styles.container}>
        <div className={styles.loading}>Đang tải...</div>
      </div>
    );
  }

  const claimLeft = slots?.claimNow.remaining ?? 0;
  const cardsLeft = slots?.cardsRemaining ?? 0;
  const busy = submitting !== null;

  return (
    <div className={styles.container}>
      <div className={styles.card}>
        <h1 className={styles.title}>Chọn Chương Trình</h1>
        <p className={styles.subtitle}>Mỗi người chỉ được chọn 1 lần. Số vé có hạn!</p>
        {error && <div className={styles.error}>{error}</div>}

        <div className={styles.options}>
          <div className={styles.optionCard}>
            <div className={styles.optionHeader}>
              <h2 className={styles.optionTitle}>🎲 Random thẻ quyền năng</h2>
              <span className={styles.slotBadge}>
                Còn {cardsLeft} thẻ
              </span>
            </div>
            <p className={styles.optionDescription}>
              Hệ thống bốc ngẫu nhiên 1 thẻ quyền năng cho bạn. Hoàn thành thử thách và được BTC
              xác nhận để nhận <strong>quà + thẻ</strong>. Thẻ chỉ dùng được trong{' '}
              <strong>8 phút quyền năng</strong>.
            </p>

            <div className={styles.taskTypes}>
              {CARD_ORDER.map((type) => {
                const info = CARD_INFO[type];
                const slot = slots?.cards[type];
                const soldOut = !slot || slot.remaining <= 0;
                return (
                  <div
                    key={type}
                    className={`${styles.taskTypeCard} ${styles[type.toLowerCase()]} ${
                      soldOut ? styles.soldOut : ''
                    }`}
                  >
                    <h3>
                      {info.emoji} {info.name}
                    </h3>
                    <p className={styles.cardTitle}>{info.title}</p>
                    <ul className={styles.powerList}>
                      {info.powers.map((p) => (
                        <li key={p}>{p}</li>
                      ))}
                    </ul>
                    <div className={styles.slotRow}>
                      <span>Tỉ lệ {slot?.weight ?? 0}%</span>
                      <span>
                        {soldOut ? 'Hết vé' : `Còn ${slot.remaining}/${slot.limit}`}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>

            <button
              onClick={() => handleSelect('RANDOM_CARD')}
              disabled={busy || cardsLeft === 0}
              className={styles.drawButton}
            >
              {submitting === 'RANDOM_CARD'
                ? 'Đang bốc thẻ...'
                : cardsLeft === 0
                  ? 'Đã hết thẻ'
                  : '🎴 Bốc thẻ ngẫu nhiên'}
            </button>
          </div>

          <div className={styles.optionCard}>
            <div className={styles.optionHeader}>
              <h2 className={styles.optionTitle}>🎁 Nhận quà ngay</h2>
              <span className={styles.slotBadge}>
                Còn {claimLeft}/{slots?.claimNow.limit ?? 0} vé
              </span>
            </div>
            <p className={styles.optionDescription}>
              Nhận quà ngay lập tức, không cần làm thử thách. Bạn sẽ không có thẻ quyền năng.
            </p>
            <button
              onClick={() => handleSelect('CLAIM_NOW')}
              disabled={busy || claimLeft === 0}
              className={styles.rewardButton}
            >
              {submitting === 'CLAIM_NOW'
                ? 'Đang nhận quà...'
                : claimLeft === 0
                  ? 'Đã hết vé'
                  : 'Nhận Quà Ngay'}
            </button>
          </div>

          {slots && claimLeft === 0 && cardsLeft === 0 && (
            <div className={styles.error}>
              Cả 2 lựa chọn đều đã hết vé. Vui lòng liên hệ BTC.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
