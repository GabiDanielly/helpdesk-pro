-- HelpDesk Pro - dados iniciais
-- Execute depois de criar a estrutura do banco (schema.sql).
-- Insere somente papéis e categorias; não inclui usuários ou chamados.

INSERT INTO public.roles (name, description)
VALUES
    ('ADMIN', 'Administrador do sistema'),
    ('SUPPORT', 'Equipe de suporte técnico'),
    ('REQUESTER', 'Solicitante de chamados')
ON CONFLICT (name) DO NOTHING;

INSERT INTO public.categories (name, description, is_active)
VALUES
    ('HARDWARE', 'Problemas com equipamentos', TRUE),
    ('SOFTWARE', 'Problemas com programas e sistemas', TRUE),
    ('NETWORK', 'Problemas de rede e conexão', TRUE),
    ('OTHER', 'Outras solicitações', TRUE)
ON CONFLICT (name) DO NOTHING;