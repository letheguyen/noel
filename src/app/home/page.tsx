'use client';

import { useEffect, useRef, useState } from 'react';
import { gameAPI } from '@/lib/api-client';
import { CardType, PublicState, SurpriseChallenge } from '@/lib/types';
import {
  CARD_INFO,
  STATUS_LABEL,
  describeAction,
  formatDuration,
  usePolling,
  useRemaining,
} from '@/lib/game';
import styles from './page.module.css';

const BACKGROUNDS = [
  '/home/imgs/santa2.png',
  '/home/imgs/santa.png',
  '/home/imgs/santa3.png',
  '/home/imgs/santa4.png',
  '/home/imgs/santa5.png',
];

const CARD_ORDER = [CardType.RED, CardType.BLUE, CardType.WHITE];

/** Name roulette, then the drawn surprise challenge. */
function SurpriseStage({ current, players }: { current?: SurpriseChallenge; players: string[] }) {
  const [rolling, setRolling] = useState<string | null>(null);
  const shownFor = useRef<string | undefined>(undefined);

  useEffect(() => {
    if (!current || shownFor.current === current.id || players.length === 0) return;
    shownFor.current = current.id;
    let ticks = 0;
    const id = setInterval(() => {
      ticks += 1;
      setRolling(players[Math.floor(Math.random() * players.length)]);
      if (ticks > 30) {
        clearInterval(id);
        setRolling(null);
      }
    }, 100);
    return () => clearInterval(id);
  }, [current, players]);

  if (!current) {
    return <div className={styles.waiting}>🎲 Chờ BTC quay thử thách tiếp theo...</div>;
  }
  if (rolling) {
    return <div className={styles.roulette}>{rolling}</div>;
  }
  return (
    <div className={styles.surpriseCard}>
      <div className={styles.assignee}>👉 {current.assigneeName}</div>
      <div className={styles.challenge}>{current.description}</div>
      <div className={styles.privilege}>🎁 {current.privilegeLabel}</div>
    </div>
  );
}

