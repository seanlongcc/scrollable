# Agent Skill Reference

Use the fewest skills that cover the task. Read the installed skill when available.
Otherwise, follow its link to the upstream `SKILL.md` on the project's main branch.
Keep skill files out of this repository. Links don't install plugins or update installed copies.

## Core Project/Process Skills

| Skill                                                                                                                                        | Use                                                                         |
| -------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------- |
| [`superpowers:using-superpowers`](https://github.com/obra/superpowers/blob/main/skills/using-superpowers/SKILL.md)                           | Start-of-conversation skill discovery and workflow discipline.              |
| [`superpowers:brainstorming`](https://github.com/obra/superpowers/blob/main/skills/brainstorming/SKILL.md)                                   | Product/design exploration before creative feature work.                    |
| [`superpowers:writing-plans`](https://github.com/obra/superpowers/blob/main/skills/writing-plans/SKILL.md)                                   | Create implementation plans after a design/spec is approved.                |
| [`superpowers:executing-plans`](https://github.com/obra/superpowers/blob/main/skills/executing-plans/SKILL.md)                               | Execute an existing implementation plan with checkpoints.                   |
| [`superpowers:test-driven-development`](https://github.com/obra/superpowers/blob/main/skills/test-driven-development/SKILL.md)               | Follow [the testing policy](testing.md) for behavior changes and bug fixes. |
| [`superpowers:systematic-debugging`](https://github.com/obra/superpowers/blob/main/skills/systematic-debugging/SKILL.md)                     | Bug investigation, test failures, or unexpected behavior.                   |
| [`superpowers:verification-before-completion`](https://github.com/obra/superpowers/blob/main/skills/verification-before-completion/SKILL.md) | Final verification before claiming work is done.                            |
| [`superpowers:requesting-code-review`](https://github.com/obra/superpowers/blob/main/skills/requesting-code-review/SKILL.md)                 | Request a review after substantial implementation.                          |
| [`superpowers:receiving-code-review`](https://github.com/obra/superpowers/blob/main/skills/receiving-code-review/SKILL.md)                   | Process review feedback before making changes.                              |
| [`superpowers:finishing-a-development-branch`](https://github.com/obra/superpowers/blob/main/skills/finishing-a-development-branch/SKILL.md) | Decide how to finish, integrate, or hand off a completed branch.            |
| [`superpowers:using-git-worktrees`](https://github.com/obra/superpowers/blob/main/skills/using-git-worktrees/SKILL.md)                       | Isolate larger feature work in a worktree when appropriate.                 |
| [`superpowers:dispatching-parallel-agents`](https://github.com/obra/superpowers/blob/main/skills/dispatching-parallel-agents/SKILL.md)       | Coordinate independent parallel agent tasks.                                |
| [`superpowers:subagent-driven-development`](https://github.com/obra/superpowers/blob/main/skills/subagent-driven-development/SKILL.md)       | Use subagents to implement independent parts of an approved plan.           |
| [`superpowers:writing-skills`](https://github.com/obra/superpowers/blob/main/skills/writing-skills/SKILL.md)                                 | Create or update skills.                                                    |
| [`ponytail`](https://github.com/DietrichGebert/ponytail/blob/main/skills/ponytail/SKILL.md)                                                  | Use the simplest solution that meets the request on every task.             |

## Frontend, React, And Design Skills

| Skill                                                                                                                            | Use                                                                                 |
| -------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| [`impeccable`](https://github.com/pbakaus/impeccable/blob/main/.agents/skills/impeccable/SKILL.md)                               | Design, critique, polish, audit, and improve frontend interfaces.                   |
| [`web-design-guidelines`](https://github.com/vercel-labs/agent-skills/blob/main/skills/web-design-guidelines/SKILL.md)           | Audit UI accessibility, layout, responsiveness, and design quality.                 |
| [`webapp-testing`](https://github.com/anthropics/skills/blob/main/skills/webapp-testing/SKILL.md)                                | Interact with and test local web apps using Playwright-style workflows.             |
| [`browser-use:browser`](https://developers.openai.com/codex/app/browser/)                                                        | Use the host's built-in browser when available. This link opens its official guide. |
| [`vercel:agent-browser`](https://github.com/openai/plugins/blob/main/plugins/vercel/skills/agent-browser/SKILL.md)               | Browser automation for local targets and web app verification.                      |
| [`vercel:agent-browser-verify`](https://github.com/openai/plugins/blob/main/plugins/vercel/skills/agent-browser-verify/SKILL.md) | Visual gut-check after starting a dev server.                                       |
| [`vercel:verification`](https://github.com/vercel/vercel-plugin/blob/main/skills/verification/SKILL.md)                          | End-to-end app flow verification across browser, API, data, and rendering.          |
| [`vercel-react-best-practices`](https://github.com/vercel-labs/agent-skills/blob/main/skills/react-best-practices/SKILL.md)      | React and Next.js performance guidance from Vercel Engineering.                     |
| [`vercel:react-best-practices`](https://github.com/vercel/vercel-plugin/blob/main/skills/react-best-practices/SKILL.md)          | TSX review checklist after editing multiple React components.                       |
| [`vercel-composition-patterns`](https://github.com/vercel-labs/agent-skills/blob/main/skills/composition-patterns/SKILL.md)      | React composition patterns for flexible components.                                 |
| [`vercel-react-view-transitions`](https://github.com/vercel-labs/agent-skills/blob/main/skills/react-view-transitions/SKILL.md)  | Smooth native-feeling React view transitions.                                       |
| [`vercel-react-native-skills`](https://github.com/vercel-labs/agent-skills/blob/main/skills/react-native-skills/SKILL.md)        | React Native/Expo guidance, only if the project direction changes to native mobile. |
| [`vercel:shadcn`](https://github.com/openai/plugins/blob/main/plugins/vercel/skills/shadcn/SKILL.md)                             | shadcn/ui CLI, composition, theming, and Tailwind integration.                      |
| [`vercel:geist`](https://github.com/openai/plugins/blob/main/plugins/vercel/skills/geist/SKILL.md)                               | Geist typography setup for precise Next.js interfaces.                              |

## Next.js, Vercel, And Platform Skills

| Skill                                                                                                                        | Use                                                                             |
| ---------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------- |
| [`vercel:nextjs`](https://github.com/openai/plugins/blob/main/plugins/vercel/skills/nextjs/SKILL.md)                         | Next.js App Router architecture, routing, server components, and data fetching. |
| [`vercel:deployments-cicd`](https://github.com/vercel/vercel-plugin/blob/main/skills/deployments-cicd/SKILL.md)              | Vercel deployment, promotion, rollback, logs, and CI/CD.                        |
| [`deploy-to-vercel`](https://github.com/vercel-labs/agent-skills/blob/main/skills/deploy-to-vercel/SKILL.md)                 | Deploy an app to Vercel when the user asks.                                     |
| [`vercel-cli-with-tokens`](https://github.com/vercel-labs/agent-skills/blob/main/skills/vercel-cli-with-tokens/SKILL.md)     | Use Vercel CLI with token-based authentication.                                 |
| [`vercel:vercel-cli`](https://github.com/vercel/vercel-plugin/blob/main/skills/vercel-cli/SKILL.md)                          | Vercel CLI workflows.                                                           |
| [`vercel:vercel-api`](https://github.com/openai/plugins/blob/main/plugins/vercel/skills/vercel-api/SKILL.md)                 | Vercel REST API and project/deployment management.                              |
| [`vercel:env-vars`](https://github.com/vercel/vercel-plugin/blob/main/skills/env-vars/SKILL.md)                              | Vercel environment variables and secrets.                                       |
| [`vercel:vercel-functions`](https://github.com/vercel/vercel-plugin/blob/main/skills/vercel-functions/SKILL.md)              | Serverless/Edge Functions, streaming, and runtime config.                       |
| [`vercel:routing-middleware`](https://github.com/vercel/vercel-plugin/blob/main/skills/routing-middleware/SKILL.md)          | Middleware, rewrites, redirects, and request interception.                      |
| [`vercel:runtime-cache`](https://github.com/vercel/vercel-plugin/blob/main/skills/runtime-cache/SKILL.md)                    | Runtime cache patterns. Do not use for third-party media persistence.           |
| [`vercel:cron-jobs`](https://github.com/openai/plugins/blob/main/plugins/vercel/skills/cron-jobs/SKILL.md)                   | Scheduled tasks if later needed.                                                |
| [`vercel:turbopack`](https://github.com/openai/plugins/blob/main/plugins/vercel/skills/turbopack/SKILL.md)                   | Next.js bundler configuration and build debugging.                              |
| [`vercel:turborepo`](https://github.com/openai/plugins/blob/main/plugins/vercel/skills/turborepo/SKILL.md)                   | Monorepo build/caching if the repo becomes a monorepo.                          |
| [`vercel:next-forge`](https://github.com/openai/plugins/blob/main/plugins/vercel/skills/next-forge/SKILL.md)                 | next-forge guidance only if the project adopts that starter.                    |
| [`vercel:vercel-services`](https://github.com/vercel/vercel-plugin/blob/main/skills/vercel-services/SKILL.md)                | Multi-service Vercel projects if needed later.                                  |
| [`vercel:observability`](https://github.com/openai/plugins/blob/main/plugins/vercel/skills/observability/SKILL.md)           | Logs, traces, analytics, and speed insights.                                    |
| [`vercel:vercel-firewall`](https://github.com/vercel/vercel-plugin/blob/main/skills/vercel-firewall/SKILL.md)                | WAF, rate limiting, bot filtering, and IP rules.                                |
| [`vercel:vercel-flags`](https://github.com/vercel/vercel-plugin/blob/main/skills/vercel-flags/SKILL.md)                      | Feature flags and gradual rollouts.                                             |
| [`vercel:vercel-storage`](https://github.com/vercel/vercel-plugin/blob/main/skills/vercel-storage/SKILL.md)                  | Blob, Edge Config, and marketplace storage. Do not store third-party media.     |
| [`vercel:vercel-queues`](https://github.com/openai/plugins/blob/main/plugins/vercel/skills/vercel-queues/SKILL.md)           | Durable event streaming if later needed.                                        |
| [`vercel:vercel-sandbox`](https://github.com/vercel/vercel-plugin/blob/main/skills/vercel-sandbox/SKILL.md)                  | Isolated execution for untrusted code if ever needed.                           |
| [`vercel:workflow`](https://github.com/vercel/vercel-plugin/blob/main/skills/workflow/SKILL.md)                              | Durable workflows and long-running tasks.                                       |
| [`vercel:marketplace`](https://github.com/vercel/vercel-plugin/blob/main/skills/marketplace/SKILL.md)                        | Vercel Marketplace integrations.                                                |
| [`vercel:bootstrap`](https://github.com/vercel/vercel-plugin/blob/main/skills/bootstrap/SKILL.md)                            | Bootstrapping repos that depend on Vercel-linked resources.                     |
| [`vercel:investigation-mode`](https://github.com/openai/plugins/blob/main/plugins/vercel/skills/investigation-mode/SKILL.md) | Orchestrated debugging for stuck or broken Vercel/app issues.                   |

## Supabase And Database Skills

| Skill                                                                                                                                     | Use                                                                                                                                     |
| ----------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| [`supabase`](https://github.com/supabase/agent-skills/blob/main/skills/supabase/SKILL.md)                                                 | Any Supabase task: Auth, Database, CLI, MCP, migrations, RLS, policies, Data API access, `@supabase/ssr`, or `supabase-js` integration. |
| [`supabase-postgres-best-practices`](https://github.com/supabase/agent-skills/blob/main/skills/supabase-postgres-best-practices/SKILL.md) | Supabase/Postgres schema, SQL, indexes, query plans, RLS performance, database security, and migration review.                          |

## AI, Auth, Content, And Integration Skills

| Skill                                                                                                                                      | Use                                                                                               |
| ------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------- |
| [`openai-docs`](https://github.com/openai/skills/blob/main/skills/.system/openai-docs/SKILL.md)                                            | Current official OpenAI API/product docs when OpenAI features are discussed.                      |
| [`vercel:ai-sdk`](https://github.com/vercel/vercel-plugin/blob/main/skills/ai-sdk/SKILL.md)                                                | Vercel AI SDK features if AI is introduced.                                                       |
| [`vercel:ai-elements`](https://github.com/openai/plugins/blob/main/plugins/vercel/skills/ai-elements/SKILL.md)                             | AI UI components if AI chat/generation UI is introduced.                                          |
| [`vercel:ai-gateway`](https://github.com/vercel/vercel-plugin/blob/main/skills/ai-gateway/SKILL.md)                                        | Model routing and provider failover if AI is introduced.                                          |
| [`vercel:ai-generation-persistence`](https://github.com/openai/plugins/blob/main/plugins/vercel/skills/ai-generation-persistence/SKILL.md) | Persistence for AI generations if AI is introduced.                                               |
| [`vercel:chat-sdk`](https://github.com/vercel/vercel-plugin/blob/main/skills/chat-sdk/SKILL.md)                                            | Multi-platform chat bots if introduced.                                                           |
| [`vercel:json-render`](https://github.com/openai/plugins/blob/main/plugins/vercel/skills/json-render/SKILL.md)                             | Rendering AI chat response parts and tool states.                                                 |
| [`vercel:v0-dev`](https://github.com/openai/plugins/blob/main/plugins/vercel/skills/v0-dev/SKILL.md)                                       | v0 code generation workflows if requested.                                                        |
| [`vercel:auth`](https://github.com/vercel/vercel-plugin/blob/main/skills/auth/SKILL.md)                                                    | Clerk, Descope, Auth0 guidance. For this repo, prefer Supabase unless the user changes direction. |
| [`vercel:sign-in-with-vercel`](https://github.com/openai/plugins/blob/main/plugins/vercel/skills/sign-in-with-vercel/SKILL.md)             | Vercel OAuth/OIDC sign-in if requested.                                                           |
| [`vercel:cms`](https://github.com/openai/plugins/blob/main/plugins/vercel/skills/cms/SKILL.md)                                             | CMS integrations if content management is added.                                                  |
| [`vercel:email`](https://github.com/openai/plugins/blob/main/plugins/vercel/skills/email/SKILL.md)                                         | Transactional email patterns, likely Resend, if needed.                                           |
| [`vercel:payments`](https://github.com/openai/plugins/blob/main/plugins/vercel/skills/payments/SKILL.md)                                   | Stripe payments if monetization is added.                                                         |
| [`vercel:micro`](https://github.com/openai/plugins/blob/main/plugins/vercel/skills/micro/SKILL.md)                                         | Lightweight HTTP services if needed outside Next.js.                                              |
| [`vercel:ncc`](https://github.com/openai/plugins/blob/main/plugins/vercel/skills/ncc/SKILL.md)                                             | Bundle Node.js modules into a single file if needed.                                              |
| [`vercel:satori`](https://github.com/openai/plugins/blob/main/plugins/vercel/skills/satori/SKILL.md)                                       | Dynamic OG image generation if needed.                                                            |
| [`vercel:geistdocs`](https://github.com/openai/plugins/blob/main/plugins/vercel/skills/geistdocs/SKILL.md)                                 | Docs site template if project docs become a site.                                                 |
| [`vercel:vercel-agent`](https://github.com/vercel/vercel-plugin/blob/main/skills/vercel-agent/SKILL.md)                                    | Vercel Agent code review/incident investigation if requested.                                     |

## Creation, Assets, And Utility Skills

| Skill                                                                                                   | Use                                                                                               |
| ------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| [`imagegen`](https://github.com/openai/skills/blob/main/skills/.system/imagegen/SKILL.md)               | Generate or edit raster images when AI-created visuals are needed.                                |
| [`plugin-creator`](https://github.com/openai/skills/blob/main/skills/.system/plugin-creator/SKILL.md)   | Create Codex plugins.                                                                             |
| [`skill-creator`](https://github.com/openai/skills/blob/main/skills/.system/skill-creator/SKILL.md)     | Create or update Codex skills.                                                                    |
| [`skill-installer`](https://github.com/openai/skills/blob/main/skills/.system/skill-installer/SKILL.md) | Install Codex skills.                                                                             |
| [`brooks-lint`](https://github.com/hyhmrright/brooks-lint/blob/main/skills/brooks-review/SKILL.md)      | Review code for maintainability. The upstream project now calls its review skill `brooks-review`. |
