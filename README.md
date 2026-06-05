# LearnAI — Piattaforma E-Learning

Monorepo per la piattaforma e-learning LearnAI con frontend React, backend Express e tipi condivisi TypeScript.

## Struttura

```
elearning-platform/
├── frontend/     # Vite + React + TypeScript + TailwindCSS
├── backend/      # Node.js + Express + TypeScript + Prisma
├── shared/       # Tipi TypeScript condivisi
└── package.json  # Root con script npm workspaces
```

## Prerequisiti

- Node.js >= 18
- PostgreSQL >= 14
- npm >= 9

---

## Prima installazione (passo per passo)

### 1. Configura il database

Assicurati che PostgreSQL sia in esecuzione, poi crea il database:

```bash
psql -U postgres -c "CREATE DATABASE elearning;"
```

### 2. Configura le variabili d'ambiente del backend

```bash
# Modifica backend/.env con la tua password PostgreSQL
```

Nel file `backend/.env`:
```env
DATABASE_URL="postgresql://postgres:TUAPASSWORD@localhost:5432/elearning"
JWT_SECRET="una-stringa-molto-lunga-e-casuale-almeno-32-caratteri"
PORT=3000
```

> Sostituisci `TUAPASSWORD` con la password impostata durante l'installazione di PostgreSQL.

### 3. Installa le dipendenze

```bash
cd elearning-platform
npm install
cd frontend && npm install && cd ..
cd backend && npm install && cd ..
cd shared && npm install && cd ..
```

### 4. Genera il client Prisma e migra il database

```bash
cd backend
npx prisma generate
npx prisma migrate dev --name init
cd ..
```

### 5. Avvia il progetto

```bash
# Dalla root del monorepo
npm run dev
```

Questo avvia:
- **Backend** su http://localhost:3000
- **Frontend** su http://localhost:5173

---

## Script disponibili

| Comando | Descrizione |
|---------|-------------|
| `npm run dev` | Avvia frontend e backend in parallelo |
| `npm run build` | Build di produzione |
| `npm run db:migrate` | Esegue le migrazioni Prisma |
| `npm run db:studio` | Apre Prisma Studio (GUI database) |

---

## API Endpoints

### Auth
| Metodo | Route | Descrizione |
|--------|-------|-------------|
| POST | `/api/auth/register` | Registrazione |
| POST | `/api/auth/login` | Login |
| GET | `/api/auth/me` | Profilo utente (JWT) |

### Courses
| Metodo | Route | Descrizione |
|--------|-------|-------------|
| GET | `/api/courses` | Lista corsi (pubblica) |
| GET | `/api/courses/:id` | Dettaglio corso |
| POST | `/api/courses` | Crea corso (TEACHER/ADMIN) |
| PUT | `/api/courses/:id` | Modifica corso |
| DELETE | `/api/courses/:id` | Elimina corso |
| POST | `/api/courses/:id/enroll` | Iscrivi studente |

### Lessons
| Metodo | Route | Descrizione |
|--------|-------|-------------|
| GET | `/api/lessons/course/:courseId` | Lezioni di un corso |
| GET | `/api/lessons/:id` | Dettaglio lezione |
| POST | `/api/lessons/course/:courseId` | Crea lezione |
| PUT | `/api/lessons/:id` | Modifica lezione |
| DELETE | `/api/lessons/:id` | Elimina lezione |
| POST | `/api/lessons/:id/progress` | Aggiorna progresso |

### Users
| Metodo | Route | Descrizione |
|--------|-------|-------------|
| GET | `/api/users` | Lista utenti (ADMIN) |
| PUT | `/api/users/profile` | Modifica profilo |
| GET | `/api/users/enrollments` | Le mie iscrizioni |
| GET | `/api/users/progress` | Il mio progresso |

---

## Ruoli e accessi

| Ruolo | Dashboard | Permessi |
|-------|-----------|----------|
| `STUDENT` | `/student` | Iscriversi, seguire lezioni, quiz |
| `TEACHER` | `/teacher` | Creare/gestire corsi e lezioni |
| `ADMIN` | `/admin` | Accesso completo alla piattaforma |

---

## Design System

- **Font**: Inter (Google Fonts)
- **Background**: `#F7F7F5` / `#FFFFFF`
- **Testo primario**: `#1A1A1A`
- **Testo secondario**: `#6B6B6B`
- **Accent**: `#2D6BE4`
- **Stile**: Minimal Notion-like, molto spazio bianco

---

## Tecnologie

### Frontend
- Vite 5, React 18, TypeScript
- TailwindCSS + shadcn/ui
- React Router v6
- Zustand (stato globale)
- React Query (data fetching)
- Axios
- Framer Motion
- Recharts
- Lucide React

### Backend
- Node.js + Express + TypeScript
- Prisma ORM + PostgreSQL
- JWT + Bcrypt
- Zod (validazione)
- Helmet + CORS

### Shared
- Tipi TypeScript condivisi tra frontend e backend
