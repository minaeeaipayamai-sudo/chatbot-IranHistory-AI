import os
import mysql.connector


def connect_db():
    return mysql.connector.connect(
        host=os.environ["MYSQLHOST"],
        port=int(os.getenv("MYSQLPORT", "3306")),
        user=os.environ["MYSQLUSER"],
        password=os.environ["MYSQLPASSWORD"],
        database=os.environ["MYSQLDATABASE"],
        charset="utf8mb4",
        connection_timeout=10,
    )
