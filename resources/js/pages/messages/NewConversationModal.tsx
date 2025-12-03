import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Search } from 'lucide-react';
import { useState } from 'react';

interface Contact {
    id: number;
    name: string;
    phone_number: string;
    avatar: string;
}

interface NewConversationModalProps {
    isOpen: boolean;
    onOpenChange: (open: boolean) => void;
    onSelectContact: (contact: Contact) => void;
    availableContacts: Contact[];
    loadingContacts?: boolean;
}

export default function NewConversationModal({
    isOpen,
    onOpenChange,
    onSelectContact,
    availableContacts,
    loadingContacts = false,
}: NewConversationModalProps) {
    const [searchQuery, setSearchQuery] = useState('');

    const filteredContacts = availableContacts.filter(
        (contact) =>
            contact.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
            contact.phone_number
                .toLowerCase()
                .includes(searchQuery.toLowerCase()),
    );

    const handleSelectContact = (contact: Contact) => {
        onSelectContact(contact);
        setSearchQuery('');
        onOpenChange(false);
    };

    return (
        <Dialog open={isOpen} onOpenChange={onOpenChange}>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Mulai Percakapan Baru</DialogTitle>
                    <DialogDescription>
                        Pilih kontak untuk memulai percakapan baru
                    </DialogDescription>
                </DialogHeader>

                <div className="space-y-4">
                    <div className="relative">
                        <Search className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 transform text-gray-400 dark:text-zinc-500" />
                        <Input
                            placeholder="Cari kontak..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className="pl-10"
                        />
                    </div>

                    <div className="max-h-[400px] space-y-2 overflow-y-auto">
                        {loadingContacts ? (
                            <div className="py-8 text-center text-gray-500 dark:text-zinc-400">
                                Memuat kontak...
                            </div>
                        ) : filteredContacts.length === 0 ? (
                            <div className="py-8 text-center text-gray-500 dark:text-zinc-400">
                                Tidak ada kontak yang ditemukan
                            </div>
                        ) : (
                            filteredContacts.map((contact) => (
                                <button
                                    key={contact.id}
                                    onClick={() => handleSelectContact(contact)}
                                    className="w-full rounded-lg border border-gray-200 bg-white p-3 transition-all hover:border-blue-500 hover:bg-blue-50 dark:border-zinc-700 dark:bg-zinc-900 dark:hover:border-blue-500 dark:hover:bg-zinc-800"
                                >
                                    <div className="flex items-center gap-3">
                                        <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center overflow-hidden rounded-full bg-gradient-to-br from-blue-400 to-blue-600">
                                            <img
                                                src={contact.avatar}
                                                alt={contact.name}
                                                className="h-full w-full object-cover"
                                            />
                                        </div>
                                        <div className="min-w-0 flex-1 text-left">
                                            <p className="truncate font-medium text-gray-900 dark:text-white">
                                                {contact.name}
                                            </p>
                                            <p className="text-sm text-gray-500 dark:text-zinc-400">
                                                {contact.phone_number}
                                            </p>
                                        </div>
                                    </div>
                                </button>
                            ))
                        )}
                    </div>
                </div>
            </DialogContent>
        </Dialog>
    );
}
