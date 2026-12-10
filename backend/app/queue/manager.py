# Description: ระบบจัดการคิวข้อความและเสียง
# รองรับการจัดลำดับ, จำกัดจำนวนคิวสูงสุด, และตรวจสอบสถานะ

import asyncio
from typing import List, Dict, Optional
from datetime import datetime

class ChatQueue:
    def __init__(self, max_size: int = 10):
        # Description: ตัวแปรเก็บ State ของคิว
        self.queue: List[Dict] = []
        self.current: Optional[Dict] = None
        self.max_size = max_size
        self.lock = asyncio.Lock() # Description: ล็อกกันการเข้าถึงข้อมูลพร้อมกันหลายรอบ

    async def add(self, text: str, audio_url: str) -> bool:
        """Description: เพิ่มข้อความใหม่เข้าคิว คืนค่า False ถ้าคิวเต็ม"""
        async with self.lock:
            if len(self.queue) >= self.max_size:
                return False # Description: คิวเต็ม ข้ามข้อความนี้
            
            item = {
                "id": f"msg_{datetime.now().timestamp()}",
                "text": text,
                "audio_url": audio_url,
            }
            self.queue.append(item)
            return True

    async def get_status(self) -> Dict:
        """Description: คืนค่าสถานะปัจจุบันของคิว (สำหรับแสดงหน้า Dashboard)"""
        async with self.lock:
            total_tasks = (1 if self.current else 0) + len(self.queue)
            completed_tasks = 1 if self.current else 0
            
            # Description: คำนวณ Progress เป็นเปอร์เซ็นต์คร่าวๆ
            progress = 0
            if total_tasks > 0:
                progress = int((completed_tasks / total_tasks) * 100)
                
            return {
                "is_playing": self.current is not None,
                "current_text": self.current["text"] if self.current else None,
                "queue_count": len(self.queue),
                "next_up": self.queue[0]["text"] if self.queue else None,
                "max_size": self.max_size,
                "progress": progress
            }

    async def skip(self) -> bool:
        """Description: ข้ามเสียงที่กำลังเล่นอยู่"""
        async with self.lock:
            self.current = None
            return True

    async def clear(self) -> bool:
        """Description: ล้างคิวทั้งหมด"""
        async with self.lock:
            self.queue.clear()
            self.current = None
            return True
            
    async def get_next(self) -> Optional[Dict]:
        """Description: ดึงคิวถัดไปมาเล่น และตั้งเป็น current"""
        async with self.lock:
            if self.queue:
                self.current = self.queue.pop(0)
                return self.current
            self.current = None
            return None

# Description: สร้าง Instance ให้ใช้ร่วมกันทั้งระบบ
queue_manager = ChatQueue(max_size=10)