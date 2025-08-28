import React, { useState } from 'react';
import { Box, Button, Typography, Paper, Alert } from '@mui/material';
import { db, auth } from '../../firebase/config';
import { collection, addDoc, getDocs } from 'firebase/firestore';

const FirebaseTest: React.FC = () => {
  const [testResult, setTestResult] = useState<string>('');
  const [isLoading, setIsLoading] = useState(false);

  const testFirestoreConnection = async () => {
    setIsLoading(true);
    setTestResult('');
    
    try {
      // テスト用のドキュメントを追加
      const testData = {
        test: true,
        timestamp: new Date().toISOString(),
        message: 'Firebase接続テスト',
        userId: 'test-user'
      };
      
      console.log('Testing Firestore connection...');
      console.log('Test data:', testData);
      
      const docRef = await addDoc(collection(db, 'test'), testData);
      console.log('Test document added with ID:', docRef.id);
      
      // テスト用のドキュメントを取得
      const querySnapshot = await getDocs(collection(db, 'test'));
      console.log('Test documents retrieved:', querySnapshot.size);
      
      // テストデータをクリーンアップ（オプション）
      // await deleteDoc(doc(db, 'test', docRef.id));
      
      setTestResult(`✅ Firestore接続テスト成功！テストドキュメントが正常に追加・取得されました。ID: ${docRef.id}, 取得件数: ${querySnapshot.size}`);
    } catch (error: any) {
      console.error('Firestore test failed:', error);
      setTestResult(`❌ Firestore接続テスト失敗: ${error.message}\n\n詳細: ${JSON.stringify(error, null, 2)}`);
    } finally {
      setIsLoading(false);
    }
  };

  const testAuthConnection = () => {
    try {
      const currentUser = auth.currentUser;
      if (currentUser) {
        setTestResult(`✅ 認証接続テスト成功！現在のユーザー: ${currentUser.email}`);
      } else {
        setTestResult('ℹ️ 認証接続テスト: ユーザーはログインしていません。');
      }
    } catch (error: any) {
      setTestResult(`❌ 認証接続テスト失敗: ${error.message}`);
    }
  };

  return (
    <Paper sx={{ p: 3, m: 2 }}>
      <Typography variant="h6" gutterBottom>
        Firebase接続テスト
      </Typography>
      
      <Box sx={{ mb: 2 }}>
        <Button
          variant="contained"
          onClick={testFirestoreConnection}
          disabled={isLoading}
          sx={{ mr: 2 }}
        >
          Firestore接続テスト
        </Button>
        
        <Button
          variant="outlined"
          onClick={testAuthConnection}
        >
          認証接続テスト
        </Button>
      </Box>
      
      {testResult && (
        <Alert severity={testResult.includes('✅') ? 'success' : testResult.includes('❌') ? 'error' : 'info'}>
          {testResult}
        </Alert>
      )}
      
      <Typography variant="body2" color="text.secondary" sx={{ mt: 2 }}>
        このコンポーネントは開発・デバッグ用です。Firebaseの接続状況を確認できます。
      </Typography>
    </Paper>
  );
};

export default FirebaseTest;
