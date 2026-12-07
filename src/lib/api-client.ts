import api from './api';
import {
  Member,
  Task,
  Result,
  ChosenTaskType,
  Slots,
  SelectOption,
  PublicState,
  MyState,
  AdminOverview,
  ActionSource,
  ActionType,
  GameAction,
  SurpriseChallenge,
} from './types';

export const authAPI = {
  login: async (uuid: string) => {
    const response = await api.post('/auth/login', { UUID: uuid });
    return response.data;
  },
  logout: async () => {
    await api.post('/auth/logout');
  },
};

export const membersAPI = {
  getMemberInfo: async (): Promise<Member> => {
    const response = await api.get('/members/me');
    return response.data;
  },
  getAllMembers: async (): Promise<Member[]> => {
    const response = await api.get('/members/all');
    return response.data;
  },
  updateMemberStatus: async (memberId: string, status: string) => {
    const response = await api.post('/members/update-status', { memberId, status });
    return response.data;
  },
  updateCardStatus: async (memberId: string, cardStatus: boolean) => {
    const response = await api.post('/members/update-card-status', { memberId, cardStatus });
    return response.data;
  },
};

export const tasksAPI = {
  getOpenTasks: async (): Promise<Task[]> => {
    const response = await api.get('/tasks');
    return response.data;
  },
  getAllTasks: async (): Promise<Task[]> => {
    const response = await api.get('/tasks/all');
    return response.data;
  },
  getTaskDetails: async (id: string): Promise<Task> => {
    const response = await api.get(`/tasks/${id}`);
    return response.data;
  },
};

export const resultsAPI = {
  getResultDetails: async (id: string): Promise<Result> => {
    const response = await api.get(`/results/${id}`);
    return response.data;
  },
  randomResult: async (chosenTaskType: ChosenTaskType): Promise<Result> => {
    const response = await api.post('/results/random', { ChosenTaskType: chosenTaskType });
    return response.data;
  },
};

export const adminAPI = {
  markTaskCompleted: async (
    memberId: string,
  ): Promise<{ giftAssigned: boolean; giftError?: string }> => {
    const response = await api.post('/admin/mark-task-completed', { memberId });
    return response.data;
  },
};

export const systemAPI = {
  getSystemStatus: async (): Promise<{ status: 'on' | 'off' }> => {
    const response = await api.get('/system/status');
    return response.data;
  },
  updateSystemStatus: async (status: 'on' | 'off'): Promise<{ status: 'on' | 'off', message: string }> => {
    const response = await api.post('/system/status', { status });
    return response.data;
  },
};


export const gameAPI = {
  getPublicState: async (): Promise<PublicState> => {
    const response = await api.get('/game/public');
    return response.data;
  },
  getSlots: async (): Promise<Slots> => {
    const response = await api.get('/game/slots');
    return response.data;
  },
  select: async (
    option: SelectOption,
  ): Promise<{ option: SelectOption; cardType?: string; task?: Task | null }> => {
    const response = await api.post('/game/select', { option });
    return response.data;
  },
  getMyState: async (): Promise<MyState> => {
    const response = await api.get('/game/me');
    return response.data;
  },
  useAbility: async (body: {
    source: ActionSource;
    type: ActionType;
    targetId?: string;
    targetActionId?: string;
    surpriseId?: string;
  }): Promise<GameAction> => {
    const response = await api.post('/game/actions', body);
    return response.data;
  },
};

export const gameAdminAPI = {
  getOverview: async (): Promise<AdminOverview> => {
    const response = await api.get('/game/admin/overview');
    return response.data;
  },
  startPower: async (force = false) => {
    const response = await api.post('/game/admin/power/start', { force });
    return response.data;
  },
  startSurprise: async () => {
    const response = await api.post('/game/admin/surprise/start');
    return response.data;
  },
  endGame: async () => {
    const response = await api.post('/game/admin/end');
    return response.data;
  },
  reset: async () => {
    const response = await api.post('/game/admin/reset', { confirm: 'RESET' });
    return response.data;
  },
  cancelAction: async (id: string) => {
    const response = await api.post(`/game/admin/actions/${id}/cancel`);
    return response.data;
  },
  spinSurprise: async (): Promise<SurpriseChallenge> => {
    const response = await api.post('/game/admin/surprise/spin');
    return response.data;
  },
  completeSurprise: async (id: string): Promise<SurpriseChallenge> => {
    const response = await api.post(`/game/admin/surprise/${id}/complete`);
    return response.data;
  },
  skipSurprise: async (id: string): Promise<SurpriseChallenge> => {
    const response = await api.post(`/game/admin/surprise/${id}/skip`);
    return response.data;
  },
};
