"""
database.py  —  PostgreSQL connection & helper utilities
Uses psycopg2 with a simple connection pool.
"""

import os
import psycopg2
import psycopg2.pool
import psycopg2.extras
from contextlib import contextmanager
from dotenv import load_dotenv

load_dotenv()

# ─── Connection string ────────────────────────────────────────────────────────
# Set DATABASE_URL in your .env file, e.g.:
#   DATABASE_URL=postgresql://postgres:password@localhost:5432/medicare_ai
# OR set individual vars:
#   DB_HOST, DB_PORT, DB_NAME, DB_USER, DB_PASSWORD

def _build_dsn():
    url = os.environ.get("DATABASE_URL")
    if url:
        return url
    return (
        f"host={os.environ.get('DB_HOST','localhost')} "
        f"port={os.environ.get('DB_PORT','5432')} "
        f"dbname={os.environ.get('DB_NAME','medicare_ai')} "
        f"user={os.environ.get('DB_USER','postgres')} "
        f"password={os.environ.get('DB_PASSWORD','password')}"
    )


# ─── Connection pool (min 2, max 10 connections) ─────────────────────────────
_pool: psycopg2.pool.ThreadedConnectionPool | None = None

def get_pool() -> psycopg2.pool.ThreadedConnectionPool:
    global _pool
    if _pool is None or _pool.closed:
        _pool = psycopg2.pool.ThreadedConnectionPool(
            minconn=2,
            maxconn=10,
            dsn=_build_dsn(),
            cursor_factory=psycopg2.extras.RealDictCursor   # rows as dicts
        )
    return _pool


@contextmanager
def get_db():
    """
    Context manager that yields a psycopg2 connection.
    Automatically commits on success, rolls back on exception,
    and returns the connection to the pool when done.

    Usage:
        with get_db() as conn:
            with conn.cursor() as cur:
                cur.execute("SELECT * FROM users WHERE id = %s", (user_id,))
                row = cur.fetchone()
    """
    pool = get_pool()
    conn = pool.getconn()
    try:
        yield conn
        conn.commit()
    except Exception:
        conn.rollback()
        raise
    finally:
        pool.putconn(conn)


@contextmanager
def get_cursor():
    """
    Convenience context manager that yields a cursor directly.

    Usage:
        with get_cursor() as cur:
            cur.execute("SELECT * FROM users")
            rows = cur.fetchall()
    """
    with get_db() as conn:
        with conn.cursor() as cur:
            yield cur


# ─── Helper functions ─────────────────────────────────────────────────────────

def fetchone(sql: str, params=None) -> dict | None:
    """Execute SELECT and return first row as dict, or None."""
    with get_cursor() as cur:
        cur.execute(sql, params)
        return cur.fetchone()


def fetchall(sql: str, params=None) -> list[dict]:
    """Execute SELECT and return all rows as list of dicts."""
    with get_cursor() as cur:
        cur.execute(sql, params)
        return cur.fetchall()


def execute(sql: str, params=None) -> int:
    """Execute INSERT/UPDATE/DELETE. Returns rowcount."""
    with get_cursor() as cur:
        cur.execute(sql, params)
        return cur.rowcount


def execute_returning(sql: str, params=None) -> dict | None:
    """Execute INSERT … RETURNING * and return the inserted row."""
    with get_cursor() as cur:
        cur.execute(sql, params)
        return cur.fetchone()


def executemany(sql: str, params_list: list) -> None:
    """Execute the same SQL for multiple param sets (batch insert)."""
    with get_cursor() as cur:
        psycopg2.extras.execute_batch(cur, sql, params_list)


# ─── Health check ─────────────────────────────────────────────────────────────

def ping() -> bool:
    """Return True if the DB is reachable."""
    try:
        row = fetchone("SELECT 1 AS ok")
        return row is not None
    except Exception:
        return False


# ─── Table initialisation (run once) ─────────────────────────────────────────

def init_db():
    """
    Read schema.sql and run it against the DB.
    Safe to call multiple times (uses IF NOT EXISTS / CREATE IF NOT EXISTS).
    """
    schema_path = os.path.join(os.path.dirname(__file__), "schema.sql")
    if not os.path.exists(schema_path):
        print("[DB] schema.sql not found — skipping init_db()")
        return
    with open(schema_path, "r") as f:
        sql = f.read()
    with get_db() as conn:
        with conn.cursor() as cur:
            cur.execute(sql)
    print("[DB] Schema initialised successfully.")


def reset_db():
    """
    Drop all known tables and re-run init_db().
    USE WITH CAUTION: This deletes all data.
    """
    tables = [
        "lab_reports", "medications", "password_reset_tokens",
        "risk_alerts", "lstm_predictions", "vital_readings",
        "chat_messages", "chat_sessions", "patient_profiles", "users"
    ]
    with get_db() as conn:
        with conn.cursor() as cur:
            for table in tables:
                cur.execute(f"DROP TABLE IF EXISTS {table} CASCADE")
    print("[DB] All tables dropped.")
    init_db()


if __name__ == "__main__":
    print("[DB] Testing connection ...")
    if ping():
        print("[DB] Connected to PostgreSQL!")
        # To reset everything, uncomment the next line:
        # reset_db()
        init_db()
    else:
        print("[DB] Could not connect. Check .env settings.")