export default function HomeBigScreen() {
  const [data, setData] = useState<PublicState | null>(null);
  const [bgIndex, setBgIndex] = useState(0);
  const [flip, setFlip] = useState(false);
  const [showInfo, setShowInfo] = useState(true);
  const [playing, setPlaying] = useState(false);
  const [snow, setSnow] = useState<{ size: number; left: number; dur: number; op: number; delay: number }[]>([]);
  const audioRef = useRef<HTMLAudioElement>(null);

  usePolling(async () => {
    try {
      setData(await gameAPI.getPublicState());
    } catch {
      // keep last state; the projector should never show an error page
    }
  }, 2000);

  // Snow (generated on the client only).
  useEffect(() => {
    setSnow(
      Array.from({ length: 180 }, () => ({
        size: Math.random() * 6 + 4,
        left: Math.random() * 100,
        dur: 6 + Math.random() * 6,
        op: 0.5 + Math.random() * 0.5,
        delay: -Math.random() * 12,
      })),
    );
  }, []);

  // Background crossfade every 16s.
  useEffect(() => {
    const id = setInterval(() => {
      setBgIndex((i) => (i + 1) % BACKGROUNDS.length);
      setFlip((f) => !f);
    }, 16000);
    return () => clearInterval(id);
  }, []);

  const powerLeft = useRemaining(
    data?.phase === 'POWER' ? data.powerEndsAt : undefined,
    data?.now,
  );

  const toggleAudio = () => {
    const audio = audioRef.current;
    if (!audio) return;
    if (audio.paused) audio.play().catch(() => undefined);
    else audio.pause();
  };

  // Two layers: the visible one shows the current image, the other the previous one.
  const prevIndex = (bgIndex - 1 + BACKGROUNDS.length) % BACKGROUNDS.length;
  const layerA = flip ? prevIndex : bgIndex;
  const layerB = flip ? bgIndex : prevIndex;

  const phase = data?.phase ?? 'SETUP';
  const current = data?.surprises.find((s) => s.status === 'ASSIGNED');

  return (
    <div className={styles.page}>
      {/* eslint-disable-next-line @next/next/no-page-custom-font */}
      <link
        href="https://fonts.googleapis.com/css2?family=Mountains+of+Christmas:wght@700&display=swap"
        rel="stylesheet"
      />

      <div className={styles.bannerContent}>
        <div
          className={`${styles.bgLayer} ${!flip ? styles.active : ''}`}
          style={{ backgroundImage: `url('${BACKGROUNDS[layerA]}')` }}
        />
        <div
          className={`${styles.bgLayer} ${flip ? styles.active : ''}`}
          style={{ backgroundImage: `url('${BACKGROUNDS[layerB]}')` }}
        />
      </div>

      <div className={styles.banner}>
        <div className={styles.snow}>
          {snow.map((s, i) => (
            <span
              key={i}
              style={{
                width: s.size,
                height: s.size,
                left: `${s.left}%`,
                animationDuration: `${s.dur}s`,
                animationDelay: `${s.delay}s`,
                opacity: s.op,
              }}
            />
          ))}
        </div>

        <div className={styles.textContent}>
          <h1 className={phase === 'POWER' && showInfo ? styles.smallTitle : ''}>
            CHRISTMAS DIVISION 2
          </h1>
          <h2>
            <span>🎄</span>
            <span>
              {phase === 'POWER' && showInfo
                ? '8 phút quyền năng'
                : phase === 'SURPRISE' && showInfo
                  ? 'NOEL SURPRISE EVENT'
                  : 'Merry Christmas 2026'}
            </span>
            <span>🎄</span>
          </h2>
        </div>

        {showInfo && data && (
          <div className={styles.stage}>
            {phase === 'SETUP' && (
              <>
                <div className={styles.slotBoard}>
                  <div className={styles.slotBox}>
                    <div className={styles.slotName}>🎁 Nhận quà ngay</div>
                    <div className={styles.slotNum}>
                      {data.slots.claimNow.remaining}
                      <small>/{data.slots.claimNow.limit}</small>
                    </div>
                  </div>
                  {CARD_ORDER.map((t) => (
                    <div key={t} className={`${styles.slotBox} ${styles[t.toLowerCase()]}`}>
                      <div className={styles.slotName}>
                        {CARD_INFO[t].emoji} {CARD_INFO[t].name}
                      </div>
                      <div className={styles.slotNum}>
                        {data.slots.cards[t].remaining}
                        <small>/{data.slots.cards[t].limit}</small>
                      </div>
                      <div className={styles.slotSub}>{CARD_INFO[t].title}</div>
                    </div>
                  ))}
                </div>
                <div className={styles.caption}>
                  Vé còn lại · Đã nhận quà {data.stats.withGift}/{data.stats.members} · Đang làm
                  thử thách {data.stats.doingChallenge}
                </div>
              </>
            )}

            {phase === 'POWER' && (
              <>
                <div className={`${styles.countdown} ${powerLeft < 60000 ? styles.urgent : ''}`}>
                  {formatDuration(powerLeft)}
                </div>
                <ul className={styles.feed}>
                  {data.feed.slice(0, 5).map((a) => (
                    <li key={a.id}>
                      {a.cardType ? CARD_INFO[a.cardType].emoji : '🎉'} {describeAction(a)} ·{' '}
                      <b>
                        {STATUS_LABEL[a.status]}
                        {a.blockedByName ? ` bởi ${a.blockedByName} ⚪` : ''}
                      </b>
                    </li>
                  ))}
                </ul>
              </>
            )}

            {phase === 'SURPRISE' && (
              <>
                <SurpriseStage current={current} players={data.players} />
                <div className={styles.caption}>
                  {data.surprises.filter((s) => s.status === 'DONE').map((s) => (
                    <span key={s.id} className={styles.doneChip}>
                      ✅ {s.assigneeName}: {s.privilegeLabel}
                    </span>
                  ))}
                </div>
              </>
            )}

            {phase === 'ENDED' && (
              <div className={styles.waiting}>🎅 Cảm ơn mọi người! Giáng Sinh an lành! 🎁</div>
            )}
          </div>
        )}
      </div>

      <audio
        ref={audioRef}
        src="/home/audios/LastChristmas.mp3"
        preload="auto"
        loop
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
      />
      <button className={styles.audioToggle} onClick={toggleAudio} title="Nhạc nền">
        {playing ? '🔊' : '🔈'}
      </button>
      <button
        className={styles.contentToggle}
        onClick={() => setShowInfo((v) => !v)}
        title="Ẩn/Hiện nội dung"
      >
        {showInfo ? '👁️' : '🙈'}
      </button>
    </div>
  );
}
