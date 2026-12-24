import asyncio
import edge_tts

SCRIPT = (
    "Kenapa segelas susu kambing hangat bisa membantu meredakan nyeri sendi "
    "yang sudah lama mengganggu aktivitasmu? "
    "Jika kita belah segelas Hitawa, di dalamnya bukan sekadar susu biasa. "
    "Ada perpaduan susu kambing etawa murni bersama ekstrak jahe merah, "
    "kunyit, temulawak, kayu manis, dan madu alami. "
    "Berbeda dari susu sapi, butiran lemak dan protein susu kambing etawa jauh lebih halus, "
    "sehingga mudah melewati dinding pencernaan dan langsung terserap masuk ke dalam aliran darah "
    "tanpa membuat perut terasa begah. "
    "Begitu sampai di area sendi, senyawa aktif kurkumin dan gingerol bekerja menenangkan peradangan "
    "yang memicu pegal linu. "
    "Di saat yang sama, kalsium, protein, dan magnesiumnya mengunci ke dalam jaringan tulang "
    "untuk menjaga kepadatan dan kekuatan otot. "
    "Tanpa bau prengus, aman bagi lambung, dan nikmat diminum setiap hari. "
    "Itulah cara alami Hitawa menjaga tulang kuat dan sendi tetap lincah bergerak."
)

async def main():
    communicate = edge_tts.Communicate(
        SCRIPT,
        "id-ID-GadisNeural",
        rate="-2%",
        pitch="+20Hz",
    )
    await communicate.save("voiceover_raw.mp3")

if __name__ == "__main__":
    asyncio.run(main())
