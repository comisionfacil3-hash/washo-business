-- ============================================
-- WASHO BUSINESS - DATABASE SCHEMA
-- ============================================

-- Habilitar extensión para UUIDs
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Habilitar extensión para vectores (embeddings)
CREATE EXTENSION IF NOT EXISTS vector;

-- ============================================
-- TABLA: businesses (Multi-tenant core)
-- ============================================
CREATE TABLE businesses (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  business_name VARCHAR(255) NOT NULL,
  industry VARCHAR(100),
  owner_email VARCHAR(255) NOT NULL UNIQUE,
  
  -- WhatsApp
  whatsapp_number VARCHAR(50),
  whatsapp_qr TEXT,
  whatsapp_session JSONB,
  is_whatsapp_connected BOOLEAN DEFAULT false,
  last_whatsapp_ping TIMESTAMPTZ,
  
  -- Subscription
  plan_type VARCHAR(50) DEFAULT 'demo', -- demo, basic, pro, enterprise
  plan_expires_at TIMESTAMPTZ,
  is_active BOOLEAN DEFAULT true,
  demo_started_at TIMESTAMPTZ DEFAULT NOW(),
  demo_messages_today INTEGER DEFAULT 0,
  demo_messages_limit INTEGER DEFAULT 15,
  demo_last_reset TIMESTAMPTZ DEFAULT NOW(),
  
  -- Settings
  ai_enabled BOOLEAN DEFAULT true,
  auto_response_enabled BOOLEAN DEFAULT true,
  business_prompt TEXT DEFAULT 'Eres un asistente de ventas profesional y amigable.',
  welcome_message TEXT DEFAULT 'Hola, gracias por contactarnos',
  
  -- AI Config
  claude_api_key VARCHAR(255),
  claude_model VARCHAR(50) DEFAULT 'claude-3-5-sonnet-20241022',
  max_tokens INTEGER DEFAULT 1024,
  temperature DECIMAL(3,2) DEFAULT 0.7,
  
  -- Metadata
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  deleted_at TIMESTAMPTZ
);

-- ============================================
-- TABLA: users (Admin + Clientes)
-- ============================================
CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  email VARCHAR(255) NOT NULL UNIQUE,
  password_hash VARCHAR(255),
  full_name VARCHAR(255),
  avatar_url TEXT,
  
  -- Roles
  role VARCHAR(20) NOT NULL CHECK (role IN ('admin', 'client')),
  business_id UUID REFERENCES businesses(id) ON DELETE CASCADE,
  
  -- Auth
  google_id VARCHAR(255) UNIQUE,
  email_verified BOOLEAN DEFAULT false,
  last_login_at TIMESTAMPTZ,
  
  -- Metadata
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================
-- TABLA: conversations
-- ============================================
CREATE TABLE conversations (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  business_id UUID NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
  
  -- Customer info
  customer_number VARCHAR(50) NOT NULL,
  customer_name VARCHAR(255),
  customer_avatar_url TEXT,
  
  -- Conversation state
  status VARCHAR(50) DEFAULT 'active',
  ai_mode_enabled BOOLEAN DEFAULT true,
  last_message_at TIMESTAMPTZ DEFAULT NOW(),
  
  -- Analytics
  total_messages INTEGER DEFAULT 0,
  customer_messages INTEGER DEFAULT 0,
  ai_messages INTEGER DEFAULT 0,
  human_messages INTEGER DEFAULT 0,
  avg_response_time_ms INTEGER,
  
  -- Lead scoring
  lead_score INTEGER DEFAULT 0,
  conversion_probability DECIMAL(5,2) DEFAULT 0.0,
  
  -- Labels (array de UUIDs)
  assigned_labels UUID[] DEFAULT '{}',
  
  -- Metadata
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  
  UNIQUE(business_id, customer_number)
);

