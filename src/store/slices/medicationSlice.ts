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

export interface Medication {
  id?: string;
  userId: string;
  name: string;
  dosage: string;
  unit: string;
  frequency: 'daily' | 'everyOtherDay' | 'weekly' | 'custom';
  customFrequency?: string;
  startDate: string;
  endDate?: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

interface MedicationState {
  medications: Medication[];
  loading: boolean;
  error: string | null;
  lastFetched: number | null;
}

const initialState: MedicationState = {
  medications: [],
  loading: false,
  error: null,
  lastFetched: null,
};

// 非同期アクション
export const fetchMedications = createAsyncThunk(
  'medication/fetchMedications',
  async (userId: string, { getState }) => {
    const state = getState() as any;
    const lastFetched = state.medication.lastFetched;
    const now = Date.now();
    
    // 5分以内に取得済みの場合はスキップ（ただし、データが空の場合は除く）
    if (lastFetched && (now - lastFetched) < 5 * 60 * 1000 && state.medication.medications.length > 0) {
      console.log('Medications recently fetched, skipping fetch');
      return state.medication.medications;
    }

    console.log('Fetching medications for user:', userId);
    const q = query(collection(db, 'medications'), where('userId', '==', userId));
    const querySnapshot = await getDocs(q);
    const medications: Medication[] = [];
    querySnapshot.forEach((doc) => {
      medications.push({ id: doc.id, ...doc.data() } as Medication);
    });
    console.log('Fetched medications count:', medications.length);
    return medications;
  }
);

export const addMedication = createAsyncThunk(
  'medication/addMedication',
  async (medication: Omit<Medication, 'id' | 'createdAt' | 'updatedAt'>) => {
    try {
      console.log('Adding medication:', medication);
      const now = new Date().toISOString();
      const medicationData = {
        ...medication,
        createdAt: now,
        updatedAt: now,
      };
      console.log('Medication data to save:', medicationData);
      const docRef = await addDoc(collection(db, 'medications'), medicationData);
      console.log('Medication added successfully with ID:', docRef.id);
      return { id: docRef.id, ...medicationData };
    } catch (error) {
      console.error('Error adding medication:', error);
      throw error;
    }
  }
);

export const updateMedication = createAsyncThunk(
  'medication/updateMedication',
  async (medication: Medication) => {
    if (!medication.id) throw new Error('薬のIDがありません');
    const { id, ...medicationData } = medication;
    const now = new Date().toISOString();
    await updateDoc(doc(db, 'medications', id), {
      ...medicationData,
      updatedAt: now,
    });
    return { ...medication, updatedAt: now };
  }
);

export const deleteMedication = createAsyncThunk(
  'medication/deleteMedication',
  async (medicationId: string) => {
    await deleteDoc(doc(db, 'medications', medicationId));
    return medicationId;
  }
);

const medicationSlice = createSlice({
  name: 'medication',
  initialState,
  reducers: {
    clearError: (state) => {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      // 薬の取得
      .addCase(fetchMedications.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchMedications.fulfilled, (state, action) => {
        state.loading = false;
        state.medications = action.payload;
        state.error = null;
        state.lastFetched = Date.now();
      })
      .addCase(fetchMedications.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message || '薬の情報の取得に失敗しました';
      })
      // 薬の追加
      .addCase(addMedication.fulfilled, (state, action) => {
        state.medications.push(action.payload);
      })
      .addCase(addMedication.rejected, (state, action) => {
        state.error = action.error.message || '薬の追加に失敗しました';
      })
      // 薬の更新
      .addCase(updateMedication.fulfilled, (state, action) => {
        const index = state.medications.findIndex(m => m.id === action.payload.id);
        if (index !== -1) {
          state.medications[index] = action.payload;
        }
      })
      .addCase(updateMedication.rejected, (state, action) => {
        state.error = action.error.message || '薬の更新に失敗しました';
      })
      // 薬の削除
      .addCase(deleteMedication.fulfilled, (state, action) => {
        state.medications = state.medications.filter(m => m.id !== action.payload);
      })
      .addCase(deleteMedication.rejected, (state, action) => {
        state.error = action.error.message || '薬の削除に失敗しました';
      });
  },
});

export const { clearError } = medicationSlice.actions;
export default medicationSlice.reducer;
