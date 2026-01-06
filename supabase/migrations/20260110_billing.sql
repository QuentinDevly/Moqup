-- =====================================================
-- BILLING MIGRATION
-- Stripe integration for subscription management
-- =====================================================

-- Modifier la table workspaces pour ajouter les colonnes Stripe
ALTER TABLE workspaces
ADD COLUMN IF NOT EXISTS stripe_customer_id TEXT UNIQUE,
ADD COLUMN IF NOT EXISTS stripe_subscription_id TEXT UNIQUE,
ADD COLUMN IF NOT EXISTS plan_expires_at TIMESTAMPTZ,
ADD COLUMN IF NOT EXISTS storage_used_bytes BIGINT DEFAULT 0;

-- Index pour les lookups Stripe
CREATE INDEX IF NOT EXISTS idx_workspaces_stripe_customer ON workspaces(stripe_customer_id);
CREATE INDEX IF NOT EXISTS idx_workspaces_stripe_subscription ON workspaces(stripe_subscription_id);
CREATE INDEX IF NOT EXISTS idx_workspaces_plan_expires ON workspaces(plan_expires_at);

-- Table billing_history pour l'historique des paiements
CREATE TABLE IF NOT EXISTS billing_history (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    workspace_id UUID NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
    amount INTEGER NOT NULL, -- En centimes
    currency TEXT NOT NULL DEFAULT 'eur',
    status TEXT NOT NULL DEFAULT 'pending', -- pending, paid, failed, refunded
    stripe_invoice_id TEXT UNIQUE,
    stripe_payment_intent_id TEXT,
    description TEXT,
    invoice_pdf_url TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Index pour billing_history
CREATE INDEX IF NOT EXISTS idx_billing_history_workspace ON billing_history(workspace_id);
CREATE INDEX IF NOT EXISTS idx_billing_history_stripe_invoice ON billing_history(stripe_invoice_id);
CREATE INDEX IF NOT EXISTS idx_billing_history_created ON billing_history(created_at DESC);

-- Table workspace_members pour le plan Team
CREATE TABLE IF NOT EXISTS workspace_members (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    workspace_id UUID NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    email TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'member', -- owner, admin, member
    invited_at TIMESTAMPTZ DEFAULT NOW(),
    accepted_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(workspace_id, user_id),
    UNIQUE(workspace_id, email)
);

-- Index pour workspace_members
CREATE INDEX IF NOT EXISTS idx_workspace_members_workspace ON workspace_members(workspace_id);
CREATE INDEX IF NOT EXISTS idx_workspace_members_user ON workspace_members(user_id);
CREATE INDEX IF NOT EXISTS idx_workspace_members_email ON workspace_members(email);

-- Fonction pour calculer le storage utilise par un workspace
CREATE OR REPLACE FUNCTION calculate_workspace_storage(p_workspace_id UUID)
RETURNS BIGINT AS $$
DECLARE
    total_size BIGINT;
BEGIN
    SELECT COALESCE(SUM(
        CASE
            WHEN obj.metadata->>'size' IS NOT NULL THEN (obj.metadata->>'size')::BIGINT
            ELSE 0
        END
    ), 0)
    INTO total_size
    FROM storage.objects obj
    INNER JOIN projects p ON obj.name LIKE p.workspace_id::text || '/%'
    WHERE p.workspace_id = p_workspace_id;

    RETURN total_size;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Fonction pour mettre a jour le storage_used_bytes
CREATE OR REPLACE FUNCTION update_workspace_storage()
RETURNS TRIGGER AS $$
BEGIN
    -- Cette fonction sera appelee lors des uploads
    -- On peut l'utiliser pour mettre a jour le storage_used_bytes
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- RLS pour billing_history
ALTER TABLE billing_history ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their workspace billing history"
ON billing_history FOR SELECT
USING (
    workspace_id IN (
        SELECT id FROM workspaces WHERE user_id = auth.uid()
        UNION
        SELECT workspace_id FROM workspace_members WHERE user_id = auth.uid()
    )
);

-- RLS pour workspace_members
ALTER TABLE workspace_members ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Workspace owners can manage members"
ON workspace_members FOR ALL
USING (
    workspace_id IN (
        SELECT id FROM workspaces WHERE user_id = auth.uid()
    )
);

CREATE POLICY "Members can view their workspace members"
ON workspace_members FOR SELECT
USING (
    workspace_id IN (
        SELECT workspace_id FROM workspace_members WHERE user_id = auth.uid()
    )
);

-- Fonction pour obtenir les limites selon le plan
CREATE OR REPLACE FUNCTION get_plan_limits(p_plan TEXT)
RETURNS JSON AS $$
BEGIN
    RETURN CASE p_plan
        WHEN 'free' THEN json_build_object(
            'max_projects', 3,
            'max_storage_bytes', 104857600, -- 100MB
            'max_members', 1,
            'has_branding', true,
            'has_custom_domain', false,
            'has_priority_support', false
        )
        WHEN 'solo' THEN json_build_object(
            'max_projects', -1, -- illimite
            'max_storage_bytes', 5368709120, -- 5GB
            'max_members', 1,
            'has_branding', false,
            'has_custom_domain', true,
            'has_priority_support', false
        )
        WHEN 'team' THEN json_build_object(
            'max_projects', -1, -- illimite
            'max_storage_bytes', 21474836480, -- 20GB
            'max_members', 5,
            'has_branding', false,
            'has_custom_domain', true,
            'has_priority_support', true
        )
        ELSE json_build_object(
            'max_projects', 3,
            'max_storage_bytes', 104857600,
            'max_members', 1,
            'has_branding', true,
            'has_custom_domain', false,
            'has_priority_support', false
        )
    END;
END;
$$ LANGUAGE plpgsql IMMUTABLE;

-- Fonction pour verifier si un workspace peut creer un projet
CREATE OR REPLACE FUNCTION can_create_project(p_workspace_id UUID)
RETURNS BOOLEAN AS $$
DECLARE
    v_plan TEXT;
    v_limits JSON;
    v_current_count INTEGER;
BEGIN
    -- Get workspace plan
    SELECT plan INTO v_plan FROM workspaces WHERE id = p_workspace_id;

    -- Get limits for plan
    v_limits := get_plan_limits(v_plan);

    -- If unlimited (-1), return true
    IF (v_limits->>'max_projects')::INTEGER = -1 THEN
        RETURN TRUE;
    END IF;

    -- Count current active projects
    SELECT COUNT(*) INTO v_current_count
    FROM projects
    WHERE workspace_id = p_workspace_id AND status = 'active';

    RETURN v_current_count < (v_limits->>'max_projects')::INTEGER;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Commentaires
COMMENT ON TABLE billing_history IS 'Historique des paiements Stripe';
COMMENT ON TABLE workspace_members IS 'Membres des workspaces pour le plan Team';
COMMENT ON COLUMN workspaces.stripe_customer_id IS 'ID client Stripe';
COMMENT ON COLUMN workspaces.stripe_subscription_id IS 'ID abonnement Stripe actif';
COMMENT ON COLUMN workspaces.plan_expires_at IS 'Date expiration du plan (null = actif)';
COMMENT ON COLUMN workspaces.storage_used_bytes IS 'Espace de stockage utilise en bytes';
