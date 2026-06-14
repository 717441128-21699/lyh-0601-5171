import { useEffect, useState, useMemo } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  Users as UsersIcon,
  Plus,
  Search,
  Edit,
  Trash2,
  Lock,
  CheckCircle2,
  XCircle,
  X,
  UserX,
  UserCheck,
} from 'lucide-react';
import type { ColumnDef } from '@tanstack/react-table';
import { USER_ROLE_LABELS, User, UserRole } from '../../shared/index.js';
import { useAuthStore } from '../store';
import { authAPI } from '../services/api.js';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Badge } from '../components/ui/Badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../components/ui/Select';
import {
  Modal,
  ModalContent,
  ModalDescription,
  ModalFooter,
  ModalHeader,
  ModalTitle,
} from '../components/ui/Modal';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '../components/ui/AlertDialog';
import { DataTable } from '../components/ui/Table';

const createUserSchema = z.object({
  username: z.string().min(3, '用户名至少3个字符').max(50),
  name: z.string().min(2, '姓名至少2个字符').max(50),
  email: z.string().email('请输入有效的邮箱地址'),
  role: z.enum(['accelerator_physicist', 'fel_physicist', 'experiment_lead', 'chief_scientist', 'admin']),
  password: z.string().min(6, '密码至少6个字符'),
  confirmPassword: z.string(),
}).refine((data) => data.password === data.confirmPassword, {
  message: '两次输入的密码不一致',
  path: ['confirmPassword'],
});

const editUserSchema = z.object({
  name: z.string().min(2, '姓名至少2个字符').max(50),
  email: z.string().email('请输入有效的邮箱地址'),
  role: z.enum(['accelerator_physicist', 'fel_physicist', 'experiment_lead', 'chief_scientist', 'admin']),
});

const resetPasswordSchema = z.object({
  password: z.string().min(6, '密码至少6个字符'),
  confirmPassword: z.string(),
}).refine((data) => data.password === data.confirmPassword, {
  message: '两次输入的密码不一致',
  path: ['confirmPassword'],
});

type CreateUserFormData = z.infer<typeof createUserSchema>;
type EditUserFormData = z.infer<typeof editUserSchema>;
type ResetPasswordFormData = z.infer<typeof resetPasswordSchema>;

const mockUsers: User[] = [
  {
    id: '1',
    username: 'admin',
    name: '系统管理员',
    email: 'admin@fel-lab.com',
    role: 'admin',
    active: true,
    createdAt: '2024-01-01T00:00:00Z',
    lastLogin: '2024-01-15T10:30:00Z',
  },
  {
    id: '2',
    username: 'zhang_san',
    name: '张三',
    email: 'zhangsan@fel-lab.com',
    role: 'accelerator_physicist',
    active: true,
    createdAt: '2024-01-05T09:00:00Z',
    lastLogin: '2024-01-14T16:45:00Z',
  },
  {
    id: '3',
    username: 'li_si',
    name: '李四',
    email: 'lisi@fel-lab.com',
    role: 'fel_physicist',
    active: true,
    createdAt: '2024-01-08T14:00:00Z',
    lastLogin: '2024-01-15T09:20:00Z',
  },
  {
    id: '4',
    username: 'wang_wu',
    name: '王五',
    email: 'wangwu@fel-lab.com',
    role: 'experiment_lead',
    active: false,
    createdAt: '2024-01-10T11:00:00Z',
    lastLogin: '2024-01-12T08:30:00Z',
  },
  {
    id: '5',
    username: 'zhao_liu',
    name: '赵六',
    email: 'zhaoliu@fel-lab.com',
    role: 'chief_scientist',
    active: true,
    createdAt: '2024-01-03T10:00:00Z',
    lastLogin: '2024-01-15T08:00:00Z',
  },
];

const roleOptions = Object.entries(USER_ROLE_LABELS).map(([value, label]) => ({
  value,
  label,
}));

