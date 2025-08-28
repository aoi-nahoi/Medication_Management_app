import { createSlice, createAsyncThunk, PayloadAction } from '@reduxjs/toolkit';
import { 
  collection, 
  addDoc, 
  updateDoc, 
  deleteDoc, 
  doc, 
  getDocs, 
  query, 
  where 
} from 'firebase/firestore';
import { db } from '../../firebase/config';

export interface Schedule {
  id?: string;
  userId: string;
  medicationId: string;
  medicationName: string;
  dosage: string;
  unit: string;
  time: string; // HH:mm形式
  days: string[]; // ['monday', 'tuesday', ...] または ['daily']
  startDate: string;
  endDate?: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

interface ScheduleState {
  schedules: Schedule[];
  loading: boolean;
  error: string | null;
}

const initialState: ScheduleState = {
  schedules: [],
  loading: false,
  error: null,
};

// 非同期アクション
export const fetchSchedules = createAsyncThunk(
  'schedule/fetchSchedules',
  async (userId: string, { getState }) => {
    console.log('Fetching schedules for user:', userId);
    const q = query(collection(db, 'schedules'), where('userId', '==', userId));
    const querySnapshot = await getDocs(q);
    const schedules: Schedule[] = [];
    querySnapshot.forEach((doc) => {
      schedules.push({ id: doc.id, ...doc.data() } as Schedule);
    });
    console.log('Fetched schedules count:', schedules.length);
    return schedules;
  }
);

export const addSchedule = createAsyncThunk(
  'schedule/addSchedule',
  async (schedule: Omit<Schedule, 'id' | 'createdAt' | 'updatedAt'>) => {
    try {
      console.log('Adding schedule:', schedule);
      const now = new Date().toISOString();
      const scheduleData = {
        ...schedule,
        createdAt: now,
        updatedAt: now,
      };
      console.log('Schedule data to save:', scheduleData);
      const docRef = await addDoc(collection(db, 'schedules'), scheduleData);
      console.log('Schedule added successfully with ID:', docRef.id);
      return { id: docRef.id, ...scheduleData };
    } catch (error) {
      console.error('Error adding schedule:', error);
      throw error;
    }
  }
);

export const updateSchedule = createAsyncThunk(
  'schedule/updateSchedule',
  async (schedule: Schedule) => {
    if (!schedule.id) throw new Error('スケジュールのIDがありません');
    const { id, ...scheduleData } = schedule;
    const now = new Date().toISOString();
    await updateDoc(doc(db, 'schedules', id), {
      ...scheduleData,
      updatedAt: now,
    });
    return { ...schedule, updatedAt: now };
  }
);

export const deleteSchedule = createAsyncThunk(
  'schedule/deleteSchedule',
  async (scheduleId: string) => {
    await deleteDoc(doc(db, 'schedules', scheduleId));
    return scheduleId;
  }
);

export const toggleScheduleActive = createAsyncThunk(
  'schedule/toggleActive',
  async ({ scheduleId, isActive }: { scheduleId: string; isActive: boolean }) => {
    const now = new Date().toISOString();
    await updateDoc(doc(db, 'schedules', scheduleId), {
      isActive,
      updatedAt: now,
    });
    return { scheduleId, isActive, updatedAt: now };
  }
);

const scheduleSlice = createSlice({
  name: 'schedule',
  initialState,
  reducers: {
    clearError: (state) => {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      // スケジュールの取得
      .addCase(fetchSchedules.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchSchedules.fulfilled, (state, action) => {
        state.loading = false;
        state.schedules = action.payload;
        state.error = null;
      })
      .addCase(fetchSchedules.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message || 'スケジュールの取得に失敗しました';
      })
      // スケジュールの追加
      .addCase(addSchedule.fulfilled, (state, action) => {
        state.schedules.push(action.payload);
      })
      .addCase(addSchedule.rejected, (state, action) => {
        state.error = action.error.message || 'スケジュールの追加に失敗しました';
      })
      // スケジュールの更新
      .addCase(updateSchedule.fulfilled, (state, action) => {
        const index = state.schedules.findIndex(s => s.id === action.payload.id);
        if (index !== -1) {
          state.schedules[index] = action.payload;
        }
      })
      .addCase(updateSchedule.rejected, (state, action) => {
        state.error = action.error.message || 'スケジュールの更新に失敗しました';
      })
      // スケジュールの削除
      .addCase(deleteSchedule.fulfilled, (state, action) => {
        state.schedules = state.schedules.filter(s => s.id !== action.payload);
      })
      .addCase(deleteSchedule.rejected, (state, action) => {
        state.error = action.error.message || 'スケジュールの削除に失敗しました';
      })
      // スケジュールの有効/無効切り替え
      .addCase(toggleScheduleActive.fulfilled, (state, action) => {
        const index = state.schedules.findIndex(s => s.id === action.payload.scheduleId);
        if (index !== -1) {
          state.schedules[index].isActive = action.payload.isActive;
          state.schedules[index].updatedAt = action.payload.updatedAt;
        }
      });
  },
});

export const { clearError } = scheduleSlice.actions;
export default scheduleSlice.reducer;
