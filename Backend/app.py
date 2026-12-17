
from flask import Flask, request, jsonify, session, redirect, url_for
from db import connect_db
from werkzeug.security import generate_password_hash, check_password_hash
from werkzeug.utils import secure_filename
from openai import OpenAI
from dotenv import load_dotenv
from PyPDF2 import PdfReader
from docx import Document

import os


load_dotenv()

app = Flask(__name__, static_folder="../Frontend", static_url_path="/ui")

app.secret_key = os.environ["FLASK_SECRET_KEY"]
app.config["SESSION_COOKIE_SECURE"] = True

# حداکثر حجم فایل: 10 مگابایت
app.config["MAX_CONTENT_LENGTH"] = 10 * 1024 * 1024

app.config["SESSION_COOKIE_SAMESITE"] = "Lax"


# اتصال به هوش مصنوعی
client = OpenAI(
    api_key=os.getenv("GAPGPT_API_KEY"),
    base_url="https://api.gapgpt.app/v1"
)


# تنظیم CORS
@app.route("/")
def home():

    return redirect(url_for("static", filename="html/index.html"))


# استخراج متن فایل
def extract_file_text(file):

    filename = secure_filename(file.filename)

    if not filename or "." not in filename:
        raise ValueError("نام فایل معتبر نیست.")

    extension = filename.rsplit(".", 1)[-1].lower()

    allowed_extensions = ["txt", "pdf", "docx"]

    # فایل تصویری با مدل فعلی قابل تحلیل نیست
    if extension in ["png", "jpg", "jpeg"]:
        raise ValueError(
            "مدل هوش مصنوعی فعلی از تحلیل تصویر پشتیبانی نمی‌کند."
        )

    if extension not in allowed_extensions:
        raise ValueError("فرمت فایل پشتیبانی نمی‌شود.")

    try:

        if extension == "txt":

            content = file.read()

            text = content.decode(
                "utf-8",
                errors="replace"
            )

        elif extension == "pdf":

            reader = PdfReader(file.stream)

            text = ""

            for page in reader.pages:

                page_text = page.extract_text() or ""

                text += page_text + "\n"

        elif extension == "docx":

            document = Document(file.stream)

            text = ""

            for paragraph in document.paragraphs:

                text += paragraph.text + "\n"

        else:

            raise ValueError("فرمت فایل پشتیبانی نمی‌شود.")

        text = text.strip()

        if not text:

            raise ValueError(
                "متنی از فایل استخراج نشد. ممکن است فایل خالی یا اسکن‌شده باشد."
            )

        # محدودیت متن استخراج‌شده
        if len(text) > 20000:
            text = text[:20000]

        return text

    except ValueError:
        raise

    except Exception:

        raise ValueError(
            "خواندن فایل با مشکل مواجه شد. لطفاً فایل دیگری امتحان کنید."
        )


# مدیریت خطای حجم فایل
@app.errorhandler(413)
def file_too_large(error):

    return jsonify({
        "message": "حجم فایل نباید بیشتر از 10 مگابایت باشد."
    }), 413


# ثبت نام
@app.route("/register", methods=["POST"])
def register():

    data = request.get_json(silent=True) or {}

    fullname = data.get("fullname")
    username = data.get("username")
    email = data.get("email")
    password = data.get("password")

    if not fullname or not username or not email or not password:

        return jsonify({
            "message": "All fields are required"
        }), 400

    hashed_password = generate_password_hash(password)

    db = connect_db()
    cursor = db.cursor()

    try:

        sql = """
        INSERT INTO users (fullname, username, email, password)
        VALUES (%s, %s, %s, %s)
        """

        cursor.execute(
            sql,
            (fullname, username, email, hashed_password)
        )

        db.commit()

        return jsonify({
            "message": "Registration successful!"
        })

    except Exception:

        db.rollback()

        return jsonify({
            "message": "Username or email already exists"
        }), 400

    finally:

        cursor.close()
        db.close()


# ورود
@app.route("/login", methods=["POST"])
def login():

    data = request.get_json(silent=True) or {}

    username = data.get("username")
    password = data.get("password")

    if not username or not password:

        return jsonify({
            "message": "All fields are required"
        }), 400

    db = connect_db()
    cursor = db.cursor(dictionary=True)

    try:

        cursor.execute(
            """
            SELECT *
            FROM users
            WHERE username = %s OR email = %s
            """,
            (username, username)
        )

        user = cursor.fetchone()

    finally:

        cursor.close()
        db.close()

    if user and check_password_hash(user["password"], password):

        session.clear()
        session["user_id"] = user["id"]

        return jsonify({
            "message": "Login successful!",
            "fullname": user["fullname"],
            "username": user["username"]
        })

    return jsonify({
        "message": "Invalid username or password"
    }), 401


