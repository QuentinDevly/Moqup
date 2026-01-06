"use client";

import { useState, useEffect, useCallback } from "react";
import { createClient } from "@/lib/supabase/client";
import { useRouter } from "next/navigation";
import Link from "next/link";
import DashboardHeader from "@/components/DashboardHeader";

interface ApiKey {
  id: string;
  name: string;
  key_prefix: string;
  permissions: string[];
  last_used_at: string | null;
  created_at: string;
  revoked_at: string | null;
}

type Permission = "read" | "write" | "admin";

export default function ApiSettingsPage() {
  const [workspace, setWorkspace] = useState<any>(null);
  const [apiKeys, setApiKeys] = useState<ApiKey[]>([]);
  const [loading, setLoading] = useState(true);

  // New key form
  const [showNewKeyForm, setShowNewKeyForm] = useState(false);
  const [newKeyName, setNewKeyName] = useState("");
  const [newKeyPermissions, setNewKeyPermissions] = useState<Permission[]>(["read"]);
  const [creatingKey, setCreatingKey] = useState(false);
  const [newlyCreatedKey, setNewlyCreatedKey] = useState<string | null>(null);
  const [keyCopied, setKeyCopied] = useState(false);

  // Revoke modal
  const [keyToRevoke, setKeyToRevoke] = useState<ApiKey | null>(null);
  const [revoking, setRevoking] = useState(false);

  const router = useRouter();
  const supabase = createClient();

  const loadData = useCallback(async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      router.push("/login");
      return;
    }

    const { data: ws } = await supabase
      .from("workspaces")
      .select("*")
      .eq("user_id", user.id)
      .single();

    if (ws) {
      setWorkspace(ws);

      const { data: keys } = await supabase
        .from("api_keys")
        .select("*")
        .eq("workspace_id", ws.id)
        .order("created_at", { ascending: false });

      setApiKeys(keys || []);
    }
    setLoading(false);
  }, [router, supabase]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleCreateKey = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreatingKey(true);

    try {
      const response = await fetch("/api/settings/api-keys", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: newKeyName,
          permissions: newKeyPermissions,
          workspace_id: workspace.id,
        }),
      });

      const data = await response.json();

      if (response.ok) {
        setNewlyCreatedKey(data.key);
        setNewKeyName("");
        setNewKeyPermissions(["read"]);
        setShowNewKeyForm(false);
        await loadData();
      } else {
        alert(data.error || "Erreur lors de la creation de la cle");
      }
    } catch {
      alert("Erreur lors de la creation de la cle");
    }

    setCreatingKey(false);
  };

  const handleRevokeKey = async () => {
    if (!keyToRevoke) return;
    setRevoking(true);

    const { error } = await supabase
      .from("api_keys")
      .update({ revoked_at: new Date().toISOString() })
      .eq("id", keyToRevoke.id);

    if (!error) {
      await loadData();
    }

    setKeyToRevoke(null);
    setRevoking(false);
  };

  const copyKeyToClipboard = async (key: string) => {
    await navigator.clipboard.writeText(key);
    setKeyCopied(true);
    setTimeout(() => setKeyCopied(false), 2000);
  };

  const togglePermission = (permission: Permission) => {
    if (permission === "admin") {
      // Admin includes all permissions
      setNewKeyPermissions(["admin"]);
    } else if (newKeyPermissions.includes(permission)) {
      setNewKeyPermissions(newKeyPermissions.filter((p) => p !== permission));
    } else {
      // Remove admin if selecting individual permissions
      setNewKeyPermissions([
        ...newKeyPermissions.filter((p) => p !== "admin"),
        permission,
      ]);
    }
  };

  const formatDate = (dateString: string | null) => {
    if (!dateString) return "Jamais";
    return new Date(dateString).toLocaleDateString("fr-FR", {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const getPermissionLabel = (permissions: string[]) => {
    if (permissions.includes("admin")) return "Admin";
    if (permissions.includes("write") && permissions.includes("read")) return "Lecture/Ecriture";
    if (permissions.includes("write")) return "Ecriture";
    return "Lecture seule";
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-bg flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-orange border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-bg">
      <DashboardHeader
        workspaceName={workspace?.name || "Mon espace"}
        workspaceInitial={workspace?.name?.charAt(0).toUpperCase() || "M"}
      />

      <main className="max-w-4xl mx-auto px-4 sm:px-6 py-8 sm:py-10">
        {/* Breadcrumb */}
        <div className="flex items-center gap-2 text-sm text-text-secondary mb-6">
          <Link href="/settings" className="hover:text-text">
            Parametres
          </Link>
          <span>/</span>
          <span className="text-text">API</span>
        </div>

        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-headline mb-2">Cles API</h1>
            <p className="text-body text-text-secondary">
              Gere tes cles d&apos;acces pour l&apos;API REST Moqup
            </p>
          </div>
          <button
            onClick={() => setShowNewKeyForm(true)}
            className="btn btn-primary"
          >
            <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" className="mr-2">
              <path d="M10 4v12M4 10h12" strokeLinecap="round" />
            </svg>
            Nouvelle cle
          </button>
        </div>

        {/* Newly created key alert */}
        {newlyCreatedKey && (
          <div className="card p-5 mb-6 border-success/30 bg-success/5">
            <div className="flex items-start gap-4">
              <div className="w-10 h-10 rounded-xl bg-success/10 flex items-center justify-center flex-shrink-0">
                <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="var(--success)" strokeWidth="2">
                  <path d="M16.67 5L7.5 14.17 3.33 10" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </div>
              <div className="flex-1">
                <h3 className="text-title text-success mb-2">Cle creee avec succes !</h3>
                <p className="text-caption text-text-secondary mb-4">
                  Copie cette cle maintenant. Elle ne sera plus affichee apres.
                </p>
                <div className="flex items-center gap-2">
                  <code className="flex-1 px-4 py-3 bg-bg-secondary rounded-lg font-mono text-sm break-all">
                    {newlyCreatedKey}
                  </code>
                  <button
                    onClick={() => copyKeyToClipboard(newlyCreatedKey)}
                    className="btn btn-secondary flex-shrink-0"
                  >
                    {keyCopied ? "Copie !" : "Copier"}
                  </button>
                </div>
              </div>
              <button
                onClick={() => setNewlyCreatedKey(null)}
                className="text-text-muted hover:text-text"
              >
                <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5">
                  <path d="M5 5l10 10M15 5L5 15" strokeLinecap="round" />
                </svg>
              </button>
            </div>
          </div>
        )}

        {/* New key form modal */}
        {showNewKeyForm && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
            <div className="card p-6 w-full max-w-md mx-4">
              <h2 className="text-title mb-6">Nouvelle cle API</h2>
              <form onSubmit={handleCreateKey} className="space-y-4">
                <div>
                  <label className="label">Nom de la cle</label>
                  <input
                    type="text"
                    value={newKeyName}
                    onChange={(e) => setNewKeyName(e.target.value)}
                    className="input"
                    placeholder="ex: Zapier, Mon script, Production"
                    required
                  />
                </div>

                <div>
                  <label className="label">Permissions</label>
                  <div className="space-y-2">
                    <label className="flex items-center gap-3 p-3 rounded-lg border border-border hover:border-orange/50 cursor-pointer transition-colors">
                      <input
                        type="checkbox"
                        checked={newKeyPermissions.includes("read")}
                        onChange={() => togglePermission("read")}
                        className="w-4 h-4 rounded border-border text-orange focus:ring-orange"
                      />
                      <div>
                        <p className="text-sm font-medium">Lecture</p>
                        <p className="text-xs text-text-muted">Lire les projets, fichiers et annotations</p>
                      </div>
                    </label>
                    <label className="flex items-center gap-3 p-3 rounded-lg border border-border hover:border-orange/50 cursor-pointer transition-colors">
                      <input
                        type="checkbox"
                        checked={newKeyPermissions.includes("write")}
                        onChange={() => togglePermission("write")}
                        className="w-4 h-4 rounded border-border text-orange focus:ring-orange"
                      />
                      <div>
                        <p className="text-sm font-medium">Ecriture</p>
                        <p className="text-xs text-text-muted">Creer et modifier des projets, fichiers, annotations</p>
                      </div>
                    </label>
                    <label className="flex items-center gap-3 p-3 rounded-lg border border-border hover:border-orange/50 cursor-pointer transition-colors">
                      <input
                        type="checkbox"
                        checked={newKeyPermissions.includes("admin")}
                        onChange={() => togglePermission("admin")}
                        className="w-4 h-4 rounded border-border text-orange focus:ring-orange"
                      />
                      <div>
                        <p className="text-sm font-medium">Admin</p>
                        <p className="text-xs text-text-muted">Acces complet incluant la suppression</p>
                      </div>
                    </label>
                  </div>
                </div>

                <div className="flex gap-3 pt-4">
                  <button
                    type="button"
                    onClick={() => setShowNewKeyForm(false)}
                    className="btn btn-secondary flex-1"
                  >
                    Annuler
                  </button>
                  <button
                    type="submit"
                    disabled={creatingKey || !newKeyName || newKeyPermissions.length === 0}
                    className="btn btn-primary flex-1"
                  >
                    {creatingKey ? "Creation..." : "Creer la cle"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* API Keys list */}
        <div className="space-y-4">
          {apiKeys.length === 0 ? (
            <div className="card p-8 text-center">
              <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-bg-secondary flex items-center justify-center">
                <svg width="32" height="32" viewBox="0 0 32 32" fill="none" stroke="var(--text-muted)" strokeWidth="1.5">
                  <path d="M21 11l-8.7 8.7c-.4.4-1 .4-1.4 0L8 16.8" strokeLinecap="round" strokeLinejoin="round" />
                  <rect x="4" y="8" width="24" height="16" rx="2" />
                </svg>
              </div>
              <h3 className="text-title mb-2">Aucune cle API</h3>
              <p className="text-body text-text-secondary mb-6">
                Cree une cle pour acceder a l&apos;API REST Moqup
              </p>
              <button
                onClick={() => setShowNewKeyForm(true)}
                className="btn btn-primary"
              >
                Creer une cle API
              </button>
            </div>
          ) : (
            apiKeys.map((key) => (
              <div
                key={key.id}
                className={`card p-5 ${key.revoked_at ? "opacity-60" : ""}`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                      key.revoked_at ? "bg-bg-secondary" : "bg-orange-muted"
                    }`}>
                      <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke={key.revoked_at ? "var(--text-muted)" : "var(--orange)"} strokeWidth="1.5">
                        <path d="M15.83 5.83L12.5 9.17l1.67 1.66L17.5 7.5a5 5 0 01-7.33 6.67l-5 5a2.36 2.36 0 01-3.34-3.34l5-5A5 5 0 0115.83 5.83z" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    </div>
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <h3 className="text-title">{key.name}</h3>
                        <span className={`badge ${
                          key.revoked_at ? "badge-error" :
                          key.permissions.includes("admin") ? "badge-success" :
                          key.permissions.includes("write") ? "badge-orange" : "badge-muted"
                        }`}>
                          {key.revoked_at ? "Revoquee" : getPermissionLabel(key.permissions)}
                        </span>
                      </div>
                      <div className="flex items-center gap-4 text-caption text-text-muted">
                        <code className="px-2 py-1 bg-bg-secondary rounded text-xs">
                          {key.key_prefix}...
                        </code>
                        <span>Creee le {formatDate(key.created_at)}</span>
                        <span>Derniere utilisation: {formatDate(key.last_used_at)}</span>
                      </div>
                    </div>
                  </div>
                  {!key.revoked_at && (
                    <button
                      onClick={() => setKeyToRevoke(key)}
                      className="btn btn-secondary text-error hover:bg-error/10"
                    >
                      Revoquer
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>

        {/* API Documentation Link */}
        <div className="mt-8 card p-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="w-10 h-10 rounded-xl bg-blue-500/10 flex items-center justify-center">
                <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="#3b82f6" strokeWidth="1.5">
                  <path d="M3.33 5.83v8.34c0 .92.75 1.66 1.67 1.66h10c.92 0 1.67-.74 1.67-1.66V5.83c0-.92-.75-1.66-1.67-1.66H5c-.92 0-1.67.74-1.67 1.66z" />
                  <path d="M6.67 8.33h6.66M6.67 11.67h4.16" strokeLinecap="round" />
                </svg>
              </div>
              <div>
                <h3 className="text-title mb-1">Documentation API</h3>
                <p className="text-caption text-text-secondary">
                  Consulte la documentation complete de l&apos;API REST
                </p>
              </div>
            </div>
            <Link href="/developers" className="btn btn-secondary">
              Voir la doc
            </Link>
          </div>
        </div>

        {/* Revoke confirmation modal */}
        {keyToRevoke && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
            <div className="card p-6 w-full max-w-md mx-4">
              <div className="flex items-start gap-4 mb-6">
                <div className="w-10 h-10 rounded-xl bg-error/10 flex items-center justify-center flex-shrink-0">
                  <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
                    <path
                      d="M10 6v4M10 14h.01M8.57 2.72L1.51 14.94c-.7 1.21.17 2.72 1.57 2.72h14.1c1.4 0 2.27-1.51 1.57-2.72L11.43 2.72c-.7-1.21-2.46-1.21-3.16 0z"
                      stroke="var(--error)"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </div>
                <div>
                  <h2 className="text-title text-error mb-1">Revoquer la cle ?</h2>
                  <p className="text-caption text-text-secondary">
                    La cle <strong>{keyToRevoke.name}</strong> ne pourra plus etre utilisee.
                    Cette action est irreversible.
                  </p>
                </div>
              </div>
              <div className="flex gap-3">
                <button
                  onClick={() => setKeyToRevoke(null)}
                  className="btn btn-secondary flex-1"
                >
                  Annuler
                </button>
                <button
                  onClick={handleRevokeKey}
                  disabled={revoking}
                  className="btn bg-error hover:bg-error/90 text-white flex-1"
                >
                  {revoking ? "Revocation..." : "Revoquer"}
                </button>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
