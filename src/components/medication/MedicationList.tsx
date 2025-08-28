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
  Visibility as VisibilityIcon,
} from '@mui/icons-material';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { fetchMedications, deleteMedication } from '../../store/slices/medicationSlice';
import { Medication } from '../../store/slices/medicationSlice';
import { format } from 'date-fns';
import { ja } from 'date-fns/locale';

const MedicationList: React.FC = () => {
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const { medications, loading } = useAppSelector((state) => state.medication);
  const { user } = useAppSelector((state) => state.auth);

  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [medicationToDelete, setMedicationToDelete] = useState<Medication | null>(null);

  useEffect(() => {
    if (user) {
      dispatch(fetchMedications(user.uid));
    }
  }, [dispatch, user]);

  const handleEdit = (medication: Medication) => {
    navigate(`/medications/${medication.id}/edit`);
  };

  const handleDelete = (medication: Medication) => {
    setMedicationToDelete(medication);
    setDeleteDialogOpen(true);
  };

  const confirmDelete = async () => {
    if (medicationToDelete?.id) {
      try {
        console.log('Deleting medication:', medicationToDelete.id);
        await dispatch(deleteMedication(medicationToDelete.id)).unwrap();
        console.log('Medication deleted successfully');
        setDeleteDialogOpen(false);
        setMedicationToDelete(null);
        
        // 削除後にデータを再取得
        if (user) {
          dispatch(fetchMedications(user.uid));
        }
      } catch (error: any) {
        console.error('薬の削除に失敗しました:', error);
        alert(`削除に失敗しました: ${error.message || 'Firebaseの設定を確認してください。'}`);
      }
    }
  };

  const getFrequencyLabel = (frequency: string, customFrequency?: string) => {
    switch (frequency) {
      case 'daily':
        return '毎日';
      case 'everyOtherDay':
        return '隔日';
      case 'weekly':
        return '毎週';
      case 'custom':
        return customFrequency || 'カスタム';
      default:
        return frequency;
    }
  };

  const getStatusChip = (medication: Medication) => {
    const today = new Date();
    const startDate = new Date(medication.startDate);
    const endDate = medication.endDate ? new Date(medication.endDate) : null;

    if (today < startDate) {
      return <Chip label="開始前" color="default" size="small" />;
    }
    if (endDate && today > endDate) {
      return <Chip label="終了" color="error" size="small" />;
    }
    return <Chip label="服用中" color="success" size="small" />;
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
            薬の管理
          </Typography>
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={() => navigate('/medications/new')}
          >
            新しい薬を登録
          </Button>
        </Box>
        <Typography variant="body1" color="text.secondary">
          登録されている薬の一覧です。薬の情報を編集・削除できます。
        </Typography>
      </Box>

      {medications.length === 0 ? (
        <Paper sx={{ p: 4, textAlign: 'center' }}>
          <Typography variant="h6" color="text.secondary" gutterBottom>
            まだ薬が登録されていません
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
            最初の薬を登録して、服薬管理を始めましょう。
          </Typography>
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={() => navigate('/medications/new')}
          >
            最初の薬を登録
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
                  <TableCell>服薬頻度</TableCell>
                  <TableCell>開始日</TableCell>
                  <TableCell>終了日</TableCell>
                  <TableCell>ステータス</TableCell>
                  <TableCell>メモ</TableCell>
                  <TableCell align="center">操作</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {medications.map((medication) => (
                  <TableRow key={medication.id} hover>
                    <TableCell>
                      <Typography variant="subtitle2" fontWeight="medium">
                        {medication.name}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      {medication.dosage} {medication.unit}
                    </TableCell>
                    <TableCell>
                      {getFrequencyLabel(medication.frequency, medication.customFrequency)}
                    </TableCell>
                    <TableCell>
                      {format(new Date(medication.startDate), 'yyyy/MM/dd', { locale: ja })}
                    </TableCell>
                    <TableCell>
                      {medication.endDate
                        ? format(new Date(medication.endDate), 'yyyy/MM/dd', { locale: ja })
                        : '-'
                      }
                    </TableCell>
                    <TableCell>
                      {getStatusChip(medication)}
                    </TableCell>
                    <TableCell>
                      <Typography
                        variant="body2"
                        color="text.secondary"
                        sx={{
                          maxWidth: 200,
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {medication.notes || '-'}
                      </Typography>
                    </TableCell>
                    <TableCell align="center">
                      <Box sx={{ display: 'flex', gap: 1, justifyContent: 'center' }}>
                        <IconButton
                          size="small"
                          onClick={() => handleEdit(medication)}
                          color="primary"
                          title="編集"
                        >
                          <EditIcon />
                        </IconButton>
                        <IconButton
                          size="small"
                          onClick={() => handleDelete(medication)}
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
        <DialogTitle>薬の削除確認</DialogTitle>
        <DialogContent>
          <DialogContentText>
            「{medicationToDelete?.name}」を削除しますか？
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

export default MedicationList;
