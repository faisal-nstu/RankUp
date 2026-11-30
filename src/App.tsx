import React from 'react';
import { HashRouter, Routes, Route, Navigate } from 'react-router-dom';
import { ThemeProvider } from './context/ThemeContext';
import { AuthProvider } from './context/AuthContext';
import { GroupProvider } from './context/GroupContext';
import { Layout } from './components/Layout';
import { SimpleDashboardScreen } from './screens/SimpleDashboardScreen';
import { RecordSessionScreen } from './screens/RecordSessionScreen';
import { ApprovalCenterScreen } from './screens/ApprovalCenterScreen';
import { AddMembersScreen } from './screens/AddMembersScreen';
import { SessionDetailScreen } from './screens/SessionDetailScreen';
import { JoinGroupScreen } from './screens/JoinGroupScreen';

export const App: React.FC = () => {
  return (
    <ThemeProvider>
      <HashRouter>
        <AuthProvider>
          <GroupProvider>
            <Routes>
              <Route path="/" element={<Layout />}>
                <Route index element={<SimpleDashboardScreen />} />
                <Route path="record" element={<RecordSessionScreen />} />
                <Route path="approvals" element={<ApprovalCenterScreen />} />
                <Route path="members" element={<AddMembersScreen />} />
                <Route path="session/:id" element={<SessionDetailScreen />} />
                <Route path="join/:code" element={<JoinGroupScreen />} />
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
