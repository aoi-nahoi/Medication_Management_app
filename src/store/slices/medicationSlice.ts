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
}

const initialState: MedicationState = {
  medications: [],
  loading: false,
  error: null,
};

// 非同期アクション
export const fetchMedications = createAsyncThunk(
  'medication/fetchMedications',
  async (userId: string) => {
    const q = query(collection(db, 'medications'), where('userId', '==', userId));
    const querySnapshot = await getDocs(q);
    const medications: Medication[] = [];
    querySnapshot.forEach((doc) => {
      medications.push({ id: doc.id, ...doc.data() } as Medication);
    });
    return medications;
  }
);

export const addMedication = createAsyncThunk(
  'medication/addMedication',
  async (medication: Omit<Medication, 'id' | 'createdAt' | 'updatedAt'>) => {
    const now = new Date().toISOString();
    const medicationData = {
      ...medication,
      createdAt: now,
      updatedAt: now,
    };
    const docRef = await addDoc(collection(db, 'medications'), medicationData);
    return { id: docRef.id, ...medicationData };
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
