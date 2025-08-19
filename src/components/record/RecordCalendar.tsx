import React, { useEffect, useState } from 'react';
import {
  Container,
  Paper,
  Typography,
  Box,
  Grid,
  IconButton,
  Chip,
  CircularProgress,
  Alert,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
} from '@mui/material';
import {
  ChevronLeft as ChevronLeftIcon,
  ChevronRight as ChevronRightIcon,
  CheckCircle as CheckCircleIcon,
  Cancel as CancelIcon,
  Schedule as ScheduleIcon,
} from '@mui/icons-material';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { fetchRecords } from '../../store/slices/recordSlice';
import { fetchSchedules } from '../../store/slices/scheduleSlice';
import { Record } from '../../store/slices/recordSlice';
import { Schedule } from '../../store/slices/scheduleSlice';
import { format, startOfMonth, endOfMonth, eachDayOfInterval, isSameMonth, addMonths, subMonths, isToday, isSameDay } from 'date-fns';
import { ja } from 'date-fns/locale';

const RecordCalendar: React.FC = () => {
  const dispatch = useAppDispatch();
  const { user } = useAppSelector((state) => state.auth);
  const { records, loading: recordsLoading } = useAppSelector((state) => state.record);
  const { schedules, loading: schedulesLoading } = useAppSelector((state) => state.schedule);

  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);

  useEffect(() => {
    if (user) {
      const startDate = format(startOfMonth(currentMonth), 'yyyy-MM-dd');
      const endDate = format(endOfMonth(currentMonth), 'yyyy-MM-dd');
      dispatch(fetchRecords({ userId: user.uid, startDate, endDate }));
      dispatch(fetchSchedules(user.uid));
    }
  }, [dispatch, user, currentMonth]);

  const handlePreviousMonth = () => {
    setCurrentMonth(prev => subMonths(prev, 1));
  };

  const handleNextMonth = () => {
    setCurrentMonth(prev => addMonths(prev, 1));
  };

  const handleDateClick = (date: Date) => {
    setSelectedDate(date);
  };

  const getDayRecords = (date: Date) => {
    const dateStr = format(date, 'yyyy-MM-dd');
    return records.filter(record => record.date === dateStr);
  };

  const getDaySchedules = (date: Date) => {
    const dayOfWeek = format(date, 'EEEE', { locale: ja }).toLowerCase();
    return schedules.filter(schedule => 
      schedule.isActive && 
      (schedule.days.includes('daily') || schedule.days.includes(dayOfWeek))
    );
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'taken':
        return <CheckCircleIcon color="success" fontSize="small" />;
      case 'skipped':
        return <CancelIcon color="warning" fontSize="small" />;
      case 'missed':
        return <ScheduleIcon color="error" fontSize="small" />;
      default:
        return undefined;
    }
  };

  const getStatusLabel = (status: string) => {
    switch (status) {
      case 'taken':
        return '服薬済み';
      case 'skipped':
        return 'スキップ';
      case 'missed':
        return '未服薬';
      default:
        return '未設定';
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'taken':
        return 'success';
      case 'skipped':
        return 'warning';
      case 'missed':
        return 'error';
      default:
        return 'default';
    }
  };

  const renderCalendar = () => {
    const monthStart = startOfMonth(currentMonth);
    const monthEnd = endOfMonth(currentMonth);
    const days = eachDayOfInterval({ start: monthStart, end: monthEnd });

    // カレンダーの最初の週の開始日を調整（月曜日始まり）
    const firstDayOfWeek = monthStart.getDay();
    const adjustedFirstDay = firstDayOfWeek === 0 ? 6 : firstDayOfWeek - 1;
    const startDate = subMonths(monthStart, 0);
    startDate.setDate(startDate.getDate() - adjustedFirstDay);

    const calendarDays = eachDayOfInterval({ start: startDate, end: monthEnd });

    const weekDays = ['月', '火', '水', '木', '金', '土', '日'];

    return (
      <Box>
        {/* 曜日ヘッダー */}
        <Grid container sx={{ borderBottom: 1, borderColor: 'divider' }}>
          {weekDays.map((day) => (
            <Grid item xs key={day} sx={{ p: 1, textAlign: 'center' }}>
              <Typography variant="subtitle2" color="text.secondary">
                {day}
              </Typography>
            </Grid>
          ))}
        </Grid>

        {/* カレンダーグリッド */}
        {Array.from({ length: Math.ceil(calendarDays.length / 7) }, (_, weekIndex) => (
          <Grid container key={weekIndex} sx={{ borderBottom: 1, borderColor: 'divider' }}>
            {calendarDays.slice(weekIndex * 7, (weekIndex + 1) * 7).map((day, dayIndex) => {
              const isCurrentMonth = isSameMonth(day, currentMonth);
              const isCurrentDay = isToday(day);
              const dayRecords = getDayRecords(day);
              const daySchedules = getDaySchedules(day);
              const isSelected = selectedDate && isSameDay(day, selectedDate);

              return (
                <Grid
                  item
                  xs
                  key={dayIndex}
                  sx={{
                    p: 1,
                    minHeight: 120,
                    borderRight: dayIndex < 6 ? 1 : 0,
                    borderColor: 'divider',
                    backgroundColor: isSelected ? 'action.selected' : 'transparent',
                    cursor: 'pointer',
                    '&:hover': {
                      backgroundColor: 'action.hover',
                    },
                  }}
                  onClick={() => handleDateClick(day)}
                >
                  <Box>
                    <Typography
                      variant="body2"
                      sx={{
                        color: isCurrentMonth ? 'text.primary' : 'text.disabled',
                        fontWeight: isCurrentDay ? 'bold' : 'normal',
                        textAlign: 'center',
                        mb: 1,
                      }}
                    >
                      {format(day, 'd')}
                    </Typography>

                    {/* 服薬記録 */}
                    {isCurrentMonth && daySchedules.length > 0 && (
                      <Box sx={{ mb: 1 }}>
                        {daySchedules.map((schedule) => {
                          const record = dayRecords.find(r => r.scheduleId === schedule.id);
                          const status = record?.status || 'missed';
                          
                          return (
                            <Box key={schedule.id} sx={{ mb: 0.5 }}>
                              <Chip
                                icon={getStatusIcon(status)}
                                label={`${schedule.medicationName} ${schedule.time}`}
                                size="small"
                                color={getStatusColor(status) as any}
                                variant="outlined"
                                sx={{ fontSize: '0.7rem', height: 20 }}
                              />
                            </Box>
                          );
                        })}
                      </Box>
                    )}

                    {/* 記録サマリー */}
                    {isCurrentMonth && dayRecords.length > 0 && (
                      <Box sx={{ textAlign: 'center' }}>
                        <Typography variant="caption" color="text.secondary">
                          {dayRecords.filter(r => r.status === 'taken').length}/{dayRecords.length}
                        </Typography>
                      </Box>
                    )}
                  </Box>
                </Grid>
              );
            })}
          </Grid>
        ))}
      </Box>
    );
  };

  if (recordsLoading || schedulesLoading) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" minHeight="400px">
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Container maxWidth="lg">
      <Box sx={{ mb: 3 }}>
        <Typography variant="h4" gutterBottom>
          服薬履歴カレンダー
        </Typography>
        <Typography variant="body1" color="text.secondary">
          月別の服薬履歴をカレンダー形式で確認できます。
        </Typography>
      </Box>

      <Paper sx={{ p: 3, mb: 3 }}>
        {/* カレンダーコントロール */}
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
          <IconButton onClick={handlePreviousMonth}>
            <ChevronLeftIcon />
          </IconButton>
          
          <Typography variant="h5">
            {format(currentMonth, 'yyyy年 M月', { locale: ja })}
          </Typography>
          
          <IconButton onClick={handleNextMonth}>
            <ChevronRightIcon />
          </IconButton>
        </Box>

        {/* カレンダー */}
        {renderCalendar()}
      </Paper>

      {/* 凡例 */}
      <Paper sx={{ p: 2 }}>
        <Typography variant="h6" gutterBottom>
          凡例
        </Typography>
        <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
          <Chip icon={<CheckCircleIcon />} label="服薬済み" color="success" variant="outlined" />
          <Chip icon={<CancelIcon />} label="スキップ" color="warning" variant="outlined" />
          <Chip icon={<ScheduleIcon />} label="未服薬" color="error" variant="outlined" />
        </Box>
      </Paper>

      {/* 選択された日付の詳細 */}
      {selectedDate && (
        <Paper sx={{ p: 3, mt: 3 }}>
          <Typography variant="h6" gutterBottom>
            {format(selectedDate, 'yyyy年M月d日 (EEEE)', { locale: ja })} の服薬状況
          </Typography>
          
          {getDaySchedules(selectedDate).length === 0 ? (
            <Alert severity="info">
              この日は服薬予定がありません。
            </Alert>
          ) : (
            <Grid container spacing={2}>
              {getDaySchedules(selectedDate).map((schedule) => {
                const record = getDayRecords(selectedDate).find(r => r.scheduleId === schedule.id);
                const status = record?.status || 'missed';
                
                return (
                  <Grid item xs={12} sm={6} md={4} key={schedule.id}>
                    <Paper sx={{ p: 2, border: 1, borderColor: 'divider' }}>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
                        {getStatusIcon(status)}
                        <Typography variant="subtitle2">
                          {schedule.medicationName}
                        </Typography>
                      </Box>
                      <Typography variant="body2" color="text.secondary">
                        {schedule.dosage} {schedule.unit} - {schedule.time}
                      </Typography>
                      <Chip
                        label={getStatusLabel(status)}
                        color={getStatusColor(status) as any}
                        size="small"
                        sx={{ mt: 1 }}
                      />
                    </Paper>
                  </Grid>
                );
              })}
            </Grid>
          )}
        </Paper>
      )}
    </Container>
  );
};

export default RecordCalendar;
