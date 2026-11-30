# Campus Finder

Protótipo navegável do sistema de **achados e perdidos** para instituições de ensino superior.
O controle de acesso é feito por perfil (**Aluno**, **Secretaria** e **Administrador**), e o aluno nunca vê o catálogo de objetos encontrados.

> Protótipo 100% front-end, feito para rodar no **GitHub Pages**. O "banco de dados" fica no `localStorage` do navegador, com dados de demonstração. A camada `src/services/` imita uma API real, com checagem de perfil (401/403), validação, bcrypt e transações atômicas. Assim, a troca por um back-end Prisma + PostgreSQL mexe só nessa camada.

## Contas de demonstração

| Perfil | E-mail | Senha |
|---|---|---|
| Aluno (com chamados) | `ana.souza@aluno.horizonte.edu.br` | `aluno123` |
| Aluno (objeto aguardando retirada) | `pedro.alves@aluno.horizonte.edu.br` | `aluno123` |
| Aluno (sem chamados) | `beatriz.nogueira@aluno.horizonte.edu.br` | `aluno123` |
| Aluno **desativado** (login bloqueado) | `rafael.moreira@aluno.horizonte.edu.br` | `aluno123` |
| Secretaria | `carlos.lima@horizonte.edu.br` | `func123` |
| Administrador | `admin@horizonte.edu.br` | `admin123` |

**Dica:** abra duas abas, uma como aluno e outra como secretaria. Cada aba tem sua própria sessão, e as notificações chegam ao aluno em tempo real.
Para voltar ao estado inicial, use **menu do usuário → Restaurar dados de demonstração**.

## Rodando localmente

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # typecheck + build de produção em dist/
```

## Publicando no GitHub Pages

1. Crie um repositório no GitHub e envie este projeto para a branch `main`.
2. No repositório, abra **Settings → Pages → Build and deployment → Source** e escolha **GitHub Actions**.
3. Pronto. O workflow `.github/workflows/deploy.yml` compila e publica a cada push na `main`.
   O site fica em `https://<usuario>.github.io/<repositorio>/`.

O projeto usa `base: './'` e `HashRouter` (URLs como `/#/aluno`). Por isso funciona em qualquer subcaminho, sem configurar nada e sem dar 404 ao recarregar a página.

## Requisitos atendidos

| Requisito | Onde |
|---|---|
| RF01 Login, redirecionamento por perfil, proteção de rotas + 403 | `pages/Login.tsx`, `auth/AuthContext.tsx`, `services/rbac.ts` |
| RF02 Registro de objeto perdido com validação | `pages/aluno/NovoObjetoPerdido.tsx` |
| RF03 Abertura de chamado com protocolo `CF-AAAA-NNNN` | `services/chamados.service.ts → abrirChamado` |
| RF04 Meus chamados + estado vazio | `pages/aluno/MeusChamados.tsx`, `ChamadoAluno.tsx` |
| RF05/RF06 Catálogo interno com filtros combináveis | `pages/secretaria/Catalogo.tsx`, `ObjetoEncontradoForm.tsx` |
| RF07/RF08 Fila de chamados, respostas, máquina de estados | `pages/secretaria/FilaChamados.tsx`, `ChamadoDetalhe.tsx`, `lib/constants.ts` |
| RF09 Comparação lado a lado, Confirmar Correspondência, incompatibilidade | `ChamadoDetalhe.tsx`, `catalogo.service.ts → sugerirParaChamado` |
| RF10 Registrar Retirada (transação atômica) | `chamados.service.ts → registrarRetirada` |
| RF11 Sino com contador + central de notificações | `components/layout/NotificationBell.tsx`, `pages/Notificacoes.tsx` |
| RF12 Histórico e auditoria (+ exportação CSV) | `pages/secretaria/Historico.tsx` |
| Admin: usuários, perfis, ativar/desativar, redefinir senha | `pages/admin/Usuarios.tsx` |
| HU14 bcrypt, sanitização, transações | `services/auth.service.ts`, `lib/sanitize.ts`, `data/db.ts → transacao` |
| HU15 Mobile-first | navegação inferior no celular, barra lateral no desktop |

### Transições de status do chamado

| De | Para | Como |
|---|---|---|
| Aberto | Em atendimento | manual, ou automático na primeira resposta da secretaria |
| Aberto / Em atendimento | Aguardando retirada | somente pelo botão **Confirmar Correspondência** |
| Aberto / Em atendimento | Incompatível | **Nenhum item compatível** (com mensagem ao aluno) |
| Aberto / Em atendimento / Incompatível | Finalizado | manual, sem devolução (motivo obrigatório) |
| Aguardando retirada | Em atendimento | manual (desfaz a correspondência e libera o objeto) |
| Aguardando retirada | Finalizado | somente pelo **Registrar Retirada** |
| Incompatível | Em atendimento | manual (reabre o chamado quando chega um item novo) |

## Estrutura

```
src/
├── data/          banco simulado (localStorage), seed e transacao()
├── services/      regras de negócio + autorização (equivalente às rotas da API)
├── auth/          contexto de sessão e guardas de rota
├── lib/           constantes, validação compartilhada, sanitização, formatação
├── components/    UI (botões, formulários, badges, modal, toast) e layout
└── pages/         telas: aluno/, secretaria/, admin/
docs/schema.prisma esquema do banco para a versão com back-end real
```

## Próximo passo: back-end real

`docs/schema.prisma` traz o modelo completo (PostgreSQL). Para ter um sistema de produção, os serviços de `src/services/` viram rotas de API (Next.js Route Handlers ou Express) com as mesmas validações, e `transacao()` vira `prisma.$transaction()`.