# خروج
@app.route("/logout", methods=["POST"])
def logout():

    session.clear()

    return jsonify({
        "message": "Logout successful!"
    })


# دریافت اطلاعات پروفایل
@app.route("/profile", methods=["GET"])
def profile():

    if "user_id" not in session:

        return jsonify({
            "message": "Please login first"
        }), 401

    db = connect_db()
    cursor = db.cursor(dictionary=True)

    try:

        cursor.execute(
            """
            SELECT fullname, username, email
            FROM users
            WHERE id = %s
            """,
            (session["user_id"],)
        )

        user = cursor.fetchone()

        if not user:

            return jsonify({
                "message": "User not found"
            }), 404

        return jsonify(user)

    finally:

        cursor.close()
        db.close()


# ساخت گفت‌وگوی جدید
@app.route("/conversations", methods=["POST"])
def create_conversation():

    if "user_id" not in session:

        return jsonify({
            "message": "Please login first"
        }), 401

    data = request.get_json(silent=True) or {}

    title = data.get("title", "")

    if not isinstance(title, str):
        title = ""

    title = title.strip()

    if not title:
        title = "گفت‌وگوی جدید"

    title = title[:200]

    db = connect_db()
    cursor = db.cursor()

    try:

        cursor.execute(
            """
            INSERT INTO conversations (user_id, title)
            VALUES (%s, %s)
            """,
            (session["user_id"], title)
        )

        db.commit()

        conversation_id = cursor.lastrowid

        return jsonify({
            "message": "Conversation created successfully!",
            "conversation_id": conversation_id
        })

    except Exception:

        db.rollback()

        return jsonify({
            "message": "Could not create conversation"
        }), 500

    finally:

        cursor.close()
        db.close()


# ذخیره پیام
@app.route("/messages", methods=["POST"])
def save_message():

    if "user_id" not in session:

        return jsonify({
            "message": "Please login first"
        }), 401

    data = request.get_json(silent=True) or {}

    conversation_id = data.get("conversation_id")
    message = data.get("message")

    if not conversation_id or not message:

        return jsonify({
            "message": "Missing information"
        }), 400

    db = connect_db()
    cursor = db.cursor()

    try:

        cursor.execute(
            """
            SELECT id
            FROM conversations
            WHERE id = %s AND user_id = %s
            """,
            (conversation_id, session["user_id"])
        )

        if not cursor.fetchone():

            return jsonify({
                "message": "Conversation not found"
            }), 404

        cursor.execute(
            """
            INSERT INTO messages (conversation_id, sender, message)
            VALUES (%s, %s, %s)
            """,
            (conversation_id, "user", message)
        )

        db.commit()

        return jsonify({
            "message": "Message saved successfully!"
        })

    except Exception:

        db.rollback()

        return jsonify({
            "message": "Could not save message"
        }), 500

    finally:

        cursor.close()
        db.close()


# دریافت پیام‌های یک گفت‌وگو
@app.route("/messages/<int:conversation_id>", methods=["GET"])
def get_messages(conversation_id):

    if "user_id" not in session:

        return jsonify({
            "message": "Please login first"
        }), 401

    db = connect_db()
    cursor = db.cursor(dictionary=True)

    try:

        cursor.execute(
            """
            SELECT id
            FROM conversations
            WHERE id = %s AND user_id = %s
            """,
            (conversation_id, session["user_id"])
        )

        if not cursor.fetchone():

            return jsonify({
                "message": "Conversation not found"
            }), 404

        cursor.execute(
            """
            SELECT sender, message, created_at
            FROM messages
            WHERE conversation_id = %s
            ORDER BY id
            """,
            (conversation_id,)
        )

        messages = cursor.fetchall()

        for item in messages:
            item["created_at"] = str(item["created_at"])

        return jsonify(messages)

    finally:

        cursor.close()
        db.close()


# دریافت تاریخچه گفت‌وگوها
@app.route("/conversations", methods=["GET"])
def get_conversations():

    if "user_id" not in session:

        return jsonify({
            "message": "Please login first"
        }), 401

    db = connect_db()
    cursor = db.cursor(dictionary=True)

    try:

        cursor.execute(
            """
            SELECT id, title, created_at
            FROM conversations
            WHERE user_id = %s
            ORDER BY id DESC
            """,
            (session["user_id"],)
        )

        conversations = cursor.fetchall()

        for item in conversations:
            item["created_at"] = str(item["created_at"])

        return jsonify(conversations)

    finally:

        cursor.close()
        db.close()


