import React from 'react';
import { HashRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { GroupProvider } from './context/GroupContext';
import { ThemeProvider } from './context/ThemeContext';
import { Layout } from './components/Layout';
import { EditorialDashboardScreen } from './screens/EditorialDashboardScreen';
import { EditorialRecordSessionScreen } from './screens/EditorialRecordSessionScreen';
import { EditorialApprovalCenterScreen } from './screens/EditorialApprovalCenterScreen';
import { EditorialSessionHistoryScreen } from './screens/EditorialSessionHistoryScreen';
import { EditorialPlayerProfileScreen } from './screens/EditorialPlayerProfileScreen';
import { EditorialAddMembersScreen } from './screens/EditorialAddMembersScreen';
import { EditorialSessionDetailScreen } from './screens/EditorialSessionDetailScreen';
import { JoinGroupScreen } from './screens/JoinGroupScreen';
import { ResetPasswordScreen } from './screens/ResetPasswordScreen';
import { PublicCircleLeaderboardScreen } from './screens/PublicCircleLeaderboardScreen';

export const App: React.FC = () => {
  return (
    <ThemeProvider>
      <HashRouter>
        <AuthProvider>
          <GroupProvider>
            <Routes>
              <Route path="/join/:code" element={<JoinGroupScreen />} />
              <Route path="/reset-password" element={<ResetPasswordScreen />} />
              <Route path="/share/:circleId" element={<PublicCircleLeaderboardScreen />} />
              <Route path="/" element={<Layout />}>
                <Route index element={<EditorialDashboardScreen />} />
                <Route path="record" element={<EditorialRecordSessionScreen />} />
                <Route path="approvals" element={<EditorialApprovalCenterScreen />} />
                <Route path="history" element={<EditorialSessionHistoryScreen />} />
                <Route path="player/:userId" element={<EditorialPlayerProfileScreen />} />
                <Route path="members" element={<EditorialAddMembersScreen />} />
                <Route path="session/:id" element={<EditorialSessionDetailScreen />} />
                <Route path="*" element={<Navigate to="/" replace />} />
              </Route>
            </Routes>
          </GroupProvider>
        </AuthProvider>
      </HashRouter>
    </ThemeProvider>
  );
};

export default App;
