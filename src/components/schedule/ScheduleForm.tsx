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
  FormControlLabel,
  Checkbox,
  FormGroup,
  Chip,
  Alert,
  CircularProgress,
} from '@mui/material';
import { ArrowBack as ArrowBackIcon } from '@mui/icons-material';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { addSchedule, updateSchedule, fetchSchedules } from '../../store/slices/scheduleSlice';
import { fetchMedications } from '../../store/slices/medicationSlice';
import { Schedule } from '../../store/slices/scheduleSlice';
import { Medication } from '../../store/slices/medicationSlice';

const ScheduleForm: React.FC = () => {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const dispatch = useAppDispatch();
  const { schedules, loading: schedulesLoading } = useAppSelector((state) => state.schedule);
  const { medications, loading: medicationsLoading } = useAppSelector((state) => state.medication);
  const { user } = useAppSelector((state) => state.auth);

  const [formData, setFormData] = useState<Partial<Schedule>>({
    medicationId: '',
    medicationName: '',
    dosage: '',
    unit: '',
    time: '08:00',
    days: ['monday'],
    startDate: new Date().toISOString().split('T')[0],
    endDate: '',
    isActive: true,
  });

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const isEditing = Boolean(id);

  const dayOptions = [
    { value: 'monday', label: '月曜日' },
    { value: 'tuesday', label: '火曜日' },
    { value: 'wednesday', label: '水曜日' },
    { value: 'thursday', label: '木曜日' },
    { value: 'friday', label: '金曜日' },
    { value: 'saturday', label: '土曜日' },
    { value: 'sunday', label: '日曜日' },
    { value: 'daily', label: '毎日' },
  ];

  useEffect(() => {
    if (user) {
      dispatch(fetchMedications(user.uid));
      if (isEditing) {
        dispatch(fetchSchedules(user.uid));
      }
    }
  }, [dispatch, user, isEditing]);

  useEffect(() => {
    if (isEditing && id && schedules.length > 0) {
      const schedule = schedules.find(s => s.id === id);
      if (schedule) {
        setFormData({
          medicationId: schedule.medicationId,
          medicationName: schedule.medicationName,
          dosage: schedule.dosage,
          unit: schedule.unit,
          time: schedule.time,
          days: schedule.days,
          startDate: schedule.startDate.split('T')[0],
          endDate: schedule.endDate ? schedule.endDate.split('T')[0] : '',
          isActive: schedule.isActive,
        });
      }
    }
  }, [id, schedules, isEditing]);

  const validateForm = () => {
    const newErrors: Record<string, string> = {};

    if (!formData.medicationId) {
      newErrors.medicationId = '薬を選択してください';
    }
    if (!formData.time) {
      newErrors.time = '服薬時間を設定してください';
    }
    if (!formData.days || formData.days.length === 0) {
      newErrors.days = '服薬日を選択してください';
    }
    if (!formData.startDate) {
      newErrors.startDate = '開始日は必須です';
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
      console.log('Submitting schedule form:', formData);
      
      let result;
      if (isEditing && id) {
        result = await dispatch(updateSchedule({
          id,
          userId: user.uid,
          ...formData,
        } as Schedule)).unwrap();
        console.log('Schedule updated successfully:', result);
      } else {
        result = await dispatch(addSchedule({
          userId: user.uid,
          ...formData,
        } as Omit<Schedule, 'id' | 'createdAt' | 'updatedAt'>)).unwrap();
        console.log('Schedule added successfully:', result);
      }
      
      // 成功時の処理
      console.log('Operation successful, navigating to schedules page');
      setIsSubmitting(false);
      
      // 即座にページ遷移
      navigate('/schedules');
      
    } catch (error: any) {
      console.error('スケジュールの保存に失敗しました:', error);
      setSubmitError(error.message || 'スケジュールの保存に失敗しました。Firebaseの設定を確認してください。');
      setIsSubmitting(false);
    }
  };

  const handleInputChange = (field: keyof Schedule, value: any) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: '' }));
    }
  };

  const handleMedicationChange = (medicationId: string) => {
    const medication = medications.find(m => m.id === medicationId);
    if (medication) {
      setFormData(prev => ({
        ...prev,
        medicationId,
        medicationName: medication.name,
        dosage: medication.dosage,
        unit: medication.unit,
      }));
    }
  };

  const handleDayChange = (day: string, checked: boolean) => {
    if (day === 'daily') {
      // 毎日が選択された場合、他の日をクリア
      setFormData(prev => ({ ...prev, days: checked ? ['daily'] : [] }));
    } else {
      // 個別の日が選択された場合、毎日をクリア
      setFormData(prev => ({
        ...prev,
        days: checked
          ? [...(prev.days || []).filter(d => d !== 'daily'), day]
          : (prev.days || []).filter(d => d !== day),
      }));
    }
  };

  if (schedulesLoading || medicationsLoading) {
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
          onClick={() => navigate('/schedules')}
          sx={{ mb: 2 }}
        >
          戻る
        </Button>
                  <Typography variant="h4" gutterBottom>
            {isEditing ? '服薬スケジュールを編集' : '新しい服薬スケジュールを作成'}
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
              <FormControl fullWidth error={!!errors.medicationId}>
                <InputLabel>薬を選択</InputLabel>
                <Select
                  value={formData.medicationId || ''}
                  label="薬を選択"
                  onChange={(e) => handleMedicationChange(e.target.value)}
                  required
                >
                  {medications.map((medication) => (
                    <MenuItem key={medication.id} value={medication.id}>
                      {medication.name} ({medication.dosage} {medication.unit})
                    </MenuItem>
                  ))}
                </Select>
                {errors.medicationId && (
                  <Typography variant="caption" color="error">
                    {errors.medicationId}
                  </Typography>
                )}
              </FormControl>
            </Grid>

            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="服薬量"
                value={formData.dosage || ''}
                InputProps={{ readOnly: true }}
                helperText="薬の情報から自動設定されます"
              />
            </Grid>

            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="単位"
                value={formData.unit || ''}
                InputProps={{ readOnly: true }}
                helperText="薬の情報から自動設定されます"
              />
            </Grid>

            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="服薬時間"
                type="time"
                value={formData.time || ''}
                onChange={(e) => handleInputChange('time', e.target.value)}
                error={!!errors.time}
                helperText={errors.time}
                InputLabelProps={{ shrink: true }}
                required
              />
            </Grid>

            <Grid item xs={12} sm={6}>
              <FormControlLabel
                control={
                  <Checkbox
                    checked={formData.isActive || false}
                    onChange={(e) => handleInputChange('isActive', e.target.checked)}
                  />
                }
                label="スケジュールを有効にする"
              />
            </Grid>

            <Grid item xs={12}>
              <Typography variant="h6" gutterBottom>
                服薬日
              </Typography>
              <FormGroup row>
                {dayOptions.map((day) => (
                  <FormControlLabel
                    key={day.value}
                    control={
                      <Checkbox
                        checked={(formData.days || []).includes(day.value)}
                        onChange={(e) => handleDayChange(day.value, e.target.checked)}
                      />
                    }
                    label={day.label}
                  />
                ))}
              </FormGroup>
              {errors.days && (
                <Typography variant="caption" color="error">
                  {errors.days}
                </Typography>
              )}
            </Grid>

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
              <Box sx={{ display: 'flex', gap: 2, justifyContent: 'flex-end' }}>
                <Button
                  variant="outlined"
                  onClick={() => navigate('/schedules')}
                  disabled={schedulesLoading}
                >
                  キャンセル
                </Button>
                <Button
                  type="submit"
                  variant="contained"
                  disabled={schedulesLoading || isSubmitting}
                >
                  {isSubmitting ? <CircularProgress size={24} /> : (isEditing ? '更新' : '作成')}
                </Button>
              </Box>
            </Grid>
          </Grid>
        </Box>
      </Paper>
    </Container>
  );
};

export default ScheduleForm;
