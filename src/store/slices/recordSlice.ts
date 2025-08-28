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

export interface Record {
  id?: string;
  userId: string;
  scheduleId: string;
  medicationName: string;
  dosage: string;
  unit: string;
  scheduledTime: string;
  actualTime?: string;
  date: string; // YYYY-MM-DD形式
  status: 'taken' | 'skipped' | 'missed';
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

interface RecordState {
  records: Record[];
  loading: boolean;
  error: string | null;
}

const initialState: RecordState = {
  records: [],
  loading: false,
  error: null,
};

// 非同期アクション
export const fetchRecords = createAsyncThunk(
  'record/fetchRecords',
  async ({ userId, startDate, endDate }: { userId: string; startDate: string; endDate: string }, { getState }) => {
    console.log('Fetching records for user:', userId, 'from', startDate, 'to', endDate);
    const q = query(
      collection(db, 'records'), 
      where('userId', '==', userId),
      where('date', '>=', startDate),
      where('date', '<=', endDate)
    );
    const querySnapshot = await getDocs(q);
    const records: Record[] = [];
    querySnapshot.forEach((doc) => {
      records.push({ id: doc.id, ...doc.data() } as Record);
    });
    console.log('Fetched records count:', records.length);
    return records;
  }
);

export const addRecord = createAsyncThunk(
  'record/addRecord',
  async (record: Omit<Record, 'id' | 'createdAt' | 'updatedAt'>) => {
    const now = new Date().toISOString();
    const recordData = {
      ...record,
      createdAt: now,
      updatedAt: now,
    };
    const docRef = await addDoc(collection(db, 'records'), recordData);
    return { id: docRef.id, ...recordData };
  }
);

export const updateRecord = createAsyncThunk(
  'record/updateRecord',
  async (record: Record) => {
    if (!record.id) throw new Error('記録のIDがありません');
    const { id, ...recordData } = record;
    const now = new Date().toISOString();
    await updateDoc(doc(db, 'records', id), {
      ...recordData,
      updatedAt: now,
    });
    return { ...record, updatedAt: now };
  }
);

export const deleteRecord = createAsyncThunk(
  'record/deleteRecord',
  async (recordId: string) => {
    await deleteDoc(doc(db, 'records', recordId));
    return recordId;
  }
);

export const markAsTaken = createAsyncThunk(
  'record/markAsTaken',
  async ({ recordId, actualTime }: { recordId: string; actualTime: string }) => {
    try {
      console.log('Marking record as taken:', recordId);
      const now = new Date().toISOString();
      await updateDoc(doc(db, 'records', recordId), {
        status: 'taken',
        actualTime,
        updatedAt: now,
      });
      console.log('Record marked as taken successfully');
      return { recordId, status: 'taken' as const, actualTime, updatedAt: now };
    } catch (error) {
      console.error('Error marking record as taken:', error);
      throw error;
    }
  }
);

export const markAsSkipped = createAsyncThunk(
  'record/markAsSkipped',
  async (recordId: string) => {
    const now = new Date().toISOString();
    await updateDoc(doc(db, 'records', recordId), {
      status: 'skipped',
      updatedAt: now,
    });
    return { recordId, status: 'skipped' as const, updatedAt: now };
  }
);

const recordSlice = createSlice({
  name: 'record',
  initialState,
  reducers: {
    clearError: (state) => {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      // 記録の取得
      .addCase(fetchRecords.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchRecords.fulfilled, (state, action) => {
        state.loading = false;
        state.records = action.payload;
        state.error = null;
      })
      .addCase(fetchRecords.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message || '記録の取得に失敗しました';
      })
      // 記録の追加
      .addCase(addRecord.fulfilled, (state, action) => {
        state.records.push(action.payload);
      })
      .addCase(addRecord.rejected, (state, action) => {
        state.error = action.error.message || '記録の追加に失敗しました';
      })
      // 記録の更新
      .addCase(updateRecord.fulfilled, (state, action) => {
        const index = state.records.findIndex(r => r.id === action.payload.id);
        if (index !== -1) {
          state.records[index] = action.payload;
        }
      })
      .addCase(updateRecord.rejected, (state, action) => {
        state.error = action.error.message || '記録の更新に失敗しました';
      })
      // 記録の削除
      .addCase(deleteRecord.fulfilled, (state, action) => {
        state.records = state.records.filter(r => r.id !== action.payload);
      })
      .addCase(deleteRecord.rejected, (state, action) => {
        state.error = action.error.message || '記録の削除に失敗しました';
      })
      // 服薬済みマーク
      .addCase(markAsTaken.fulfilled, (state, action) => {
        const index = state.records.findIndex(r => r.id === action.payload.recordId);
        if (index !== -1) {
          state.records[index].status = action.payload.status as 'taken' | 'skipped' | 'missed';
          state.records[index].actualTime = action.payload.actualTime;
          state.records[index].updatedAt = action.payload.updatedAt;
        }
      })
      // スキップマーク
      .addCase(markAsSkipped.fulfilled, (state, action) => {
        const index = state.records.findIndex(r => r.id === action.payload.recordId);
        if (index !== -1) {
          state.records[index].status = action.payload.status as 'taken' | 'skipped' | 'missed';
          state.records[index].updatedAt = action.payload.updatedAt;
        }
      });
  },
});

export const { clearError } = recordSlice.actions;
export default recordSlice.reducer;
