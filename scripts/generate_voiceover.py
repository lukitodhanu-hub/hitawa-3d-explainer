import asyncio
import edge_tts

SCRIPT = (
    "Rekaman forensik sendi lutut yang kaku saat bangun tidur: "
    "di balik rasa ngilu itu, ada peradangan yang diam-diam mengikis tulang rawanmu. "
    "Sekarang kita bedah isi segelas Hitawa. "
    "Secara mikroskopis, cairan ini bukan susu biasa, melainkan paduan susu kambing etawa, "
    "jahe merah, kunyit, temulawak, kayu manis, dan madu alami. "
    "Uji penyerapan membuktikan partikel lemak dan proteinnya jauh lebih halus dari susu sapi, "
    "sehingga langsung menembus dinding pencernaan ke aliran darah tanpa memicu begah di lambung. "
    "Begitu tiba di area sendi, kurkumin dan gingerol bekerja meredam titik radang pemicu pegal linu, "
    "sementara kalsium dan magnesiumnya mengunci rapat ke jaringan tulang. "
    "Kesimpulan forensik: bebas bau prengus, aman di lambung, dan membantu menjaga tulang kuat "
    "serta sendi lincah bergerak bersama Hitawa."
)

async def main():
    communicate = edge_tts.Communicate(
        SCRIPT,
        "id-ID-GadisNeural",
        rate="+0%",
        pitch="+20Hz",
    )
    await communicate.save("voiceover_raw.mp3")

if __name__ == "__main__":
    asyncio.run(main())