-- ============================================
-- TABLA: messages
-- ============================================
CREATE TABLE messages (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  conversation_id UUID NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
  business_id UUID NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
  
  -- Message data
  sender VARCHAR(20) NOT NULL CHECK (sender IN ('customer', 'ai', 'human')),
  content TEXT NOT NULL,
  message_type VARCHAR(50) DEFAULT 'text',
  media_url TEXT,
  
  -- WhatsApp metadata
  whatsapp_message_id VARCHAR(255),
  is_from_me BOOLEAN DEFAULT false,
  
  -- AI metadata
  ai_intent VARCHAR(100),
  ai_confidence DECIMAL(5,2),
  ai_context JSONB,
  tokens_used INTEGER,
  
  -- Timing
  sent_at TIMESTAMPTZ DEFAULT NOW(),
  delivered_at TIMESTAMPTZ,
  read_at TIMESTAMPTZ,
  
  -- Metadata
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================
-- TABLA: knowledge_base
-- ============================================
CREATE TABLE knowledge_base (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  business_id UUID NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
  
  -- Content
  type VARCHAR(50) NOT NULL CHECK (type IN ('faq', 'product', 'policy', 'prompt_file')),
  title VARCHAR(255),
  content TEXT NOT NULL,
  
  -- For products
  product_name VARCHAR(255),
  product_price DECIMAL(10,2),
  product_image_url TEXT,
  product_sku VARCHAR(100),
  product_stock INTEGER,
  
  -- For FAQs
  question TEXT,
  answer TEXT,
  
  -- Embeddings
  embedding vector(1536),
  
  -- Status
  is_active BOOLEAN DEFAULT true,
  usage_count INTEGER DEFAULT 0,
  
  -- Metadata
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================
-- TABLA: labels
-- ============================================
CREATE TABLE labels (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  business_id UUID NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
  
  -- Label info
  name VARCHAR(100) NOT NULL,
  color VARCHAR(7) DEFAULT '#8B5CF6',
  icon VARCHAR(50),
  
  -- Auto-assignment rules
  auto_assign_on_intent VARCHAR(100)[],
  auto_assign_on_keywords VARCHAR(100)[],
  
  -- Priority
  priority INTEGER DEFAULT 0,
  notify_on_assign BOOLEAN DEFAULT false,
  
  -- Stats
  usage_count INTEGER DEFAULT 0,
  
  -- Metadata
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  
  UNIQUE(business_id, name)
);

-- ============================================
-- TABLA: subscription_plans
-- ============================================
CREATE TABLE subscription_plans (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  
  -- Plan info
  name VARCHAR(100) NOT NULL UNIQUE,
  description TEXT,
  price_monthly DECIMAL(10,2) NOT NULL,
  price_currency VARCHAR(3) DEFAULT 'BOB',
  
  -- Limits
  max_messages_per_day INTEGER,
  max_conversations INTEGER,
  max_knowledge_items INTEGER,
  max_users INTEGER DEFAULT 1,
  
  -- Features
  features JSONB,
  
  -- Status
  is_active BOOLEAN DEFAULT true,
  display_order INTEGER DEFAULT 0,
  
  -- Metadata
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================
-- TABLA: payments
-- ============================================
CREATE TABLE payments (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  business_id UUID NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
  
  -- Payment info
  amount DECIMAL(10,2) NOT NULL,
  currency VARCHAR(3) DEFAULT 'BOB',
  plan_id UUID REFERENCES subscription_plans(id),
  
  -- Status
  status VARCHAR(50) DEFAULT 'pending',
  payment_method VARCHAR(50) DEFAULT 'qr_transfer',
  receipt_url TEXT,
  
  -- Period
  period_start DATE NOT NULL,
  period_end DATE NOT NULL,
  
  -- Admin notes
  verified_by UUID REFERENCES users(id),
  admin_notes TEXT,
  
  -- Metadata
  created_at TIMESTAMPTZ DEFAULT NOW(),
  verified_at TIMESTAMPTZ
);

-- ============================================
-- TABLA: notifications
-- ============================================
CREATE TABLE notifications (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  
  -- Recipient
  recipient_type VARCHAR(20) NOT NULL CHECK (recipient_type IN ('admin', 'client')),
  recipient_id UUID,
  
  -- Notification
  type VARCHAR(50) NOT NULL,
  title VARCHAR(255) NOT NULL,
  message TEXT NOT NULL,
  
  -- Data
  data JSONB,
  
  -- Status
  is_read BOOLEAN DEFAULT false,
  read_at TIMESTAMPTZ,
  
  -- Channels
  sent_whatsapp BOOLEAN DEFAULT false,
  sent_email BOOLEAN DEFAULT false,
  
  -- Metadata
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================
-- TABLA: analytics_events
-- ============================================
CREATE TABLE analytics_events (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  business_id UUID REFERENCES businesses(id) ON DELETE CASCADE,
  conversation_id UUID REFERENCES conversations(id) ON DELETE SET NULL,
  
  -- Event
  event_type VARCHAR(100) NOT NULL,
  event_data JSONB,
  
  -- Metadata
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================
-- TABLA: system_config
-- ============================================
CREATE TABLE system_config (
  key VARCHAR(100) PRIMARY KEY,
  value JSONB NOT NULL,
  description TEXT,
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================
-- ÍNDICES PARA PERFORMANCE
-- ============================================

-- Conversations
CREATE INDEX idx_conversations_business ON conversations(business_id);
CREATE INDEX idx_conversations_customer ON conversations(business_id, customer_number);
CREATE INDEX idx_conversations_status ON conversations(business_id, status);
CREATE INDEX idx_conversations_last_message ON conversations(last_message_at DESC);

-- Messages
CREATE INDEX idx_messages_conversation ON messages(conversation_id);
CREATE INDEX idx_messages_business ON messages(business_id);
CREATE INDEX idx_messages_created ON messages(created_at DESC);
CREATE INDEX idx_messages_sender ON messages(sender);

-- Knowledge Base
CREATE INDEX idx_knowledge_business ON knowledge_base(business_id);
CREATE INDEX idx_knowledge_type ON knowledge_base(type);
CREATE INDEX idx_knowledge_active ON knowledge_base(is_active);

-- Labels
CREATE INDEX idx_labels_business ON labels(business_id);

-- Analytics
CREATE INDEX idx_analytics_business ON analytics_events(business_id);
CREATE INDEX idx_analytics_created ON analytics_events(created_at DESC);

-- ============================================
-- CONFIGURACIÓN INICIAL DEL SISTEMA
-- ============================================
INSERT INTO system_config (key, value, description) VALUES
  ('demo_duration_days', '15', 'Duración del demo en días'),
  ('demo_messages_per_day', '15', 'Mensajes IA permitidos por día en demo'),
  ('data_retention_days', '30', 'Días de retención de conversaciones'),
  ('admin_whatsapp', '{"number": "+59100000000"}', 'WhatsApp del administrador'),
  ('admin_email', '{"email": "admin@washo.com"}', 'Email del administrador'),
  ('claude_default_api_key', '""', 'API Key de Claude por defecto'),
  ('default_business_prompt', '"Eres un asistente de ventas profesional y amigable."', 'Prompt por defecto para negocios');

-- ============================================
-- ROW LEVEL SECURITY (RLS)
-- ============================================

-- Habilitar RLS
ALTER TABLE businesses ENABLE ROW LEVEL SECURITY;
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE knowledge_base ENABLE ROW LEVEL SECURITY;
ALTER TABLE labels ENABLE ROW LEVEL SECURITY;

-- Políticas para businesses
CREATE POLICY "Users can view their own business"
  ON businesses FOR SELECT
  USING (auth.uid() IN (
    SELECT id FROM users WHERE business_id = businesses.id
  ));

CREATE POLICY "Admins can view all businesses"
  ON businesses FOR SELECT
  USING (auth.uid() IN (
    SELECT id FROM users WHERE role = 'admin'
  ));

-- Políticas para conversations
CREATE POLICY "Users can view their business conversations"
  ON conversations FOR SELECT
  USING (business_id IN (
    SELECT business_id FROM users WHERE id = auth.uid()
  ));

-- ============================================
-- FUNCIONES SQL ÚTILES
-- ============================================

-- Función para buscar knowledge base por similaridad
CREATE OR REPLACE FUNCTION match_knowledge(
  query_embedding vector(1536),
  match_threshold float,
  match_count int,
  p_business_id uuid
)
RETURNS TABLE (
  id uuid,
  business_id uuid,
  type varchar,
  title varchar,
  content text,
  product_name varchar,
  product_price decimal,
  question text,
  answer text,
  similarity float
)
LANGUAGE plpgsql
AS $$
BEGIN
  RETURN QUERY
  SELECT
    kb.id,
    kb.business_id,
    kb.type,
    kb.title,
    kb.content,
    kb.product_name,
    kb.product_price,
    kb.question,
    kb.answer,
    1 - (kb.embedding <=> query_embedding) as similarity
  FROM knowledge_base kb
  WHERE kb.business_id = p_business_id
    AND kb.is_active = true
    AND 1 - (kb.embedding <=> query_embedding) > match_threshold
  ORDER BY kb.embedding <=> query_embedding
  LIMIT match_count;
END;
$$;