import * as React from 'react';
import { User } from '../App';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Alert, AlertDescription } from './ui/alert';
import { AlertCircle } from 'lucide-react';
import { customerService, userService } from '../services/nocoly.service';
import { transformUserFromNocoly, transformUserToNocoly } from '../utils/dataTransform';
import { encryptPassword, decryptPassword } from '../utils/password';

interface RegisterProps {
  onRegister: (user: User) => void;
  onSwitchToLogin: () => void;
}

export function Register({ onRegister, onSwitchToLogin }: RegisterProps) {
  const [formData, setFormData] = React.useState({
    fullName: '',
    email: '',
    password: '',
    confirmPassword: '',
    phone: '',
    whatsApp: '',
  });
  const [error, setError] = React.useState('');
  const [success, setSuccess] = React.useState(false);
  const [loading, setLoading] = React.useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess(false);

    if (formData.password !== formData.confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    if (formData.password.length < 6) {
      setError('Password must be at least 6 characters');
      return;
    }

    setLoading(true);

    try {
      // 对密码进行加密（传输过程中的中间形态是加密的）
      const encryptedPassword = encryptPassword(formData.password);
      
      // TODO: 文件上传需要单独处理，这里先保存文件名
      // 实际应用中应该先上传文件到服务器，获取文件URL后再保存
      // transformUserToNocoly 会自动将加密密码解密为原始密码存储到 Nocoly
      const userData = transformUserToNocoly({
        name: formData.fullName,
      email: formData.email,
        password: encryptedPassword, // 传输时是加密的，但存储到 Nocoly 时会解密为原始密码 
      phone: formData.phone,
      whatsApp: formData.whatsApp,
        role: 'client',
      });

      // 创建用户到 Nocoly
      const response = await userService.createUser(userData);
      
      if (response.data) {
        // 有些接口返回的是 controlId 扁平对象，需要二次 getUsers 才能拿到标准字段与 rowid
        const created = transformUserFromNocoly(response.data);
        const userRowId = created.id || (response.data as any)?.rowid || (response.data as any)?.id;

        // 同步维护 Customers：Customers.customerId 关联 Users.rowid
        if (userRowId) {
          try {
            const existing = await customerService.getCustomers({ customerId: userRowId });
            const exists = Array.isArray(existing.data) && existing.data.length > 0;
            if (!exists) {
              await customerService.createCustomer({
                name: formData.fullName,
                customerId: userRowId,
                email: formData.email,
                phone: formData.phone,
                registeredDate: new Date().toISOString().split('T')[0],
                totalOrders: 0,
              });
            }
          } catch (err) {
            // 不阻断注册流程，但会提示日志，方便排查 Customers 表映射/权限问题
            console.warn('Customers 表同步失败（不会阻断注册）:', err);
          }
        }

        // 为了确保拿到最终的 rowid 与角色字段，重新拉一次 users（按邮箱匹配）
        const usersRes = await userService.getUsers({ email: formData.email });
        const users = Array.isArray(usersRes.data) ? usersRes.data : [];
        const matched = users.find((u: any) => u.email === formData.email) || response.data;
        const newUser = transformUserFromNocoly(matched);
    setSuccess(true);
    setTimeout(() => {
      onRegister(newUser);
    }, 1500);
      } else {
        setError('Registration failed. Please try again.');
      }
    } catch (error: any) {
      console.error('Registration error:', error);
      setError(error.message || 'Registration failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex items-center justify-center min-h-[calc(100vh-4rem)] px-4 py-8">
      <Card className="w-full max-w-2xl">
        <CardHeader>
          <CardTitle>Create Your Account</CardTitle>
          <CardDescription>Register to start ordering cars from China to Algeria</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="space-y-4">
              <h3 className="text-blue-600">Personal Information</h3>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="fullName">Full Name *</Label>
                  <Input
                    id="fullName"
                    type="text"
                    placeholder="Ahmed Hassan"
                    value={formData.fullName}
                    onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="email">Email *</Label>
                  <Input
                    id="email"
                    type="email"
                    placeholder="ahmed@example.com"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="phone">Phone Number *</Label>
                  <Input
                    id="phone"
                    type="tel"
                    placeholder="+213 XXX XXX XXX"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="whatsApp">WhatsApp *</Label>
                  <Input
                    id="whatsApp"
                    type="text"
                    placeholder="+213 XXX XXX XXX"
                    value={formData.whatsApp}
                    onChange={(e) => setFormData({ ...formData, whatsApp: e.target.value })}
                    required
                  />
                </div>
              </div>
            </div>

            <div className="space-y-4">
              <h3 className="text-blue-600">Account Security</h3>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="password">Password *</Label>
                  <Input
                    id="password"
                    type="password"
                    placeholder="••••••••"
                    value={formData.password}
                    onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="confirmPassword">Confirm Password *</Label>
                  <Input
                    id="confirmPassword"
                    type="password"
                    placeholder="••••••••"
                    value={formData.confirmPassword}
                    onChange={(e) => setFormData({ ...formData, confirmPassword: e.target.value })}
                    required
                  />
                </div>
              </div>
            </div>

            {error && (
              <Alert variant="destructive">
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}
            
            {success && (
              <Alert className="bg-green-50 border-green-200">
                <AlertDescription className="text-green-800">
                  Registration successful! Redirecting to dashboard...
                </AlertDescription>
              </Alert>
            )}

            <Button type="submit" className="w-full" disabled={success || loading}>
              {loading ? 'Registering...' : success ? 'Registration successful!' : 'Create Account'}
            </Button>

            <div className="text-center text-sm text-gray-600">
              Already have an account?{' '}
              <button
                type="button"
                onClick={onSwitchToLogin}
                className="text-blue-600 hover:underline"
              >
                Login here
              </button>
            </div>

            <div className="mt-4 p-3 bg-gray-50 rounded-lg text-sm text-gray-600">
              <p>Note: All data will be securely stored in Nocoly system for export compliance</p>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
