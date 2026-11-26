"use client";

import { useState, useEffect } from "react";
import AdminShell from "@/components/admin/AdminShell";
import DataTable from "@/components/admin/ui/DataTable";
import { Badge } from "@/components/admin/ui/FormElements";
import { Loader2, Mail, X, Phone, MessageCircle, Edit3, Save } from "lucide-react";
import { toast } from "sonner";

export default function UsersPage() {
    const [users, setUsers] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [selectedUserIds, setSelectedUserIds] = useState([]);

    // Modal State
    const [isEmailModalOpen, setIsEmailModalOpen] = useState(false);
    const [emailSubject, setEmailSubject] = useState("");
    const [emailMessage, setEmailMessage] = useState("");
    const [isSending, setIsSending] = useState(false);

    // Edit User State
    const [editingUser, setEditingUser] = useState(null);
    const [userEditForm, setUserEditForm] = useState({ name: "", phone: "" });
    const [isUserSaving, setIsUserSaving] = useState(false);

    const handleOpenEditUser = (user) => {
        setEditingUser(user);
        setUserEditForm({
            name: user.name || "",
            phone: user.phone || ""
        });
    };

    const handleSaveUser = async (e) => {
        e.preventDefault();
        if (!editingUser) return;
        setIsUserSaving(true);
        try {
            const res = await fetch(`/api/admin/users/${editingUser.id}`, {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(userEditForm)
            });
            const data = await res.json();
            if (data.ok) {
                toast.success("ইউজার তথ্য আপডেট হয়েছে!");
                setUsers(prev => prev.map(u => u.id === editingUser.id ? { ...u, name: userEditForm.name, phone: userEditForm.phone } : u));
                setEditingUser(null);
            } else {
                toast.error(data.message || "আপডেট ব্যর্থ হয়েছে");
            }
        } catch {
            toast.error("নেটওয়ার্ক সমস্যা");
        } finally {
            setIsUserSaving(false);
        }
    };

    useEffect(() => {
        const fetchUsers = async () => {
            try {
                const res = await fetch("/api/admin/users");
                const data = await res.json();
                if (data.ok) {
                    setUsers(data.data);
                } else {
                    toast.error(data.message);
                }
            } catch (error) {
                toast.error("Failed to load users");
            } finally {
                setIsLoading(false);
            }
        };

        fetchUsers();
    }, []);

    const handleSendEmail = async (e) => {
        e.preventDefault();
        if (!emailSubject.trim() || !emailMessage.trim()) {
            toast.error("Please provide both subject and message.");
            return;
        }

        const selectedEmails = users
            .filter(u => selectedUserIds.includes(u.id))
            .map(u => u.email);

        setIsSending(true);
        try {
            const res = await fetch("/api/admin/users/send-email", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    emails: selectedEmails,
                    subject: emailSubject,
                    message: emailMessage
                })
            });

            const data = await res.json();
            if (data.ok) {
                toast.success(data.message);
                setIsEmailModalOpen(false);
                setEmailSubject("");
                setEmailMessage("");
                // Optionally clear selection, but leaving it might be useful
            } else {
                toast.error(data.message || "Failed to send email");
            }
        } catch (error) {
            toast.error("An error occurred while sending the email");
        } finally {
            setIsSending(false);
        }
    };

    const updateRole = async (user, newRole) => {
        if (newRole === user.role) return;
        if (!confirm(`Change ${user.email} role to ${newRole}?`)) return;

        try {
            const res = await fetch(`/api/admin/users/${user.id}`, {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ role: newRole })
            });
            const data = await res.json();
            if (data.ok) {
                toast.success(`Role updated to ${newRole}`);
                setUsers(prev => prev.map(u => u.id === user.id ? { ...u, role: newRole } : u));
            } else {
                toast.error(data.message);
            }
        } catch (error) {
            toast.error("Failed to update role");
        }
    };

    const columns = [
        { header: "Name", accessor: "name" },
        { header: "Email", accessor: "email" },
        { 
            header: "Phone", 
            cell: (row) => {
                if (!row.phone) return <span className="text-gray-400 italic text-xs">N/A</span>;
                const cleanPhone = String(row.phone).replace(/\D/g, "");
                const waPhone = cleanPhone.startsWith("01") ? `88${cleanPhone}` : cleanPhone.startsWith("1") ? `880${cleanPhone}` : cleanPhone;
                return (
                    <div className="flex items-center gap-1.5">
                        <a href={`tel:${row.phone}`} className="font-mono text-xs text-blue-600 hover:underline">
                            {row.phone}
                        </a>
                        <a
                            href={`https://wa.me/${waPhone}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-emerald-600 hover:text-emerald-800 p-0.5 rounded hover:bg-emerald-50 transition"
                            title="WhatsApp-এ মেসেজ দিন"
                        >
                            <MessageCircle className="w-3.5 h-3.5" />
                        </a>
                    </div>
                );
            }
        },
        { header: "Role", cell: (row) => <Badge variant={row.role === 'ADMIN' ? 'primary' : row.role === 'MODERATOR' ? 'success' : 'secondary'}>{row.role}</Badge> },
        { header: "Total Orders", accessor: "totalOrders" },
        { header: "Status", cell: () => <Badge variant="success">ACTIVE</Badge> },
        {
            header: "Actions",
            cell: (row) => (
                <div className="flex items-center gap-2">
                    <select
                        value={row.role}
                        onChange={(e) => updateRole(row, e.target.value)}
                        className="text-xs border rounded-md px-2 py-1 bg-white text-gray-700 font-medium focus:outline-none focus:ring-1 focus:ring-blue-500"
                    >
                        <option value="USER">USER</option>
                        <option value="MODERATOR">MODERATOR</option>
                        <option value="ADMIN">ADMIN</option>
                    </select>
                    <button
                        type="button"
                        onClick={() => handleOpenEditUser(row)}
                        className="p-1.5 text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 border border-slate-200 rounded-md transition"
                        title="ইউজার নাম ও ফোন নম্বর এডিট করুন"
                    >
                        <Edit3 className="w-3.5 h-3.5" />
                    </button>
                </div>
            )
        }
    ];

    return (
        <AdminShell title="Users">

            <div className="flex justify-end mb-4 gap-3">
                {selectedUserIds.length > 0 && (
                    <button
                        onClick={() => setIsEmailModalOpen(true)}
                        className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700 transition"
                    >
                        <Mail className="w-4 h-4" />
                        Email {selectedUserIds.length} User{selectedUserIds.length !== 1 && 's'}
                    </button>
                )}
            </div>

            {isLoading ? (
                <div className="flex justify-center items-center py-20 bg-white rounded-xl shadow-sm border">
                    <Loader2 className="w-8 h-8 animate-spin text-gray-400" />
                </div>
            ) : (
                <DataTable
                    columns={columns}
                    data={users}
                    searchKey="email"
                    onSelectionChange={setSelectedUserIds}
                />
            )}

            {/* Email Modal */}
            {isEmailModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
                    <div className="bg-white rounded-xl shadow-2xl w-full max-w-lg overflow-hidden animate-in fade-in zoom-in-95 duration-200">
                        <div className="flex justify-between items-center p-5 border-b border-gray-100">
                            <div>
                                <h3 className="text-lg font-bold text-gray-900">Send Bulk Email</h3>
                                <p className="text-xs text-gray-500 mt-1">
                                    Sending to {selectedUserIds.length} selected user{selectedUserIds.length !== 1 && 's'}
                                </p>
                            </div>
                            <button
                                onClick={() => setIsEmailModalOpen(false)}
                                className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition"
                                disabled={isSending}
                            >
                                <X className="w-5 h-5" />
                            </button>
                        </div>

                        <form onSubmit={handleSendEmail} className="p-5 space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Subject</label>
                                <input
                                    type="text"
                                    required
                                    value={emailSubject}
                                    onChange={(e) => setEmailSubject(e.target.value)}
                                    placeholder="Enter email subject..."
                                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition"
                                    disabled={isSending}
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Message (HTML Supported)</label>
                                <textarea
                                    required
                                    value={emailMessage}
                                    onChange={(e) => setEmailMessage(e.target.value)}
                                    placeholder="<p>Dear Customer...</p>"
                                    rows={8}
                                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition resize-y font-mono text-sm"
                                    disabled={isSending}
                                />
                                <p className="text-xs text-gray-500 mt-2">
                                    You can write standard text or use HTML tags (e.g. &lt;b&gt;, &lt;h1&gt;, &lt;a href="..."&gt;) to style your email.
                                </p>
                            </div>

                            <div className="flex justify-end pt-4 border-t border-gray-100 gap-3">
                                <button
                                    type="button"
                                    onClick={() => setIsEmailModalOpen(false)}
                                    className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition"
                                    disabled={isSending}
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={isSending || !emailSubject.trim() || !emailMessage.trim()}
                                    className="flex items-center gap-2 px-6 py-2 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700 transition disabled:opacity-50 disabled:cursor-not-allowed"
                                >
                                    {isSending ? (
                                        <>
                                            <Loader2 className="w-4 h-4 animate-spin" />
                                            Sending...
                                        </>
                                    ) : (
                                        <>
                                            <Mail className="w-4 h-4" />
                                            Send Email
                                        </>
                                    )}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Edit User Modal */}
            {editingUser && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs animate-in fade-in duration-200">
                    <div className="bg-white rounded-xl shadow-2xl w-full max-w-md overflow-hidden border border-gray-100">
                        <div className="flex justify-between items-center px-6 py-4 border-b bg-gray-50">
                            <div>
                                <h3 className="font-bold text-gray-900 text-base">ইউজার তথ্য পরিবর্তন</h3>
                                <p className="text-xs text-gray-500 mt-0.5">{editingUser.email}</p>
                            </div>
                            <button
                                onClick={() => setEditingUser(null)}
                                className="p-1.5 text-gray-400 hover:text-gray-700 hover:bg-gray-200 rounded-lg transition"
                                disabled={isUserSaving}
                            >
                                <X className="w-4 h-4" />
                            </button>
                        </div>

                        <form onSubmit={handleSaveUser} className="p-6 space-y-4">
                            <div>
                                <label className="block text-xs font-bold text-gray-700 mb-1">
                                    নাম (Name)
                                </label>
                                <input
                                    type="text"
                                    value={userEditForm.name}
                                    onChange={(e) => setUserEditForm(prev => ({ ...prev, name: e.target.value }))}
                                    className="w-full px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 outline-none transition"
                                    placeholder="ব্যবহারকারীর নাম"
                                />
                            </div>

                            <div>
                                <label className="block text-xs font-bold text-gray-700 mb-1">
                                    ফোন নম্বর (Phone)
                                </label>
                                <input
                                    type="text"
                                    value={userEditForm.phone}
                                    onChange={(e) => setUserEditForm(prev => ({ ...prev, phone: e.target.value }))}
                                    className="w-full px-3 py-2 border rounded-lg text-sm font-mono focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 outline-none transition"
                                    placeholder="017xxxxxxxx"
                                />
                            </div>

                            <div className="flex justify-end gap-2.5 pt-4 border-t border-gray-100">
                                <button
                                    type="button"
                                    onClick={() => setEditingUser(null)}
                                    disabled={isUserSaving}
                                    className="px-4 py-2 text-xs font-semibold text-gray-600 bg-gray-100 hover:bg-gray-200 rounded-lg transition"
                                >
                                    বাতিল
                                </button>
                                <button
                                    type="submit"
                                    disabled={isUserSaving}
                                    className="inline-flex items-center gap-1.5 px-5 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition shadow-xs disabled:opacity-50"
                                >
                                    {isUserSaving ? (
                                        <>
                                            <Loader2 className="w-3.5 h-3.5 animate-spin" /> সেভ হচ্ছে...
                                        </>
                                    ) : (
                                        <>
                                            <Save className="w-3.5 h-3.5" /> সংরক্ষণ করুন
                                        </>
                                    )}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </AdminShell>
    );
}
