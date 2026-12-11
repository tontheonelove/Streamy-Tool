# Description: ระบบดึงแชทจาก YouTube Live
import asyncio
import re
import pytchat
from app.queue.manager import queue_manager
from app.tts.engine import generate_audio
from app.ws.manager import manager
from app.features.manager import feature_flags

class YouTubeChatListener:
    def __init__(self):
        self.is_running = False
        self.video_id = None
        self.chat = None
        self.task = None

    def extract_video_id(self, url_or_id: str) -> str:
        """Description: ดึง Video ID จาก URL หรือใช้ ID ตรงๆ"""
        if "v=" in url_or_id:
            return url_or_id.split("v=")[1].split("&")[0]
        elif "youtu.be/" in url_or_id:
            return url_or_id.split("youtu.be/")[1].split("?")[0]
        return url_or_id

    async def start(self, url_or_id: str):
        if self.is_running:
            self.stop()
            
        self.video_id = self.extract_video_id(url_or_id)
        
        try:
            self.chat = pytchat.create(video_id=self.video_id)
            if not self.chat.is_alive():
                print("Chat is not alive (might be disabled or invalid video)")
                self.chat = None
                return
        except Exception as e:
            print(f"Failed to start chat: {e}")
            self.chat = None
            return

        self.is_running = True
        self.task = asyncio.create_task(self._loop())

    def stop(self):
        """Description: หยุดการดึงแชทและเคลียร์ทรัพยากร"""
        self.is_running = False
        if self.chat:
            self.chat.terminate()
        self.chat = None
        if self.task:
            self.task.cancel()

    def clean_text(self, text: str) -> str:
        # Description: ลบ URL (กันสแปม)
        text = re.sub(r'http\S+|www\.\S+', '', text)
        # Description: ลบ Emoji (กัน TTS อ่านผิดพลาด)
        emoji_pattern = re.compile("["
            u"\U0001F600-\U0001F64F"
            u"\U0001F300-\U0001F5FF"
            u"\U0001F680-\U0001F6FF"
            u"\U0001F1E0-\U0001F1FF"
            u"\U00002702-\U000027B0"
            u"\U000024C2-\U0001F251"
            "]+", flags=re.UNICODE)
        text = emoji_pattern.sub(r'', text)
        return text.strip()

    async def _loop(self):
        while self.is_running and self.chat and self.chat.is_alive():
            try:
                c = await asyncio.to_thread(self.chat.get)
                for item in c.sync_items():
                    print(f"[DEBUG Chat] ID: {item.id} | Author: {item.author.name} | Text: {item.message[:50]}")
                    
                    if item.type == "superChat" and not item.message:
                        continue
                        
                    raw_text = item.message
                    text = self.clean_text(raw_text)
                    
                    if len(text) > 120:
                        text = text[:120]
                        
                    if not text:
                        continue
                    
                    # Description: ตรวจจับ role
                    role = "normal"
                    if item.type == "superChat":
                        role = "superchat"
                    elif hasattr(item.author, 'isChatSponsor') and item.author.isChatSponsor:
                        role = "member"
                    elif hasattr(item.author, 'isChatModerator') and item.author.isChatModerator:
                        role = "mod"
                    
                    # Description: ดึง config จาก feature flags
                    features = await feature_flags.get_all()
                    tts_config = features.get("tts", {})
                    auto_lang_config = tts_config.get("auto_language")
                    voice_per_role_config = tts_config.get("voice_per_role")
                    gender_config = tts_config.get("gender_detection")
                    
                    # Description: สร้างเสียง
                    filename = await generate_audio(
                        text,
                        role=role,
                        auto_lang_config=auto_lang_config,
                        voice_per_role_config=voice_per_role_config,
                        gender_config=gender_config
                    )
                    audio_url = f"/api/audio/{filename}"
                    added = await queue_manager.add(text, audio_url)
                    
                    if added:
                        status = await queue_manager.get_status()
                        if not status["is_playing"]:
                            next_item = await queue_manager.get_next()
                            if next_item:
                                await manager.broadcast({"type": "play", **next_item})
                                
            except Exception as e:
                print(f"YouTube Chat Error: {e}")
                await asyncio.sleep(2)
                
        self.is_running = False

listener = YouTubeChatListener()