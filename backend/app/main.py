
from contextlib import asynccontextmanager

from fastapi import FastAPI, Depends
from sqlalchemy.orm import Session
from sqlalchemy import text

from app.database.session import get_db, SessionLocal
from app.modules.auth.router import router as auth_router
from app.modules.users.seed import seed_roles
from app.modules.users.router import router as users_router

@asynccontextmanager
async def lifespan(app: FastAPI):
    db = SessionLocal()
    try:
        seed_roles(db)
    finally:
        db.close()

    yield


app = FastAPI(
    title="Exam Management System",
    lifespan=lifespan
)


@app.get("/")
def home():
    return {"message": "Exam Management System API is running"}


@app.get("/db-check")
def check_database(db: Session = Depends(get_db)):
    result = db.execute(text("SELECT 1"))
    return {"database": "connected"}


app.include_router(auth_router, prefix="/api/v1")
app.include_router(users_router, prefix="/api/v1")

