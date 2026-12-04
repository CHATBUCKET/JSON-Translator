"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { z } from "zod";
import toast from "react-hot-toast";
import { UserCircleIcon, PhotoIcon } from "@heroicons/react/24/outline";
import AppShell from "../components/AppShell";

type LoginHistoryItem = {
  timestamp: string;
  userAgent: string;
  ip: string;
};

const profileUiSchema = z
  .object({
    name: z.string().trim().min(2, "Name must be at least 2 characters.").max(80),
    currentPassword: z.string().optional(),
    newPassword: z.string().optional(),
  })
  .refine(
    (d) => {
      if (d.newPassword && d.newPassword.length > 0) {
        return d.newPassword.length >= 6 && Boolean(d.currentPassword);
      }
      return true;
    },
    {
      message: "Enter current password and a new password (min 6 chars).",
      path: ["newPassword"],
    }
  );

export default function ProfilePage() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState("user");
  const [avatarUrl, setAvatarUrl] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [loginHistory, setLoginHistory] = useState<LoginHistoryItem[]>([]);

  useEffect(() => {
    fetch("/api/profile")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.profile) {
          setName(data.profile.name || "");
          setEmail(data.profile.email || "");
          setRole(data.profile.role || "user");
          setAvatarUrl(data.profile.avatarUrl || "");
          setLoginHistory(data.profile.loginHistory || []);
        }
      })
      .finally(() => setLoading(false));
  }, []);

  const handleAvatarUpload = (file: File) => {
    if (!file.type.startsWith("image/")) {
      toast.error("Please select a valid image file.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error("Image must be under 5MB.");
      return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      const dataUrl = (e.target?.result as string) || "";
      const img = new Image();
      img.onload = async () => {
        const maxDim = 256;
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));

        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          setAvatarUrl(dataUrl);
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        const compressed = canvas.toDataURL("image/jpeg", 0.85);
        setAvatarUrl(compressed);

        try {
          const res = await fetch("/api/profile", {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ name: name || "User", avatarUrl: compressed }),
          });
          if (res.ok) {
            toast.success("Profile image updated!");
          } else {
            const errData = await res.json().catch(() => ({}));
            toast.error(errData.error || "Failed to save profile image.");
          }
        } catch {
          toast.error("Network error while saving image.");
        }
      };
      img.onerror = () => toast.error("Could not load selected image.");
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const check = profileUiSchema.safeParse({ name, currentPassword, newPassword });
    if (!check.success) {
      toast.error(check.error.issues[0]?.message || "Invalid input.");
      return;
    }

    setSaving(true);
    try {
      const res = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          avatarUrl,
          currentPassword: currentPassword || undefined,
          newPassword: newPassword || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Update failed.");
        return;
      }
      toast.success("Profile updated!");
      setCurrentPassword("");
      setNewPassword("");
    } catch {
      toast.error("Network error.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <AppShell title="User Profile" currentRoute="profile">
      <div className="mx-auto w-full max-w-4xl space-y-6">
        <div>
          <h1 className="text-2xl font-semibold">User Profile &amp; Security</h1>
          <p className="mt-1 text-xs text-[var(--text-secondary)]">
            Manage your profile name, logo, password, and recent login history.
          </p>
        </div>

        {loading ? (
          <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] p-8 text-xs text-[var(--text-muted)]">
            Loading profile...
          </div>
        ) : (
          <>
            <form
              onSubmit={handleSave}
              className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] p-6 space-y-5"
            >
              <div className="flex flex-wrap items-center gap-4">
                {avatarUrl ? (
                  <img
                    src={avatarUrl}
                    alt="Profile Logo"
                    className="h-16 w-16 rounded-lg object-cover border border-[var(--border-subtle)]"
                  />
                ) : (
                  <div className="h-16 w-16 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] flex items-center justify-center text-[var(--text-muted)]">
                    <UserCircleIcon className="w-9 h-9" />
                  </div>
                )}
                <div className="space-y-1.5">
                  <div className="text-xs font-medium text-[var(--text-primary)]">
                    Profile Logo{" "}
                    <span className="ml-2 rounded bg-[var(--bg-elevated)] px-2 py-0.5 text-[10px] font-mono uppercase text-[var(--text-secondary)]">
                      {role}
                    </span>
                  </div>
                  <label className="inline-flex items-center gap-1.5 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-1.5 text-xs text-[var(--text-primary)] cursor-pointer hover:border-[var(--border-strong)]">
                    <PhotoIcon className="w-3.5 h-3.5" />
                    <span>Upload Logo</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) handleAvatarUpload(file);
                        e.target.value = "";
                      }}
                      className="hidden"
                    />
                  </label>
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
                    Full Name
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-sm text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
                    Email (Read-only)
                  </label>
                  <input
                    type="email"
                    value={email}
                    readOnly
                    className="w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-3 py-2 text-sm text-[var(--text-muted)] outline-none"
                  />
                </div>
              </div>

              <div className="pt-3 border-t border-[var(--border-subtle)] grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
                    Current Password (to change password)
                  </label>
                  <input
                    type="password"
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-sm text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
                    New Password (min 6 chars)
                  </label>
                  <input
                    type="password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-sm text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                  />
                </div>
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-md bg-[var(--accent)] hover:bg-[var(--accent-hover)] px-5 py-2 text-xs font-semibold text-white transition disabled:opacity-50 cursor-pointer"
                >
                  {saving ? "Saving..." : "Save Changes"}
                </button>
              </div>
            </form>

            {/* Login History */}
            <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] overflow-hidden">
              <div className="px-5 py-3 border-b border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-xs font-semibold">
                Recent Login History ({loginHistory.length})
              </div>
              {loginHistory.length === 0 ? (
                <p className="p-6 text-xs text-[var(--text-muted)] text-center">
                  No login history recorded yet.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-[var(--border-subtle)] text-[var(--text-muted)]">
                      <tr>
                        <th className="py-2.5 px-4 font-medium">Date &amp; Time</th>
                        <th className="py-2.5 px-4 font-medium">IP Address</th>
                        <th className="py-2.5 px-4 font-medium">Device / Browser</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--border-subtle)]">
                      {loginHistory.map((item, idx) => (
                        <tr key={idx}>
                          <td className="py-2.5 px-4 text-[var(--text-primary)] whitespace-nowrap">
                            {new Date(item.timestamp).toLocaleString()}
                          </td>
                          <td className="py-2.5 px-4 font-mono text-[var(--text-secondary)]">
                            {item.ip}
                          </td>
                          <td className="py-2.5 px-4 text-[var(--text-muted)] max-w-xs truncate">
                            {item.userAgent}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </AppShell>
  );
}
