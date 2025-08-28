import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Container,
  Paper,
  Typography,
  Box,
  Button,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  IconButton,
  Chip,
  Switch,
  FormControlLabel,
  Alert,
  CircularProgress,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  DialogContentText,
} from '@mui/material';
import {
  Add as AddIcon,
  Edit as EditIcon,
  Delete as DeleteIcon,
  Schedule as ScheduleIcon,
} from '@mui/icons-material';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { fetchSchedules, deleteSchedule, toggleScheduleActive } from '../../store/slices/scheduleSlice';
import { Schedule } from '../../store/slices/scheduleSlice';
import { format } from 'date-fns';
import { ja } from 'date-fns/locale';

const ScheduleList: React.FC = () => {
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const { schedules, loading } = useAppSelector((state) => state.schedule);
  const { user } = useAppSelector((state) => state.auth);

  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [scheduleToDelete, setScheduleToDelete] = useState<Schedule | null>(null);

  useEffect(() => {
    if (user) {
      dispatch(fetchSchedules(user.uid));
    }
  }, [dispatch, user]);

  const handleEdit = (schedule: Schedule) => {
    navigate(`/schedules/${schedule.id}/edit`);
  };

  const handleDelete = (schedule: Schedule) => {
    setScheduleToDelete(schedule);
    setDeleteDialogOpen(true);
  };

  const confirmDelete = async () => {
    if (scheduleToDelete?.id) {
      try {
        console.log('Deleting schedule:', scheduleToDelete.id);
        await dispatch(deleteSchedule(scheduleToDelete.id)).unwrap();
        console.log('Schedule deleted successfully');
        setDeleteDialogOpen(false);
        setScheduleToDelete(null);
        
        // 削除後にデータを再取得
        if (user) {
          dispatch(fetchSchedules(user.uid));
        }
      } catch (error: any) {
        console.error('スケジュールの削除に失敗しました:', error);
        alert(`削除に失敗しました: ${error.message || 'Firebaseの設定を確認してください。'}`);
      }
    }
  };

  const handleToggleActive = async (schedule: Schedule) => {
    try {
      await dispatch(toggleScheduleActive({
        scheduleId: schedule.id!,
        isActive: !schedule.isActive,
      })).unwrap();
    } catch (error: any) {
      console.error('スケジュールの有効/無効切り替えに失敗しました:', error);
      alert(`切り替えに失敗しました: ${error.message || 'Firebaseの設定を確認してください。'}`);
    }
  };

  const getDaysLabel = (days: string[]) => {
    if (days.includes('daily')) {
      return '毎日';
    }
    
    const dayLabels: Record<string, string> = {
      monday: '月',
      tuesday: '火',
      wednesday: '水',
      thursday: '木',
      friday: '金',
      saturday: '土',
      sunday: '日',
    };
    
    return days.map(day => dayLabels[day] || day).join(', ');
  };

  const getStatusChip = (schedule: Schedule) => {
    if (!schedule.isActive) {
      return <Chip label="無効" color="default" size="small" />;
    }

    const today = new Date();
    const startDate = new Date(schedule.startDate);
    const endDate = schedule.endDate ? new Date(schedule.endDate) : null;

    if (today < startDate) {
      return <Chip label="開始前" color="warning" size="small" />;
    }
    if (endDate && today > endDate) {
      return <Chip label="終了" color="error" size="small" />;
    }
    return <Chip label="アクティブ" color="success" size="small" />;
  };

  if (loading) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" minHeight="400px">
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Container maxWidth="lg">
      <Box sx={{ mb: 3 }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
          <Typography variant="h4">
            服薬スケジュール
          </Typography>
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={() => navigate('/schedules/new')}
          >
            新しいスケジュールを作成
          </Button>
        </Box>
        <Typography variant="body1" color="text.secondary">
          服薬スケジュールの一覧です。スケジュールの有効/無効切り替え、編集、削除ができます。
        </Typography>
      </Box>

      {schedules.length === 0 ? (
        <Paper sx={{ p: 4, textAlign: 'center' }}>
          <ScheduleIcon sx={{ fontSize: 64, color: 'text.secondary', mb: 2 }} />
          <Typography variant="h6" color="text.secondary" gutterBottom>
            まだスケジュールが作成されていません
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
            最初の服薬スケジュールを作成して、服薬管理を始めましょう。
          </Typography>
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={() => navigate('/schedules/new')}
          >
            最初のスケジュールを作成
          </Button>
        </Paper>
      ) : (
        <Paper>
          <TableContainer>
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell>薬の名前</TableCell>
                  <TableCell>服薬量</TableCell>
                  <TableCell>服薬時間</TableCell>
                  <TableCell>服薬日</TableCell>
                  <TableCell>期間</TableCell>
                  <TableCell>ステータス</TableCell>
                  <TableCell align="center">有効/無効</TableCell>
                  <TableCell align="center">操作</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {schedules.map((schedule) => (
                  <TableRow key={schedule.id} hover>
                    <TableCell>
                      <Typography variant="subtitle2" fontWeight="medium">
                        {schedule.medicationName}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      {schedule.dosage} {schedule.unit}
                    </TableCell>
                    <TableCell>
                      {schedule.time}
                    </TableCell>
                    <TableCell>
                      {getDaysLabel(schedule.days)}
                    </TableCell>
                    <TableCell>
                      <Box>
                        <Typography variant="body2">
                          {format(new Date(schedule.startDate), 'yyyy/MM/dd', { locale: ja })}
                        </Typography>
                        {schedule.endDate && (
                          <Typography variant="body2" color="text.secondary">
                            〜 {format(new Date(schedule.endDate), 'yyyy/MM/dd', { locale: ja })}
                          </Typography>
                        )}
                      </Box>
                    </TableCell>
                    <TableCell>
                      {getStatusChip(schedule)}
                    </TableCell>
                    <TableCell align="center">
                      <FormControlLabel
                        control={
                          <Switch
                            checked={schedule.isActive}
                            onChange={() => handleToggleActive(schedule)}
                            color="primary"
                          />
                        }
                        label=""
                      />
                    </TableCell>
                    <TableCell align="center">
                      <Box sx={{ display: 'flex', gap: 1, justifyContent: 'center' }}>
                        <IconButton
                          size="small"
                          onClick={() => handleEdit(schedule)}
                          color="primary"
                          title="編集"
                        >
                          <EditIcon />
                        </IconButton>
                        <IconButton
                          size="small"
                          onClick={() => handleDelete(schedule)}
                          color="error"
                          title="削除"
                        >
                          <DeleteIcon />
                        </IconButton>
                      </Box>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        </Paper>
      )}

      {/* 削除確認ダイアログ */}
      <Dialog
        open={deleteDialogOpen}
        onClose={() => setDeleteDialogOpen(false)}
      >
        <DialogTitle>スケジュールの削除確認</DialogTitle>
        <DialogContent>
          <DialogContentText>
            「{scheduleToDelete?.medicationName}」のスケジュールを削除しますか？
            <br />
            この操作は取り消せません。
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleteDialogOpen(false)}>
            キャンセル
          </Button>
          <Button onClick={confirmDelete} color="error" variant="contained">
            削除
          </Button>
        </DialogActions>
      </Dialog>
    </Container>
  );
};

export default ScheduleList;
