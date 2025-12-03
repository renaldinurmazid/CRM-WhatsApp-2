import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { router } from '@inertiajs/react';
import { useState } from 'react';

interface ContactCreateProps {
    isOpen: boolean;
    onOpenChange: (open: boolean) => void;
    onSuccess: (contact: {
        id: number;
        name: string;
        phone_number: string;
    }) => void;
}

export default function ContactCreate({
    isOpen,
    onOpenChange,
    onSuccess,
}: ContactCreateProps) {
    const [formData, setFormData] = useState({
        name: '',
        phone_number: '',
    });

    const [errors, setErrors] = useState<Record<string, string>>({});
    const [isLoading, setIsLoading] = useState(false);

    const handleChange = (
        e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
    ) => {
        const { name, value } = e.target;
        setFormData((prev) => ({
            ...prev,
            [name]: value,
        }));
        if (errors[name]) {
            setErrors((prev) => ({
                ...prev,
                [name]: '',
            }));
        }
    };

    const handleSubmit = () => {
        setErrors({});
        setIsLoading(true);

        const payload = {
            name: formData.name,
            phone_number: formData.phone_number,
        };

        router.post('/contacts', payload, {
            onSuccess: () => {
                setFormData({
                    name: '',
                    phone_number: '',
                });
                setIsLoading(false);
                onOpenChange(false);
                onSuccess({
                    id: 0,
                    name: formData.name,
                    phone_number: formData.phone_number,
                });
            },
            onError: (errors) => {
                setErrors(errors);
                setIsLoading(false);
            },
        });
    };

    return (
        <Dialog open={isOpen} onOpenChange={onOpenChange}>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Tambah Kontak</DialogTitle>
                    <DialogDescription>
                        Masukkan informasi kontak baru di bawah ini
                    </DialogDescription>
                </DialogHeader>

                <div className="space-y-4">
                    <div className="grid gap-2">
                        <Label htmlFor="name">Nama *</Label>
                        <Input
                            id="name"
                            name="name"
                            placeholder="Nama lengkap"
                            value={formData.name}
                            onChange={handleChange}
                        />
                        {errors.name && (
                            <p className="text-sm text-red-600">
                                {errors.name}
                            </p>
                        )}
                    </div>

                    <div className="grid gap-2">
                        <Label htmlFor="phone_number">Nomor Telepon *</Label>
                        <Input
                            id="phone_number"
                            name="phone_number"
                            placeholder="62812345678"
                            value={formData.phone_number}
                            onChange={handleChange}
                        />
                        {errors.phone_number && (
                            <p className="text-sm text-red-600">
                                {errors.phone_number}
                            </p>
                        )}
                    </div>
                </div>

                <div className="flex justify-end gap-2 pt-4">
                    <Button
                        variant="outline"
                        onClick={() => onOpenChange(false)}
                        disabled={isLoading}
                    >
                        Batal
                    </Button>
                    <Button onClick={handleSubmit} disabled={isLoading}>
                        {isLoading ? 'Menyimpan...' : 'Simpan'}
                    </Button>
                </div>
            </DialogContent>
        </Dialog>
    );
}
