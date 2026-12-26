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
    # Pre-split obvious merged hyphen tokens like "diam" + "-diam"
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
        # tag == "delete" drops spurious ASR artifacts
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

    # Map the 5 visual stages monotonically using keyword triggers
    def find_word_start(keywords, default_time, min_time=0.0):
        for w in words:
            if w["start"] <= min_time:
                continue
            lw = w["word"].lower().strip(".,?:!")
            if any(k in lw for k in keywords):
                return w["start"]
        return max(min_time + 1.0, default_time)

    t_s1 = find_word_start(["sekarang", "bedah", "segelas"], round(duration * 0.17, 2), min_time=3.0)
    t_s2 = find_word_start(["uji", "penyerapan", "membuktikan"], round(duration * 0.40, 2), min_time=t_s1 + 2.0)
    t_s3 = find_word_start(["begitu", "tiba", "kurkumin"], round(duration * 0.62, 2), min_time=t_s2 + 2.0)
    t_s4 = find_word_start(["kesimpulan", "prengus", "bebas"], round(duration * 0.82, 2), min_time=t_s3 + 2.0)

    scenes = [
        {"id": "start", "title": "Temuan Awal", "start": 0.0, "end": t_s1},
        {"id": "middle_1", "title": "Bedah Sampel Hitawa", "start": t_s1, "end": t_s2},
        {"id": "middle_2", "title": "Uji Penyerapan Seluler", "start": t_s2, "end": t_s3},
        {"id": "near_end", "title": "Aksi di Sendi & Tulang", "start": t_s3, "end": t_s4},
        {"id": "ending", "title": "Kesimpulan Forensik", "start": t_s4, "end": round(duration, 3)}
    ]

    timeline = {
        "duration": round(duration, 3),
        "words": words,
        "scenes": scenes
    }

    with open("src/timeline.json", "w", encoding="utf-8") as f:
        json.dump(timeline, f, indent=2, ensure_ascii=False)

    print(f"Extracted {len(words)} aligned words, duration={duration:.2f}s")
    for s in scenes:
        print(f"  {s['id']}: {s['start']:.2f}s -> {s['end']:.2f}s")

if __name__ == "__main__":
    main()
