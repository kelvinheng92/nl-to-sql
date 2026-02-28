import time
import threading
from decimal import Decimal
import psycopg2
import psycopg2.extras

_schema_cache: dict = {"schema": None, "ts": 0}
_cache_lock = threading.Lock()
CACHE_TTL = 60  # seconds


def get_schema(conn) -> str:
    with _cache_lock:
        now = time.time()
        if _schema_cache["schema"] and now - _schema_cache["ts"] < CACHE_TTL:
            return _schema_cache["schema"]

    schema_text = _introspect_schema(conn)

    with _cache_lock:
        _schema_cache["schema"] = schema_text
        _schema_cache["ts"] = time.time()

    return schema_text


def _introspect_schema(conn) -> str:
    with conn.cursor(cursor_factory=psycopg2.extras.DictCursor) as cur:
        # Fetch tables
        cur.execute("""
            SELECT table_name
            FROM information_schema.tables
            WHERE table_schema = 'public'
              AND table_type = 'BASE TABLE'
            ORDER BY table_name
        """)
        tables = [row["table_name"] for row in cur.fetchall()]

        # Fetch columns
        cur.execute("""
            SELECT
                c.table_name,
                c.column_name,
                c.data_type,
                c.is_nullable,
                c.column_default
            FROM information_schema.columns c
            WHERE c.table_schema = 'public'
              AND c.table_name = ANY(%s)
            ORDER BY c.table_name, c.ordinal_position
        """, (tables,))
        columns = cur.fetchall()

        # Fetch primary keys
        cur.execute("""
            SELECT
                kcu.table_name,
                kcu.column_name
            FROM information_schema.table_constraints tc
            JOIN information_schema.key_column_usage kcu
              ON tc.constraint_name = kcu.constraint_name
             AND tc.table_schema    = kcu.table_schema
            WHERE tc.constraint_type = 'PRIMARY KEY'
              AND tc.table_schema    = 'public'
              AND kcu.table_name     = ANY(%s)
        """, (tables,))
        pks = {(row["table_name"], row["column_name"]) for row in cur.fetchall()}

        # Fetch foreign keys
        cur.execute("""
            SELECT
                kcu.table_name,
                kcu.column_name,
                ccu.table_name  AS foreign_table,
                ccu.column_name AS foreign_column
            FROM information_schema.table_constraints tc
            JOIN information_schema.key_column_usage kcu
              ON tc.constraint_name = kcu.constraint_name
             AND tc.table_schema    = kcu.table_schema
            JOIN information_schema.constraint_column_usage ccu
              ON ccu.constraint_name = tc.constraint_name
             AND ccu.table_schema    = tc.table_schema
            WHERE tc.constraint_type = 'FOREIGN KEY'
              AND tc.table_schema    = 'public'
              AND kcu.table_name     = ANY(%s)
        """, (tables,))
        fks = {
            (row["table_name"], row["column_name"]): (row["foreign_table"], row["foreign_column"])
            for row in cur.fetchall()
        }

    # Format schema as readable text
    lines = ["Database schema (PostgreSQL):\n"]
    col_by_table: dict[str, list] = {}
    for col in columns:
        col_by_table.setdefault(col["table_name"], []).append(col)

    for table in tables:
        lines.append(f"Table: {table}")
        for col in col_by_table.get(table, []):
            parts = [f"  - {col['column_name']} ({col['data_type']})"]
            if (table, col["column_name"]) in pks:
                parts.append("PRIMARY KEY")
            if (table, col["column_name"]) in fks:
                ft, fc = fks[(table, col["column_name"])]
                parts.append(f"REFERENCES {ft}({fc})")
            if col["is_nullable"] == "NO":
                parts.append("NOT NULL")
            lines.append(" ".join(parts))
        lines.append("")

    return "\n".join(lines)


def execute_query(conn, sql: str) -> tuple[list[str], list[list]]:
    """Execute a SELECT query and return (columns, rows). Raises on error."""
    sql_stripped = sql.strip().lstrip(";").strip()
    upper = sql_stripped.upper()
    if not (upper.startswith("SELECT") or upper.startswith("WITH")):
        raise ValueError("Only SELECT (or WITH ... SELECT) queries are allowed.")

    with conn.cursor() as cur:
        cur.execute("SET statement_timeout = '30s'")
        cur.execute(sql_stripped)
        columns = [desc[0] for desc in cur.description]
        rows = [
            [float(cell) if isinstance(cell, Decimal) else cell for cell in row]
            for row in cur.fetchall()
        ]

    return columns, rows
