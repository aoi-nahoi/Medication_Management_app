import React, { useEffect, useState, useMemo, useCallback } from 'react';
import {
  Grid,
  Paper,
  Typography,
  Box,
  Card,
  CardContent,
  CardActions,
  Button,
  Chip,
  LinearProgress,
  Alert,
} from '@mui/material';
import {
  Add as AddIcon,
  CheckCircle as CheckCircleIcon,
  Schedule as ScheduleIcon,
  Medication as MedicationIcon,
} from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { fetchMedications } from '../../store/slices/medicationSlice';
import { fetchSchedules } from '../../store/slices/scheduleSlice';
import { fetchRecords, addRecord, markAsTaken } from '../../store/slices/recordSlice';
import { format, startOfWeek, endOfWeek, isToday } from 'date-fns';
import { ja } from 'date-fns/locale';
import FirebaseTest from '../debug/FirebaseTest';
import PerformanceMonitor from '../debug/PerformanceMonitor';

const Dashboard: React.FC = () => {
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const { user } = useAppSelector((state) => state.auth);
  const { medications, loading: medicationsLoading } = useAppSelector((state) => state.medication);
  const { schedules, loading: schedulesLoading } = useAppSelector((state) => state.schedule);
  const { records, loading: recordsLoading } = useAppSelector((state) => state.record);

  const [todayRecords, setTodayRecords] = useState<any[]>([]);
  const [completionRate, setCompletionRate] = useState(0);

  useEffect(() => {
    if (user) {
      dispatch(fetchMedications(user.uid));
      dispatch(fetchSchedules(user.uid));
      
      const startDate = format(startOfWeek(new Date()), 'yyyy-MM-dd');
      const endDate = format(endOfWeek(new Date()), 'yyyy-MM-dd');
      dispatch(fetchRecords({ userId: user.uid, startDate, endDate }));
    }
  }, [dispatch, user]);

  // 今日の日付をメモ化
  const today = useMemo(() => format(new Date(), 'yyyy-MM-dd'), []);
  const todayDayOfWeek = useMemo(() => format(new Date(), 'EEEE', { locale: ja }).toLowerCase(), []);

  // 今日のスケジュールと記録をメモ化
  const todayData = useMemo(() => {
    console.log('Calculating today data:', { records: records.length, schedules: schedules.length, today, todayDayOfWeek });
    
    if (schedules.length === 0) {
      console.log('No schedules available');
      return { todayRecords: [], completionRate: 0 };
    }

    const todaySchedules = schedules.filter(schedule => {
      const isActive = schedule.isActive;
      const isDaily = schedule.days.includes('daily');
      const isToday = schedule.days.includes(todayDayOfWeek);
      const shouldShow = isActive && (isDaily || isToday);
      
      console.log(`Schedule ${schedule.medicationName}: active=${isActive}, daily=${isDaily}, today=${isToday}, shouldShow=${shouldShow}`);
      
      return shouldShow;
    });

    console.log('Today schedules found:', todaySchedules.length);

    const todayRecordsData = todaySchedules.map(schedule => {
      const record = records.find(r => 
        r.scheduleId === schedule.id && 
        r.date === today
      );
      
      const recordData = {
        id: record?.id || `temp-${schedule.id}`,
        scheduleId: schedule.id,
        medicationName: schedule.medicationName,
        dosage: schedule.dosage,
        unit: schedule.unit,
        time: schedule.time,
        status: record?.status || 'missed',
        recordId: record?.id,
      };
      
      console.log(`Record for ${schedule.medicationName}:`, recordData);
      return recordData;
    });

    // 達成率の計算
    const completedRecords = todayRecordsData.filter(record => record.status === 'taken').length;
    const totalRecords = todayRecordsData.length;
    const rate = totalRecords > 0 ? Math.round((completedRecords / totalRecords) * 100) : 0;

    console.log(`Completion rate: ${completedRecords}/${totalRecords} = ${rate}%`);

    return { todayRecords: todayRecordsData, completionRate: rate };
  }, [records, schedules, today, todayDayOfWeek]);

  // 状態を更新
  useEffect(() => {
    setTodayRecords(todayData.todayRecords);
    setCompletionRate(todayData.completionRate);
  }, [todayData]);

  const handleMarkAsTaken = useCallback(async (record: any) => {
    if (!user) return;
    
    try {
      console.log('Marking record as taken:', record);
      
      if (record.recordId) {
        // 既存の記録を更新
        console.log('Updating existing record:', record.recordId);
        await dispatch(markAsTaken({
          recordId: record.recordId,
          actualTime: new Date().toISOString()
        })).unwrap();
        console.log('Existing record updated successfully');
      } else {
        // 新しい記録を作成
        const newRecord = {
          userId: user.uid,
          scheduleId: record.scheduleId,
          medicationName: record.medicationName,
          dosage: record.dosage,
          unit: record.unit,
          scheduledTime: record.time,
          actualTime: new Date().toISOString(),
          date: today,
          status: 'taken' as const,
        };
        
        console.log('Creating new record:', newRecord);
        await dispatch(addRecord(newRecord)).unwrap();
        console.log('New record created successfully');
      }
      
      // 記録を再取得して最新状態を反映
      console.log('Refreshing records...');
      const startDate = format(startOfWeek(new Date()), 'yyyy-MM-dd');
      const endDate = format(endOfWeek(new Date()), 'yyyy-MM-dd');
      await dispatch(fetchRecords({ userId: user.uid, startDate, endDate })).unwrap();
      console.log('Records refreshed successfully');
      
      // 少し待ってから再度データを確認
      setTimeout(() => {
        console.log('Final check - refreshing records again');
        dispatch(fetchRecords({ userId: user.uid, startDate, endDate }));
      }, 500);
      
    } catch (error: any) {
      console.error('服薬記録の更新に失敗しました:', error);
      alert(`服薬記録の更新に失敗しました: ${error.message}`);
    }
  }, [user, today, dispatch]);

  // スキップ機能は削除

  if (medicationsLoading || schedulesLoading || recordsLoading) {
    return (
      <Box sx={{ width: '100%' }}>
        <LinearProgress />
      </Box>
    );
  }

  return (
    <Box>
      <Typography variant="h4" gutterBottom>
        今日の服薬状況
      </Typography>

      {/* 達成率カード */}
      <Grid container spacing={3} sx={{ mb: 3 }}>
        <Grid item xs={12} md={4}>
          <Paper sx={{ p: 2, textAlign: 'center' }}>
            <Typography variant="h6" color="primary" gutterBottom>
              今日の達成率
            </Typography>
            <Typography variant="h3" color="primary">
              {completionRate}%
            </Typography>
            <LinearProgress 
              variant="determinate" 
              value={completionRate} 
              sx={{ mt: 2, height: 8, borderRadius: 4 }}
            />
          </Paper>
        </Grid>
        <Grid item xs={12} md={4}>
          <Paper sx={{ p: 2, textAlign: 'center' }}>
            <Typography variant="h6" color="primary" gutterBottom>
              登録済み薬
            </Typography>
            <Typography variant="h3" color="primary">
              {medications.length}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              種類
            </Typography>
          </Paper>
        </Grid>
        <Grid item xs={12} md={4}>
          <Paper sx={{ p: 2, textAlign: 'center' }}>
            <Typography variant="h6" color="primary" gutterBottom>
              アクティブなスケジュール
            </Typography>
            <Typography variant="h3" color="primary">
              {schedules.filter(s => s.isActive).length}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              件
            </Typography>
          </Paper>
        </Grid>
      </Grid>

      {/* 今日の服薬リスト */}
      <Paper sx={{ p: 3, mb: 3 }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
          <Typography variant="h5">
            今日の服薬予定
          </Typography>
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={() => navigate('/schedules/new')}
          >
            スケジュール追加
          </Button>
        </Box>

        {todayRecords.length === 0 ? (
          <Alert severity="info">
            今日の服薬予定はありません。新しいスケジュールを追加してください。
          </Alert>
        ) : (
          <Grid container spacing={2}>
            {todayRecords.map((record) => (
              <Grid item xs={12} key={record.id}>
                <Card>
                  <CardContent>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <Box>
                        <Typography variant="h6" gutterBottom>
                          {record.medicationName}
                        </Typography>
                        <Typography variant="body2" color="text.secondary">
                          {record.dosage} {record.unit} - {record.time}
                        </Typography>
                      </Box>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <Chip
                          icon={record.status === 'taken' ? <CheckCircleIcon /> : <ScheduleIcon />}
                          label={
                            record.status === 'taken' ? '服薬済み' :
                            record.status === 'skipped' ? 'スキップ' : '未服薬'
                          }
                          color={
                            record.status === 'taken' ? 'success' :
                            record.status === 'skipped' ? 'warning' : 'default'
                          }
                          variant="outlined"
                        />
                      </Box>
                    </Box>
                  </CardContent>
                                     {record.status === 'missed' && (
                     <CardActions>
                       <Button
                         size="small"
                         variant="contained"
                         color="success"
                         onClick={() => handleMarkAsTaken(record)}
                       >
                         服薬済みにする
                       </Button>
                     </CardActions>
                   )}
                </Card>
              </Grid>
            ))}
          </Grid>
        )}
      </Paper>

      {/* クイックアクション */}
      <Grid container spacing={3}>
        <Grid item xs={12} md={6}>
          <Paper sx={{ p: 3 }}>
            <Typography variant="h6" gutterBottom>
              薬の管理
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
              新しい薬を登録したり、既存の薬の情報を編集できます。
            </Typography>
            <Button
              variant="contained"
              startIcon={<MedicationIcon />}
              onClick={() => navigate('/medications')}
            >
              薬の管理へ
            </Button>
          </Paper>
        </Grid>
        <Grid item xs={12} md={6}>
          <Paper sx={{ p: 3 }}>
            <Typography variant="h6" gutterBottom>
              服薬履歴
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
              過去の服薬状況をカレンダーで確認できます。
            </Typography>
            <Button
              variant="contained"
              startIcon={<ScheduleIcon />}
              onClick={() => navigate('/records')}
            >
              履歴を確認
            </Button>
          </Paper>
        </Grid>
      </Grid>

      {/* 開発用: Firebase接続テスト */}
      {process.env.NODE_ENV === 'development' && (
        <>
          <FirebaseTest />
          <PerformanceMonitor />
        </>
      )}
    </Box>
  );
};

export default Dashboard;
