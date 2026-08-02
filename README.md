# Envoy Reverse Proxy + FastAPI Control Plane POC

A local proof-of-concept demonstrating Envoy as a single gateway for heterogeneous backend services, with a FastAPI control plane and React dashboard.

## Architecture

```
                     Browser
                        │
                        ▼
             http://localhost:8080
                        │
                     ┌──┴──┐
                     │Envoy│  ← single gateway, admin at :9901
                     └──┬──┘
        ┌───────────────┼───────────────┐──────────────┐
        │               │               │              │
   /services        /users          /orders        /graphql
        │               │               │              │
  FastAPI CP      Spring Boot       FastAPI      Apollo Server
  (metadata)      (Java 17)        (Python)       (Node.js)

             http://localhost:3000
                        │
                  React Dashboard
                  (polls health)
```

## Quick Start

```bash
docker compose up --build
```

That's it. First build takes a few minutes (Maven downloads, npm installs).

## URLs

| What                  | URL                                      |
|-----------------------|------------------------------------------|
| React Dashboard       | http://localhost:3000                     |
| Users API             | http://localhost:8080/users               |
| Users Swagger         | http://localhost:8080/users/docs          |
| Users OpenAPI         | http://localhost:8080/users/openapi.json  |
| Orders API            | http://localhost:8080/orders              |
| Orders Swagger        | http://localhost:8080/orders/docs         |
| Orders OpenAPI        | http://localhost:8080/orders/openapi.json |
| GraphQL Playground    | http://localhost:8080/graphql             |
| Service Registry      | http://localhost:8080/services            |
| Health Check          | http://localhost:8080/services/users/health |
| Envoy Admin           | http://localhost:9901                     |

## Inspecting Envoy

```bash
# Clusters (backend services)
curl http://localhost:9901/clusters

# Listeners
curl http://localhost:9901/listeners

# Routes
curl http://localhost:9901/config_dump | jq '.configs[] | select(."@type" | contains("RoutesConfigDump"))'

# Stats
curl http://localhost:9901/stats
```

Or open http://localhost:9901 in a browser for the admin dashboard.

## Adding a New Service

1. **Create the service** in `services/<name>/` with a `Dockerfile`
2. **Add to** `docker-compose.yml`:
   ```yaml
   new-service:
     build: ./services/<name>
   ```
3. **Add route to** `envoy/envoy.yaml` — add a route match + cluster
4. **Add entry to** `registry/services.json`
5. `docker compose up --build` — done

No code changes needed in the control plane or frontend. They read from `services.json` dynamically.

## Future: ECS + AWS Cloud Map

This architecture maps directly to AWS:

| Local                   | AWS Equivalent                    |
|-------------------------|-----------------------------------|
| Docker Compose          | ECS Service definitions           |
| Envoy (static config)   | Envoy + Cloud Map dynamic config  |
| `services.json` file    | Cloud Map service discovery       |
| Docker network          | VPC / Security Groups             |
| Control Plane           | Lambda or ECS service             |

Migration path:
- Replace static Envoy clusters with **EDS (Endpoint Discovery Service)** backed by Cloud Map
- Each Docker service becomes an **ECS Task** behind a **Cloud Map service**
- The control plane queries Cloud Map API instead of reading a JSON file
- Envoy discovers endpoints dynamically — no config reload needed when services scale
