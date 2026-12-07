'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Cookies from 'js-cookie';
import { membersAPI, adminAPI, tasksAPI, systemAPI } from '@/lib/api-client';
import GameAdminPanel from '@/components/admin/GameAdminPanel';
import { CARD_INFO } from '@/lib/game';
import { Member, MemberStatus, Task } from '@/lib/types';
import { logout } from '@/lib/auth-utils';
import styles from './page.module.css';

interface MemberWithTask extends Member {
  taskDetails?: Task;
}

export default function MembersManagement() {
  const [member, setMember] = useState<Member | null>(null);
  const [members, setMembers] = useState<MemberWithTask[]>([]);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState<string | null>(null);
  const [systemStatus, setSystemStatus] = useState<'on' | 'off'>('off');
  const [updatingSystemStatus, setUpdatingSystemStatus] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const router = useRouter();

  useEffect(() => {
    const token = Cookies.get('token');
    if (!token) {
      router.push('/');
      return;
    }

    loadData();
    // Keep the table fresh while players pick options / finish challenges.
    const id = setInterval(() => reloadMembers().catch(() => undefined), 5000);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const reloadMembers = async () => {
    const [allMembers, allTasks] = await Promise.all([
      membersAPI.getAllMembers(),
      tasksAPI.getAllTasks(),
    ]);
    const taskMap = new Map<string, Task>();
    allTasks.forEach((task) => taskMap.set(task.id, task));
    setMembers(
      allMembers.map((m) => ({ ...m, taskDetails: m.TaskId ? taskMap.get(m.TaskId) : undefined })),
    );
  };

  const loadData = async () => {
    try {
      const [memberInfo, allMembers, allTasks, systemStatusData] = await Promise.all([
        membersAPI.getMemberInfo(),
        membersAPI.getAllMembers(),
        tasksAPI.getAllTasks(),
        systemAPI.getSystemStatus(),
      ]);

      setMember(memberInfo);
      setSystemStatus(systemStatusData.status);

      // Check if user is admin
      if (!memberInfo.IsAdmin) {
        setError('Bạn không có quyền truy cập trang này');
        router.push('/program-selection');
        return
      }

      // Create a map of task ID to task details
      const taskMap = new Map<string, Task>();
      allTasks.forEach(task => {
        taskMap.set(task.id, task);
      });

      // Map members with their task details
      const membersWithTasks = allMembers.map((m) => {
        const taskDetails = m.TaskId ? taskMap.get(m.TaskId) : undefined;
        return { ...m, taskDetails };
      });

      setMembers(membersWithTasks);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Lỗi khi tải dữ liệu');
    } finally {
      setLoading(false);
    }
  };

  const handleMarkTaskCompleted = async (memberId: string) => {
    try {
      setUpdating(memberId);
      setError('');
      setSuccess('');

      const res = await adminAPI.markTaskCompleted(memberId);
      await reloadMembers();

      if (res.giftAssigned) {
        setSuccess('Đã xác nhận hoàn thành: người chơi đã nhận quà + thẻ');
      } else {
        setError(`Đã xác nhận nhưng chưa phát được quà: ${res.giftError ?? ''}. Người chơi có thể bấm "Nhận quà".`);
      }
      setTimeout(() => setSuccess(''), 3000);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Lỗi khi đánh dấu hoàn thành task');
    } finally {
      setUpdating(null);
    }
  };

  const handleToggleSystemStatus = async () => {
    try {
      setUpdatingSystemStatus(true);
      setError('');
      setSuccess('');

      const newStatus = systemStatus === 'on' ? 'off' : 'on';
      await systemAPI.updateSystemStatus(newStatus);
      setSystemStatus(newStatus);
      
      setSuccess(`Đã ${newStatus === 'on' ? 'bật' : 'tắt'} hệ thống thành công`);
      setTimeout(() => setSuccess(''), 3000);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Lỗi khi cập nhật trạng thái hệ thống');
    } finally {
      setUpdatingSystemStatus(false);
    }
  };

  const getStatusColor = (member: MemberWithTask): string => {
    // A gift counts once the member is not still doing the challenge
    // (challengers hold a gift from the moment they draw their card).
    if (member.ResultId && member.Status !== MemberStatus.TODO) {
      return styles.statusRewarded;
    }
    
    switch (member.Status) {
      case MemberStatus.PENDING:
        return styles.statusPending;
      case MemberStatus.CHOSEN:
        return styles.statusChosen;
      case MemberStatus.TODO:
        return styles.statusTodo;
      case MemberStatus.DONE:
        return styles.statusDone;
      default:
        return '';
    }
  };

  const getStatusLabel = (member: MemberWithTask): string => {
    // A gift counts once the member is not still doing the challenge
    // (challengers hold a gift from the moment they draw their card).
    if (member.ResultId && member.Status !== MemberStatus.TODO) {
      return 'Đã nhận quà';
    }
    
    switch (member.Status) {
      case MemberStatus.PENDING:
        return 'Chờ chọn';
      case MemberStatus.CHOSEN:
        return 'Đã chọn';
      case MemberStatus.TODO:
        return 'Đang làm thử thách';
      case MemberStatus.DONE:
        return 'Đã xác nhận';
      default:
        return member.Status;
    }
  };

  if (loading) {
    return (
      <div className={styles.container}>
        <div className={styles.loading}>Đang tải...</div>
      </div>
    );
  }

  if (!member?.IsAdmin) {
    return (
      <div className={styles.container}>
        <div className={styles.error}>Bạn không có quyền truy cập trang này</div>
      </div>
    );
  }

  return (
    <div className={styles.container}>
      <div className={styles.card}>
        <div className={styles.header}>
          <h1 className={styles.title}>👥 Quản Lý Members</h1>
          <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
            <button
              onClick={handleToggleSystemStatus}
              disabled={updatingSystemStatus}
              className={systemStatus === 'on' ? styles.systemOnButton : styles.systemOffButton}
              style={{
                padding: '8px 16px',
                borderRadius: '8px',
                border: 'none',
                cursor: updatingSystemStatus ? 'not-allowed' : 'pointer',
                fontWeight: 'bold',
                fontSize: '14px',
              }}
            >
              {updatingSystemStatus ? 'Đang cập nhật...' : systemStatus === 'on' ? '🟢 Hệ thống: BẬT' : '🔴 Hệ thống: TẮT'}
            </button>
            <button
              onClick={logout}
              className={styles.backButton}
            >
              🚪 Đăng xuất
            </button>
          </div>
        </div>

        {error && <div className={styles.error}>{error}</div>}
        {success && <div className={styles.success}>{success}</div>}

        <GameAdminPanel onChanged={() => reloadMembers().catch(() => undefined)} />

        <div className={styles.stats}>
          <div className={styles.statCard}>
            <div className={styles.statNumber}>{members.length}</div>
            <div className={styles.statLabel}>Tổng số members</div>
          </div>
          <div className={styles.statCard}>
            <div className={styles.statNumber}>
              {members.filter(m => m.Status === MemberStatus.DONE).length}
            </div>
            <div className={styles.statLabel}>Đã xác nhận thử thách</div>
          </div>
          <div className={styles.statCard}>
            <div className={styles.statNumber}>
              {members.filter(m => m.ResultId && m.Status !== MemberStatus.TODO).length}
            </div>
            <div className={styles.statLabel}>Đã nhận quà</div>
          </div>
        </div>

        <div className={styles.tableContainer}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>UUID</th>
                <th>Tên</th>
                <th>Trạng thái</th>
                <th>Loại thẻ</th>
                <th>Lựa chọn</th>
                <th>Thông tin Task</th>
                <th>Hành động</th>
              </tr>
            </thead>
            <tbody>
              {members.map((m) => (
                <tr key={m.id}>
                  <td className={styles.uuidCell}>{m.UUID}</td>
                  <td>{m.Name}</td>
                  <td>
                    <span className={`${styles.statusBadge} ${getStatusColor(m)}`}>
                      {getStatusLabel(m)}
                    </span>
                  </td>
                  <td>
                    {m.CardType ? (
                      <>
                        {CARD_INFO[m.CardType].emoji} {m.CardType}
                        {m.Status !== MemberStatus.DONE && (
                          <span style={{ color: '#999' }}> (chờ xác nhận)</span>
                        )}
                      </>
                    ) : (
                      '-'
                    )}
                  </td>
                  <td>
                    {m.ChosenTaskType === 2
                      ? '🎁 Nhận quà ngay'
                      : m.ChosenTaskType === 1
                        ? '🎴 Thẻ + thử thách'
                        : '-'}
                  </td>
                  <td className={styles.taskDetailsCell}>
                    {m.taskDetails ? (
                      <div className={styles.taskInfo}>
                        <div className={styles.taskDescription}>{m.taskDetails.descriptions}</div>
                        <div className={styles.taskType}>Loại: {m.taskDetails.TaskType}</div>
                      </div>
                    ) : (
                      <div className={styles.noTask}>-</div>
                    )}
                  </td>
                  <td>
                    {m.Status === MemberStatus.TODO && (
                      <button
                        onClick={() => handleMarkTaskCompleted(m.id)}
                        disabled={updating === m.id}
                        className={styles.completeButton}
                      >
                        {updating === m.id ? 'Đang cập nhật...' : 'Xác nhận hoàn thành'}
                      </button>
                    )}
                    {m.Status !== MemberStatus.TODO && (
                      <span className={styles.noAction}>-</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