# چت با هوش مصنوعی و دریافت فایل
@app.route("/chat", methods=["POST"])
def chat():

    if "user_id" not in session:

        return jsonify({
            "message": "Please login first"
        }), 401

    # دریافت اطلاعات از فرم یا JSON
    if request.content_type and "multipart/form-data" in request.content_type:

        question = request.form.get("question", "")
        conversation_id = request.form.get("conversation_id")
        language = request.form.get("language", "fa")

        uploaded_file = request.files.get("file")

    else:

        data = request.get_json(silent=True) or {}

        question = data.get("question") or data.get("message", "")
        conversation_id = data.get("conversation_id")
        language = data.get("language", "fa")

        uploaded_file = None

    if not isinstance(question, str):

        return jsonify({
            "message": "Question must be text"
        }), 400

    question = question.strip()

    if len(question) > 5000:

        return jsonify({
            "message": "Question is too long"
        }), 400

    if not conversation_id:

        return jsonify({
            "message": "conversation_id is required"
        }), 400

    # استخراج متن فایل
    file_text = ""
    filename = ""

    if uploaded_file and uploaded_file.filename:

        filename = secure_filename(uploaded_file.filename)

        try:

            file_text = extract_file_text(uploaded_file)

        except ValueError as error:

            return jsonify({
                "message": str(error)
            }), 400

    if not question and not file_text:

        return jsonify({
            "message": "Please enter a question or upload a file"
        }), 400

    # ساخت متن نهایی برای هوش مصنوعی
    full_question = question

    if file_text:

        full_question += (
            "\n\nنام فایل: " + filename +
            "\n\nمحتوای فایل:\n" + file_text
        )

    if not full_question.strip():

        return jsonify({
            "message": "No readable content was received"
        }), 400

    # تنظیم زبان هوش مصنوعی
    if language == "en":

        system_prompt = """
        You are IranHistory AI, an intelligent assistant specialized
        in Iranian history, civilization and culture.

        For greetings and simple everyday questions, answer briefly,
        naturally and in a friendly way.

        For historical questions, provide complete, detailed,
        informative and accurate answers.

        Focus on Iranian kings, dynasties, civilizations,
        culture and historical events.

        If the user sends a document, carefully read its content
        and answer questions about it.

        Answer only in English.
        """

    elif language == "parsi":

        system_prompt = """
        تو IranHistory AI هستی؛ دستیار هوشمند تاریخ،
        تمدن و فرهنگ ایران.

        برای درودها و پرسش‌های ساده،
        کوتاه و دوستانه پاسخ بده.

        برای پرسش‌های تاریخی، پاسخ کامل،
        دقیق و آگاهی‌بخش ارائه بده.

        اگر کاربر پرونده‌ای فرستاد،
        محتوای آن را بررسی کن و درباره آن پاسخ بده.

        بر تاریخ ایران، شاهان، سلسله‌ها،
        تمدن‌ها و رویدادهای تاریخی تمرکز کن.

        تنها به پارسی پاسخ بده.
        """

    else:

        system_prompt = """
        تو IranHistory AI هستی؛ دستیار هوشمند و متخصص
        تاریخ، تمدن و فرهنگ ایران.

        برای سلام، احوال‌پرسی، معرفی خود و پرسش‌های ساده،
        کوتاه، طبیعی و دوستانه پاسخ بده.

        برای نمونه، اگر کاربر گفت سلام، پاسخ بده:
        سلام! من دستیار هوشمند تاریخ ایران هستم.
        چطور می‌توانم کمکت کنم؟

        برای پرسش‌های تاریخی، پاسخ کامل،
        دقیق، مفصل و آگاهی‌بخش ارائه بده.

        درباره پادشاهان، سلسله‌ها، تمدن‌ها،
        رویدادهای تاریخی، آثار باستانی و فرهنگ ایران
        توضیحات کافی و مستند ارائه کن.

        اگر کاربر فایلی ارسال کرد،
        محتوای استخراج‌شده از آن را بررسی کن
        و بر اساس آن پاسخ بده.

        اگر درباره موضوعی مطمئن نیستی،
        اطلاعات نادرست ارائه نده.

        فقط به زبان فارسی پاسخ بده.
        """

    db = connect_db()
    cursor = db.cursor(dictionary=True)

    try:

        # بررسی مالکیت گفت‌وگو
        cursor.execute(
            """
            SELECT id, title
            FROM conversations
            WHERE id = %s AND user_id = %s
            """,
            (conversation_id, session["user_id"])
        )

        conversation = cursor.fetchone()

        if not conversation:

            return jsonify({
                "message": "Conversation not found"
            }), 404

        # دریافت تاریخچه پیام‌ها
        cursor.execute(
            """
            SELECT sender, message
            FROM messages
            WHERE conversation_id = %s
            ORDER BY id DESC
            LIMIT 10
            """,
            (conversation_id,)
        )

        history = cursor.fetchall()
        history.reverse()

        chat_messages = [
            {
                "role": "system",
                "content": system_prompt
            }
        ]

        for item in history:

            role = (
                "assistant"
                if item["sender"] == "assistant"
                else "user"
            )

            chat_messages.append({
                "role": role,
                "content": item["message"]
            })

        # سؤال فعلی
        chat_messages.append({
            "role": "user",
            "content": full_question
        })

        # ارسال به هوش مصنوعی
        response = client.chat.completions.create(
            model="deepseek-chat",
            messages=chat_messages,
            temperature=0.7
        )

        answer = response.choices[0].message.content

        if not answer:

            raise Exception("AI returned an empty answer")

        # تغییر عنوان خودکار گفت‌وگو
        if conversation["title"] == "گفت‌وگوی جدید":

            if question:
                auto_title = question[:40]
            else:
                auto_title = "فایل: " + filename[:30]

            cursor.execute(
                """
                UPDATE conversations
                SET title = %s
                WHERE id = %s AND user_id = %s
                """,
                (
                    auto_title,
                    conversation_id,
                    session["user_id"]
                )
            )

        # ذخیره پیام کاربر
        cursor.execute(
            """
            INSERT INTO messages
            (conversation_id, sender, message)
            VALUES (%s, %s, %s)
            """,
            (conversation_id, "user", full_question)
        )

        # ذخیره پاسخ هوش مصنوعی
        cursor.execute(
            """
            INSERT INTO messages
            (conversation_id, sender, message)
            VALUES (%s, %s, %s)
            """,
            (conversation_id, "assistant", answer)
        )

        db.commit()

        return jsonify({
            "question": full_question,
            "answer": answer,
            "conversation_id": conversation_id
        })

    except Exception as error:

        db.rollback()

        print("CHAT ERROR:", error)

        return jsonify({
            "message": "خطا در دریافت پاسخ هوش مصنوعی. لطفاً دوباره تلاش کنید."
        }), 500

    finally:

        cursor.close()
        db.close()


