import React, { useState, useEffect } from 'react';
import { Box, Paper, Typography, Button, List, ListItem, ListItemText } from '@mui/material';
import { useAppSelector } from '../../store/hooks';

const PerformanceMonitor: React.FC = () => {
  const [renderCount, setRenderCount] = useState(0);
  const [lastRenderTime, setLastRenderTime] = useState<number>(Date.now());
  const [renderTimes, setRenderTimes] = useState<number[]>([]);

  const { medications, schedules, records } = useAppSelector((state) => ({
    medications: state.medication.medications,
    schedules: state.schedule.schedules,
    records: state.record.records,
  }));

  useEffect(() => {
    const now = Date.now();
    const renderTime = now - lastRenderTime;
    
    setRenderCount(prev => prev + 1);
    setLastRenderTime(now);
    setRenderTimes(prev => [...prev.slice(-9), renderTime]); // 最新10回分を保持
  });

  const averageRenderTime = renderTimes.length > 0 
    ? renderTimes.reduce((a, b) => a + b, 0) / renderTimes.length 
    : 0;

  const clearStats = () => {
    setRenderCount(0);
    setRenderTimes([]);
  };

  return (
    <Paper sx={{ p: 2, m: 2 }}>
      <Typography variant="h6" gutterBottom>
        パフォーマンス監視
      </Typography>
      
      <Box sx={{ mb: 2 }}>
        <Typography variant="body2">
          レンダリング回数: {renderCount}
        </Typography>
        <Typography variant="body2">
          平均レンダリング時間: {averageRenderTime.toFixed(2)}ms
        </Typography>
        <Typography variant="body2">
          データ量: 薬 {medications.length}件, スケジュール {schedules.length}件, 記録 {records.length}件
        </Typography>
      </Box>

      <Button variant="outlined" size="small" onClick={clearStats}>
        統計をリセット
      </Button>

      {renderTimes.length > 0 && (
        <Box sx={{ mt: 2 }}>
          <Typography variant="body2" gutterBottom>
            最新のレンダリング時間:
          </Typography>
          <List dense>
            {renderTimes.slice().reverse().map((time, index) => (
              <ListItem key={index} sx={{ py: 0 }}>
                <ListItemText 
                  primary={`${renderTimes.length - index}回前: ${time}ms`}
                  sx={{ 
                    '& .MuiListItemText-primary': { 
                      fontSize: '0.8rem',
                      color: time > 100 ? 'error.main' : time > 50 ? 'warning.main' : 'success.main'
                    } 
                  }}
                />
              </ListItem>
            ))}
          </List>
        </Box>
      )}
    </Paper>
  );
};

export default PerformanceMonitor;
