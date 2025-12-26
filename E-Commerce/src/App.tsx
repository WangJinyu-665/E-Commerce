import { useState, useEffect } from 'react';
import { Login } from './components/Login';
import { Register } from './components/Register';
import { CarEcommerce } from './components/CarEcommerce';
import { ClientDashboard } from './components/ClientDashboard';
import { AdminDashboard } from './components/AdminDashboard';

export type UserRole = 'client' | 'admin' | 'sales' | 'finance' | 'logistics' | null;

export interface User {
  id: string;
  email: string;
  name: string;
  role: UserRole;
}

function App() {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [currentView, setCurrentView] = useState<'login' | 'register' | 'ecommerce' | 'client' | 'admin'>('ecommerce');
  const [language, setLanguage] = useState<'en' | 'fr' | 'ar'>('en');

  useEffect(() => {
    const savedUser = localStorage.getItem('currentUser');
    if (savedUser) {
      setCurrentUser(JSON.parse(savedUser));
    }
  }, []);

  const handleLogin = (user: User) => {
    setCurrentUser(user);
    localStorage.setItem('currentUser', JSON.stringify(user));
    if (user.role === 'admin' || user.role === 'sales' || user.role === 'finance' || user.role === 'logistics') {
      setCurrentView('admin');
    } else {
      setCurrentView('ecommerce');
    }
  };

  const handleRegister = (user: User) => {
    setCurrentUser(user);
    localStorage.setItem('currentUser', JSON.stringify(user));
    setCurrentView('ecommerce');
  };

  const handleLogout = () => {
    setCurrentUser(null);
    localStorage.removeItem('currentUser');
    setCurrentView('ecommerce');
  };

  const renderNavigation = () => {
    if (!currentUser) {
      return (
        <nav className="bg-white border-b border-gray-200">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex justify-between h-16 items-center">
              <div className="flex items-center gap-8">
                <h1 className="text-blue-600 cursor-pointer" onClick={() => setCurrentView('ecommerce')}>
                  AliExports Auto
                </h1>
                <button
                  onClick={() => setCurrentView('ecommerce')}
                  className={`${currentView === 'ecommerce' ? 'text-blue-600' : 'text-gray-600'} hover:text-blue-600`}
                >
                  Browse Cars
                </button>
              </div>
              <div className="flex items-center gap-4">
                <button
                  onClick={() => setCurrentView('login')}
                  className="text-gray-600 hover:text-blue-600"
                >
                  Login
                </button>
                <button
                  onClick={() => setCurrentView('register')}
                  className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700"
                >
                  Register
                </button>
              </div>
            </div>
          </div>
        </nav>
      );
    }

    return (
      <nav className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16 items-center">
            <div className="flex items-center gap-8">
              <h1 className="text-blue-600 cursor-pointer" onClick={() => setCurrentView('ecommerce')}>
                AliExports Auto
              </h1>
              <button
                onClick={() => setCurrentView('ecommerce')}
                className={`${currentView === 'ecommerce' ? 'text-blue-600' : 'text-gray-600'} hover:text-blue-600`}
              >
                Browse Cars
              </button>
              {currentUser.role === 'client' && (
                <button
                  onClick={() => setCurrentView('client')}
                  className={`${currentView === 'client' ? 'text-blue-600' : 'text-gray-600'} hover:text-blue-600`}
                >
                  My Dashboard
                </button>
              )}
              {(currentUser.role === 'admin' || currentUser.role === 'sales' || currentUser.role === 'finance' || currentUser.role === 'logistics') && (
                <button
                  onClick={() => setCurrentView('admin')}
                  className={`${currentView === 'admin' ? 'text-blue-600' : 'text-gray-600'} hover:text-blue-600`}
                >
                  Admin Panel
                </button>
              )}
            </div>
            <div className="flex items-center gap-4">
              <span className="text-gray-600">{currentUser.name} ({currentUser.role})</span>
              <button
                onClick={handleLogout}
                className="text-gray-600 hover:text-blue-600"
              >
                Logout
              </button>
            </div>
          </div>
        </div>
      </nav>
    );
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {renderNavigation()}
      <main>
        {currentView === 'login' && <Login onLogin={handleLogin} onSwitchToRegister={() => setCurrentView('register')} />}
        {currentView === 'register' && <Register onRegister={handleRegister} onSwitchToLogin={() => setCurrentView('login')} />}
        {currentView === 'ecommerce' && (
          <CarEcommerce
            language={language}
            onLanguageChange={setLanguage}
            currentUser={currentUser}
            onGoToDashboard={() => setCurrentView('client')}
          />
        )}
        {currentView === 'client' && currentUser?.role === 'client' && <ClientDashboard user={currentUser} language={language} />}
        {currentView === 'admin' && (currentUser?.role === 'admin' || currentUser?.role === 'sales' || currentUser?.role === 'finance' || currentUser?.role === 'logistics') && (
          <AdminDashboard user={currentUser} language={language} />
        )}
      </main>
    </div>
  );
}

export default App;