# ویرایش پروفایل
@app.route("/profile", methods=["PUT"])
def update_profile():

    if "user_id" not in session:

        return jsonify({
            "message": "Please login first"
        }), 401

    data = request.get_json(silent=True) or {}

    fullname = data.get("fullname")
    username = data.get("username")
    email = data.get("email")

    if not fullname or not username or not email:

        return jsonify({
            "message": "All fields are required"
        }), 400

    db = connect_db()
    cursor = db.cursor()

    try:

        cursor.execute(
            """
            UPDATE users
            SET fullname = %s, username = %s, email = %s
            WHERE id = %s
            """,
            (fullname, username, email, session["user_id"])
        )

        db.commit()

        return jsonify({
            "message": "Profile updated successfully!"
        })

    except Exception:

        db.rollback()

        return jsonify({
            "message": "Username or email already exists"
        }), 400

    finally:

        cursor.close()
        db.close()


# تغییر گذرواژه
@app.route("/change-password", methods=["PUT"])
def change_password():

    if "user_id" not in session:

        return jsonify({
            "message": "Please login first"
        }), 401

    data = request.get_json(silent=True) or {}

    old_password = data.get("old_password")
    new_password = data.get("new_password")

    if not old_password or not new_password:

        return jsonify({
            "message": "All fields are required"
        }), 400

    if len(new_password) < 8:

        return jsonify({
            "message": "Password must be at least 8 characters"
        }), 400

    db = connect_db()
    cursor = db.cursor(dictionary=True)

    try:

        cursor.execute(
            """
            SELECT password
            FROM users
            WHERE id = %s
            """,
            (session["user_id"],)
        )

        user = cursor.fetchone()

        if not user or not check_password_hash(
            user["password"],
            old_password
        ):

            return jsonify({
                "message": "Current password is incorrect"
            }), 401

        new_hashed_password = generate_password_hash(new_password)

        cursor.execute(
            """
            UPDATE users
            SET password = %s
            WHERE id = %s
            """,
            (new_hashed_password, session["user_id"])
        )

        db.commit()

        return jsonify({
            "message": "Password changed successfully!"
        })

    finally:

        cursor.close()
        db.close()


if __name__ == "__main__":

    app.run()
