"""Description: สร้างไฟล์ตัวอย่างเสียง MakHam ทั้ง 3 แบบ ลงโฟลเดอร์ที่รัน ไว้ฟังเทียบกัน"""
import soundfile as sf
from pythaitts import MakHamTTS, MakHamTTSParadee

TEXT_F = "สวัสดีค่ะ ยินดีต้อนรับสู่ไลฟ์นะคะ"
TEXT_M = "สวัสดีครับ ขอบคุณที่ติดตามนะครับ"

m = MakHamTTS()
sf.write("makham_female.wav", m.generate(TEXT_F, speaker_idx="newvoice_female"), 24000)
sf.write("makham_male.wav", m.generate(TEXT_M, speaker_idx="newvoice_male"), 24000)

p = MakHamTTSParadee()
sf.write("makham_paradee.wav", p.generate(TEXT_F), 24000)

print("done: makham_female.wav / makham_male.wav / makham_paradee.wav")