'use client';

import { Timeline } from '@/lib/types';
import { PHASE_LABEL, formatDuration, useRemaining } from '@/lib/game';
import styles from './PhaseBanner.module.css';

/** Phase + live 8-minute countdown, shown on player pages. */
export default function PhaseBanner({ timeline }: { timeline: Timeline }) {
  const remaining = useRemaining(
    timeline.phase === 'POWER' ? timeline.powerEndsAt : undefined,
    timeline.now,
  );
  const isPower = timeline.phase === 'POWER';
  const urgent = isPower && remaining < 60000;

  return (
    <div className={`${styles.banner} ${styles[timeline.phase.toLowerCase()]}`}>
      <div className={styles.phase}>{PHASE_LABEL[timeline.phase]}</div>
      {isPower && (
        <div className={`${styles.countdown} ${urgent ? styles.urgent : ''}`}>
          {formatDuration(remaining)}
        </div>
      )}
      {timeline.phase === 'SETUP' && (
        <div className={styles.hint}>Thẻ quyền năng chỉ dùng được khi BTC mở 8 phút quyền năng.</div>
      )}
      {isPower && (
        <div className={styles.hint}>Hết giờ, thẻ chưa dùng sẽ mất hiệu lực.</div>
      )}
      {timeline.phase === 'SURPRISE' && (
        <div className={styles.hint}>Thẻ quyền năng đã hết hiệu lực. Theo dõi màn hình lớn nhé!</div>
      )}
    </div>
  );
}
