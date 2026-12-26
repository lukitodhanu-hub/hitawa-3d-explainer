import difflib
import json
import re
import subprocess
import numpy as np
from faster_whisper import WhisperModel

def get_duration(path):
    res = subprocess.run(
        ["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "default=noprint_wrappers=1:nokey=1", path],
        capture_output=True, text=True, check=True
    )
    return float(res.stdout.strip())

def load_audio_16k(path):
    res = subprocess.run(
        ["ffmpeg", "-v", "error", "-i", path, "-f", "s16le", "-ac", "1", "-ar", "16000", "-"],
        capture_output=True, check=True
    )
    return np.frombuffer(res.stdout, dtype=np.int16).astype(np.float32) / 32768.0

def norm(tok):
    return re.sub(r"[^\w]", "", tok.lower())

def align_to_script(raw_words, script_text):
    merged = []
    for w in raw_words:
        if w["word"].startswith("-") and merged:
            merged[-1]["word"] += w["word"]
            merged[-1]["end"] = w["end"]
        else:
            merged.append(dict(w))

    script_tokens = script_text.split()
    raw_norms = [norm(w["word"]) for w in merged]
    script_norms = [norm(t) for t in script_tokens]

    sm = difflib.SequenceMatcher(None, raw_norms, script_norms, autojunk=False)
    aligned = []
    for tag, i1, i2, j1, j2 in sm.get_opcodes():
        if tag == "equal":
            for ri, sj in zip(range(i1, i2), range(j1, j2)):
                aligned.append({
                    "word": script_tokens[sj],
                    "start": merged[ri]["start"],
                    "end": merged[ri]["end"],
                })
        elif tag in ("replace", "insert"):
            t_start = merged[i1]["start"] if i1 < len(merged) else (aligned[-1]["end"] if aligned else 0.0)
            t_end = merged[i2 - 1]["end"] if i2 > i1 and i2 - 1 < len(merged) else t_start + 0.35
            count = j2 - j1
            step = max(0.05, (t_end - t_start) / max(1, count))
            for k, sj in enumerate(range(j1, j2)):
                s = round(t_start + k * step, 3)
                e = round(t_start + (k + 1) * step, 3)
                aligned.append({"word": script_tokens[sj], "start": s, "end": e})
    return aligned

def main():
    from generate_voiceover import SCRIPT
    audio_path = "voiceover.mp3"
    duration = get_duration(audio_path)
    audio_np = load_audio_16k(audio_path)

    model = WhisperModel("small", device="cpu", compute_type="int8")
    segments, _ = model.transcribe(audio_np, language="id", word_timestamps=True)

    raw_words = []
    for seg in segments:
        if seg.words:
            for w in seg.words:
                clean = w.word.strip()
                if clean:
                    raw_words.append({
                        "word": clean,
                        "start": round(float(w.start), 3),
                        "end": round(float(w.end), 3)
                    })

    words = align_to_script(raw_words, SCRIPT)

    def find_word_start(keywords, default_time, min_time=-0.1):
        for w in words:
            if w["start"] <= min_time:
                continue
            lw = w["word"].lower().strip(".,?:!")
            if any(k in lw for k in keywords):
                return w["start"]
        return max(min_time + 0.8, default_time)

    # 11 distinct timestamp-synced scenes matching every sentence/clause
    t1 = find_word_start(["balik", "rasa", "ngilu"], 4.14, min_time=2.5)
    t2 = find_word_start(["sekarang", "bedah", "segelas"], 10.02, min_time=t1 + 2.0)
    t3 = find_word_start(["secara", "mikroskopis", "cairan"], 13.94, min_time=t2 + 2.0)
    t4 = find_word_start(["melainkan", "paduan"], 18.36, min_time=t3 + 2.0)
    t5 = find_word_start(["uji", "penyerapan", "membuktikan"], 27.68, min_time=t4 + 3.0)
    t6 = find_word_start(["sehingga", "langsung", "menembus"], 33.70, min_time=t5 + 2.0)
    t7 = find_word_start(["begitu", "tiba", "sendi"], 39.80, min_time=t6 + 2.0)
    t8 = find_word_start(["sementara", "kalsium", "magnesiumnya"], 46.60, min_time=t7 + 2.0)
    t9 = find_word_start(["kesimpulan", "bebas", "prengus"], 50.76, min_time=t8 + 2.0)
    t10 = find_word_start(["membantu", "menjaga", "lincah"], 56.90, min_time=t9 + 2.0)

    scenes = [
        {"id": "hook_joint", "title": "1. Scan Sendi Kaku", "start": 0.0, "end": t1},
        {"id": "hook_erosion", "title": "2. Erosi & Radang", "start": t1, "end": t2},
        {"id": "cup_slice", "title": "3. Belah Gelas Hitawa", "start": t2, "end": t3},
        {"id": "cup_micro", "title": "4. Uji Mikroskopis", "start": t3, "end": t4},
        {"id": "ingredients", "title": "5. 6 Bahan Aktif", "start": t4, "end": t5},
        {"id": "compare_size", "title": "6. Partikel Mikro vs Sapi", "start": t5, "end": t6},
        {"id": "membrane_absorb", "title": "7. Tembus ke Darah", "start": t6, "end": t7},
        {"id": "joint_calm", "title": "8. Kurkumin Redam Radang", "start": t7, "end": t8},
        {"id": "bone_lock", "title": "9. Kalsium Kunci Tulang", "start": t8, "end": t9},
        {"id": "stomach_shield", "title": "10. Aman di Lambung", "start": t9, "end": t10},
        {"id": "finale_harmony", "title": "11. Sendi Lincah Aktif", "start": t10, "end": round(duration, 3)},
    ]

    # Exact sub-beats for each ingredient inside scene 5
    i_etawa = find_word_start(["etawa"], 20.06, min_time=t4)
    i_jahe = find_word_start(["jahe"], 21.14, min_time=i_etawa)
    i_kunyit = find_word_start(["kunyit"], 22.54, min_time=i_jahe)
    i_temulawak = find_word_start(["temulawak"], 23.38, min_time=i_kunyit)
    i_kayumanis = find_word_start(["kayu"], 24.46, min_time=i_temulawak)
    i_madu = find_word_start(["madu"], 25.78, min_time=i_kayumanis)

    ingredients = [
        {"id": "etawa", "label": "Susu Kambing Etawa", "start": i_etawa},
        {"id": "jahe", "label": "Jahe Merah", "start": i_jahe},
        {"id": "kunyit", "label": "Kunyit (Kurkumin)", "start": i_kunyit},
        {"id": "temulawak", "label": "Temulawak", "start": i_temulawak},
        {"id": "kayumanis", "label": "Kayu Manis", "start": i_kayumanis},
        {"id": "madu", "label": "Madu Alami", "start": i_madu},
    ]

    timeline = {
        "duration": round(duration, 3),
        "words": words,
        "scenes": scenes,
        "ingredients": ingredients,
    }

    with open("src/timeline.json", "w", encoding="utf-8") as f:
        json.dump(timeline, f, indent=2, ensure_ascii=False)

    print(f"Extracted {len(words)} words, {len(scenes)} scenes, {len(ingredients)} ingredient beats (duration={duration:.2f}s)")
    for s in scenes:
        print(f"  {s['id']:16s}: {s['start']:5.2f}s -> {s['end']:5.2f}s  ({s['title']})")
    for ing in ingredients:
        print(f"  ing {ing['id']:10s}: {ing['start']:5.2f}s  ({ing['label']})")

if __name__ == "__main__":
    main()
