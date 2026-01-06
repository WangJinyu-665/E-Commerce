import { useState } from 'react';
import { User } from '../App';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { userService } from '../services/nocoly.service';
import { transformUserFromNocoly } from '../utils/dataTransform';
import { encryptPassword, decryptPassword } from '../utils/password';

interface LoginProps {
  onLogin: (user: User) => void;
  onSwitchToRegister: () => void;
}

export function Login({ onLogin, onSwitchToRegister }: LoginProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      // 从 Nocoly OpenAPI 获取用户信息进行验证
      // 注意：密码在传输过程中会被加密（通过 HTTPS）
      // Nocoly 中存储的是原始密码，所以直接使用原始密码比较
      const response = await userService.getUsers({ email });
      
      if (response.data && Array.isArray(response.data)) {
        const user = response.data.find((u: any) => {
          // 比较原始密码（因为 Nocoly 存储的是原始密码）
          return u.email === email && u.password === password;
        });

    if (user) {
          const transformedUser = transformUserFromNocoly(user);
          
          // 更新最后登录时间
          // 使用 user 的原始 rowid 或 id，因为 transformedUser.id 可能已经被转换
          const userId = (user as any).rowid || (user as any).rowId || (user as any).id || (user as any)._id || transformedUser.id;
          if (userId) {
            try {
              const currentDate = new Date().toISOString().split('T')[0]; // YYYY-MM-DD 格式
              await userService.updateUser(userId, {
                lastLoginDate: currentDate,
              });
            } catch (updateError) {
              // 如果更新失败，不影响登录流程，只记录错误
              console.error('Failed to update last login date:', updateError);
            }
          }
          
          onLogin(transformedUser);
    } else {
      setError('Invalid email or password');
        }
      } else {
        setError('Invalid response from server');
      }
    } catch (error: any) {
      console.error('Login error:', error);
      setError(error.message || '登录失败，请稍后重试');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex items-center justify-center min-h-[calc(100vh-4rem)] px-4">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle>Welcome to AliExports Auto</CardTitle>
          <CardDescription>Login to access your account</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                placeholder="your@email.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <Input
                id="password"
                type="password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>
            {error && (
              <div className="text-red-600 text-sm">{error}</div>
            )}
            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? 'Logging in...' : 'Login'}
            </Button>
            <div className="text-center text-sm text-gray-600">
              Don't have an account?{' '}
              <button
                type="button"
                onClick={onSwitchToRegister}
                className="text-blue-600 hover:underline"
              >
                Register here
              </button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
