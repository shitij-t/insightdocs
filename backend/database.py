import psycopg2
import os

DB_CONFIG = {
    "host":os.getenv("DB_HOST","localhost"),
    "port": os.getenv("DB_PORT", "5432"),
    "dbname": os.getenv("POSTGRES_DB", "insightdocs"),
    "user": os.getenv("POSTGRES_USER", "myuser"),
    "password": os.getenv("POSTGRES_PASSWORD", "mypassword"),
}

def get_connection():
    return psycopg2.connect(**DB_CONFIG)