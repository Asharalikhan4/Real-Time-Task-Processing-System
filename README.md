# Real-Time Task Processing System

A highly resilient, distributed backend system for asynchronous task processing. Built to handle retries, caching, idempotency, and real-time client updates safely in highly concurrent environments.

## Architecture Overview
* **Core API**: Express.js handling REST operations.
* **Queue System**: BullMQ powered by Redis for robust background processing.
* **Caching & State**: Redis is utilized for short-lived task caching (30s TTL) and enforcing idempotency locks.
* **Real-time**: Socket.io broadcasts task state transitions (`pending` -> `processing` -> `completed` / `failed`) to clients instantaneously.

## Features Addressed
* **Idempotency**: The `POST /tasks` endpoint accepts an `Idempotency-Key` header. Duplicate requests with the same key within 24 hours are caught at the Redis layer, returning the initially created task without re-queueing.
* **Retry & Failure Logic**: BullMQ is configured to process workers with a random 2-5 second delay. A randomized 30% failure rate is simulated in the worker. If a job fails, BullMQ catches the exception and utilizes an exponential backoff strategy, retrying up to 3 times before permanently marking the state as `failed`.
* **Concurrency**: Node.js event-loop alongside BullMQ ensures safe concurrent job processing without blocking the main Express API thread. 

## Quick Start (Docker)
1. Start the Redis instance:
   ```bash
   docker-compose up -d

### Note:
- I didn;t use any external DB, i used hashmap for now to store data.