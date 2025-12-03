import HeadingSmall from '@/components/heading-small';
import InputError from '@/components/input-error';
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
import AppLayout from '@/layouts/app-layout';
import SettingsLayout from '@/layouts/settings/layout';
import { type BreadcrumbItem } from '@/types';
import { Transition } from '@headlessui/react';
import { Form, Head, router } from '@inertiajs/react';
import axios from 'axios';
import { Loader2 } from 'lucide-react';
import { useEffect, useState } from 'react';

const breadcrumbs: BreadcrumbItem[] = [
    {
        title: 'Fonnte Account',
        href: '/settings/fonnte-account',
    },
];

interface FonnteAccount {
    id: number;
    token: string;
    phone: string | null;
    is_connected: boolean;
    created_at: string;
    updated_at: string;
}

export default function FonnteAccountPage({
    accounts,
}: {
    accounts: FonnteAccount[];
}) {
    // Get the first account if exists, or use empty values
    const [account, setAccount] = useState<FonnteAccount | null>(
        accounts.length > 0 ? accounts[0] : null,
    );
    const [isQrModalOpen, setIsQrModalOpen] = useState(false);
    const [qrCode, setQrCode] = useState<string | null>(null);
    const [isLoadingQr, setIsLoadingQr] = useState(false);
    const [qrError, setQrError] = useState<string | null>(null);

    // Listen for connection updates via Echo
    useEffect(() => {
        if (typeof window !== 'undefined' && window.Echo) {
            console.log(
                'Setting up Echo listener for fonnte-connection (public)',
            );

            window.Echo.channel('fonnte-connection').listen(
                '.connection.updated',
                (data: {
                    account_id: number;
                    is_connected: boolean;
                    phone: string;
                }) => {
                    if (account && data.account_id === account.id) {
                        console.log(
                            'Updating account status:',
                            data.is_connected,
                        );

                        setAccount({
                            ...account,
                            is_connected: data.is_connected,
                        });

                        // If connected, close the QR modal and reload
                        if (data.is_connected) {
                            console.log(
                                'Connection successful! Closing modal...',
                            );
                            setIsQrModalOpen(false);
                            setQrCode(null);
                            setQrError(null);
                            router.reload({ only: ['accounts'] });
                        }
                    }
                },
            );
        } else {
            console.warn('Echo is not available');
        }

        return () => {
            if (typeof window !== 'undefined' && window.Echo) {
                console.log('Cleaning up Echo listener');
                window.Echo.leave('fonnte-connection');
            }
        };
    }, [account]);

    // Poll for status updates while QR modal is open
    useEffect(() => {
        if (!isQrModalOpen || !account || !qrCode) return;

        console.log('Starting status polling...');

        const interval = setInterval(async () => {
            try {
                const response = await axios.get(
                    `/settings/fonnte-account/${account.id}/check-status`,
                );

                console.log('Status check response:', response.data);

                if (response.data.is_connected) {
                    console.log('Status polling detected connection!');
                    setAccount({
                        ...account,
                        is_connected: true,
                    });
                    setIsQrModalOpen(false);
                    setQrCode(null);
                    setQrError(null);
                    router.reload({ only: ['accounts'] });
                }
            } catch (error) {
                console.error('Error checking status:', error);
            }
        }, 2000); // Check every 2 seconds for faster detection

        return () => {
            console.log('Stopping status polling');
            clearInterval(interval);
        };
    }, [isQrModalOpen, account, qrCode]);

    const handleConnectNow = async () => {
        if (!account) return;

        setIsQrModalOpen(true);
        setIsLoadingQr(true);
        setQrError(null);
        setQrCode(null);

        try {
            const response = await axios.get(
                `/settings/fonnte-account/${account.id}/qr`,
            );

            if (response.data.status) {
                setQrCode(response.data.qr);
            } else {
                setQrError(response.data.message || 'Failed to get QR code');
            }
        } catch (error) {
            if (axios.isAxiosError(error)) {
                setQrError(
                    error.response?.data?.message ||
                        'An error occurred while fetching QR code',
                );
            } else {
                setQrError('An error occurred while fetching QR code');
            }
        } finally {
            setIsLoadingQr(false);
        }
    };

    const handleCloseQrModal = () => {
        setIsQrModalOpen(false);
        setQrCode(null);
        setQrError(null);
    };

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Fonnte Account Settings" />
            <SettingsLayout>
                <div className="space-y-6">
                    <HeadingSmall
                        title="Fonnte Account"
                        description="Configure your Fonnte API credentials"
                    />

                    <Form
                        method={account ? 'patch' : 'post'}
                        action={
                            account
                                ? `/settings/fonnte-account/${account.id}`
                                : '/settings/fonnte-account'
                        }
                        options={{
                            preserveScroll: true,
                        }}
                        className="space-y-6"
                    >
                        {({ processing, recentlySuccessful, errors }) => (
                            <>
                                <div className="grid gap-2">
                                    <Label htmlFor="token">API Token</Label>

                                    <Input
                                        id="token"
                                        className="mt-1 block w-full"
                                        defaultValue={account?.token || ''}
                                        name="token"
                                        required
                                        placeholder="Enter your Fonnte API token"
                                    />

                                    <InputError
                                        className="mt-2"
                                        message={errors.token}
                                    />
                                </div>

                                <div className="grid gap-2">
                                    <Label htmlFor="phone">Phone Number</Label>

                                    <Input
                                        id="phone"
                                        type="text"
                                        className="mt-1 block w-full"
                                        defaultValue={account?.phone || ''}
                                        name="phone"
                                        required
                                        placeholder="e.g., 628123456789"
                                    />

                                    <InputError
                                        className="mt-2"
                                        message={errors.phone}
                                    />
                                </div>

                                {account?.is_connected !== undefined && (
                                    <div className="flex justify-between rounded-md border p-4">
                                        <div className="flex items-center gap-2">
                                            <span className="text-sm font-medium">
                                                Connection Status:
                                            </span>
                                            {account.is_connected ? (
                                                <span className="text-sm text-green-600">
                                                    Connected
                                                </span>
                                            ) : (
                                                <span className="text-sm text-red-600">
                                                    Disconnected
                                                </span>
                                            )}
                                        </div>
                                        {account.is_connected ? (
                                            <Button
                                                disabled={processing}
                                                variant="destructive"
                                                type="button"
                                            >
                                                Disconnect
                                            </Button>
                                        ) : (
                                            <Button
                                                disabled={processing}
                                                type="button"
                                                onClick={handleConnectNow}
                                            >
                                                Connect Now
                                            </Button>
                                        )}
                                    </div>
                                )}

                                <div className="flex items-center gap-4">
                                    <Button disabled={processing}>Save</Button>

                                    <Transition
                                        show={recentlySuccessful}
                                        enter="transition ease-in-out"
                                        enterFrom="opacity-0"
                                        leave="transition ease-in-out"
                                        leaveTo="opacity-0"
                                    >
                                        <p className="text-sm text-neutral-600">
                                            Saved
                                        </p>
                                    </Transition>
                                </div>
                            </>
                        )}
                    </Form>
                </div>

                {/* QR Code Modal */}
                <Dialog open={isQrModalOpen} onOpenChange={handleCloseQrModal}>
                    <DialogContent className="sm:max-w-md">
                        <DialogHeader>
                            <DialogTitle>Connect WhatsApp</DialogTitle>
                            <DialogDescription>
                                Scan this QR code with your WhatsApp to connect
                                your account
                            </DialogDescription>
                        </DialogHeader>

                        <div className="flex flex-col items-center justify-center space-y-4 py-6">
                            {isLoadingQr && (
                                <div className="flex flex-col items-center gap-2">
                                    <Loader2 className="h-8 w-8 animate-spin text-primary" />
                                    <p className="text-sm text-muted-foreground">
                                        Loading QR code...
                                    </p>
                                </div>
                            )}

                            {qrError && (
                                <div className="rounded-md border border-red-200 bg-red-50 p-4 text-center">
                                    <p className="text-sm text-red-600">
                                        {qrError}
                                    </p>
                                </div>
                            )}

                            {qrCode && !isLoadingQr && (
                                <div className="flex flex-col items-center gap-4">
                                    <img
                                        src={`data:image/png;base64,${qrCode}`}
                                        alt="WhatsApp QR Code"
                                        className="h-64 w-64 rounded-md border"
                                    />
                                    <p className="text-center text-sm text-muted-foreground">
                                        Open WhatsApp on your phone and scan
                                        this QR code
                                    </p>
                                </div>
                            )}
                        </div>

                        <div className="flex justify-end gap-2">
                            <Button
                                variant="outline"
                                onClick={handleCloseQrModal}
                            >
                                Close
                            </Button>
                            {qrError && (
                                <Button onClick={handleConnectNow}>
                                    Retry
                                </Button>
                            )}
                        </div>
                    </DialogContent>
                </Dialog>
            </SettingsLayout>
        </AppLayout>
    );
}
