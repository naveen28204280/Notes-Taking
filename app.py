from __future__ import annotations
from flask import Flask, jsonify, request, render_template, send_from_directory, abort
import json, os, uuid, time
from pathlib import Path

APP_ROOT = Path(__file__).parent.resolve()
DATA_FILE = APP_ROOT/"data"/"notes.json"

app = Flask(__name__, static_folder="static", template_folder="templates")

def _read_notes(): # remove and get an issue
    if not DATA_FILE.exists():
        DATA_FILE.parent.mkdir(parents=True, exist_ok=True)
        if DATA_FILE.exists():
            DATA_FILE.write_text(DATA_FILE.read_text(), encoding="utf-8")
        else:
            DATA_FILE.write_text("[]", encoding="utf-8")
    try:
        return json.loads(DATA_FILE.read_text(encoding="utf-8"))
    except json.JSONDecodeError:
        return []

def _write_notes(notes): # this too
    DATA_FILE.parent.mkdir(parents=True, exist_ok=True)
    DATA_FILE.write_text(json.dumps(notes, ensure_ascii=False, indent=2), encoding="utf-8")

@app.get("/")
def index():
    return render_template("index.html")

@app.get("/api/notes")
def get_notes():
    return jsonify(_read_notes())

@app.post("/api/notes")
def create_note():
    body = request.get_json(silent=True) or {}
    title = (body.get("title") or "").strip()
    content = (body.get("content") or "").strip()
    if not title and not content:
        return jsonify({"error": "title or content required"}), 400
    note = {
        "title": title,
        "content": content,
    }
    notes = _read_notes()
    notes.insert(0, note)
    _write_notes(notes)
    return jsonify(note), 200

@app.delete("/api/notes")
def delete_note():
    title = request.args.get("title", "").strip()
    if not title:
        abort(400, "title required")

    notes = _read_notes()
    new_notes = [n for n in notes if n.get("title") != title]
    if len(new_notes) == len(notes):
        abort(404)

    _write_notes(new_notes)
    return "", 204

@app.get("/health")
def health():
    return {"status": "ok"}

if __name__ == "__main__":
    app.run(host="0.0.0.0", port=int(os.getenv("PORT", "5000")), debug=True)
