<div align="center">

<img src="https://capsule-render.vercel.app/api?type=waving&color=0:16374E,100:0891B2&height=180&section=header&text=MAWARID%20ADMIN&fontSize=42&fontColor=FFFFFF&animation=fadeIn" alt="Mawarid Admin" width="100%"/>

# MAWARID | ADMIN CONSOLE
### موارد — منصة الإدارة والرقابة

**Independent administrative console for the Mawarid civic-tech ecosystem.**

![React](https://img.shields.io/badge/React-19-16374E?style=for-the-badge&logo=react&logoColor=61DAFB)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-646CFF?style=for-the-badge&logo=vite&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-0891B2?style=for-the-badge&logo=tailwindcss&logoColor=white)

[Overview](#overview) · [Capabilities](#capabilities) · [Architecture](#architecture) · [Getting started](#getting-started) · [Security](#security)

</div>

---

## Overview

Mawarid Admin provides an independent operational workspace for authorized administrators to oversee citizens, service providers, identity verification and resource availability. It connects to Nova Backend without being embedded in the public-facing Mawarid application.

## Capabilities

| Module | Responsibility |
| :--- | :--- |
| Dashboard | Operational indicators and verification overview |
| User management | Review citizen and provider accounts |
| Identity verification | Inspect submitted documents and approve or reject requests |
| Account moderation | Manage account restrictions |
| Provider types | Manage service-provider classifications |
| Stock monitoring | Inspect resource inventory |
| Authentication | Administrator sign-in and protected navigation |

## Architecture

```mermaid
flowchart TD
    A["Mawarid UI · Citizens & Providers"] --> C["Nova Backend API"]
    B["Mawarid Admin · Administration"] --> C
    C --> D["Shared Database"]
    C --> E["Session Store"]
    classDef core fill:#16374E,color:#fff,stroke:#0891B2
    class A,B,C core
```

The public application and the administrative console are separate frontend projects. Nova Backend is responsible for shared data and server-side authorization.

[Visit Mawarid public platform](https://mawarid-v1.vercel.app/)

## Technology

| Layer | Stack |
| :--- | :--- |
| Interface | React 19, TypeScript |
| Build | Vite |
| Styling | Tailwind CSS 4, Lucide icons |
| Routing | React Router |
| API | Axios, credentialed session requests |
| State | React Context |
| Deployment target | Vercel |

## Getting started

Use a Node.js version compatible with the project's Vite release.

```bash
git clone https://github.com/aboooo69d/Mawarid-Admin.git
cd Mawarid-Admin
npm ci
```

Create a local `.env` file using the appropriate Nova API address:

```dotenv
VITE_API_BASE_URL=http://localhost:8080/api/v1
```

```bash
npm run dev
```

| Command | Purpose |
| :--- | :--- |
| `npm run dev` | Start local development |
| `npm run lint` | Run static lint checks |
| `npm run build` | Type-check and build for production |
| `npm run preview` | Preview the production build |

## Project structure

```text
src/
├── api/          # Nova API clients
├── assets/       # Static assets
├── components/   # Shared UI and administrative components
├── context/      # Authentication state
├── pages/        # Administrative screens
├── routes/       # Protected navigation
├── types/        # TypeScript contracts
├── utils/        # Shared utilities
├── App.tsx
└── main.tsx
```

## Deployment

Deploy as an independent Vercel project using the Vite preset, `npm run build` and the `dist` output directory. Configure the production API address and any required public client configuration. Verify Nova's allowed origins, session-cookie behavior and administrator permissions before enabling production access.

## Security

- Use authorized administrator accounts only.
- Never commit credentials, private keys or local environment files.
- Treat all `VITE_` variables as public browser configuration.
- Enforce authorization on Nova Backend; frontend route guards are not a security boundary.
- Review production session and origin settings before deployment.

---

<div align="center">

**MAWARID ECOSYSTEM**

Built by **NOVA X**

Private repository · Administrative application

<img src="https://capsule-render.vercel.app/api?type=waving&color=0:16374E,100:0891B2&height=90&section=footer" alt="" width="100%"/>

</div>
