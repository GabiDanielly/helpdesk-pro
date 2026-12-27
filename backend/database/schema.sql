-- HelpDesk Pro
-- Estrutura completa do banco de dados
-- PostgreSQL 17
-- Não contém usuários ou chamados de teste.

BEGIN;

-- =============================================
-- SEQUÊNCIA DE NUMERAÇÃO DOS CHAMADOS
-- =============================================

CREATE SEQUENCE public.ticket_number_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


-- =============================================
-- TABELA: ROLES
-- =============================================

CREATE TABLE public.roles (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    name character varying(50) NOT NULL,
    description text,
    CONSTRAINT roles_pkey PRIMARY KEY (id),
    CONSTRAINT roles_name_key UNIQUE (name)
);


-- =============================================
-- TABELA: CATEGORIES
-- =============================================

CREATE TABLE public.categories (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    name character varying(80) NOT NULL,
    description text,
    is_active boolean DEFAULT true NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT categories_pkey PRIMARY KEY (id),
    CONSTRAINT categories_name_key UNIQUE (name)
);


-- =============================================
-- TABELA: USERS
-- =============================================

CREATE TABLE public.users (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    name character varying(120) NOT NULL,
    email character varying(255) NOT NULL,
    password_hash character varying(255) NOT NULL,
    role_id uuid NOT NULL,
    is_active boolean DEFAULT true NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT users_pkey PRIMARY KEY (id),
    CONSTRAINT users_email_key UNIQUE (email),
    CONSTRAINT users_role_id_fkey
        FOREIGN KEY (role_id)
        REFERENCES public.roles(id)
);


-- =============================================
-- TABELA: TICKETS
-- =============================================

CREATE TABLE public.tickets (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    ticket_number character varying(30) NOT NULL,
    title character varying(200) NOT NULL,
    description text NOT NULL,
    status character varying(30) DEFAULT 'OPEN' NOT NULL,
    priority character varying(20) DEFAULT 'MEDIUM' NOT NULL,
    category_id uuid NOT NULL,
    created_by uuid NOT NULL,
    assigned_to uuid,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    resolved_at timestamp with time zone,
    requester_confirmed_at timestamp with time zone,

    CONSTRAINT tickets_pkey PRIMARY KEY (id),
    CONSTRAINT tickets_ticket_number_key UNIQUE (ticket_number),

    CONSTRAINT tickets_priority_check
        CHECK (
            priority IN ('LOW', 'MEDIUM', 'HIGH', 'URGENT')
        ),

    CONSTRAINT tickets_status_check
        CHECK (
            status IN (
                'OPEN',
                'IN_PROGRESS',
                'WAITING_USER',
                'RESOLVED',
                'CANCELLED'
            )
        ),

    CONSTRAINT tickets_assigned_to_fkey
        FOREIGN KEY (assigned_to)
        REFERENCES public.users(id),

    CONSTRAINT tickets_category_id_fkey
        FOREIGN KEY (category_id)
        REFERENCES public.categories(id),

    CONSTRAINT tickets_created_by_fkey
        FOREIGN KEY (created_by)
        REFERENCES public.users(id)
);


-- =============================================
-- TABELA: MESSAGES
-- =============================================

CREATE TABLE public.messages (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    ticket_id uuid NOT NULL,
    sender_id uuid NOT NULL,
    content text NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,

    CONSTRAINT messages_pkey PRIMARY KEY (id),

    CONSTRAINT messages_sender_id_fkey
        FOREIGN KEY (sender_id)
        REFERENCES public.users(id),

    CONSTRAINT messages_ticket_id_fkey
        FOREIGN KEY (ticket_id)
        REFERENCES public.tickets(id)
);


-- =============================================
-- TABELA: TICKET_HISTORY
-- =============================================

CREATE TABLE public.ticket_history (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    ticket_id uuid NOT NULL,
    changed_by uuid NOT NULL,
    field_changed character varying(50) NOT NULL,
    old_value text,
    new_value text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,

    CONSTRAINT ticket_history_pkey PRIMARY KEY (id),

    CONSTRAINT ticket_history_changed_by_fkey
        FOREIGN KEY (changed_by)
        REFERENCES public.users(id),

    CONSTRAINT ticket_history_ticket_id_fkey
        FOREIGN KEY (ticket_id)
        REFERENCES public.tickets(id)
);


-- =============================================
-- TABELA: TICKET_CANCELLATION_REQUESTS
-- =============================================

CREATE TABLE public.ticket_cancellation_requests (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    ticket_id uuid NOT NULL,
    requested_by uuid NOT NULL,
    reason text NOT NULL,
    status character varying(20) DEFAULT 'PENDING' NOT NULL,
    reviewed_by uuid,
    review_note text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    reviewed_at timestamp with time zone,

    CONSTRAINT ticket_cancellation_requests_pkey
        PRIMARY KEY (id),

    CONSTRAINT cancellation_reason_check
        CHECK (length(TRIM(BOTH FROM reason)) > 0),

    CONSTRAINT cancellation_request_status_check
        CHECK (
            status IN ('PENDING', 'APPROVED', 'REJECTED')
        ),

    CONSTRAINT cancellation_review_check
        CHECK (
            (
                status = 'PENDING'
                AND reviewed_by IS NULL
                AND reviewed_at IS NULL
            )
            OR
            (
                status IN ('APPROVED', 'REJECTED')
                AND reviewed_by IS NOT NULL
                AND reviewed_at IS NOT NULL
            )
        ),

    CONSTRAINT ticket_cancellation_requests_requested_by_fkey
        FOREIGN KEY (requested_by)
        REFERENCES public.users(id),

    CONSTRAINT ticket_cancellation_requests_reviewed_by_fkey
        FOREIGN KEY (reviewed_by)
        REFERENCES public.users(id),

    CONSTRAINT ticket_cancellation_requests_ticket_id_fkey
        FOREIGN KEY (ticket_id)
        REFERENCES public.tickets(id)
);


-- =============================================
-- ÍNDICES
-- =============================================

CREATE INDEX idx_cancellation_requested_by
    ON public.ticket_cancellation_requests (requested_by);

CREATE INDEX idx_cancellation_reviewed_by
    ON public.ticket_cancellation_requests (reviewed_by);

CREATE INDEX idx_cancellation_ticket_created
    ON public.ticket_cancellation_requests (ticket_id, created_at);

CREATE INDEX idx_messages_sender
    ON public.messages (sender_id);

CREATE INDEX idx_messages_ticket_created
    ON public.messages (ticket_id, created_at);

CREATE INDEX idx_ticket_history_changed_by
    ON public.ticket_history (changed_by);

CREATE INDEX idx_ticket_history_ticket_created
    ON public.ticket_history (ticket_id, created_at);

CREATE INDEX idx_tickets_assigned_to
    ON public.tickets (assigned_to);

CREATE INDEX idx_tickets_category
    ON public.tickets (category_id);

CREATE INDEX idx_tickets_created_by_created
    ON public.tickets (created_by, created_at);

CREATE INDEX idx_users_role
    ON public.users (role_id);


-- =============================================
-- ÍNDICE ÚNICO PARA CANCELAMENTOS PENDENTES
-- =============================================

CREATE UNIQUE INDEX one_pending_cancellation_per_ticket
    ON public.ticket_cancellation_requests (ticket_id)
    WHERE status = 'PENDING';


COMMIT;