export default function Users() {
  const { user: currentUser } = useAuthStore();
  const [users, setUsers] = useState<User[]>(mockUsers);
  const [isLoading, setIsLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');

  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [passwordModalOpen, setPasswordModalOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [toggleDialogOpen, setToggleDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);

  const {
    register: registerCreate,
    handleSubmit: handleSubmitCreate,
    reset: resetCreate,
    formState: { errors: errorsCreate, isSubmitting: isSubmittingCreate },
  } = useForm<CreateUserFormData>({
    resolver: zodResolver(createUserSchema),
    defaultValues: {
      username: '',
      name: '',
      email: '',
      role: 'accelerator_physicist',
      password: '',
      confirmPassword: '',
    },
  });

  const {
    register: registerEdit,
    handleSubmit: handleSubmitEdit,
    reset: resetEdit,
    formState: { errors: errorsEdit, isSubmitting: isSubmittingEdit },
    setValue,
  } = useForm<EditUserFormData>({
    resolver: zodResolver(editUserSchema),
    defaultValues: {
      name: '',
      email: '',
      role: 'accelerator_physicist',
    },
  });

  const {
    register: registerPassword,
    handleSubmit: handleSubmitPassword,
    reset: resetPassword,
    formState: { errors: errorsPassword, isSubmitting: isSubmittingPassword },
  } = useForm<ResetPasswordFormData>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: {
      password: '',
      confirmPassword: '',
    },
  });

  useEffect(() => {
    if (currentUser?.role !== 'admin') {
      console.warn('非管理员用户尝试访问用户管理页面');
    }
  }, [currentUser]);

  const filteredUsers = useMemo(() => {
    return users.filter((user) => {
      const matchesSearch =
        user.username.toLowerCase().includes(searchQuery.toLowerCase()) ||
        user.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        user.email.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesRole = roleFilter === 'all' || user.role === roleFilter;
      const matchesStatus =
        statusFilter === 'all' ||
        (statusFilter === 'active' && user.active) ||
        (statusFilter === 'inactive' && !user.active);
      return matchesSearch && matchesRole && matchesStatus;
    });
  }, [users, searchQuery, roleFilter, statusFilter]);

  const handleCreateUser = async (data: CreateUserFormData) => {
    setIsLoading(true);
    try {
      const response = await authAPI.createUser({
        username: data.username,
        name: data.name,
        email: data.email,
        role: data.role as UserRole,
        password: data.password,
        active: true,
      });
      setUsers([...users, response.data.data!]);
      setCreateModalOpen(false);
      resetCreate();
    } catch (error) {
      console.error('创建用户失败:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleEditUser = async (data: EditUserFormData) => {
    if (!selectedUser) return;
    setIsLoading(true);
    try {
      const response = await authAPI.updateUser(selectedUser.id, {
        name: data.name,
        email: data.email,
        role: data.role as UserRole,
      });
      setUsers(users.map((u) => (u.id === selectedUser.id ? response.data.data! : u)));
      setEditModalOpen(false);
      setSelectedUser(null);
    } catch (error) {
      console.error('更新用户失败:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleResetPassword = async (data: ResetPasswordFormData) => {
    if (!selectedUser) return;
    setIsLoading(true);
    try {
      console.log(`重置用户 ${selectedUser.id} 的密码`);
      setPasswordModalOpen(false);
      setSelectedUser(null);
      resetPassword();
    } catch (error) {
      console.error('重置密码失败:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleToggleUserActive = async () => {
    if (!selectedUser) return;
    setIsLoading(true);
    try {
      await authAPI.toggleUserActive(selectedUser.id, !selectedUser.active);
      setUsers(
        users.map((u) =>
          u.id === selectedUser.id ? { ...u, active: !u.active } : u
        )
      );
      setToggleDialogOpen(false);
      setSelectedUser(null);
    } catch (error) {
      console.error('更新用户状态失败:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleDeleteUser = async () => {
    if (!selectedUser) return;
    setIsLoading(true);
    try {
      setUsers(users.filter((u) => u.id !== selectedUser.id));
      setDeleteDialogOpen(false);
      setSelectedUser(null);
    } catch (error) {
      console.error('删除用户失败:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const openEditModal = (user: User) => {
    setSelectedUser(user);
    setValue('name', user.name);
    setValue('email', user.email);
    setValue('role', user.role);
    setEditModalOpen(true);
  };

  const formatDate = (dateStr?: string) => {
    if (!dateStr) return '-';
    return new Date(dateStr).toLocaleString('zh-CN', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const getRoleBadge = (role: UserRole) => {
    const colorMap: Record<UserRole, string> = {
      accelerator_physicist: 'bg-blue-500/20 text-blue-400',
      fel_physicist: 'bg-purple-500/20 text-purple-400',
      experiment_lead: 'bg-orange-500/20 text-orange-400',
      chief_scientist: 'bg-emerald-500/20 text-emerald-400',
      admin: 'bg-red-500/20 text-red-400',
    };
    return (
      <span className={`px-2 py-1 rounded text-xs font-medium ${colorMap[role]}`}>
        {USER_ROLE_LABELS[role]}
      </span>
    );
  };

  const columns: ColumnDef<User>[] = [
    {
      accessorKey: 'username',
      header: '用户名',
      cell: ({ row }) => (
        <div className="font-medium text-slate-100">{row.original.username}</div>
      ),
    },
    {
      accessorKey: 'name',
      header: '姓名',
      cell: ({ row }) => <div>{row.original.name}</div>,
    },
    {
      accessorKey: 'email',
      header: '邮箱',
      cell: ({ row }) => (
        <div className="text-slate-400">{row.original.email}</div>
      ),
    },
    {
      accessorKey: 'role',
      header: '角色',
      cell: ({ row }) => getRoleBadge(row.original.role),
    },
    {
      accessorKey: 'active',
      header: '状态',
      cell: ({ row }) => (
        <Badge variant={row.original.active ? 'success' : 'destructive'}>
          {row.original.active ? '启用' : '禁用'}
        </Badge>
      ),
    },
    {
      accessorKey: 'createdAt',
      header: '创建时间',
      cell: ({ row }) => formatDate(row.original.createdAt),
    },
    {
      accessorKey: 'lastLogin',
      header: '最后登录',
      cell: ({ row }) => formatDate(row.original.lastLogin),
    },
    {
      id: 'actions',
      header: '操作',
      cell: ({ row }) => {
        const user = row.original;
        return (
          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => openEditModal(user)}
              title="编辑用户"
            >
              <Edit className="w-4 h-4" />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setSelectedUser(user);
                setPasswordModalOpen(true);
              }}
              title="重置密码"
            >
              <Lock className="w-4 h-4" />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setSelectedUser(user);
                setToggleDialogOpen(true);
              }}
              title={user.active ? '禁用用户' : '启用用户'}
            >
              {user.active ? (
                <UserX className="w-4 h-4 text-amber-500" />
              ) : (
                <UserCheck className="w-4 h-4 text-green-500" />
              )}
            </Button>
          </div>
        );
      },
    },
  ];

  if (currentUser?.role !== 'admin') {
    return (
      <div className="min-h-screen bg-slate-900 text-slate-100 flex items-center justify-center">
        <Card className="max-w-md">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <XCircle className="w-6 h-6 text-red-500" />
              访问被拒绝
            </CardTitle>
            <CardDescription>
              您没有权限访问此页面。用户管理功能仅对系统管理员开放。
            </CardDescription>
          </CardHeader>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-900 text-slate-100">
      <div className="p-6 max-w-[1600px] mx-auto">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold mb-2 flex items-center gap-3">
              <UsersIcon className="w-8 h-8 text-sky-500" />
              用户管理
            </h1>
            <p className="text-slate-400">管理系统用户账户和权限</p>
          </div>
          <Button
            onClick={() => setCreateModalOpen(true)}
            leftIcon={<Plus className="w-4 h-4" />}
          >
            新建用户
          </Button>
        </div>

        <Card>
          <CardHeader>
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
              <div>
                <CardTitle>用户列表</CardTitle>
                <CardDescription>
                  共 {users.length} 个用户，{users.filter(u => u.active).length} 个已启用
                </CardDescription>
              </div>
              <div className="flex flex-col sm:flex-row gap-3">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                  <Input
                    placeholder="搜索用户名、姓名或邮箱..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-10 w-full sm:w-64"
                  />
                </div>
                <Select value={roleFilter} onValueChange={setRoleFilter}>
                  <SelectTrigger className="w-full sm:w-40">
                    <SelectValue placeholder="全部角色" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">全部角色</SelectItem>
                    {roleOptions.map((role) => (
                      <SelectItem key={role.value} value={role.value}>
                        {role.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Select value={statusFilter} onValueChange={setStatusFilter}>
                  <SelectTrigger className="w-full sm:w-40">
                    <SelectValue placeholder="全部状态" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">全部状态</SelectItem>
                    <SelectItem value="active">已启用</SelectItem>
                    <SelectItem value="inactive">已禁用</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <DataTable
              columns={columns}
              data={filteredUsers}
              pageSize={10}
            />
          </CardContent>
        </Card>
      </div>

      <Modal open={createModalOpen} onOpenChange={setCreateModalOpen}>
        <ModalContent>
          <ModalHeader>
            <ModalTitle>新建用户</ModalTitle>
            <ModalDescription>
              创建新的系统用户账户
            </ModalDescription>
          </ModalHeader>
          <form onSubmit={handleSubmitCreate(handleCreateUser)} className="space-y-4">
            <div className="space-y-2">
              <label className="text-sm font-medium text-slate-200">用户名</label>
              <Input
                {...registerCreate('username')}
                error={!!errorsCreate.username}
                placeholder="请输入用户名"
              />
              {errorsCreate.username && (
                <p className="text-sm text-red-400">{errorsCreate.username.message}</p>
              )}
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium text-slate-200">姓名</label>
              <Input
                {...registerCreate('name')}
                error={!!errorsCreate.name}
                placeholder="请输入姓名"
              />
              {errorsCreate.name && (
                <p className="text-sm text-red-400">{errorsCreate.name.message}</p>
              )}
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium text-slate-200">邮箱</label>
              <Input
                type="email"
                {...registerCreate('email')}
                error={!!errorsCreate.email}
                placeholder="请输入邮箱"
              />
              {errorsCreate.email && (
                <p className="text-sm text-red-400">{errorsCreate.email.message}</p>
              )}
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium text-slate-200">角色</label>
              <Select
                defaultValue="accelerator_physicist"
                onValueChange={(value) => registerCreate('role').onChange({ target: { value } })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {roleOptions.map((role) => (
                    <SelectItem key={role.value} value={role.value}>
                      {role.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {errorsCreate.role && (
                <p className="text-sm text-red-400">{errorsCreate.role.message}</p>
              )}
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium text-slate-200">密码</label>
              <Input
                type="password"
                {...registerCreate('password')}
                error={!!errorsCreate.password}
                placeholder="请输入密码"
              />
              {errorsCreate.password && (
                <p className="text-sm text-red-400">{errorsCreate.password.message}</p>
              )}
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium text-slate-200">确认密码</label>
              <Input
                type="password"
                {...registerCreate('confirmPassword')}
                error={!!errorsCreate.confirmPassword}
                placeholder="请再次输入密码"
              />
              {errorsCreate.confirmPassword && (
                <p className="text-sm text-red-400">{errorsCreate.confirmPassword.message}</p>
              )}
            </div>
            <ModalFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setCreateModalOpen(false);
                  resetCreate();
                }}
              >
                <X className="w-4 h-4" />
                取消
              </Button>
              <Button type="submit" isLoading={isLoading || isSubmittingCreate}>
                <CheckCircle2 className="w-4 h-4" />
                创建用户
              </Button>
            </ModalFooter>
          </form>
        </ModalContent>
      </Modal>

      <Modal open={editModalOpen} onOpenChange={setEditModalOpen}>
        <ModalContent>
          <ModalHeader>
            <ModalTitle>编辑用户</ModalTitle>
            <ModalDescription>
              修改用户 {selectedUser?.name} 的信息
            </ModalDescription>
          </ModalHeader>
          <form onSubmit={handleSubmitEdit(handleEditUser)} className="space-y-4">
            <div className="space-y-2">
              <label className="text-sm font-medium text-slate-200">用户名</label>
              <Input
                value={selectedUser?.username}
                disabled
                className="bg-slate-700/50 cursor-not-allowed"
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium text-slate-200">姓名</label>
              <Input
                {...registerEdit('name')}
                error={!!errorsEdit.name}
                placeholder="请输入姓名"
              />
              {errorsEdit.name && (
                <p className="text-sm text-red-400">{errorsEdit.name.message}</p>
              )}
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium text-slate-200">邮箱</label>
              <Input
                type="email"
                {...registerEdit('email')}
                error={!!errorsEdit.email}
                placeholder="请输入邮箱"
              />
              {errorsEdit.email && (
                <p className="text-sm text-red-400">{errorsEdit.email.message}</p>
              )}
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium text-slate-200">角色</label>
              <Select
                defaultValue={selectedUser?.role}
                onValueChange={(value) => setValue('role', value as UserRole)}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {roleOptions.map((role) => (
                    <SelectItem key={role.value} value={role.value}>
                      {role.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {errorsEdit.role && (
                <p className="text-sm text-red-400">{errorsEdit.role.message}</p>
              )}
            </div>
            <ModalFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setEditModalOpen(false);
                  setSelectedUser(null);
                  resetEdit();
                }}
              >
                <X className="w-4 h-4" />
                取消
              </Button>
              <Button type="submit" isLoading={isLoading || isSubmittingEdit}>
                <CheckCircle2 className="w-4 h-4" />
                保存修改
              </Button>
            </ModalFooter>
          </form>
        </ModalContent>
      </Modal>

      <Modal open={passwordModalOpen} onOpenChange={setPasswordModalOpen}>
        <ModalContent>
          <ModalHeader>
            <ModalTitle>重置密码</ModalTitle>
            <ModalDescription>
              为用户 {selectedUser?.name} 设置新密码
            </ModalDescription>
          </ModalHeader>
          <form onSubmit={handleSubmitPassword(handleResetPassword)} className="space-y-4">
            <div className="space-y-2">
              <label className="text-sm font-medium text-slate-200">新密码</label>
              <Input
                type="password"
                {...registerPassword('password')}
                error={!!errorsPassword.password}
                placeholder="请输入新密码"
              />
              {errorsPassword.password && (
                <p className="text-sm text-red-400">{errorsPassword.password.message}</p>
              )}
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium text-slate-200">确认新密码</label>
              <Input
                type="password"
                {...registerPassword('confirmPassword')}
                error={!!errorsPassword.confirmPassword}
                placeholder="请再次输入新密码"
              />
              {errorsPassword.confirmPassword && (
                <p className="text-sm text-red-400">{errorsPassword.confirmPassword.message}</p>
              )}
            </div>
            <ModalFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setPasswordModalOpen(false);
                  setSelectedUser(null);
                  resetPassword();
                }}
              >
                <X className="w-4 h-4" />
                取消
              </Button>
              <Button type="submit" isLoading={isLoading || isSubmittingPassword}>
                <Lock className="w-4 h-4" />
                重置密码
              </Button>
            </ModalFooter>
          </form>
        </ModalContent>
      </Modal>

      <AlertDialog open={toggleDialogOpen} onOpenChange={setToggleDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {selectedUser?.active ? '禁用用户' : '启用用户'}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {selectedUser?.active
                ? `确定要禁用用户 "${selectedUser.name}" 吗？禁用后该用户将无法登录系统。`
                : `确定要启用用户 "${selectedUser?.name}" 吗？启用后该用户可以正常登录系统。`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setSelectedUser(null)}>
              取消
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={handleToggleUserActive}
              className={selectedUser?.active ? 'bg-red-500 hover:bg-red-600' : 'bg-green-500 hover:bg-green-600'}
            >
              {selectedUser?.active ? '确认禁用' : '确认启用'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>删除用户</AlertDialogTitle>
            <AlertDialogDescription>
              确定要删除用户 "{selectedUser?.name}" 吗？此操作不可撤销。
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setSelectedUser(null)}>
              取消
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteUser}
              className="bg-red-500 hover:bg-red-600"
            >
              <Trash2 className="w-4 h-4" />
              确认删除
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
