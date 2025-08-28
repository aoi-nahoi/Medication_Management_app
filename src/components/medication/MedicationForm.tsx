import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  Container,
  Paper,
  TextField,
  Button,
  Typography,
  Box,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Grid,
  Alert,
  CircularProgress,
} from '@mui/material';
import { ArrowBack as ArrowBackIcon } from '@mui/icons-material';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { addMedication, updateMedication, fetchMedications } from '../../store/slices/medicationSlice';
import { Medication } from '../../store/slices/medicationSlice';

const MedicationForm: React.FC = () => {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const dispatch = useAppDispatch();
  const { medications, loading } = useAppSelector((state) => state.medication);
  const { user } = useAppSelector((state) => state.auth);

  const [formData, setFormData] = useState<Partial<Medication>>({
    name: '',
    dosage: '',
    unit: '',
    frequency: 'daily',
    customFrequency: '',
    startDate: new Date().toISOString().split('T')[0],
    endDate: '',
    notes: '',
  });

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const isEditing = Boolean(id);

  useEffect(() => {
    if (isEditing && id) {
      const medication = medications.find(m => m.id === id);
      if (medication) {
        setFormData({
          name: medication.name,
          dosage: medication.dosage,
          unit: medication.unit,
          frequency: medication.frequency,
          customFrequency: medication.customFrequency || '',
          startDate: medication.startDate.split('T')[0],
          endDate: medication.endDate ? medication.endDate.split('T')[0] : '',
          notes: medication.notes || '',
        });
      }
    }
  }, [id, medications, isEditing]);

  const validateForm = () => {
    const newErrors: Record<string, string> = {};

    if (!formData.name?.trim()) {
      newErrors.name = '薬の名前は必須です';
    }
    if (!formData.dosage?.trim()) {
      newErrors.dosage = '服薬量は必須です';
    }
    if (!formData.unit?.trim()) {
      newErrors.unit = '単位は必須です';
    }
    if (!formData.startDate) {
      newErrors.startDate = '開始日は必須です';
    }
    if (formData.frequency === 'custom' && !formData.customFrequency?.trim()) {
      newErrors.customFrequency = 'カスタム頻度を入力してください';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validateForm() || !user) return;

    setIsSubmitting(true);
    setSubmitError(null);

    try {
      console.log('Submitting medication form:', formData);
      
      let result;
      if (isEditing && id) {
        result = await dispatch(updateMedication({
          id,
          userId: user.uid,
          ...formData,
        } as Medication)).unwrap();
        console.log('Medication updated successfully:', result);
      } else {
        result = await dispatch(addMedication({
          userId: user.uid,
          ...formData,
        } as Omit<Medication, 'id' | 'createdAt' | 'updatedAt'>)).unwrap();
        console.log('Medication added successfully:', result);
      }
      
      // 成功時の処理
      console.log('Operation successful, navigating to medications page');
      setIsSubmitting(false);
      
      // 即座にページ遷移
      navigate('/medications');
      
    } catch (error: any) {
      console.error('薬の保存に失敗しました:', error);
      setSubmitError(error.message || '薬の保存に失敗しました。Firebaseの設定を確認してください。');
      setIsSubmitting(false);
    }
  };

  const handleInputChange = (field: keyof Medication, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: '' }));
    }
  };

  if (loading) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" minHeight="400px">
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Container maxWidth="md">
      <Box sx={{ mb: 3 }}>
        <Button
          startIcon={<ArrowBackIcon />}
          onClick={() => navigate('/medications')}
          sx={{ mb: 2 }}
        >
          戻る
        </Button>
                  <Typography variant="h4" gutterBottom>
            {isEditing ? '薬の情報を編集' : '新しい薬を登録'}
          </Typography>
        </Box>

        {submitError && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {submitError}
          </Alert>
        )}

        <Paper sx={{ p: 3 }}>
          <Box component="form" onSubmit={handleSubmit}>
          <Grid container spacing={3}>
            <Grid item xs={12}>
              <TextField
                fullWidth
                label="薬の名前"
                value={formData.name || ''}
                onChange={(e) => handleInputChange('name', e.target.value)}
                error={!!errors.name}
                helperText={errors.name}
                required
              />
            </Grid>

            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="服薬量"
                value={formData.dosage || ''}
                onChange={(e) => handleInputChange('dosage', e.target.value)}
                error={!!errors.dosage}
                helperText={errors.dosage}
                required
              />
            </Grid>

            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="単位"
                value={formData.unit || ''}
                onChange={(e) => handleInputChange('unit', e.target.value)}
                error={!!errors.unit}
                helperText={errors.unit}
                placeholder="例: mg, 錠, ml"
                required
              />
            </Grid>

            <Grid item xs={12} sm={6}>
              <FormControl fullWidth>
                <InputLabel>服薬頻度</InputLabel>
                <Select
                  value={formData.frequency || 'daily'}
                  label="服薬頻度"
                  onChange={(e) => handleInputChange('frequency', e.target.value)}
                >
                  <MenuItem value="daily">毎日</MenuItem>
                  <MenuItem value="everyOtherDay">隔日</MenuItem>
                  <MenuItem value="weekly">毎週</MenuItem>
                  <MenuItem value="custom">カスタム</MenuItem>
                </Select>
              </FormControl>
            </Grid>

            {formData.frequency === 'custom' && (
              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth
                  label="カスタム頻度"
                  value={formData.customFrequency || ''}
                  onChange={(e) => handleInputChange('customFrequency', e.target.value)}
                  error={!!errors.customFrequency}
                  helperText={errors.customFrequency || '例: 週3回、月2回など'}
                  required
                />
              </Grid>
            )}

            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="開始日"
                type="date"
                value={formData.startDate || ''}
                onChange={(e) => handleInputChange('startDate', e.target.value)}
                error={!!errors.startDate}
                helperText={errors.startDate}
                InputLabelProps={{ shrink: true }}
                required
              />
            </Grid>

            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="終了日（オプション）"
                type="date"
                value={formData.endDate || ''}
                onChange={(e) => handleInputChange('endDate', e.target.value)}
                InputLabelProps={{ shrink: true }}
                helperText="継続服用の場合は空欄にしてください"
              />
            </Grid>

            <Grid item xs={12}>
              <TextField
                fullWidth
                label="メモ（オプション）"
                multiline
                rows={3}
                value={formData.notes || ''}
                onChange={(e) => handleInputChange('notes', e.target.value)}
                placeholder="服用時の注意事項や副作用など"
              />
            </Grid>

            <Grid item xs={12}>
              <Box sx={{ display: 'flex', gap: 2, justifyContent: 'flex-end' }}>
                <Button
                  variant="outlined"
                  onClick={() => navigate('/medications')}
                  disabled={loading}
                >
                  キャンセル
                </Button>
                <Button
                  type="submit"
                  variant="contained"
                  disabled={loading || isSubmitting}
                >
                  {isSubmitting ? <CircularProgress size={24} /> : (isEditing ? '更新' : '登録')}
                </Button>
              </Box>
            </Grid>
          </Grid>
        </Box>
      </Paper>
    </Container>
  );
};

export default MedicationForm;
