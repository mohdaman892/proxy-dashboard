import json, time, random, httpx
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware

app = FastAPI(title="Control Plane")
app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_methods=["*"], allow_headers=["*"])

ENVOY_URL = "http://envoy:8080"

def load_registry():
    with open("/app/registry/services.json") as f:
        return json.load(f)

def build_gateway_urls(svc: dict, gateway: str) -> dict:
    """Build full, ready-to-use gateway URLs for a service.
    Devs never need to know the real backend host — just use these."""
    urls = {"api": f"{gateway}{svc['proxy_prefix']}"}
    if svc.get("health"):
        urls["health"] = f"{gateway}{svc['health']}"
    if svc.get("docs"):
        urls["docs"] = f"{gateway}{svc['docs']}"
    if svc.get("openapi"):
        urls["openapi"] = f"{gateway}{svc['openapi']}"
    if svc.get("playground"):
        urls["playground"] = f"{gateway}{svc['playground']}"
    return urls

@app.get("/services")
def get_services(request: Request):
    """Returns all services with dynamic gateway URLs.
    The gateway base is auto-detected from the incoming request
    so it works regardless of hostname (localhost, staging, prod)."""
    gateway = f"{request.url.scheme}://{request.url.netloc}"
    services = load_registry()
    for svc in services:
        svc["gateway_urls"] = build_gateway_urls(svc, gateway)
    return services

@app.get("/services/{service_id}")
def get_service(service_id: str, request: Request):
    """Get a single service's details + gateway URLs."""
    gateway = f"{request.url.scheme}://{request.url.netloc}"
    services = load_registry()
    svc = next((s for s in services if s["id"] == service_id), None)
    if not svc:
        return {"error": "not_found"}
    svc["gateway_urls"] = build_gateway_urls(svc, gateway)
    return svc

@app.get("/services/{service_id}/health")
async def check_health(service_id: str):
    services = load_registry()
    svc = next((s for s in services if s["id"] == service_id), None)
    if not svc:
        return {"status": "not_found"}

    health_path = svc.get("health")
    if not health_path:
        return {"status": "no_health_endpoint"}

    try:
        start = time.time()
        async with httpx.AsyncClient(timeout=5) as client:
            r = await client.get(f"{ENVOY_URL}{health_path}")
        latency = round((time.time() - start) * 1000)
        data = r.json()
        return {
            "status": data.get("status", "unknown"),
            "latency": latency,
            # Mock bonus metrics
            "uptime": f"{random.uniform(98.0, 99.99):.1f}%",
            "request_count": random.randint(800, 5000),
            "response_time": f"{latency}ms",
        }
    except Exception:
        return {"status": "unhealthy", "latency": -1, "uptime": "0%", "request_count": 0}
