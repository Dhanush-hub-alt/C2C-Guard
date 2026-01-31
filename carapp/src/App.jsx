import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { ThemeProvider } from './context/ThemeContext';
import { AlertProvider } from './context/AlertContext';
import Dashboard from './pages/Dashboard';

function App() {
  return (
    <Router>
      <ThemeProvider>
        <AlertProvider>
          <Routes>
            <Route path="/" element={<Dashboard />} />
          </Routes>
        </AlertProvider>
      </ThemeProvider>
    </Router>
  );
}

export default App;
