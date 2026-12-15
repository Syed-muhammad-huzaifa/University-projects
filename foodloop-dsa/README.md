# FoodLoop — Intelligent Food Rescue and Dynamic Redistribution System

BS Computer Science (3rd Semester) — Data Structures & Algorithms (DSA) Project

## Team Members
| No. | Name | Roll Number |
| --- | --- | --- |
| 1 | Aseem Raheem | CSC-25F-059 |
| 2 | Shuja Shamim | CSC-25F-074 |
| 3 | Syed Muhammad Huzaifa | CSC-25F-075 |
| 4 | Abdullah Qureshi | CSC-25F-045 |

## Architecture
1. **Manual C++ DSA Core (`cpp-engine/`)** — Zero STL containers (`std::priority_queue`, `std::queue`, `std::list`, `std::vector`, `std::sort` are NOT used for the data structures):
   - `DynamicArray<T>`: Manual resizing array (`capacity * 2`) storing food records and welfare organizations.
   - `MinHeap`: Array-backed Min Heap (`insert` $O(\log n)$, `extractMin` $O(\log n)$, `peekMin` $O(1)$, `buildHeap` $O(n)$, `updatePriority`).
   - `SinglyLinkedList<T>`: Used for the delivery history log (events are appended at the tail).
   - `Queue<T>`: Circular-array FIFO queue used for pending organization food requests and failed delivery retries.
   - `Algorithms.hpp`: **Linear Search** $O(n)$ (marketplace search), **Binary Search** $O(\log n)$ (finding a food/order/shelter by id, since ids are appended in increasing order), and **Merge Sort** $O(n \log n)$ (sort deals by price, expiry, discount).
   - `ScoringEngine`: Priority formula $\text{Score} = 0.50E + 0.20Q + 0.20D + 0.10F$ (lower score = higher urgency).
   - **Dual C++ Entrypoints**:
     - `foodloop_cli.exe`: Interactive console menu application with `.csv`/`.txt` file persistence.
     - `foodloop_bridge.exe`: JSON CLI bridge invoked by the Next.js server routes so every UI action runs on the real compiled C++ engine.
2. **Next.js Full-Stack UI (`web/`)**:
   - Live Operations & Dispatch dashboard
   - Interactive Min Heap Tree & Array Memory Visualizer
   - Live FIFO Queues & Singly Linked Lists Visualizer
   - Search & Sort Algorithm Benchmark Lab
   - Optional PostgreSQL Sync Adapter (`web/lib/dbSync.ts`) ready for your `DATABASE_URL`.

## What's in the web app
- **Landing page** – live deals, how it works, impact numbers, and a short "How it works" section.
- **Role-based portals** – Shopper (browse, reserve, pickup passes), Partner store (publish boxes, confirm pickups), Welfare NGO (shelter requests, dispatch).
- Demo accounts (password `Demo@123`): `sara@foodloop.pk` (shopper), `kolachi@foodloop.pk` (partner), `edhi@foodloop.pk` (NGO).

## Engine & backend notes
- `MinHeap` keeps a position index, so insert / update / remove are truly O(log n) and `contains` is O(1).
- CSV files are saved atomically (temp file + rename); a corrupted row is reported with file + line number and is never overwritten with sample data.
- The Next.js API runs one engine call at a time (no lost updates), checks the user's role for every action, and only returns the data that role may see (shoppers only get their own orders).

## Build & Run (works on any laptop)

Needs only **Node.js 20+**. The C++ engine `.exe` is already built (static, no extra DLLs).
If it is ever missing, `npm run dev` builds it automatically when `g++` is installed.

```powershell
cd web
npm install
npm run dev
```
Open `http://localhost:3000` and press one of the **demo account** buttons (Shopper / Store / Shelter).

- **No database needed.** Without `web/.env.local` everything is saved in `data/` (CSV files + `users.json`).
- **Optional PostgreSQL:** put `DATABASE_URL="postgresql://..."` in `web/.env.local` and restart. Tables are created automatically.
- **Reset the demo data:** sign in as the Shelter demo account and press *Reset demo data* in the Shelters tab.
- **Run the C++ tests:** `npm run engine:test` (8 test suites).
- In production set `AUTH_SECRET` (see `web/.env.example`).
