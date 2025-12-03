import { DeleteConfirmationDialog } from '@/components/delete-confirmation-dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import AppLayout from '@/layouts/app-layout';
import { BreadcrumbItem } from '@/types';
import { Head, router } from '@inertiajs/react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import ContactCreate from './contacts/ContactCreate';
import ContactEdit from './contacts/ContactEdit';

interface PageContact {
    id: number;
    name: string;
    phone_number: string;
}

interface Pagination {
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
    from: number;
    to: number;
}

interface Props {
    contacts: PageContact[];
    pagination: Pagination;
}

const breadcrumbs: BreadcrumbItem[] = [
    {
        title: 'Kontak',
        href: '/contacts',
    },
];

export default function ContactsPage({
    contacts: initialContacts,
    pagination: initialPagination,
}: Props) {
    const [contacts, setContacts] = useState(initialContacts);
    const [pagination] = useState(initialPagination);
    const [currentPage, setCurrentPage] = useState(pagination.current_page);
    const [searchQuery, setSearchQuery] = useState('');
    const [isContactCreateOpen, setIsContactCreateOpen] = useState(false);
    const [isContactEditOpen, setIsContactEditOpen] = useState(false);
    const [editingContact, setEditingContact] = useState<PageContact | null>(
        null,
    );
    const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
    const [deletingContact, setDeletingContact] = useState<PageContact | null>(
        null,
    );
    const [isDeleting, setIsDeleting] = useState(false);

    const handleContactCreated = (newContact: PageContact) => {
        setIsContactCreateOpen(false);
        setContacts([...contacts, newContact]);
    };

    const handleContactUpdated = (updatedContact: PageContact) => {
        setIsContactEditOpen(false);
        setContacts(
            contacts.map((c) =>
                c.id === updatedContact.id ? updatedContact : c,
            ),
        );
        setEditingContact(null);
    };

    const handleEditContact = (contact: PageContact) => {
        setEditingContact(contact);
        setIsContactEditOpen(true);
    };

    const handleDeleteContact = (contact: PageContact) => {
        setDeletingContact(contact);
        setIsDeleteDialogOpen(true);
    };

    const handleConfirmDelete = () => {
        if (!deletingContact) return;

        setIsDeleting(true);

        router.delete(`/contacts/${deletingContact.id}`, {
            onSuccess: () => {
                setIsDeleting(false);
                setIsDeleteDialogOpen(false);

                // Remove deleted contact from list
                setContacts(
                    contacts.filter((c) => c.id !== deletingContact.id),
                );
                setDeletingContact(null);
            },
            onError: () => {
                setIsDeleting(false);
            },
        });
    };

    const handlePageChange = (page: number) => {
        setCurrentPage(page);
        router.get('/contacts', { page }, { preserveState: true });
    };

    const filteredContacts = contacts.filter((contact) => {
        const searchLower = searchQuery.toLowerCase();
        return (
            contact.name.toLowerCase().includes(searchLower) ||
            contact.phone_number.toLowerCase().includes(searchLower)
        );
    });

    const getPageNumbers = () => {
        const pages = [];
        const maxPages = 5;
        const halfPages = Math.floor(maxPages / 2);

        let startPage = Math.max(1, currentPage - halfPages);
        const endPage = Math.min(
            pagination.last_page,
            startPage + maxPages - 1,
        );

        if (endPage - startPage + 1 < maxPages) {
            startPage = Math.max(1, endPage - maxPages + 1);
        }

        for (let i = startPage; i <= endPage; i++) {
            pages.push(i);
        }

        return pages;
    };

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Kontak" />

            <ContactCreate
                isOpen={isContactCreateOpen}
                onOpenChange={setIsContactCreateOpen}
                onSuccess={handleContactCreated}
            />

            {editingContact && (
                <ContactEdit
                    isOpen={isContactEditOpen}
                    onOpenChange={setIsContactEditOpen}
                    contact={editingContact}
                    onSuccess={handleContactUpdated}
                />
            )}

            <DeleteConfirmationDialog
                isOpen={isDeleteDialogOpen}
                onClose={() => setIsDeleteDialogOpen(false)}
                onConfirm={handleConfirmDelete}
                title="Hapus Kontak"
                description={`Apakah Anda yakin ingin menghapus kontak "${deletingContact?.name}"? Tindakan ini tidak dapat dibatalkan.`}
                isLoading={isDeleting}
            />

            <div className="space-y-6 px-4 py-6">
                <div className="flex items-center justify-between">
                    <div className="flex-1">
                        <Input
                            placeholder="Cari kontak..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className="max-w-md"
                        />
                    </div>
                    <Button
                        onClick={() => setIsContactCreateOpen(true)}
                        className="ml-4"
                    >
                        <Plus />
                        Create
                    </Button>
                </div>

                <div className="rounded-lg border border-gray-200 bg-white dark:border-zinc-800 dark:bg-zinc-950">
                    {filteredContacts.length === 0 ? (
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Nama</TableHead>
                                    <TableHead>Nomor Telepon</TableHead>
                                    <TableHead className="w-[100px] text-center">
                                        Aksi
                                    </TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                <TableRow>
                                    <TableCell
                                        colSpan={3}
                                        className="text-center"
                                    >
                                        Tidak ada kontak ditemukan.
                                    </TableCell>
                                </TableRow>
                            </TableBody>
                        </Table>
                    ) : (
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Nama</TableHead>
                                    <TableHead>Nomor Telepon</TableHead>
                                    <TableHead className="w-[100px] text-center">
                                        Aksi
                                    </TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {filteredContacts.map((contact) => (
                                    <TableRow key={contact.id}>
                                        <TableCell className="font-medium">
                                            {contact.name}
                                        </TableCell>
                                        <TableCell>
                                            {contact.phone_number}
                                        </TableCell>
                                        <TableCell>
                                            <div className="flex items-center justify-center gap-2">
                                                <Button
                                                    variant="outline"
                                                    size="icon"
                                                    onClick={() =>
                                                        handleEditContact(
                                                            contact,
                                                        )
                                                    }
                                                >
                                                    <Pencil className="h-4 w-4" />
                                                </Button>
                                                <Button
                                                    variant="outline"
                                                    size="icon"
                                                    onClick={() =>
                                                        handleDeleteContact(
                                                            contact,
                                                        )
                                                    }
                                                >
                                                    <Trash2 className="h-4 w-4 text-red-600" />
                                                </Button>
                                            </div>
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    )}
                </div>

                {pagination.last_page > 1 && (
                    <div className="flex items-center justify-center gap-2">
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={() =>
                                handlePageChange(Math.max(1, currentPage - 1))
                            }
                            disabled={currentPage === 1}
                        >
                            Sebelumnya
                        </Button>

                        {getPageNumbers().map((page) => (
                            <Button
                                key={page}
                                variant={
                                    page === currentPage ? 'default' : 'outline'
                                }
                                size="sm"
                                onClick={() => handlePageChange(page)}
                            >
                                {page}
                            </Button>
                        ))}

                        <Button
                            variant="outline"
                            size="sm"
                            onClick={() =>
                                handlePageChange(
                                    Math.min(
                                        pagination.last_page,
                                        currentPage + 1,
                                    ),
                                )
                            }
                            disabled={currentPage === pagination.last_page}
                        >
                            Selanjutnya
                        </Button>
                    </div>
                )}
            </div>
        </AppLayout>
    );
}
