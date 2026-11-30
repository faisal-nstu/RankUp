import React from 'react';
import { HashRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { GroupProvider } from './context/GroupContext';
import { Layout } from './components/Layout';
import { DashboardScreen } from './screens/DashboardScreen';
import { RecordSessionScreen } from './screens/RecordSessionScreen';
import { SessionDetailScreen } from './screens/SessionDetailScreen';
import { ApprovalCenterScreen } from './screens/ApprovalCenterScreen';
import { SessionHistoryScreen } from './screens/SessionHistoryScreen';
import { PlayerProfileScreen } from './screens/PlayerProfileScreen';
import { GroupSettingsScreen } from './screens/GroupSettingsScreen';
import { JoinGroupScreen } from './screens/JoinGroupScreen';

export const App: React.FC = () => {
  return (
    <HashRouter>
      <AuthProvider>
        <GroupProvider>
          <Routes>
            <Route path="/" element={<Layout />}>
              <Route index element={<DashboardScreen />} />
              <Route path="record" element={<RecordSessionScreen />} />
              <Route path="session/:id" element={<SessionDetailScreen />} />
              <Route path="approvals" element={<ApprovalCenterScreen />} />
              <Route path="history" element={<SessionHistoryScreen />} />
              <Route path="player/:userId" element={<PlayerProfileScreen />} />
              <Route path="group" element={<GroupSettingsScreen />} />
              <Route path="join/:code" element={<JoinGroupScreen />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Route>
          </Routes>
        </GroupProvider>
      </AuthProvider>
    </HashRouter>
  );
};
export default App;
