"""
FastAPI application for the NL-to-SQL service.

Exposes two endpoints:
  GET  /health      — liveness check
  POST /api/query   — accepts a natural language question, generates SQL via
                      Claude, executes it against PostgreSQL, and returns the
                      results alongside an auto-detected (or user-specified)
                      visualisation type.

SQL errors are returned as HTTP 200 with a populated ``error`` field so the
frontend can display them gracefully without treating them as network failures.
"""

import os
from contextlib import asynccontextmanager
from typing import Optional

import psycopg2
import psycopg2.extras
from dotenv import load_dotenv
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

from db import execute_query, get_schema
from llm import generate_sql

load_dotenv()

# ---------------------------------------------------------------------------
# DB connection (module-level, reopened on failure)
# ---------------------------------------------------------------------------
_conn = None


def get_conn():
    """Return the module-level psycopg2 connection, creating or reopening it if needed."""
    global _conn
    if _conn is None or _conn.closed:
        _conn = psycopg2.connect(os.environ["DATABASE_URL"])
        _conn.autocommit = True
    return _conn


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Open the DB connection on startup and close it cleanly on shutdown."""
    get_conn()  # open on startup
    yield
    if _conn and not _conn.closed:
        _conn.close()


# ---------------------------------------------------------------------------
# App
# ---------------------------------------------------------------------------
app = FastAPI(lifespan=lifespan)

origins = os.getenv("ALLOWED_ORIGINS", "http://localhost:5173").split(",")
app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ---------------------------------------------------------------------------
# Pydantic models
# ---------------------------------------------------------------------------
class QueryRequest(BaseModel):
    question: str
    viz_preference: Optional[str] = None  # "table"|"bar"|"line"|"pie"|null


class QueryResponse(BaseModel):
    sql: str
    columns: list[str]
    rows: list[list]
    viz_type: str
    row_count: int
    error: Optional[str] = None


# ---------------------------------------------------------------------------
# Viz type detection
# ---------------------------------------------------------------------------
DATE_KEYWORDS = {"date", "month", "year", "week", "day", "time"}


def detect_viz_type(
    columns: list[str],
    rows: list[list],
    viz_preference: Optional[str],
) -> str:
    """Determine the best visualisation type for a query result.

    If the user supplied an explicit preference (other than "auto") it is
    returned unchanged.  Otherwise the shape of the data drives the choice:

    - Non-2-column results → "table"
    - 2 columns where col[1] is <80 % numeric → "table"
    - col[0] name contains a date/time keyword → "line"
    - ≤6 rows → "pie"
    - otherwise → "bar"
    """
    if viz_preference and viz_preference != "auto":
        return viz_preference

    if len(columns) != 2:
        return "table"

    # Check if second column looks numeric
    numeric_count = sum(
        1 for row in rows if isinstance(row[1], (int, float)) and row[1] is not None
    )
    if not rows or numeric_count / len(rows) < 0.8:
        return "table"

    col0_lower = columns[0].lower()
    if any(kw in col0_lower for kw in DATE_KEYWORDS):
        return "line"
    if len(rows) <= 6:
        return "pie"
    return "bar"


# ---------------------------------------------------------------------------
# Routes
# ---------------------------------------------------------------------------
@app.get("/health")
def health():
    """Liveness check — returns ``{"status": "ok"}`` when the server is up."""
    return {"status": "ok"}


@app.post("/api/query", response_model=QueryResponse)
def query(req: QueryRequest):
    """Translate a natural language question into SQL, execute it, and return results.

    Steps:
      1. Fetch the current DB schema (cached for 60 s).
      2. Ask Claude to generate a SELECT query from the question + schema.
      3. Reject unsupported queries signalled by the ``UNSUPPORTED_QUERY`` sentinel.
      4. Execute the SQL against PostgreSQL (30 s timeout).
      5. Auto-detect (or honour) the requested visualisation type.

    All errors are surfaced as HTTP 200 with a non-null ``error`` field so the
    frontend can display them without treating them as network failures.
    """
    conn = get_conn()

    # 1. Get schema
    schema = get_schema(conn)

    # 2. Generate SQL via Claude
    try:
        sql = generate_sql(req.question, schema)
    except Exception as exc:
        return QueryResponse(
            sql="",
            columns=[],
            rows=[],
            viz_type="table",
            row_count=0,
            error=str(exc),
        )

    # 3. Handle unsupported query
    if sql.strip().upper() == "UNSUPPORTED_QUERY":
        return QueryResponse(
            sql=sql,
            columns=[],
            rows=[],
            viz_type="table",
            row_count=0,
            error="This question cannot be answered with the available schema.",
        )

    # 4. Execute query
    try:
        columns, rows = execute_query(conn, sql)
    except Exception as exc:
        # Return SQL error in error field (HTTP 200)
        return QueryResponse(
            sql=sql,
            columns=[],
            rows=[],
            viz_type="table",
            row_count=0,
            error=str(exc),
        )

    # 5. Detect viz type
    viz_type = detect_viz_type(columns, rows, req.viz_preference)

    return QueryResponse(
        sql=sql,
        columns=columns,
        rows=rows,
        viz_type=viz_type,
        row_count=len(rows),
        error=None,
    )
