import psycopg2
from pgvector.psycopg2 import register_vector
import os

DB_CONFIG = {
    "host": os.getenv("DB_HOST", "localhost"),
    "port": os.getenv("DB_PORT", "5432"),
    "dbname": os.getenv("POSTGRES_DB", "insightdocs"),
    "user": os.getenv("POSTGRES_USER", "myuser"),
    "password": os.getenv("POSTGRES_PASSWORD", "mypassword"),
}

def test_pgvector_similarity():
    # Connect to DB
    conn = psycopg2.connect(**DB_CONFIG)
    register_vector(conn)
    cur = conn.cursor()

    try:
        print("1. DB Connection Successful.")

        # Create a temporary test table
        cur.execute("CREATE TEMP TABLE test_vectors (id serial primary key, vec vector(3));")
        
        # Insert test vectors
        cur.execute("INSERT INTO test_vectors (vec) VALUES ('[1,0,0]'), ('[0,1,0]'), ('[0,0,1]')")
        print("2. Vectors inserted successfully.")

        # Query cosine similarity (distance) against [1,0,0]
        # <=> is the distance operator. Smaller is closer!
        cur.execute("SELECT vec, vec <=> '[1,0,0]' AS distance FROM test_vectors ORDER BY distance ASC;")
        results = cur.fetchall()

        print("3. pgvector similarity search results:")
        for row in results:
            print(f"   Vector: {row[0]}, Distance to [1,0,0]: {row[1]}")
            
        # The closest vector should be the identical one, meaning distance = 0.0
        assert results[0][1] == 0.0
        print("✅ pgvector extension is compiled correctly and working!")

    finally:
        cur.close()
        conn.close()

if __name__ == "__main__":
    test_pgvector_similarity()
