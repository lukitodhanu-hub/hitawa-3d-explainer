import json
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

def main():
    audio_path = "voiceover.mp3"
    duration = get_duration(audio_path)
    audio_np = load_audio_16k(audio_path)

    model = WhisperModel("small", device="cpu", compute_type="int8")
    segments, _ = model.transcribe(audio_np, language="id", word_timestamps=True)

    words = []
    for seg in segments:
        if seg.words:
            for w in seg.words:
                clean = w.word.strip()
                if clean:
                    words.append({
                        "word": clean,
                        "start": round(float(w.start), 3),
                        "end": round(float(w.end), 3)
                    })

    # Map the 5 visual stages using keyword triggers with sensible fallbacks
    def find_word_start(keywords, default_time):
        for w in words:
            lw = w["word"].lower().strip(".,?!")
            if any(k in lw for k in keywords):
                return w["start"]
        return default_time

    t_s1 = find_word_start(["belah", "hitawa", "dalamnya"], round(duration * 0.13, 2))
    t_s2 = find_word_start(["berbeda", "butiran", "pencernaan"], round(duration * 0.32, 2))
    t_s3 = find_word_start(["begitu", "sampai", "kurkumin"], round(duration * 0.55, 2))
    t_s4 = find_word_start(["prengus", "lambung", "itulah"], round(duration * 0.80, 2))

    scenes = [
        {"id": "start", "title": "The Hook", "start": 0.0, "end": t_s1},
        {"id": "middle_1", "title": "The Cutaway", "start": t_s1, "end": t_s2},
        {"id": "middle_2", "title": "Absorption", "start": t_s2, "end": t_s3},
        {"id": "near_end", "title": "Joint & Bone Action", "start": t_s3, "end": t_s4},
        {"id": "ending", "title": "Wrap-Up", "start": t_s4, "end": round(duration, 3)}
    ]

    timeline = {
        "duration": round(duration, 3),
        "words": words,
        "scenes": scenes
    }

    with open("src/timeline.json", "w", encoding="utf-8") as f:
        json.dump(timeline, f, indent=2, ensure_ascii=False)

    print(f"Extracted {len(words)} words, duration={duration:.2f}s")
    for s in scenes:
        print(f"  {s['id']}: {s['start']:.2f}s -> {s['end']:.2f}s")

if __name__ == "__main__":
    main()
