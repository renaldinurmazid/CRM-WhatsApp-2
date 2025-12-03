import { Button } from '@/components/ui/button';
import AppLayout from '@/layouts/app-layout';
import { type BreadcrumbItem } from '@/types';
import { Head } from '@inertiajs/react';
import {
    ChevronDown,
    MessageCircle,
    Plus,
    Search,
    Send,
    Trash2,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import NewConversationModal from './messages/NewConversationModal';

interface User {
    id: number;
    name: string;
    avatar?: string;
}

interface Message {
    id: number;
    sender_id: number;
    content: string;
    timestamp: string;
    read: boolean;
}

interface Conversation {
    id: number;
    user: User;
    lastMessage: string;
    timestamp: string;
    unread: number;
}

interface Contact {
    id: number;
    name: string;
    phone_number: string;
    avatar: string;
}

interface Props {
    conversations: Conversation[];
    selectedConversation: Conversation | null;
    selectedMessages: Message[];
    availableContacts: Contact[];
}

const breadcrumbs: BreadcrumbItem[] = [
    {
        title: 'Pesan',
        href: '/messages',
    },
];

export default function Messages({
    conversations: initialConversations,
    selectedConversation: initialSelected,
    selectedMessages: initialMessages,
    availableContacts,
}: Props) {
    const [conversations, setConversations] = useState(initialConversations);
    const [selectedConversation, setSelectedConversation] =
        useState(initialSelected);
    const [messages, setMessages] = useState(initialMessages);
    const [searchQuery, setSearchQuery] = useState('');
    const [messageInput, setMessageInput] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [isNewConversationOpen, setIsNewConversationOpen] = useState(false);
    const [hoveredMessageId, setHoveredMessageId] = useState<number | null>(
        null,
    );
    const [openDropdownId, setOpenDropdownId] = useState<number | null>(null);
    const [deleteConfirmation, setDeleteConfirmation] = useState<{
        isOpen: boolean;
        messageId: number | null;
    }>({ isOpen: false, messageId: null });

    // Ref for messages container to enable autoscroll
    const messagesEndRef = useRef<HTMLDivElement>(null);
    const dropdownRef = useRef<HTMLDivElement>(null);

    const filteredConversations = conversations.filter((conv) =>
        conv.user.name.toLowerCase().includes(searchQuery.toLowerCase()),
    );

    const handleSelectConversation = async (conversation: Conversation) => {
        setSelectedConversation(conversation);

        // Fetch messages for this conversation
        const response = await fetch(`/messages/${conversation.id}/get`);
        const data = await response.json();
        setMessages(data.messages || []);

        // Mark messages as read
        console.log(
            '📖 Marking messages as read for contact:',
            conversation.id,
        );

        const markReadResponse = await fetch(
            `/messages/${conversation.id}/mark-read`,
            {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'X-CSRF-TOKEN':
                        document
                            .querySelector('meta[name="csrf-token"]')
                            ?.getAttribute('content') || '',
                },
            },
        );

        const markReadData = await markReadResponse.json();
        console.log('✅ Mark as read response:', markReadData);

        // Update unread count to 0 for this conversation
        setConversations((prevConversations) =>
            prevConversations.map((conv) =>
                conv.id === conversation.id ? { ...conv, unread: 0 } : conv,
            ),
        );
    };

    const handleSelectContact = (contact: Contact) => {
        // Check if conversation already exists
        const existingConversation = conversations.find(
            (conv) => conv.id === contact.id,
        );

        if (existingConversation) {
            // Select existing conversation
            handleSelectConversation(existingConversation);
        } else {
            // Create new conversation
            const newConversation: Conversation = {
                id: contact.id,
                user: {
                    id: contact.id,
                    name: contact.name,
                    avatar: contact.avatar,
                },
                lastMessage: '',
                timestamp: new Date().toLocaleTimeString('id-ID', {
                    hour: '2-digit',
                    minute: '2-digit',
                }),
                unread: 0,
            };

            setConversations([newConversation, ...conversations]);
            setSelectedConversation(newConversation);
            setMessages([]);
        }
    };

    const handleSendMessage = async () => {
        if (!messageInput.trim() || !selectedConversation) return;

        setIsLoading(true);
        const messageToSend = messageInput;
        setMessageInput(''); // Clear input immediately for better UX

        try {
            const response = await fetch(
                `/messages/${selectedConversation.id}`,
                {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'X-CSRF-TOKEN':
                            document
                                .querySelector('meta[name="csrf-token"]')
                                ?.getAttribute('content') || '',
                        Accept: 'application/json',
                    },
                    body: JSON.stringify({ body: messageToSend }),
                },
            );

            const data = await response.json();

            if (data.success && data.message) {
                // Add new message with actual ID from database
                const newMessage: Message = {
                    id: data.message.id, // Use real ID from database
                    sender_id: data.message.sender_id,
                    content: data.message.content,
                    timestamp: data.message.timestamp,
                    read: data.message.read,
                };

                setMessages([...messages, newMessage]);

                // Update conversation's last message
                setConversations(
                    conversations.map((conv) =>
                        conv.id === selectedConversation.id
                            ? {
                                  ...conv,
                                  lastMessage: messageToSend,
                                  timestamp: newMessage.timestamp,
                              }
                            : conv,
                    ),
                );
            } else {
                // Restore message input on error
                setMessageInput(messageToSend);
                alert('Gagal mengirim pesan');
            }
        } catch (error) {
            console.error('Error sending message:', error);
            // Restore message input on error
            setMessageInput(messageToSend);
            alert('Terjadi kesalahan saat mengirim pesan');
        } finally {
            setIsLoading(false);
        }
    };

    // Handle clicking outside dropdown to close it
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (
                dropdownRef.current &&
                !dropdownRef.current.contains(event.target as Node)
            ) {
                setOpenDropdownId(null);
            }
        };

        document.addEventListener('mousedown', handleClickOutside);
        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, []);

    // Autoscroll to bottom when messages change
    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages]);

    const handleDeleteMessage = (messageId: number) => {
        setDeleteConfirmation({ isOpen: true, messageId });
        setOpenDropdownId(null);
    };

    const confirmDeleteMessage = async () => {
        if (!deleteConfirmation.messageId) return;

        try {
            const response = await fetch(
                `/messages/${deleteConfirmation.messageId}`,
                {
                    method: 'DELETE',
                    headers: {
                        'Content-Type': 'application/json',
                        'X-CSRF-TOKEN':
                            document
                                .querySelector('meta[name="csrf-token"]')
                                ?.getAttribute('content') || '',
                    },
                },
            );

            const data = await response.json();

            if (data.success) {
                // Remove message from UI
                setMessages((prevMessages) =>
                    prevMessages.filter(
                        (msg) => msg.id !== deleteConfirmation.messageId,
                    ),
                );
            } else {
                console.error('Failed to delete message:', data.error);
                alert('Gagal menghapus pesan');
            }
        } catch (error) {
            console.error('Error deleting message:', error);
            alert('Terjadi kesalahan saat menghapus pesan');
        } finally {
            setDeleteConfirmation({ isOpen: false, messageId: null });
        }
    };

    // const handleReplyMessage = (messageId: number) => {
    //     console.log('Reply to message:', messageId);
    //     // TODO: Implement reply message functionality
    //     setOpenDropdownId(null);
    // };

    // Listen for global new messages to update conversation list
    useEffect(() => {
        console.log('🌐 Setting up global messages listener');

        const channel = window.Echo?.private('messages');

        if (!channel) {
            console.error('❌ Failed to create global messages channel');
            return;
        }

        console.log('✅ Subscribed to global messages channel');

        channel.listen(
            '.new.message',
            (event: {
                message: {
                    id: number;
                    content: string;
                    timestamp: string;
                    direction: string;
                };
                conversation: {
                    id: number;
                    user: {
                        id: number;
                        name: string;
                        avatar: string;
                    };
                    lastMessage: string;
                    timestamp: string;
                    unread: number;
                };
            }) => {
                console.log('🔔 New message notification:', event);

                setConversations((prevConversations) => {
                    const existingConv = prevConversations.find(
                        (c) => c.id === event.conversation.id,
                    );

                    if (existingConv) {
                        // Update existing conversation with data from backend
                        // mark as read
                        if (
                            selectedConversation?.id === event.conversation.id
                        ) {
                            fetch(
                                `/messages/${event.conversation.id}/mark-read`,
                                {
                                    method: 'POST',
                                    headers: {
                                        'Content-Type': 'application/json',
                                        'X-CSRF-TOKEN':
                                            document
                                                .querySelector(
                                                    'meta[name="csrf-token"]',
                                                )
                                                ?.getAttribute('content') || '',
                                    },
                                },
                            );
                        }
                        return prevConversations.map((conv) =>
                            conv.id === event.conversation.id
                                ? {
                                      ...conv,
                                      lastMessage:
                                          event.conversation.lastMessage,
                                      timestamp: event.conversation.timestamp,
                                      // Use unread count from backend (already accurate from DB)
                                      unread:
                                          selectedConversation?.id ===
                                          event.conversation.id
                                              ? 0 // Reset to 0 if conversation is currently open
                                              : event.conversation.unread, // Use count from backend
                                  }
                                : conv,
                        );
                    } else {
                        // Add new conversation at the top
                        return [event.conversation, ...prevConversations];
                    }
                });
            },
        );

        return () => {
            console.log('🔌 Leaving global messages channel');
            window.Echo?.leave('messages');
        };
    }, [selectedConversation]);

    // Listen for realtime messages
    useEffect(() => {
        if (!selectedConversation) return;

        console.log(
            '🔌 Setting up Echo listeners for contact:',
            selectedConversation.id,
        );
        console.log('📡 Echo instance:', window.Echo);

        const channelName = `contact.${selectedConversation.id}`;

        // Subscribe to private channel using window.Echo
        const channel = window.Echo?.private(channelName);

        if (!channel) {
            console.error('❌ Failed to create channel:', channelName);
            return;
        }

        console.log('✅ Subscribed to channel:', channelName);

        // Listen for received messages
        channel.listen(
            '.message.received',
            (event: {
                id: number;
                sender_id: number;
                content: string;
                timestamp: string;
                read: boolean;
                contact: {
                    id: number;
                    name: string;
                    phone_number: string;
                };
            }) => {
                console.log('📥 Received message.received event:', event);

                const newMessage: Message = {
                    id: event.id,
                    sender_id: event.sender_id,
                    content: event.content,
                    timestamp: event.timestamp,
                    read: event.read,
                };

                // Only add message to chat if this conversation is currently open
                if (selectedConversation?.id === event.contact.id) {
                    setMessages((prevMessages) => [
                        ...prevMessages,
                        newMessage,
                    ]);
                }

                // Note: Conversation list is updated by global messages listener
                // to prevent double unread count increment
            },
        );

        // Cleanup: leave channel when conversation changes or component unmounts
        return () => {
            console.log('🔌 Leaving channel:', channelName);
            window.Echo?.leave(channelName);
        };
    }, [selectedConversation]);

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Pesan" />

            <NewConversationModal
                isOpen={isNewConversationOpen}
                onOpenChange={setIsNewConversationOpen}
                onSelectContact={handleSelectContact}
                availableContacts={availableContacts}
            />
            <div className="px-4 py-6">
                <div className="flex h-[calc(100vh-150px)] gap-4 overflow-hidden rounded-lg">
                    {/* Sidebar Conversations */}
                    <div className="flex w-1/3 flex-col rounded-lg border border-gray-200 bg-white shadow-sm dark:border-zinc-800 dark:bg-zinc-950">
                        {/* Header */}
                        <div className="border-b border-gray-200 p-4 dark:border-zinc-800">
                            <h2 className="mb-4 flex items-center gap-2 text-xl font-bold text-gray-900 dark:text-white">
                                <MessageCircle className="h-5 w-5" />
                                Pesan
                            </h2>
                            <div className="relative">
                                <Search className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 transform text-gray-400 dark:text-zinc-500" />
                                <input
                                    type="text"
                                    placeholder="Cari percakapan..."
                                    value={searchQuery}
                                    onChange={(e) =>
                                        setSearchQuery(e.target.value)
                                    }
                                    className="w-full rounded-lg border border-gray-300 bg-white py-2 pr-4 pl-10 text-sm text-gray-900 placeholder-gray-500 focus:border-transparent focus:ring-2 focus:ring-blue-500 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-white dark:placeholder-zinc-400"
                                />
                            </div>
                        </div>

                        {/* Conversations List */}
                        <div className="relative flex-1 overflow-y-auto">
                            {filteredConversations.length === 0 ? (
                                <div className="p-4 text-center text-gray-500 dark:text-zinc-400">
                                    Tidak ada percakapan
                                </div>
                            ) : (
                                filteredConversations.map((conversation) => (
                                    <div
                                        key={conversation.id}
                                        onClick={() =>
                                            handleSelectConversation(
                                                conversation,
                                            )
                                        }
                                        className={`cursor-pointer border-b border-gray-100 p-3 transition-colors dark:border-zinc-800 ${
                                            selectedConversation?.id ===
                                            conversation.id
                                                ? 'bg-blue-50 dark:bg-zinc-900'
                                                : 'hover:bg-gray-50 dark:hover:bg-zinc-900/50'
                                        }`}
                                    >
                                        <div className="flex items-center gap-3">
                                            {/* Avatar */}
                                            <div className="flex h-12 w-12 flex-shrink-0 items-center justify-center overflow-hidden rounded-full bg-gradient-to-br from-blue-400 to-blue-600">
                                                <img
                                                    src={
                                                        conversation.user.avatar
                                                    }
                                                    alt={conversation.user.name}
                                                    className="h-full w-full object-cover"
                                                />
                                            </div>

                                            {/* Content */}
                                            <div className="min-w-0 flex-1">
                                                <div className="mb-1 flex items-baseline justify-between">
                                                    <p className="truncate font-semibold text-gray-900 dark:text-white">
                                                        {conversation.user.name}
                                                    </p>
                                                    <span className="ml-2 flex-shrink-0 text-xs text-gray-500 dark:text-zinc-400">
                                                        {conversation.timestamp}
                                                    </span>
                                                </div>
                                                <div className="flex items-center justify-between pr-2">
                                                    <p className="truncate text-sm text-gray-600 dark:text-zinc-300">
                                                        {
                                                            conversation.lastMessage
                                                        }
                                                    </p>
                                                    {conversation.unread >
                                                        0 && (
                                                        <span className="ml-2 inline-flex flex-shrink-0 translate-x-1/2 transform items-center justify-center rounded-full bg-red-500 px-2 py-1 text-xs leading-none font-bold text-white">
                                                            {
                                                                conversation.unread
                                                            }
                                                        </span>
                                                    )}
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                ))
                            )}
                            <div className="absolute right-4 bottom-4">
                                <Button
                                    onClick={() =>
                                        setIsNewConversationOpen(true)
                                    }
                                    className="rounded-full bg-blue-500 p-3 text-white hover:bg-blue-600"
                                >
                                    <Plus className="h-4 w-4" />
                                </Button>
                            </div>
                        </div>
                    </div>

                    {/* Chat Area */}
                    <div className="flex w-2/3 flex-col rounded-lg border border-gray-200 bg-white shadow-sm dark:border-zinc-800 dark:bg-zinc-950">
                        {selectedConversation ? (
                            <>
                                {/* Chat Header */}
                                <div className="flex items-center justify-between border-b border-gray-200 p-4 dark:border-zinc-800">
                                    <div className="flex items-center gap-3">
                                        <div className="flex h-10 w-10 items-center justify-center overflow-hidden rounded-full bg-gradient-to-br from-blue-400 to-blue-600">
                                            <img
                                                src={
                                                    selectedConversation.user
                                                        .avatar
                                                }
                                                alt={
                                                    selectedConversation.user
                                                        .name
                                                }
                                                className="h-full w-full object-cover"
                                            />
                                        </div>
                                        <div>
                                            <h3 className="font-semibold text-gray-900 dark:text-white">
                                                {selectedConversation.user.name}
                                            </h3>
                                        </div>
                                    </div>
                                    <button className="text-gray-400 transition-colors hover:text-gray-600 dark:text-zinc-500 dark:hover:text-zinc-300">
                                        <svg
                                            className="h-5 w-5"
                                            fill="none"
                                            stroke="currentColor"
                                            viewBox="0 0 24 24"
                                        >
                                            <path
                                                strokeLinecap="round"
                                                strokeLinejoin="round"
                                                strokeWidth={2}
                                                d="M12 5v.01M12 12v.01M12 19v.01M12 6a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2z"
                                            />
                                        </svg>
                                    </button>
                                </div>

                                {/* Messages */}
                                <div className="flex-1 space-y-4 overflow-y-auto bg-gray-50 p-4 dark:bg-zinc-900">
                                    {messages.length === 0 ? (
                                        <div className="flex h-full items-center justify-center text-gray-500 dark:text-zinc-400">
                                            Belum ada pesan
                                        </div>
                                    ) : (
                                        messages.map((message) => (
                                            <div
                                                key={message.id}
                                                className={`group relative flex ${message.sender_id === 0 ? 'justify-end' : 'justify-start'}`}
                                                onMouseEnter={() =>
                                                    setHoveredMessageId(
                                                        message.id,
                                                    )
                                                }
                                                onMouseLeave={() => {
                                                    setHoveredMessageId(null);
                                                    setOpenDropdownId(null);
                                                }}
                                            >
                                                <div className="flex items-center gap-2">
                                                    {/* Arrow button - appears on hover for received messages */}
                                                    {message.sender_id !== 0 &&
                                                        hoveredMessageId ===
                                                            message.id && (
                                                            <div
                                                                className="relative"
                                                                ref={
                                                                    openDropdownId ===
                                                                    message.id
                                                                        ? dropdownRef
                                                                        : null
                                                                }
                                                            >
                                                                <button
                                                                    onClick={() =>
                                                                        setOpenDropdownId(
                                                                            openDropdownId ===
                                                                                message.id
                                                                                ? null
                                                                                : message.id,
                                                                        )
                                                                    }
                                                                    className="flex h-6 w-6 items-center justify-center rounded-full bg-gray-200 text-gray-600 transition-colors hover:bg-gray-300 dark:bg-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-600"
                                                                >
                                                                    <ChevronDown className="h-4 w-4" />
                                                                </button>

                                                                {/* Dropdown menu */}
                                                                {openDropdownId ===
                                                                    message.id && (
                                                                    <div className="absolute top-8 left-0 z-10 w-40 rounded-lg border border-gray-200 bg-white shadow-lg dark:border-zinc-700 dark:bg-zinc-800">
                                                                        {/* <button
                                                                            onClick={() =>
                                                                                handleReplyMessage(
                                                                                    message.id,
                                                                                )
                                                                            }
                                                                            className="flex w-full items-center gap-2 px-4 py-2 text-left text-sm text-gray-700 transition-colors hover:bg-gray-100 dark:text-zinc-300 dark:hover:bg-zinc-700"
                                                                        >
                                                                            <Reply className="h-4 w-4" />
                                                                            Reply
                                                                        </button> */}
                                                                        <button
                                                                            onClick={() =>
                                                                                handleDeleteMessage(
                                                                                    message.id,
                                                                                )
                                                                            }
                                                                            className="flex w-full items-center gap-2 px-4 py-2 text-left text-sm text-red-600 transition-colors hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-900/20"
                                                                        >
                                                                            <Trash2 className="h-4 w-4" />
                                                                            Hapus
                                                                        </button>
                                                                    </div>
                                                                )}
                                                            </div>
                                                        )}

                                                    {/* Message bubble */}
                                                    {/* Arrow button - appears on hover for sent messages */}
                                                    {message.sender_id === 0 &&
                                                        hoveredMessageId ===
                                                            message.id && (
                                                            <div
                                                                className="relative"
                                                                ref={
                                                                    openDropdownId ===
                                                                    message.id
                                                                        ? dropdownRef
                                                                        : null
                                                                }
                                                            >
                                                                <button
                                                                    onClick={() =>
                                                                        setOpenDropdownId(
                                                                            openDropdownId ===
                                                                                message.id
                                                                                ? null
                                                                                : message.id,
                                                                        )
                                                                    }
                                                                    className="flex h-6 w-6 items-center justify-center rounded-full bg-gray-200 text-gray-600 transition-colors hover:bg-gray-300 dark:bg-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-600"
                                                                >
                                                                    <ChevronDown className="h-4 w-4" />
                                                                </button>

                                                                {/* Dropdown menu */}
                                                                {openDropdownId ===
                                                                    message.id && (
                                                                    <div className="absolute top-8 right-0 z-10 w-40 rounded-lg border border-gray-200 bg-white shadow-lg dark:border-zinc-700 dark:bg-zinc-800">
                                                                        {/* <button
                                                                            onClick={() =>
                                                                                handleReplyMessage(
                                                                                    message.id,
                                                                                )
                                                                            }
                                                                            className="flex w-full items-center gap-2 px-4 py-2 text-left text-sm text-gray-700 transition-colors hover:bg-gray-100 dark:text-zinc-300 dark:hover:bg-zinc-700"
                                                                        >
                                                                            <Reply className="h-4 w-4" />
                                                                            Reply
                                                                        </button> */}
                                                                        <button
                                                                            onClick={() =>
                                                                                handleDeleteMessage(
                                                                                    message.id,
                                                                                )
                                                                            }
                                                                            className="flex w-full items-center gap-2 px-4 py-2 text-left text-sm text-red-600 transition-colors hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-900/20"
                                                                        >
                                                                            <Trash2 className="h-4 w-4" />
                                                                            Hapus
                                                                        </button>
                                                                    </div>
                                                                )}
                                                            </div>
                                                        )}
                                                    <div
                                                        className={`max-w-xs rounded-lg px-4 py-2 ${
                                                            message.sender_id ===
                                                            0
                                                                ? 'rounded-br-none bg-blue-500 text-white'
                                                                : 'rounded-bl-none border border-gray-200 bg-white text-gray-900 dark:border-zinc-700 dark:bg-zinc-800 dark:text-white'
                                                        }`}
                                                    >
                                                        <p className="text-sm break-words">
                                                            {message.content}
                                                        </p>
                                                        <p
                                                            className={`mt-1 text-xs ${
                                                                message.sender_id ===
                                                                0
                                                                    ? 'text-blue-100'
                                                                    : 'text-gray-500 dark:text-zinc-400'
                                                            }`}
                                                        >
                                                            {message.timestamp}
                                                        </p>
                                                    </div>
                                                </div>
                                            </div>
                                        ))
                                    )}
                                    {/* Invisible div for autoscroll */}
                                    <div ref={messagesEndRef} />
                                </div>

                                {/* Input Area */}
                                <div className="border-t border-gray-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-950">
                                    <div className="flex gap-2">
                                        <input
                                            type="text"
                                            value={messageInput}
                                            onChange={(e) =>
                                                setMessageInput(e.target.value)
                                            }
                                            onKeyPress={(e) =>
                                                e.key === 'Enter' &&
                                                handleSendMessage()
                                            }
                                            placeholder="Ketik pesan..."
                                            disabled={isLoading}
                                            className="flex-1 rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm text-gray-900 placeholder-gray-500 focus:border-transparent focus:ring-2 focus:ring-blue-500 focus:outline-none disabled:bg-gray-100 dark:border-zinc-700 dark:bg-zinc-900 dark:text-white dark:placeholder-zinc-400 dark:disabled:bg-zinc-800"
                                        />
                                        <button
                                            onClick={handleSendMessage}
                                            disabled={isLoading}
                                            className="flex items-center gap-2 rounded-lg bg-blue-500 px-4 py-2 font-medium text-white transition-colors hover:bg-blue-600 disabled:bg-blue-400"
                                        >
                                            <Send className="h-4 w-4" />
                                            Kirim
                                        </button>
                                    </div>
                                </div>
                            </>
                        ) : (
                            <div className="flex flex-1 items-center justify-center text-gray-500 dark:text-zinc-400">
                                Pilih percakapan untuk memulai
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {/* Delete Confirmation Modal */}
            {deleteConfirmation.isOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
                    <div className="w-full max-w-md rounded-lg bg-white p-6 shadow-xl dark:bg-zinc-900">
                        <h3 className="mb-4 text-lg font-semibold text-gray-900 dark:text-white">
                            Konfirmasi Hapus Pesan
                        </h3>
                        <p className="mb-6 text-gray-600 dark:text-zinc-400">
                            Apakah Anda yakin ingin menghapus pesan ini?
                            Tindakan ini tidak dapat dibatalkan.
                        </p>
                        <div className="flex justify-end gap-3">
                            <button
                                onClick={() =>
                                    setDeleteConfirmation({
                                        isOpen: false,
                                        messageId: null,
                                    })
                                }
                                className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-50 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
                            >
                                Batal
                            </button>
                            <button
                                onClick={confirmDeleteMessage}
                                className="rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-red-700"
                            >
                                Hapus
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </AppLayout>
    );
}
