/* eslint-disable react-hooks/set-state-in-effect */
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogClose,
    DialogContent,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { router } from '@inertiajs/react';
import { useEffect, useState } from 'react';

interface Role {
    id: number;
    name: string;
}

interface UserEditProps {
    isOpen: boolean;
    onClose: () => void;
    onUserUpdated?: () => void;
    user?: {
        id: number;
        name: string;
        email: string;
        role: string;
        status: 'Active' | 'Inactive';
    };
    roles: Role[];
}

export const UserEdit = ({
    isOpen,
    onClose,
    user,
    roles,
    onUserUpdated,
}: UserEditProps) => {
    const [formData, setFormData] = useState({
        id: 0,
        name: '',
        email: '',
        role: '',
        status: 'active',
    });

    const [errors, setErrors] = useState<Record<string, string>>({});
    const [isLoading, setIsLoading] = useState(false);

    // Initialize form data when user changes or modal opens
    // This pattern is necessary for modal forms to sync data from props to state
    useEffect(() => {
        if (!isOpen) {
            return;
        }

        if (user) {
            setFormData({
                id: user.id,
                name: user.name,
                email: user.email,
                role: user.role,
                status: user.status === 'Active' ? 'active' : 'inactive',
            });
            setErrors({});
        }
    }, [isOpen, user]);

    const handleChange = (
        e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>,
    ) => {
        const { name, value } = e.target;
        setFormData((prev) => ({
            ...prev,
            [name]: value,
        }));
        // Clear error when user starts typing
        if (errors[name]) {
            setErrors((prev) => ({
                ...prev,
                [name]: '',
            }));
        }
    };

    const handleSubmit = async () => {
        setErrors({});

        // Validation
        const newErrors: Record<string, string> = {};

        if (!formData.name.trim()) {
            newErrors.name = 'Nama harus diisi';
        }
        if (!formData.email.trim()) {
            newErrors.email = 'Email harus diisi';
        } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
            newErrors.email = 'Format email tidak valid';
        }

        if (!formData.role) {
            newErrors.role = 'Role harus dipilih';
        }

        if (Object.keys(newErrors).length > 0) {
            setErrors(newErrors);
            return;
        }

        setIsLoading(true);

        // Prepare payload - exclude password fields if empty
        const payload: Record<string, string | number | boolean> = {
            name: formData.name,
            email: formData.email,
            role: formData.role,
            status: formData.status,
        };

        router.put(`/users/${formData.id}`, payload, {
            preserveScroll: true,
            onSuccess: () => {
                handleClose();
                onUserUpdated?.();
            },
            onError: (errors) => {
                setErrors(errors);
            },
            onFinish: () => {
                setIsLoading(false);
            },
        });
    };

    const handleClose = () => {
        setFormData({
            id: 0,
            name: '',
            email: '',
            role: '',
            status: 'active',
        });
        setErrors({});
        onClose();
    };

    return (
        <Dialog open={isOpen} onOpenChange={handleClose}>
            <DialogContent className="max-w-[600px]">
                <DialogHeader>
                    <DialogTitle>Edit Pengguna</DialogTitle>
                </DialogHeader>

                <div className="grid gap-4">
                    {/* Name */}
                    <div className="grid gap-2">
                        <Label htmlFor="edit-name">Nama</Label>
                        <Input
                            id="edit-name"
                            name="name"
                            type="text"
                            placeholder="Masukkan nama lengkap"
                            value={formData.name}
                            onChange={handleChange}
                        />
                        {errors.name && (
                            <p className="text-sm text-red-600">
                                {errors.name}
                            </p>
                        )}
                    </div>

                    {/* Email */}
                    <div className="grid gap-2">
                        <Label htmlFor="edit-email">Email</Label>
                        <Input
                            id="edit-email"
                            name="email"
                            type="email"
                            placeholder="Masukkan email"
                            value={formData.email}
                            onChange={handleChange}
                        />
                        {errors.email && (
                            <p className="text-sm text-red-600">
                                {errors.email}
                            </p>
                        )}
                    </div>
                    {/* Role */}
                    <div className="grid gap-2">
                        <Label htmlFor="edit-role">Role</Label>
                        <select
                            id="edit-role"
                            name="role"
                            value={formData.role}
                            onChange={handleChange}
                            className="rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus:ring-2 focus:ring-ring focus:ring-offset-2 focus:outline-none"
                        >
                            <option value="">Pilih Role</option>
                            {roles.map((role) => (
                                <option
                                    key={role.id}
                                    value={role.name}
                                    className="capitalize"
                                >
                                    {role.name}
                                </option>
                            ))}
                        </select>
                        {errors.role && (
                            <p className="text-sm text-red-600">
                                {errors.role}
                            </p>
                        )}
                    </div>

                    {/* Status */}
                    <div className="grid gap-2">
                        <Label htmlFor="edit-status">Status</Label>
                        <select
                            id="edit-status"
                            name="status"
                            value={formData.status}
                            onChange={handleChange}
                            className="rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus:ring-2 focus:ring-ring focus:ring-offset-2 focus:outline-none"
                        >
                            <option value="active">Aktif</option>
                            <option value="inactive">Tidak Aktif</option>
                        </select>
                    </div>
                </div>

                <DialogFooter>
                    <DialogClose asChild>
                        <Button
                            type="button"
                            variant="outline"
                            onClick={handleClose}
                        >
                            Batal
                        </Button>
                    </DialogClose>
                    <Button
                        type="button"
                        disabled={isLoading}
                        onClick={handleSubmit}
                    >
                        {isLoading ? 'Menyimpan...' : 'Simpan'}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
};
