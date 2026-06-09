import React from 'react';
import { Routes, Route } from 'react-router-dom';
import Sidebar from './components/Sidebar';
import Dashboard from './pages/Dashboard';
import Accounts from './pages/Accounts';
import Journal from './pages/Journal';
import AIAnalysis from './pages/AIAnalysis';

export default function App() {
  return (
    <div className="flex h-screen overflow-hidden bg-surface-0">
      <Sidebar />
      <main className="flex-1 overflow-y-auto">
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/accounts" element={<Accounts />} />
          <Route path="/accounts/:id" element={<Accounts />} />
          <Route path="/journal" element={<Journal />} />
          <Route path="/ai" element={<AIAnalysis />} />
        </Routes>
      </main>
    </div>
  );
}
