--
-- PostgreSQL database dump
--

\restrict Cw63S2Lj6M35ak2PaeYUkg0fale1og3xMAEhm9cRD66aCNlxcNdsmxMAohvBde9

-- Dumped from database version 17.12
-- Dumped by pg_dump version 17.12

-- Started on 2026-12-21 23:22:19

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- TOC entry 218 (class 1259 OID 16399)
-- Name: categories; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.categories (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    name character varying(80) NOT NULL,
    description text,
    is_active boolean DEFAULT true NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


ALTER TABLE public.categories OWNER TO postgres;

--
-- TOC entry 221 (class 1259 OID 16460)
-- Name: messages; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.messages (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    ticket_id uuid NOT NULL,
    sender_id uuid NOT NULL,
    content text NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


ALTER TABLE public.messages OWNER TO postgres;

--
-- TOC entry 217 (class 1259 OID 16389)
-- Name: roles; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.roles (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    name character varying(50) NOT NULL,
    description text
);


ALTER TABLE public.roles OWNER TO postgres;

--
-- TOC entry 224 (class 1259 OID 16500)
-- Name: ticket_cancellation_requests; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.ticket_cancellation_requests (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    ticket_id uuid NOT NULL,
    requested_by uuid NOT NULL,
    reason text NOT NULL,
    status character varying(20) DEFAULT 'PENDING'::character varying NOT NULL,
    reviewed_by uuid,
    review_note text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    reviewed_at timestamp with time zone,
    CONSTRAINT cancellation_reason_check CHECK ((length(TRIM(BOTH FROM reason)) > 0)),
    CONSTRAINT cancellation_request_status_check CHECK (((status)::text = ANY ((ARRAY['PENDING'::character varying, 'APPROVED'::character varying, 'REJECTED'::character varying])::text[]))),
    CONSTRAINT cancellation_review_check CHECK (((((status)::text = 'PENDING'::text) AND (reviewed_by IS NULL) AND (reviewed_at IS NULL)) OR (((status)::text = ANY ((ARRAY['APPROVED'::character varying, 'REJECTED'::character varying])::text[])) AND (reviewed_by IS NOT NULL) AND (reviewed_at IS NOT NULL))))
);


ALTER TABLE public.ticket_cancellation_requests OWNER TO postgres;

--
-- TOC entry 222 (class 1259 OID 16479)
-- Name: ticket_history; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.ticket_history (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    ticket_id uuid NOT NULL,
    changed_by uuid NOT NULL,
    field_changed character varying(50) NOT NULL,
    old_value text,
    new_value text,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


ALTER TABLE public.ticket_history OWNER TO postgres;

--
-- TOC entry 223 (class 1259 OID 16498)
-- Name: ticket_number_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.ticket_number_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.ticket_number_seq OWNER TO postgres;

--
-- TOC entry 220 (class 1259 OID 16429)
-- Name: tickets; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.tickets (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    ticket_number character varying(30) NOT NULL,
    title character varying(200) NOT NULL,
    description text NOT NULL,
    status character varying(30) DEFAULT 'OPEN'::character varying NOT NULL,
    priority character varying(20) DEFAULT 'MEDIUM'::character varying NOT NULL,
    category_id uuid NOT NULL,
    created_by uuid NOT NULL,
    assigned_to uuid,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    resolved_at timestamp with time zone,
    requester_confirmed_at timestamp with time zone,
    CONSTRAINT tickets_priority_check CHECK (((priority)::text = ANY ((ARRAY['LOW'::character varying, 'MEDIUM'::character varying, 'HIGH'::character varying, 'URGENT'::character varying])::text[]))),
    CONSTRAINT tickets_status_check CHECK (((status)::text = ANY ((ARRAY['OPEN'::character varying, 'IN_PROGRESS'::character varying, 'WAITING_USER'::character varying, 'RESOLVED'::character varying, 'CANCELLED'::character varying])::text[])))
);


ALTER TABLE public.tickets OWNER TO postgres;

--
-- TOC entry 219 (class 1259 OID 16411)
-- Name: users; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.users (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    name character varying(120) NOT NULL,
    email character varying(255) NOT NULL,
    password_hash character varying(255) NOT NULL,
    role_id uuid NOT NULL,
    is_active boolean DEFAULT true NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


ALTER TABLE public.users OWNER TO postgres;

--
-- TOC entry 4881 (class 0 OID 16399)
-- Dependencies: 218
-- Data for Name: categories; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.categories (id, name, description, is_active, created_at) FROM stdin;
8e204f54-dc6f-447d-a162-f471b1573fe3	HARDWARE	Problemas com equipamentos	t	2026-11-25 21:31:08.631108-03
c707b50f-825d-438b-b180-c3e2f60d8232	SOFTWARE	Problemas com programas e sistemas	t	2026-11-25 21:31:08.631108-03
48b843be-5482-4fa9-b275-eb86db1aa554	NETWORK	Problemas de rede e conexão	t	2026-11-25 21:31:08.631108-03
8eebfa38-9b35-4df3-afef-5a3afc48ef6c	OTHER	Outras solicitações	t	2026-11-25 21:31:08.631108-03
\.


--
-- TOC entry 4884 (class 0 OID 16460)
-- Dependencies: 221
-- Data for Name: messages; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.messages (id, ticket_id, sender_id, content, created_at) FROM stdin;
b8e3d720-2a6d-4eb1-a455-24ed0127c109	735c4e88-cefc-45f3-a4dd-f92f4fe6de85	857a8330-f831-4cfe-9870-c4898e1f034d	olá, quanto tempo para resolver o problema?	2026-12-14 22:21:14.571423-03
274285ac-a8d0-4661-abf8-f5dfd75fbfb5	735c4e88-cefc-45f3-a4dd-f92f4fe6de85	0241e9f0-ddf7-40d3-81de-5035eb9474c5	Olá carla, em 5min o sistema deve voltar, obrigado.	2026-12-14 22:22:48.406717-03
3a15b518-f9fb-4a3d-b9bd-1086f261ea46	1f12413d-0a7a-4042-a51a-6c5dbdd77497	857a8330-f831-4cfe-9870-c4898e1f034d	ola	2026-12-14 22:49:04.610432-03
2c1f6249-dbae-4f37-a319-dee694d46b41	8b29f1d3-8b9e-4255-b341-37fec6dabd9f	857a8330-f831-4cfe-9870-c4898e1f034d	Solicitação de cancelamento: O problema já foi resolvido e não preciso mais de atendimento.	2026-12-15 21:32:41.257629-03
967b08d5-2d4f-4a87-86f5-7f468e227ed8	8b29f1d3-8b9e-4255-b341-37fec6dabd9f	857a8330-f831-4cfe-9870-c4898e1f034d	Solicitação de cancelamento. Resolveram.	2026-12-15 21:38:14.73656-03
4d4218e1-5ae7-49bd-a412-c7762a2a0bbd	8b29f1d3-8b9e-4255-b341-37fec6dabd9f	857a8330-f831-4cfe-9870-c4898e1f034d	Solicitação de cancelamento: Solicito o cancelamento porque não preciso mais do atendimento.	2026-12-15 21:41:40.538119-03
427a9658-55de-428d-b47c-4f564ef6d2dd	3aa4d2d8-cfb1-4a4c-9416-4f402bc4691c	857a8330-f831-4cfe-9870-c4898e1f034d	Solicitação de cancelamento: Aparentemente, a rede wifi estabilizou, obrigado.	2026-12-15 22:09:11.189171-03
36e552a5-7de3-4b60-af27-25855777c878	e0260db2-359d-4d3c-b923-83413bac3942	857a8330-f831-4cfe-9870-c4898e1f034d	Solicitação de cancelamento: parece que foi estabilizado.	2026-12-19 16:57:55.384362-03
28ea7d57-5ac0-4d7b-af8a-0e78e56b3a8f	91a721d0-8360-4c23-9b78-ea5c1a7a4037	857a8330-f831-4cfe-9870-c4898e1f034d	Solicitação de cancelamento: voltou.	2026-12-19 18:48:58.566296-03
59e590b7-0962-486a-87f2-d27fa8a54a5e	91a721d0-8360-4c23-9b78-ea5c1a7a4037	857a8330-f831-4cfe-9870-c4898e1f034d	teste de comunicaçao com a equipe	2026-12-20 12:45:56.548431-03
3b4c6f0c-6934-47af-bd4f-ffc919301d66	91a721d0-8360-4c23-9b78-ea5c1a7a4037	0241e9f0-ddf7-40d3-81de-5035eb9474c5	mensagem recebida.	2026-12-20 12:46:50.691029-03
\.


--
-- TOC entry 4880 (class 0 OID 16389)
-- Dependencies: 217
-- Data for Name: roles; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.roles (id, name, description) FROM stdin;
d28dbe80-4dbb-44f0-b258-01dc8a6cd85d	ADMIN	Administrador do sistema
654688d3-eb7e-42b7-84aa-140fed83e724	SUPPORT	Equipe de suporte técnico
1ecb5162-b09a-4b20-a2da-1e9730c87fc9	REQUESTER	Solicitante de chamados
\.


--
-- TOC entry 4887 (class 0 OID 16500)
-- Dependencies: 224
-- Data for Name: ticket_cancellation_requests; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.ticket_cancellation_requests (id, ticket_id, requested_by, reason, status, reviewed_by, review_note, created_at, reviewed_at) FROM stdin;
1cf17c90-a94c-4810-94c1-e06e1bf2ab0a	8b29f1d3-8b9e-4255-b341-37fec6dabd9f	857a8330-f831-4cfe-9870-c4898e1f034d	O problema já foi resolvido e não preciso mais de atendimento.	REJECTED	fbda13d4-ac8e-483f-9833-7aca66466414	Após análise, verificamos que o problema ainda persiste e o chamado precisa continuar em atendimento.	2026-12-15 21:32:41.257629-03	2026-12-15 21:35:17.919688-03
e2b5175f-d259-4627-9a4f-cfbfa8b1909e	8b29f1d3-8b9e-4255-b341-37fec6dabd9f	857a8330-f831-4cfe-9870-c4898e1f034d	Solicito o cancelamento porque não preciso mais do atendimento.	APPROVED	fbda13d4-ac8e-483f-9833-7aca66466414	Cancelamento aprovado após análise da solicitação.	2026-12-15 21:41:40.538119-03	2026-12-15 21:46:16.306023-03
869f432a-5ab8-4c44-8bd0-6af796b79383	3aa4d2d8-cfb1-4a4c-9416-4f402bc4691c	857a8330-f831-4cfe-9870-c4898e1f034d	Aparentemente, a rede wifi estabilizou, obrigado.	APPROVED	fbda13d4-ac8e-483f-9833-7aca66466414	OK obriagado.	2026-12-15 22:09:11.189171-03	2026-12-15 22:09:45.382733-03
c9e4d964-d2b7-4f5b-a847-d6bae88e4b28	e0260db2-359d-4d3c-b923-83413bac3942	857a8330-f831-4cfe-9870-c4898e1f034d	parece que foi estabilizado.	APPROVED	fbda13d4-ac8e-483f-9833-7aca66466414	\N	2026-12-19 16:57:55.384362-03	2026-12-19 18:46:06.583313-03
0cbc91ee-13d8-475d-b5d1-0969cefffe2c	91a721d0-8360-4c23-9b78-ea5c1a7a4037	857a8330-f831-4cfe-9870-c4898e1f034d	voltou.	REJECTED	fbda13d4-ac8e-483f-9833-7aca66466414	Estaremos verificando mesmo assim, de fato houve muitas reclamaçoes.	2026-12-19 18:48:58.566296-03	2026-12-19 18:50:19.880021-03
\.


--
-- TOC entry 4885 (class 0 OID 16479)
-- Dependencies: 222
-- Data for Name: ticket_history; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.ticket_history (id, ticket_id, changed_by, field_changed, old_value, new_value, created_at) FROM stdin;
e8345549-d8c4-4dcd-8da4-db3398fbe979	2ab4486a-b673-4e89-aa32-894f8ac2b43c	0241e9f0-ddf7-40d3-81de-5035eb9474c5	PRIORITY	HIGH	URGENT	2026-12-01 19:27:29.305004-03
cbe868ac-8b6a-4094-b15b-f717fb0f5ec6	735c4e88-cefc-45f3-a4dd-f92f4fe6de85	0241e9f0-ddf7-40d3-81de-5035eb9474c5	STATUS	OPEN	IN_PROGRESS	2026-12-14 22:08:00.719279-03
af7c905f-9516-4eff-81e2-b39b6c9cb3fa	735c4e88-cefc-45f3-a4dd-f92f4fe6de85	fbda13d4-ac8e-483f-9833-7aca66466414	STATUS	IN_PROGRESS	RESOLVED	2026-12-14 22:26:35.803473-03
ec1e54e7-4f24-44c6-9514-281e3eb50673	8b29f1d3-8b9e-4255-b341-37fec6dabd9f	857a8330-f831-4cfe-9870-c4898e1f034d	CANCELLATION	\N	PENDING	2026-12-15 21:32:41.257629-03
7d7debe0-7283-41aa-8f7c-312ae0433ea5	8b29f1d3-8b9e-4255-b341-37fec6dabd9f	fbda13d4-ac8e-483f-9833-7aca66466414	CANCELLATION	PENDING	REJECTED	2026-12-15 21:35:17.919688-03
395271b3-34c8-4725-ad7e-6b992e4666e7	8b29f1d3-8b9e-4255-b341-37fec6dabd9f	857a8330-f831-4cfe-9870-c4898e1f034d	CANCELLATION	\N	PENDING	2026-12-15 21:41:40.538119-03
88838aea-896d-45aa-8abe-ca1e0f14ae5c	8b29f1d3-8b9e-4255-b341-37fec6dabd9f	fbda13d4-ac8e-483f-9833-7aca66466414	STATUS	OPEN	CANCELLED	2026-12-15 21:46:16.306023-03
75694dad-7b04-4892-8c74-346b91700668	8b29f1d3-8b9e-4255-b341-37fec6dabd9f	fbda13d4-ac8e-483f-9833-7aca66466414	CANCELLATION	PENDING	APPROVED	2026-12-15 21:46:16.306023-03
79a2e174-1f88-41ff-a726-86a84bb12f36	3aa4d2d8-cfb1-4a4c-9416-4f402bc4691c	857a8330-f831-4cfe-9870-c4898e1f034d	CANCELLATION	\N	PENDING	2026-12-15 22:09:11.189171-03
acba2f6b-07b4-46d0-8ed5-5ba81baa6543	3aa4d2d8-cfb1-4a4c-9416-4f402bc4691c	fbda13d4-ac8e-483f-9833-7aca66466414	STATUS	OPEN	CANCELLED	2026-12-15 22:09:45.382733-03
3b99d7f7-9b2f-474d-86d9-14bf5daf0e3b	3aa4d2d8-cfb1-4a4c-9416-4f402bc4691c	fbda13d4-ac8e-483f-9833-7aca66466414	CANCELLATION	PENDING	APPROVED	2026-12-15 22:09:45.382733-03
ec413e7c-05f1-4cdb-92a5-6ba53273a7db	e0260db2-359d-4d3c-b923-83413bac3942	857a8330-f831-4cfe-9870-c4898e1f034d	CANCELLATION	\N	PENDING	2026-12-19 16:57:55.384362-03
e7a9e63e-0ecf-466c-90be-130e044b9c37	e0260db2-359d-4d3c-b923-83413bac3942	fbda13d4-ac8e-483f-9833-7aca66466414	STATUS	OPEN	CANCELLED	2026-12-19 18:46:06.583313-03
d8826e95-8a8e-4720-9c74-c9094ff98dbf	e0260db2-359d-4d3c-b923-83413bac3942	fbda13d4-ac8e-483f-9833-7aca66466414	CANCELLATION	PENDING	APPROVED	2026-12-19 18:46:06.583313-03
4bd8b617-b4f6-492c-9c4a-a8fe3af26ae4	91a721d0-8360-4c23-9b78-ea5c1a7a4037	857a8330-f831-4cfe-9870-c4898e1f034d	CANCELLATION	\N	PENDING	2026-12-19 18:48:58.566296-03
e9eebab8-5990-4544-b3a3-1b6fb1a0b7b7	91a721d0-8360-4c23-9b78-ea5c1a7a4037	fbda13d4-ac8e-483f-9833-7aca66466414	CANCELLATION	PENDING	REJECTED	2026-12-19 18:50:19.880021-03
86fe13b2-f81b-4cd6-a37d-f67d1bf29a99	91a721d0-8360-4c23-9b78-ea5c1a7a4037	fbda13d4-ac8e-483f-9833-7aca66466414	STATUS	OPEN	IN_PROGRESS	2026-12-20 12:45:03.65267-03
4dd2fad6-3325-47a4-9cfc-12076e76afff	91a721d0-8360-4c23-9b78-ea5c1a7a4037	0241e9f0-ddf7-40d3-81de-5035eb9474c5	STATUS	IN_PROGRESS	RESOLVED	2026-12-20 12:47:20.948969-03
\.


--
-- TOC entry 4883 (class 0 OID 16429)
-- Dependencies: 220
-- Data for Name: tickets; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.tickets (id, ticket_number, title, description, status, priority, category_id, created_by, assigned_to, created_at, updated_at, resolved_at, requester_confirmed_at) FROM stdin;
c4ed3cab-ecb4-4ef5-bfae-986842a9aa1f	HD-1796084234710	Computador não liga	O computador não liga ao pressionar o botão de energia.	OPEN	HIGH	8e204f54-dc6f-447d-a162-f471b1573fe3	0241e9f0-ddf7-40d3-81de-5035eb9474c5	\N	2026-11-30 21:17:14.722744-03	2026-11-30 21:17:14.722744-03	\N	\N
0892b7c1-307f-4981-b8bb-2e3527f30bc2	HD-0002	Teste de numeração	Verificando a geração automática do número do chamado.	OPEN	MEDIUM	c707b50f-825d-438b-b180-c3e2f60d8232	0241e9f0-ddf7-40d3-81de-5035eb9474c5	\N	2026-11-30 21:28:24.414545-03	2026-11-30 21:28:24.414545-03	\N	\N
c65ecc44-efff-41c5-b804-d542e811586f	HD-0003	Teclado nao funciona	a tecla enter nao funciona.	OPEN	HIGH	8e204f54-dc6f-447d-a162-f471b1573fe3	0241e9f0-ddf7-40d3-81de-5035eb9474c5	\N	2026-11-30 21:34:35.842758-03	2026-11-30 21:34:35.842758-03	\N	\N
2ab4486a-b673-4e89-aa32-894f8ac2b43c	HD-0004	Tela do monitor piscando	A tela esta piscando toda hora atrapalhando o trabalho.	OPEN	URGENT	8e204f54-dc6f-447d-a162-f471b1573fe3	0241e9f0-ddf7-40d3-81de-5035eb9474c5	\N	2026-12-01 19:24:16.160761-03	2026-12-01 19:27:29.305004-03	\N	\N
893014bf-5802-488d-a88f-9258c4f0b2c2	HD-0005	mouse quebrado	preciso de um novo mouse aqui no setor, o meu caiu e quebrou..	OPEN	HIGH	8e204f54-dc6f-447d-a162-f471b1573fe3	0241e9f0-ddf7-40d3-81de-5035eb9474c5	\N	2026-12-13 19:39:26.280848-03	2026-12-13 19:39:26.280848-03	\N	\N
735c4e88-cefc-45f3-a4dd-f92f4fe6de85	HD-0006	sistema	meu sistema está travado há 10min, preciso usar para dar continuidade ao trabalho.	RESOLVED	URGENT	48b843be-5482-4fa9-b275-eb86db1aa554	857a8330-f831-4cfe-9870-c4898e1f034d	\N	2026-12-14 22:05:56.264486-03	2026-12-14 22:26:35.803473-03	\N	\N
1f12413d-0a7a-4042-a51a-6c5dbdd77497	HD-0007	Monitor piscando	Preciso de um novo monitor, o meu esta piscanado constantemente, afetando a minha visão e o conforto no trabalho.	OPEN	HIGH	8e204f54-dc6f-447d-a162-f471b1573fe3	857a8330-f831-4cfe-9870-c4898e1f034d	\N	2026-12-14 22:42:18.189404-03	2026-12-14 22:42:18.189404-03	\N	\N
8b29f1d3-8b9e-4255-b341-37fec6dabd9f	HD-0009	teclado com falha	se possivel gostaria de um novo.	CANCELLED	HIGH	8e204f54-dc6f-447d-a162-f471b1573fe3	857a8330-f831-4cfe-9870-c4898e1f034d	\N	2026-12-15 21:16:36.019864-03	2026-12-15 21:46:16.306023-03	\N	\N
3aa4d2d8-cfb1-4a4c-9416-4f402bc4691c	HD-0008	Lentidao na rede wifi	Os sistemas web nao estao carregando, o wifi esta lento aqui no setor.	CANCELLED	HIGH	48b843be-5482-4fa9-b275-eb86db1aa554	857a8330-f831-4cfe-9870-c4898e1f034d	\N	2026-12-14 22:59:23.660405-03	2026-12-15 22:09:45.382733-03	\N	\N
e0260db2-359d-4d3c-b923-83413bac3942	HD-0010	Falha no sistema	sistema...	CANCELLED	HIGH	c707b50f-825d-438b-b180-c3e2f60d8232	857a8330-f831-4cfe-9870-c4898e1f034d	\N	2026-12-19 16:57:41.754781-03	2026-12-19 18:46:06.583313-03	\N	\N
91a721d0-8360-4c23-9b78-ea5c1a7a4037	HD-0011	rede wifi lenta	rede lenta	RESOLVED	HIGH	48b843be-5482-4fa9-b275-eb86db1aa554	857a8330-f831-4cfe-9870-c4898e1f034d	\N	2026-12-19 18:48:39.89435-03	2026-12-20 12:47:20.948969-03	\N	\N
f93ad370-ce84-4d73-8315-ccbcc56028d0	HD-0012	Teste de segurança	Verificando identificação do solicitante.	OPEN	MEDIUM	8e204f54-dc6f-447d-a162-f471b1573fe3	3216d861-65de-497b-a894-ab9e6d021476	\N	2026-12-20 13:07:47.852892-03	2026-12-20 13:07:47.852892-03	\N	\N
\.


--
-- TOC entry 4882 (class 0 OID 16411)
-- Dependencies: 219
-- Data for Name: users; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.users (id, name, email, password_hash, role_id, is_active, created_at, updated_at) FROM stdin;
fbda13d4-ac8e-483f-9833-7aca66466414	Gabriela Danielly	gabrielad@empresa.com	$2b$12$3e/NT3qdILSFQWN8o4Y6meGj8P84FplgpqWo3/rwq9qyC3QKWMvCO	d28dbe80-4dbb-44f0-b258-01dc8a6cd85d	t	2026-12-14 21:29:04.48712-03	2026-12-14 21:29:04.48712-03
133ae947-0979-43c5-b78f-fa80f0b73966	Gabriela Danielly	gabriela@empresa.com	$2b$12$AisqOu3qBXNne9tBfJF/yeSLUv4gtiJ42D4lzues6j8KR5G6te8Va	d28dbe80-4dbb-44f0-b258-01dc8a6cd85d	f	2026-12-13 19:49:10.283117-03	2026-12-14 21:30:10.533046-03
0241e9f0-ddf7-40d3-81de-5035eb9474c5	Pedro Raul	pedroraul@empresa.com	$2b$10$xVEiIO1.rIrF3zLnICaODubwi/RRDZD2plWH.X4KSXfcipGWJ2k8S	654688d3-eb7e-42b7-84aa-140fed83e724	t	2026-11-30 21:13:39.33683-03	2026-12-14 21:51:27.24985-03
857a8330-f831-4cfe-9870-c4898e1f034d	Carla Cristina	carla@empresa.com	$2b$10$xVEiIO1.rIrF3zLnICaODubwi/RRDZD2plWH.X4KSXfcipGWJ2k8S	1ecb5162-b09a-4b20-a2da-1e9730c87fc9	t	2026-12-13 19:50:04.236424-03	2026-12-19 16:33:21.337162-03
50b5ed93-0418-4608-8a63-c38edb147c63	Giovani Gabriel Santos	giovanis@empresa.com	$2b$12$6kxlqWdF1HHJSu.YqYRUTOWEadDsptZHr7LLUuOa4nKXSmwoSCRqu	1ecb5162-b09a-4b20-a2da-1e9730c87fc9	t	2026-12-19 22:02:09.892127-03	2026-12-20 00:00:22.958555-03
0b8a7370-e66c-41ea-a82f-14ed86d18e7d	Manuella Nascimento	manu@empresa.com	$2b$12$Y2pul40mcfsWx24/mx612uzCNaM9S5MP9XDwsebqhn5URdRqjKdte	d28dbe80-4dbb-44f0-b258-01dc8a6cd85d	t	2026-12-19 20:10:32.776659-03	2026-12-20 13:00:38.365873-03
16fdf596-46f1-49fb-9159-17e564989a9a	moises pereira	moises@empresa.com	$2b$12$N.fvJYYm3eR7PLJWjJ7fg.gb3R7aCmUu.GeXsbB8JOGvOrlZkIRIW	1ecb5162-b09a-4b20-a2da-1e9730c87fc9	t	2026-12-14 21:40:32.573812-03	2026-12-20 13:01:29.778844-03
3216d861-65de-497b-a894-ab9e6d021476	Luiza	luiza@empresa.com	$2b$12$SaxKy0iosaHjLk/S1PjPmeA.YRWyov10Y0T0BcNN3.PHLv4I0ViJa	1ecb5162-b09a-4b20-a2da-1e9730c87fc9	t	2026-12-20 13:02:08.023852-03	2026-12-20 13:02:08.023852-03
\.


--
-- TOC entry 4893 (class 0 OID 0)
-- Dependencies: 223
-- Name: ticket_number_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.ticket_number_seq', 12, true);


--
-- TOC entry 4695 (class 2606 OID 16410)
-- Name: categories categories_name_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.categories
    ADD CONSTRAINT categories_name_key UNIQUE (name);


--
-- TOC entry 4697 (class 2606 OID 16408)
-- Name: categories categories_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.categories
    ADD CONSTRAINT categories_pkey PRIMARY KEY (id);


--
-- TOC entry 4713 (class 2606 OID 16468)
-- Name: messages messages_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.messages
    ADD CONSTRAINT messages_pkey PRIMARY KEY (id);


--
-- TOC entry 4691 (class 2606 OID 16398)
-- Name: roles roles_name_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.roles
    ADD CONSTRAINT roles_name_key UNIQUE (name);


--
-- TOC entry 4693 (class 2606 OID 16396)
-- Name: roles roles_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.roles
    ADD CONSTRAINT roles_pkey PRIMARY KEY (id);


--
-- TOC entry 4723 (class 2606 OID 16512)
-- Name: ticket_cancellation_requests ticket_cancellation_requests_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.ticket_cancellation_requests
    ADD CONSTRAINT ticket_cancellation_requests_pkey PRIMARY KEY (id);


--
-- TOC entry 4717 (class 2606 OID 16487)
-- Name: ticket_history ticket_history_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.ticket_history
    ADD CONSTRAINT ticket_history_pkey PRIMARY KEY (id);


--
-- TOC entry 4707 (class 2606 OID 16442)
-- Name: tickets tickets_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.tickets
    ADD CONSTRAINT tickets_pkey PRIMARY KEY (id);


--
-- TOC entry 4709 (class 2606 OID 16444)
-- Name: tickets tickets_ticket_number_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.tickets
    ADD CONSTRAINT tickets_ticket_number_key UNIQUE (ticket_number);


--
-- TOC entry 4700 (class 2606 OID 16423)
-- Name: users users_email_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_email_key UNIQUE (email);


--
-- TOC entry 4702 (class 2606 OID 16421)
-- Name: users users_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_pkey PRIMARY KEY (id);


--
-- TOC entry 4718 (class 1259 OID 16534)
-- Name: idx_cancellation_requested_by; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_cancellation_requested_by ON public.ticket_cancellation_requests USING btree (requested_by);


--
-- TOC entry 4719 (class 1259 OID 16535)
-- Name: idx_cancellation_reviewed_by; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_cancellation_reviewed_by ON public.ticket_cancellation_requests USING btree (reviewed_by);


--
-- TOC entry 4720 (class 1259 OID 16533)
-- Name: idx_cancellation_ticket_created; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_cancellation_ticket_created ON public.ticket_cancellation_requests USING btree (ticket_id, created_at);


--
-- TOC entry 4710 (class 1259 OID 16530)
-- Name: idx_messages_sender; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_messages_sender ON public.messages USING btree (sender_id);


--
-- TOC entry 4711 (class 1259 OID 16529)
-- Name: idx_messages_ticket_created; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_messages_ticket_created ON public.messages USING btree (ticket_id, created_at);


--
-- TOC entry 4714 (class 1259 OID 16532)
-- Name: idx_ticket_history_changed_by; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_ticket_history_changed_by ON public.ticket_history USING btree (changed_by);


--
-- TOC entry 4715 (class 1259 OID 16531)
-- Name: idx_ticket_history_ticket_created; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_ticket_history_ticket_created ON public.ticket_history USING btree (ticket_id, created_at);


--
-- TOC entry 4703 (class 1259 OID 16537)
-- Name: idx_tickets_assigned_to; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_tickets_assigned_to ON public.tickets USING btree (assigned_to);


--
-- TOC entry 4704 (class 1259 OID 16538)
-- Name: idx_tickets_category; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_tickets_category ON public.tickets USING btree (category_id);


--
-- TOC entry 4705 (class 1259 OID 16536)
-- Name: idx_tickets_created_by_created; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_tickets_created_by_created ON public.tickets USING btree (created_by, created_at);


--
-- TOC entry 4698 (class 1259 OID 16539)
-- Name: idx_users_role; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_users_role ON public.users USING btree (role_id);


--
-- TOC entry 4721 (class 1259 OID 16528)
-- Name: one_pending_cancellation_per_ticket; Type: INDEX; Schema: public; Owner: postgres
--

CREATE UNIQUE INDEX one_pending_cancellation_per_ticket ON public.ticket_cancellation_requests USING btree (ticket_id) WHERE ((status)::text = 'PENDING'::text);


--
-- TOC entry 4728 (class 2606 OID 16474)
-- Name: messages messages_sender_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.messages
    ADD CONSTRAINT messages_sender_id_fkey FOREIGN KEY (sender_id) REFERENCES public.users(id);


--
-- TOC entry 4729 (class 2606 OID 16469)
-- Name: messages messages_ticket_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.messages
    ADD CONSTRAINT messages_ticket_id_fkey FOREIGN KEY (ticket_id) REFERENCES public.tickets(id);


--
-- TOC entry 4732 (class 2606 OID 16518)
-- Name: ticket_cancellation_requests ticket_cancellation_requests_requested_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.ticket_cancellation_requests
    ADD CONSTRAINT ticket_cancellation_requests_requested_by_fkey FOREIGN KEY (requested_by) REFERENCES public.users(id);


--
-- TOC entry 4733 (class 2606 OID 16523)
-- Name: ticket_cancellation_requests ticket_cancellation_requests_reviewed_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.ticket_cancellation_requests
    ADD CONSTRAINT ticket_cancellation_requests_reviewed_by_fkey FOREIGN KEY (reviewed_by) REFERENCES public.users(id);


--
-- TOC entry 4734 (class 2606 OID 16513)
-- Name: ticket_cancellation_requests ticket_cancellation_requests_ticket_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.ticket_cancellation_requests
    ADD CONSTRAINT ticket_cancellation_requests_ticket_id_fkey FOREIGN KEY (ticket_id) REFERENCES public.tickets(id);


--
-- TOC entry 4730 (class 2606 OID 16493)
-- Name: ticket_history ticket_history_changed_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.ticket_history
    ADD CONSTRAINT ticket_history_changed_by_fkey FOREIGN KEY (changed_by) REFERENCES public.users(id);


--
-- TOC entry 4731 (class 2606 OID 16488)
-- Name: ticket_history ticket_history_ticket_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.ticket_history
    ADD CONSTRAINT ticket_history_ticket_id_fkey FOREIGN KEY (ticket_id) REFERENCES public.tickets(id);


--
-- TOC entry 4725 (class 2606 OID 16455)
-- Name: tickets tickets_assigned_to_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.tickets
    ADD CONSTRAINT tickets_assigned_to_fkey FOREIGN KEY (assigned_to) REFERENCES public.users(id);


--
-- TOC entry 4726 (class 2606 OID 16445)
-- Name: tickets tickets_category_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.tickets
    ADD CONSTRAINT tickets_category_id_fkey FOREIGN KEY (category_id) REFERENCES public.categories(id);


--
-- TOC entry 4727 (class 2606 OID 16450)
-- Name: tickets tickets_created_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.tickets
    ADD CONSTRAINT tickets_created_by_fkey FOREIGN KEY (created_by) REFERENCES public.users(id);


--
-- TOC entry 4724 (class 2606 OID 16424)
-- Name: users users_role_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_role_id_fkey FOREIGN KEY (role_id) REFERENCES public.roles(id);


-- Completed on 2026-12-21 23:22:20

--
-- PostgreSQL database dump complete
--

\unrestrict Cw63S2Lj6M35ak2PaeYUkg0fale1og3xMAEhm9cRD66aCNlxcNdsmxMAohvBde9

