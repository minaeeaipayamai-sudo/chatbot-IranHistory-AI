import time
from pathlib import Path
from mysql.connector import InterfaceError, OperationalError
from db import connect_db


def initialize():
    for attempt in range(10):
        try:
            db = connect_db()
            break
        except (InterfaceError, OperationalError):
            if attempt == 9:
                raise
            time.sleep(3)
    try:
        with db.cursor() as cursor:
            for statement in Path(__file__).with_name("schema.sql").read_text().split(";"):
                if statement.strip():
                    cursor.execute(statement)
        db.commit()
    finally:
        db.close()


if __name__ == "__main__":
    initialize()
