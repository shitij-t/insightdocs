from fastapi import FastAPI

from database import get_connection, connection

app = FastAPI()
try :
    db: connection = get_connection()
    print("Connected to the database")
except:
    print("Unable to connect to the database")



@app.get("/")
def root():
    return {"message":"Home"}


