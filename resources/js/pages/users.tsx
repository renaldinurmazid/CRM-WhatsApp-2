import { DeleteConfirmationDialog } from '@/components/delete-confirmation-dialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import AppLayout from '@/layouts/app-layout';
import { type BreadcrumbItem } from '@/types';
import { Head, router } from '@inertiajs/react';
import { Edit2, PlusIcon, Search, Trash, User } from 'lucide-react';
import { useEffect, useState } from 'react';
import { UserCreate } from './users/user-create';
import { UserEdit } from './users/user-edit';

interface PageUser {
    id: number;
    name: string;
    email: string;
    role: string;
    status: 'Active' | 'Inactive';
    avatar: string;
}

interface Role {
    id: number;
    name: string;
}

interface Props {
    users: PageUser[];
    roles?: Role[];
    pagination?: {
        current_page: number;
        last_page: number;
        per_page: number;
        total: number;
        from: number;
        to: number;
    };
}

const breadcrumbs: BreadcrumbItem[] = [
    {
        title: 'Manajemen Pengguna',
        href: '/users',
    },
];

export default function UserManagement({
    users: initialUsers,
    roles = [],
    pagination,
}: Props) {
    const [users, setUsers] = useState<PageUser[]>(initialUsers);
    const [currentPage, setCurrentPage] = useState(
        pagination?.current_page || 1,
    );
    const [searchQuery, setSearchQuery] = useState('');
    const [isUserCreateOpen, setIsUserCreateOpen] = useState(false);
    const [isUserEditOpen, setIsUserEditOpen] = useState(false);
    const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
    const [deletingUser, setDeletingUser] = useState<PageUser | undefined>();
    const [editingUser, setEditingUser] = useState<PageUser | undefined>();
    const [isDeleting, setIsDeleting] = useState(false);
    const [selectedRole, setSelectedRole] = useState('all');
    const [selectedStatus, setSelectedStatus] = useState('all');

    // Sync users when props change
    useEffect(() => {
        setUsers(initialUsers);
    }, [initialUsers]);

    const handleUserCreated = () => {
        // Refetch only users data without full page reload
        router.reload({
            only: ['users', 'pagination'],
        });
    };

    const handleUserUpdated = () => {
        // Refetch only users data without full page reload
        router.reload({
            only: ['users', 'pagination'],
        });
    };

    const handleEditUser = (user: PageUser) => {
        setEditingUser(user);
        setIsUserEditOpen(true);
    };

    const handleCloseEdit = () => {
        setIsUserEditOpen(false);
        setEditingUser(undefined);
    };

    const handleDeleteUser = (user: PageUser) => {
        setDeletingUser(user);
        setIsDeleteDialogOpen(true);
    };

    const handleConfirmDelete = async () => {
        if (!deletingUser) return;

        setIsDeleting(true);

        router.delete(`/users/${deletingUser.id}`, {
            preserveScroll: true,
            onSuccess: () => {
                setIsDeleteDialogOpen(false);
                setDeletingUser(undefined);
                router.reload({
                    only: ['users', 'pagination'],
                });
            },
            onError: () => {
                setIsDeleting(false);
            },
            onFinish: () => {
                setIsDeleting(false);
            },
        });
    };

    const handleCloseDeleteDialog = () => {
        setIsDeleteDialogOpen(false);
        setDeletingUser(undefined);
    };

    const handlePageChange = (page: number) => {
        setCurrentPage(page);
        router.get(
            `/users?page=${page}`,
            {},
            {
                preserveScroll: true,
            },
        );
    };

    const filteredUsers = users.filter((user) => {
        const matchSearch =
            user.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
            user.email.toLowerCase().includes(searchQuery.toLowerCase());
        const matchRole = selectedRole === 'all' || user.role === selectedRole;
        const matchStatus =
            selectedStatus === 'all' ||
            (selectedStatus === 'active' && user.status === 'Active') ||
            (selectedStatus === 'inactive' && user.status === 'Inactive');
        return matchSearch && matchRole && matchStatus;
    });

    const handleCreateUser = () => {
        setIsUserCreateOpen(true);
    };

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Manajemen Pengguna" />
            <div className="px-4 py-6">
                <div className="space-y-6">
                    {/* Header */}
                    <div className="flex items-center justify-end">
                        <Button
                            variant="outline"
                            aria-label="Submit"
                            onClick={handleCreateUser}
                        >
                            <PlusIcon />
                            <span>Create User</span>
                        </Button>
                    </div>

                    {/* Filters */}
                    <div className="rounded-lg border border-gray-200 bg-white p-4 shadow-sm dark:border-zinc-800 dark:bg-zinc-950">
                        <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
                            {/* Search */}
                            <div className="md:col-span-2">
                                <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-zinc-300">
                                    Search
                                </label>
                                <div className="relative">
                                    <Search className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 transform text-gray-400 dark:text-zinc-500" />
                                    <input
                                        type="text"
                                        placeholder="Search by name or email"
                                        value={searchQuery}
                                        onChange={(e) =>
                                            setSearchQuery(e.target.value)
                                        }
                                        className="w-full rounded-lg border border-gray-300 bg-white py-2 pr-4 pl-10 text-sm text-gray-900 placeholder-gray-500 focus:border-transparent focus:ring-2 focus:ring-blue-500 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-white dark:placeholder-zinc-400"
                                    />
                                </div>
                            </div>

                            {/* Role Filter */}
                            <div>
                                <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-zinc-300">
                                    Role
                                </label>
                                <select
                                    value={selectedRole}
                                    onChange={(e) =>
                                        setSelectedRole(e.target.value)
                                    }
                                    className="w-full rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm text-gray-900 focus:border-transparent focus:ring-2 focus:ring-blue-500 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-white"
                                >
                                    {roles.map((role) => (
                                        <option
                                            key={role.id}
                                            value={role.name}
                                            className="capitalize"
                                        >
                                            {role.name}
                                        </option>
                                    ))}
                                    <option value="all">All Roles</option>
                                </select>
                            </div>

                            {/* Status Filter */}
                            <div>
                                <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-zinc-300">
                                    Status
                                </label>
                                <select
                                    value={selectedStatus}
                                    onChange={(e) =>
                                        setSelectedStatus(e.target.value)
                                    }
                                    className="w-full rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm text-gray-900 focus:border-transparent focus:ring-2 focus:ring-blue-500 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-white"
                                >
                                    <option value="all">All Status</option>
                                    <option value="active">Aktif</option>
                                    <option value="inactive">
                                        Tidak Aktif
                                    </option>
                                </select>
                            </div>
                        </div>
                    </div>

                    {/* Users Table */}
                    <div className="overflow-hidden rounded-lg border border-gray-200 bg-white shadow-sm dark:border-zinc-800 dark:bg-zinc-950">
                        <div className="overflow-x-auto">
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead>Avatar</TableHead>
                                        <TableHead>Name</TableHead>
                                        <TableHead>Email</TableHead>
                                        <TableHead>Role</TableHead>
                                        <TableHead>Status</TableHead>
                                        <TableHead>Action</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {filteredUsers.map((data) => (
                                        <TableRow key={data.id}>
                                            <TableCell className="font-medium">
                                                <div className="flex h-12 w-12 overflow-hidden rounded-full border border-zinc-200 dark:border-zinc-700">
                                                    <img
                                                        src={data.avatar}
                                                        alt={data.name}
                                                        className="h-full w-full object-cover"
                                                    />
                                                </div>
                                            </TableCell>
                                            <TableCell>{data.name}</TableCell>
                                            <TableCell>{data.email}</TableCell>
                                            <TableCell>
                                                <Badge
                                                    className="capitalize"
                                                    variant={
                                                        data.role ===
                                                        'superadmin'
                                                            ? 'destructive'
                                                            : 'secondary'
                                                    }
                                                >
                                                    {data.role}
                                                </Badge>
                                            </TableCell>
                                            <TableCell>
                                                <Badge
                                                    variant={
                                                        data.status === 'Active'
                                                            ? 'default'
                                                            : 'secondary'
                                                    }
                                                >
                                                    {data.status}
                                                </Badge>
                                            </TableCell>
                                            <TableCell>
                                                {data.role !== 'superadmin' && (
                                                    <div className="flex gap-2">
                                                        <Button
                                                            variant="outline"
                                                            size="icon"
                                                            aria-label="Edit"
                                                            onClick={() =>
                                                                handleEditUser(
                                                                    data,
                                                                )
                                                            }
                                                        >
                                                            <Edit2 />
                                                        </Button>
                                                        <Button
                                                            variant="outline"
                                                            size="icon"
                                                            onClick={() =>
                                                                handleDeleteUser(
                                                                    data,
                                                                )
                                                            }
                                                            aria-label="Delete"
                                                        >
                                                            <Trash />
                                                        </Button>
                                                    </div>
                                                )}
                                            </TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        </div>

                        {/* Empty State */}
                        {filteredUsers.length === 0 && (
                            <div className="flex flex-col items-center justify-center py-12">
                                <User className="mb-4 h-12 w-12 text-gray-400 dark:text-zinc-600" />
                                <h3 className="mb-1 text-lg font-medium text-gray-900 dark:text-white">
                                    Tidak ada pengguna
                                </h3>
                                <p className="text-gray-500 dark:text-zinc-400">
                                    Coba sesuaikan filter pencarian Anda
                                </p>
                            </div>
                        )}
                    </div>

                    {/* Pagination */}
                    {pagination && pagination.last_page > 1 && (
                        <div className="flex items-center justify-center gap-2">
                            <Button
                                variant="outline"
                                onClick={() =>
                                    handlePageChange(currentPage - 1)
                                }
                                disabled={currentPage === 1}
                            >
                                Previous
                            </Button>
                            <div className="flex gap-1">
                                {Array.from(
                                    { length: pagination.last_page },
                                    (_, i) => i + 1,
                                ).map((page) => (
                                    <Button
                                        key={page}
                                        variant={
                                            currentPage === page
                                                ? 'default'
                                                : 'outline'
                                        }
                                        onClick={() => handlePageChange(page)}
                                        className="h-10 w-10 p-0"
                                    >
                                        {page}
                                    </Button>
                                ))}
                            </div>
                            <Button
                                variant="outline"
                                onClick={() =>
                                    handlePageChange(currentPage + 1)
                                }
                                disabled={currentPage === pagination.last_page}
                            >
                                Next
                            </Button>
                        </div>
                    )}
                </div>
            </div>
            <DeleteConfirmationDialog
                isOpen={isDeleteDialogOpen}
                onClose={handleCloseDeleteDialog}
                onConfirm={handleConfirmDelete}
                title="Hapus Pengguna"
                description={`Apakah Anda yakin ingin menghapus pengguna "${deletingUser?.name}"? Tindakan ini tidak dapat dibatalkan.`}
                confirmText="Hapus"
                isLoading={isDeleting}
            />
            <UserEdit
                isOpen={isUserEditOpen}
                onClose={handleCloseEdit}
                onUserUpdated={handleUserUpdated}
                user={editingUser}
                roles={roles}
            />
            <UserCreate
                isOpen={isUserCreateOpen}
                onClose={() => setIsUserCreateOpen(false)}
                onUserCreated={handleUserCreated}
                roles={roles}
            />
        </AppLayout>
    );
}
