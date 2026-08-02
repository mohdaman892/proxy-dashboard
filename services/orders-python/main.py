from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

app = FastAPI(title="Orders Service", root_path="/orders")
app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_methods=["*"], allow_headers=["*"])

ORDERS = [
    {"id": 1, "product": "Laptop", "qty": 1, "total": 999.99, "status": "shipped"},
    {"id": 2, "product": "Mouse", "qty": 2, "total": 49.98, "status": "processing"},
    {"id": 3, "product": "Keyboard", "qty": 1, "total": 79.99, "status": "delivered"},
]

@app.get("/")
def get_orders():
    return ORDERS

@app.get("/health")
def health():
    return {"status": "healthy", "service": "orders-python"}
